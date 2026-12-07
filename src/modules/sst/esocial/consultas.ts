import { prisma } from "@/lib/prisma";

import {
    AMBIENTE_PRODUCAO_RESTRITA,
    prazoDeEnvio,
    referenciaDoPrazoS2220,
    type AgenteDoEvento,
    type DadosS2220,
    type DadosS2240,
    type UsoDeProtecao,
} from "./dominio";

/**
 * Leitura dos dados que os eventos de SST do eSocial precisam, já no formato
 * que dominio.ts consome. Nenhuma regra do leiaute vive aqui: aqui é só
 * buscar e traduzir o que está no banco.
 */

/** Versão do aplicativo emissor, campo {verProc} do grupo [ideEvento]. */
export const VERSAO_PROCESSO = "SGDT 1.0";

const numero = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

/** Um dia inteiro, em hora local, a partir de uma data qualquer. */
function diaCheio(d: Date) {
    const inicio = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return { inicio, fim: new Date(inicio.getTime() + 86_400_000) };
}

// ───────────────────────────────────────────────────────────────────────────
// S-2220
// ───────────────────────────────────────────────────────────────────────────

/**
 * Monta os dados de um S-2220 a partir do ASO: o trabalhador e a data de
 * emissão identificam o conjunto de exames que o atestado cobre (MOS, item
 * 1.5 do S-2220 — vão todos os exames que constam do ASO emitido).
 */
export async function dadosParaS2220(
    trabalhadorId: string,
    asoEmitidoEm: Date,
    opcoes: { ambiente?: number; sequencial?: number; geradoEm?: Date; retificacao?: { recibo: string } } = {},
): Promise<DadosS2220 | null> {
    const trabalhador = await prisma.sstTrabalhador.findUnique({
        where: { id: trabalhadorId },
        select: {
            id: true,
            nome: true,
            cpf: true,
            matricula: true,
            dataAdmissao: true,
            empresa: { select: { id: true, nome: true, cpfCnpj: true, tipoPessoa: true, naturezaJuridica: true } },
        },
    });
    if (!trabalhador) return null;

    const { inicio, fim } = diaCheio(asoEmitidoEm);
    const exames = await prisma.sstExameRealizado.findMany({
        where: { trabalhadorId, asoEmitidoEm: { gte: inicio, lt: fim } },
        select: {
            id: true,
            exame: true,
            especie: true,
            natureza: true,
            dataRealizacao: true,
            aptidao: true,
            codigoProcedimento: true,
            observacaoProcedimento: true,
            ordemExame: true,
            resultadoEsocial: true,
            autorizaEnvioResultado: true,
            medicoExaminador: true,
            crmExaminador: true,
            ufCrmExaminador: true,
            pcmso: {
                select: { id: true, medicoCoordenador: true, crmCoordenador: true, cpfCoordenador: true, ufCrmCoordenador: true },
            },
        },
        orderBy: [{ especie: "asc" }, { dataRealizacao: "asc" }],
    });
    if (exames.length === 0) return null;

    const clinico = exames.find((e) => e.especie === "CLINICO") ?? exames[0];
    const pcmso = exames.find((e) => e.pcmso)?.pcmso ?? null;

    return {
        empregador: {
            tipoInscricao: trabalhador.empresa.tipoPessoa === "PJ" ? 1 : 2,
            inscricao: trabalhador.empresa.cpfCnpj ?? "",
            naturezaJuridica: trabalhador.empresa.naturezaJuridica,
        },
        vinculo: { cpf: trabalhador.cpf, matricula: trabalhador.matricula },
        natureza: clinico.natureza,
        dataAso: asoEmitidoEm,
        dataAdmissao: trabalhador.dataAdmissao,
        aptidao: clinico.aptidao,
        exames: exames.map((e) => ({
            nome: e.exame,
            dataRealizacao: e.dataRealizacao,
            codigoProcedimento: e.codigoProcedimento,
            observacaoProcedimento: e.observacaoProcedimento,
            ordem: e.ordemExame,
            resultado: e.resultadoEsocial,
            autorizaResultado: e.autorizaEnvioResultado,
        })),
        medico: { nome: clinico.medicoExaminador, crm: clinico.crmExaminador, uf: clinico.ufCrmExaminador },
        coordenador: pcmso?.medicoCoordenador
            ? { cpf: pcmso.cpfCoordenador, nome: pcmso.medicoCoordenador, crm: pcmso.crmCoordenador, uf: pcmso.ufCrmCoordenador }
            : null,
        ambiente: opcoes.ambiente ?? AMBIENTE_PRODUCAO_RESTRITA,
        versaoProcesso: VERSAO_PROCESSO,
        indicadorRetificacao: opcoes.retificacao ? 2 : 1,
        numeroRecibo: opcoes.retificacao?.recibo ?? null,
        geradoEm: opcoes.geradoEm ?? new Date(),
        sequencial: opcoes.sequencial ?? 1,
    };
}

/** O PCMSO do ASO, para gravar no evento. */
export async function pcmsoDoAso(trabalhadorId: string, asoEmitidoEm: Date) {
    const { inicio, fim } = diaCheio(asoEmitidoEm);
    const e = await prisma.sstExameRealizado.findFirst({
        where: { trabalhadorId, asoEmitidoEm: { gte: inicio, lt: fim }, pcmsoId: { not: null } },
        select: { pcmsoId: true },
    });
    return e?.pcmsoId ?? null;
}

/**
 * ASOs emitidos de um cliente, com o evento já gerado quando houver. É a
 * fila de trabalho do S-2220: um ASO sem evento é informação que o eSocial
 * não recebeu.
 */
export async function asosDoCliente(empresaId: string) {
    const exames = await prisma.sstExameRealizado.findMany({
        where: { trabalhador: { empresaId }, asoEmitidoEm: { not: null } },
        select: {
            id: true,
            exame: true,
            especie: true,
            natureza: true,
            asoEmitidoEm: true,
            aptidao: true,
            codigoProcedimento: true,
            trabalhador: { select: { id: true, nome: true, cpf: true, matricula: true, cargo: true, dataAdmissao: true } },
        },
        orderBy: { asoEmitidoEm: "desc" },
    });

    const eventos = await prisma.sstEventoEsocial.findMany({
        where: { empresaId, tipo: "S_2220" },
        select: { id: true, trabalhadorId: true, asoEmitidoEm: true, status: true, idEvento: true, prazoDeEnvio: true },
    });

    const chave = (trabalhadorId: string, d: Date | null) =>
        `${trabalhadorId}|${d ? new Date(d).toISOString().slice(0, 10) : ""}`;
    const porChave = new Map(eventos.map((e) => [chave(e.trabalhadorId, e.asoEmitidoEm), e]));

    const grupos = new Map<
        string,
        {
            trabalhadorId: string;
            trabalhador: string;
            cargo: string;
            asoEmitidoEm: Date;
            natureza: (typeof exames)[number]["natureza"];
            exames: number;
            semCodigo: number;
            prazo: Date;
            evento: (typeof eventos)[number] | null;
        }
    >();

    for (const e of exames) {
        if (!e.asoEmitidoEm) continue;
        const k = chave(e.trabalhador.id, e.asoEmitidoEm);
        const atual = grupos.get(k);
        if (atual) {
            atual.exames += 1;
            if (!e.codigoProcedimento) atual.semCodigo += 1;
            if (e.especie === "CLINICO") atual.natureza = e.natureza;
            continue;
        }
        grupos.set(k, {
            trabalhadorId: e.trabalhador.id,
            trabalhador: e.trabalhador.nome,
            cargo: e.trabalhador.cargo,
            asoEmitidoEm: e.asoEmitidoEm,
            natureza: e.natureza,
            exames: 1,
            semCodigo: e.codigoProcedimento ? 0 : 1,
            prazo: prazoDeEnvio(referenciaDoPrazoS2220(e.natureza, e.asoEmitidoEm, e.trabalhador.dataAdmissao)),
            evento: porChave.get(k) ?? null,
        });
    }

    return [...grupos.values()].sort((a, b) => b.asoEmitidoEm.getTime() - a.asoEmitidoEm.getTime());
}

// ───────────────────────────────────────────────────────────────────────────
// S-2240
// ───────────────────────────────────────────────────────────────────────────

const protecaoDoRisco = (r: {
    usoEpc: UsoDeProtecao | null;
    epcEficaz: boolean | null;
    usoEpi: UsoDeProtecao | null;
    epiEficaz: boolean | null;
    epiMedidaProtecao: boolean | null;
    epiCondicoesFuncionamento: boolean | null;
    epiUsoIninterrupto: boolean | null;
    epiPrazoValidade: boolean | null;
    epiPeriodicidadeTroca: boolean | null;
    epiHigienizacao: boolean | null;
    epis: { certificadoAprovacao: string }[];
}): AgenteDoEvento["protecao"] => {
    if (!r.usoEpc && !r.usoEpi) return null;
    const completo =
        r.epiMedidaProtecao !== null &&
        r.epiCondicoesFuncionamento !== null &&
        r.epiUsoIninterrupto !== null &&
        r.epiPrazoValidade !== null &&
        r.epiPeriodicidadeTroca !== null &&
        r.epiHigienizacao !== null;
    return {
        epc: r.usoEpc ?? "NAO_SE_APLICA",
        epcEficaz: r.epcEficaz,
        epi: r.usoEpi ?? "NAO_SE_APLICA",
        epiEficaz: r.epiEficaz,
        certificados: r.epis.map((e) => e.certificadoAprovacao),
        complemento: completo
            ? {
                  medidaProtecao: !!r.epiMedidaProtecao,
                  condicoesFuncionamento: !!r.epiCondicoesFuncionamento,
                  usoIninterrupto: !!r.epiUsoIninterrupto,
                  prazoValidade: !!r.epiPrazoValidade,
                  periodicidadeTroca: !!r.epiPeriodicidadeTroca,
                  higienizacao: !!r.epiHigienizacao,
              }
            : null,
    };
};

/**
 * Monta um S-2240 a partir do GHE do trabalhador: setor e atividades vêm do
 * grupo, agentes nocivos do inventário de riscos, estabelecimento e
 * responsável pelos registros ambientais, do PGR.
 */
export async function dadosParaS2240(
    trabalhadorId: string,
    inicioDaCondicao: Date,
    opcoes: { ambiente?: number; sequencial?: number; geradoEm?: Date; retificacao?: { recibo: string }; observacoes?: string | null } = {},
): Promise<{ dados: DadosS2240; pgrId: string | null } | null> {
    const t = await prisma.sstTrabalhador.findUnique({
        where: { id: trabalhadorId },
        select: {
            id: true,
            cpf: true,
            matricula: true,
            setor: true,
            dataAdmissao: true,
            empresa: { select: { cpfCnpj: true, tipoPessoa: true, naturezaJuridica: true } },
            ghe: {
                select: {
                    id: true,
                    setor: true,
                    cargo: true,
                    descricaoAtividades: true,
                    pgr: {
                        select: {
                            id: true,
                            tipoInscricaoEstabelecimento: true,
                            inscricaoEstabelecimento: true,
                            localEstabelecimento: true,
                            respRegistrosCpf: true,
                            respRegistrosOrgao: true,
                            respRegistrosDescricaoOrgao: true,
                            respRegistrosNumero: true,
                            respRegistrosUf: true,
                        },
                    },
                    riscos: {
                        select: {
                            id: true,
                            tipo: true,
                            perigo: true,
                            codigoAgenteNocivo: true,
                            descricaoAgenteNocivo: true,
                            tipoAvaliacaoAgente: true,
                            intensidade: true,
                            limiteTolerancia: true,
                            unidadeMedida: true,
                            tecnicaMedicao: true,
                            processoJudicial: true,
                            usoEpc: true,
                            epcEficaz: true,
                            usoEpi: true,
                            epiEficaz: true,
                            epiMedidaProtecao: true,
                            epiCondicoesFuncionamento: true,
                            epiUsoIninterrupto: true,
                            epiPrazoValidade: true,
                            epiPeriodicidadeTroca: true,
                            epiHigienizacao: true,
                            epis: { select: { certificadoAprovacao: true }, orderBy: { createdAt: "asc" } },
                        },
                        // risco fora do Anexo IV é do PGR, não do S-2240
                        where: { foraDoAnexoIv: false },
                        orderBy: { perigo: "asc" },
                    },
                },
            },
        },
    });
    if (!t) return null;

    const pgr = t.ghe?.pgr ?? null;
    return {
        pgrId: pgr?.id ?? null,
        dados: {
            empregador: {
                tipoInscricao: t.empresa.tipoPessoa === "PJ" ? 1 : 2,
                inscricao: t.empresa.cpfCnpj ?? "",
                naturezaJuridica: t.empresa.naturezaJuridica,
            },
            vinculo: { cpf: t.cpf, matricula: t.matricula },
            inicioDaCondicao,
            ambiente: {
                local: pgr?.localEstabelecimento ?? 1,
                setor: t.ghe?.setor ?? t.setor,
                tipoInscricao: pgr?.tipoInscricaoEstabelecimento ?? null,
                inscricao: pgr?.inscricaoEstabelecimento ?? null,
            },
            descricaoAtividades: t.ghe?.descricaoAtividades ?? null,
            agentes: (t.ghe?.riscos ?? []).map((r) => ({
                nome: r.perigo,
                codigo: r.codigoAgenteNocivo,
                descricao: r.descricaoAgenteNocivo,
                tipoAvaliacao: r.tipoAvaliacaoAgente,
                intensidade: numero(r.intensidade),
                limiteTolerancia: numero(r.limiteTolerancia),
                unidadeMedida: r.unidadeMedida,
                tecnicaMedicao: r.tecnicaMedicao,
                processoJudicial: r.processoJudicial,
                protecao: protecaoDoRisco(r),
            })),
            responsaveis: pgr?.respRegistrosCpf
                ? [
                      {
                          cpf: pgr.respRegistrosCpf,
                          orgaoClasse: pgr.respRegistrosOrgao,
                          descricaoOrgao: pgr.respRegistrosDescricaoOrgao,
                          numeroOrgao: pgr.respRegistrosNumero,
                          ufOrgao: pgr.respRegistrosUf,
                      },
                  ]
                : [],
            observacoes: opcoes.observacoes ?? null,
            dataAdmissao: t.dataAdmissao,
            ambienteEsocial: opcoes.ambiente ?? AMBIENTE_PRODUCAO_RESTRITA,
            versaoProcesso: VERSAO_PROCESSO,
            indicadorRetificacao: opcoes.retificacao ? 2 : 1,
            numeroRecibo: opcoes.retificacao?.recibo ?? null,
            geradoEm: opcoes.geradoEm ?? new Date(),
            sequencial: opcoes.sequencial ?? 1,
        },
    };
}

/**
 * Trabalhadores ativos do cliente e a situação do S-2240 de cada um. O
 * evento é por vínculo e descreve a condição vigente: quem não tem evento
 * não tem histórico de exposição no eSocial.
 */
export async function exposicaoDoCliente(empresaId: string) {
    const trabalhadores = await prisma.sstTrabalhador.findMany({
        where: { empresaId, situacao: { not: "DEMITIDO" } },
        select: {
            id: true,
            nome: true,
            cargo: true,
            dataAdmissao: true,
            ghe: {
                select: {
                    id: true,
                    setor: true,
                    riscos: { select: { id: true, perigo: true, codigoAgenteNocivo: true, foraDoAnexoIv: true } },
                },
            },
        },
        orderBy: { nome: "asc" },
    });

    const eventos = await prisma.sstEventoEsocial.findMany({
        where: { empresaId, tipo: "S_2240" },
        select: { id: true, trabalhadorId: true, inicioDaCondicao: true, status: true, idEvento: true, prazoDeEnvio: true },
        orderBy: { inicioDaCondicao: "desc" },
    });
    const ultimo = new Map<string, (typeof eventos)[number]>();
    for (const e of eventos) if (!ultimo.has(e.trabalhadorId)) ultimo.set(e.trabalhadorId, e);

    return trabalhadores.map((t) => ({
        trabalhadorId: t.id,
        trabalhador: t.nome,
        cargo: t.cargo,
        setor: t.ghe?.setor ?? null,
        temGrupo: !!t.ghe,
        // conta só o que o S-2240 informa: risco marcado como fora do Anexo IV
        // fica no PGR e não entra no evento
        riscos: (t.ghe?.riscos ?? []).filter((r) => !r.foraDoAnexoIv).length,
        riscosSemCodigo: (t.ghe?.riscos ?? []).filter((r) => !r.codigoAgenteNocivo && !r.foraDoAnexoIv).length,
        evento: ultimo.get(t.id) ?? null,
    }));
}

// ───────────────────────────────────────────────────────────────────────────
// Eventos guardados
// ───────────────────────────────────────────────────────────────────────────

export async function buscarEvento(id: string) {
    return prisma.sstEventoEsocial.findUnique({
        where: { id },
        select: {
            id: true,
            tipo: true,
            idEvento: true,
            ambiente: true,
            indicadorRetificacao: true,
            numeroRecibo: true,
            versaoProcesso: true,
            xml: true,
            status: true,
            prazoDeEnvio: true,
            enviadoEm: true,
            reciboRetorno: true,
            mensagemRetorno: true,
            asoEmitidoEm: true,
            inicioDaCondicao: true,
            createdAt: true,
            cat: { select: { id: true, dataAcidente: true } },
            trabalhador: { select: { id: true, nome: true, cpf: true, cargo: true, empresaId: true } },
            empresa: { select: { id: true, nome: true } },
            pcmso: { select: { id: true, codigo: true } },
            pgr: { select: { id: true, codigo: true } },
            geradoPor: { select: { nome: true } },
        },
    });
}

/** Eventos de um cliente, do mais recente para o mais antigo. */
export async function eventosDoCliente(empresaId: string, tipo?: "S_2210" | "S_2220" | "S_2240") {
    return prisma.sstEventoEsocial.findMany({
        where: { empresaId, ...(tipo ? { tipo } : {}) },
        select: {
            id: true,
            tipo: true,
            idEvento: true,
            status: true,
            ambiente: true,
            indicadorRetificacao: true,
            prazoDeEnvio: true,
            enviadoEm: true,
            asoEmitidoEm: true,
            inicioDaCondicao: true,
            createdAt: true,
            cat: { select: { dataAcidente: true } },
            trabalhador: { select: { id: true, nome: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 200,
    });
}

/** Sequencial do {Id}: o próximo número livre do empregador neste dia. */
export async function proximoSequencial(empresaId: string): Promise<number> {
    const quantos = await prisma.sstEventoEsocial.count({ where: { empresaId } });
    return (quantos % 99999) + 1;
}

export async function eventosDoTrabalhador(trabalhadorId: string) {
    return prisma.sstEventoEsocial.findMany({
        where: { trabalhadorId },
        select: {
            id: true,
            tipo: true,
            idEvento: true,
            status: true,
            prazoDeEnvio: true,
            asoEmitidoEm: true,
            inicioDaCondicao: true,
            indicadorRetificacao: true,
            createdAt: true,
            cat: { select: { dataAcidente: true } },
        },
        orderBy: { createdAt: "desc" },
    });
}

// ───────────────────────────────────────────────────────────────────────────
// Painel por cliente
// ───────────────────────────────────────────────────────────────────────────

export interface LinhaDoPainel {
    empresaId: string;
    cliente: string;
    cnpj: string | null;
    trabalhadores: number;
    asos: number;
    asosSemEvento: number;
    semS2240: number;
    riscosSemCodigo: number;
    aguardandoEnvio: number;
    foraDoPrazo: number;
    rejeitados: number;
}

/**
 * Uma linha por cliente com trabalhador cadastrado: o que falta informar ao
 * eSocial. "Fora do prazo" é evento gerado e não enviado cujo dia 15 já
 * passou — é o número que o escritório olha primeiro.
 */
export async function painelDoEsocial(agora = new Date()): Promise<LinhaDoPainel[]> {
    const empresas = await prisma.empresa.findMany({
        where: { trabalhadoresSst: { some: {} } },
        select: {
            id: true,
            nome: true,
            cpfCnpj: true,
            _count: { select: { trabalhadoresSst: true } },
        },
        orderBy: { nome: "asc" },
    });
    if (empresas.length === 0) return [];

    const ids = empresas.map((e) => e.id);

    const [asos, eventos, trabalhadores] = await Promise.all([
        prisma.sstExameRealizado.findMany({
            where: { trabalhador: { empresaId: { in: ids } }, asoEmitidoEm: { not: null } },
            select: { asoEmitidoEm: true, trabalhadorId: true, trabalhador: { select: { empresaId: true } } },
        }),
        prisma.sstEventoEsocial.findMany({
            where: { empresaId: { in: ids } },
            select: { empresaId: true, tipo: true, trabalhadorId: true, asoEmitidoEm: true, status: true, prazoDeEnvio: true },
        }),
        prisma.sstTrabalhador.findMany({
            where: { empresaId: { in: ids }, situacao: { not: "DEMITIDO" } },
            select: {
                id: true,
                empresaId: true,
                ghe: { select: { riscos: { select: { codigoAgenteNocivo: true, foraDoAnexoIv: true } } } },
            },
        }),
    ]);

    const chaveAso = (trabalhadorId: string, d: Date | null) =>
        `${trabalhadorId}|${d ? new Date(d).toISOString().slice(0, 10) : ""}`;
    const asoComEvento = new Set(
        eventos.filter((e) => e.tipo === "S_2220").map((e) => chaveAso(e.trabalhadorId, e.asoEmitidoEm)),
    );
    const comS2240 = new Set(eventos.filter((e) => e.tipo === "S_2240").map((e) => e.trabalhadorId));

    return empresas.map((empresa) => {
        const asosDaEmpresa = new Set(
            asos.filter((a) => a.trabalhador.empresaId === empresa.id).map((a) => chaveAso(a.trabalhadorId, a.asoEmitidoEm)),
        );
        const doCliente = eventos.filter((e) => e.empresaId === empresa.id);
        const equipe = trabalhadores.filter((t) => t.empresaId === empresa.id);
        return {
            empresaId: empresa.id,
            cliente: empresa.nome,
            cnpj: empresa.cpfCnpj,
            trabalhadores: empresa._count.trabalhadoresSst,
            asos: asosDaEmpresa.size,
            asosSemEvento: [...asosDaEmpresa].filter((k) => !asoComEvento.has(k)).length,
            semS2240: equipe.filter((t) => !comS2240.has(t.id)).length,
            riscosSemCodigo: equipe.reduce(
                (n, t) => n + (t.ghe?.riscos.filter((r) => !r.codigoAgenteNocivo && !r.foraDoAnexoIv).length ?? 0),
                0,
            ),
            aguardandoEnvio: doCliente.filter((e) => e.status === "GERADO").length,
            foraDoPrazo: doCliente.filter((e) => e.status === "GERADO" && e.prazoDeEnvio && e.prazoDeEnvio < agora).length,
            rejeitados: doCliente.filter((e) => e.status === "REJEITADO").length,
        };
    });
}

/** Cliente com os dados que os eventos exigem dele. */
export async function clienteDoEsocial(empresaId: string) {
    return prisma.empresa.findUnique({
        where: { id: empresaId },
        select: { id: true, nome: true, cpfCnpj: true, tipoPessoa: true, naturezaJuridica: true },
    });
}

/** PGRs do cliente e o que falta neles para o S-2240. */
export async function pgrsDoCliente(empresaId: string) {
    return prisma.sstPgr.findMany({
        where: { empresaId },
        select: {
            id: true,
            codigo: true,
            estabelecimento: true,
            tipoInscricaoEstabelecimento: true,
            inscricaoEstabelecimento: true,
            localEstabelecimento: true,
            respRegistrosCpf: true,
            respRegistrosOrgao: true,
            respRegistrosDescricaoOrgao: true,
            respRegistrosNumero: true,
            respRegistrosUf: true,
            _count: { select: { ghes: true } },
        },
        orderBy: { codigo: "desc" },
    });
}

/**
 * Riscos de um PGR com a codificação do eSocial, para a tela de classificação.
 *
 * intensidade e limiteTolerancia saem do Prisma como Decimal, e Decimal não
 * atravessa a fronteira Server → Client Component (o React avisa e o valor
 * chega deformado). A conversão é aqui, na consulta, para a tela receber
 * número e não ter de saber disso.
 */
export async function riscosParaCodificar(pgrId: string) {
    const ghes = await prisma.sstGhe.findMany({
        where: { pgrId },
        select: {
            id: true,
            ordem: true,
            setor: true,
            cargo: true,
            descricaoAtividades: true,
            riscos: {
                select: {
                    id: true,
                    tipo: true,
                    perigo: true,
                    avaliacaoQuantitativa: true,
                    episIndicados: true,
                    codigoAgenteNocivo: true,
                    descricaoAgenteNocivo: true,
                    tipoAvaliacaoAgente: true,
                    foraDoAnexoIv: true,
                    intensidade: true,
                    limiteTolerancia: true,
                    unidadeMedida: true,
                    tecnicaMedicao: true,
                    processoJudicial: true,
                    usoEpc: true,
                    epcEficaz: true,
                    usoEpi: true,
                    epiEficaz: true,
                    epiMedidaProtecao: true,
                    epiCondicoesFuncionamento: true,
                    epiUsoIninterrupto: true,
                    epiPrazoValidade: true,
                    epiPeriodicidadeTroca: true,
                    epiHigienizacao: true,
                    epis: { select: { id: true, certificadoAprovacao: true, descricao: true }, orderBy: { createdAt: "asc" } },
                },
                orderBy: { perigo: "asc" },
            },
        },
        orderBy: { ordem: "asc" },
    });
    return ghes.map((g) => ({
        ...g,
        riscos: g.riscos.map((r) => ({
            ...r,
            intensidade: numero(r.intensidade),
            limiteTolerancia: numero(r.limiteTolerancia),
        })),
    }));
}
