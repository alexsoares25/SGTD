import { prisma } from "@/lib/prisma";
import { idadeEm } from "../trabalhadores/dominio";
import { contarParaRelatorio, proximoExame, situacaoDoVencimento, type ExameContado } from "./dominio";

/**
 * Leitura dos exames realizados. O que vira número no relatório anual sai
 * daqui e é contado em dominio.ts, que tem teste.
 */

const DADOS_DO_EXAME = {
    id: true,
    natureza: true,
    especie: true,
    exame: true,
    dataRealizacao: true,
    aptidao: true,
    interpretacao: true,
    agravoRelacionado: true,
    catEmitida: true,
    numeroCat: true,
    medicoExaminador: true,
    crmExaminador: true,
    ufCrmExaminador: true,
    asoEmitidoEm: true,
    observacoes: true,
    examePrevistoId: true,
    pcmsoId: true,
    codigoProcedimento: true,
    observacaoProcedimento: true,
    ordemExame: true,
    resultadoEsocial: true,
    autorizaEnvioResultado: true,
} as const;

/** Histórico de exames de um trabalhador, do mais recente para o mais antigo. */
export async function examesDoTrabalhador(trabalhadorId: string) {
    return prisma.sstExameRealizado.findMany({
        where: { trabalhadorId },
        select: { ...DADOS_DO_EXAME, examePrevisto: { select: { id: true, exame: true, periodicidadeMeses: true, periodicidadeTexto: true, baseLegal: true } } },
        orderBy: [{ dataRealizacao: "desc" }, { especie: "asc" }],
    });
}

/** Um exame com tudo que o ASO precisa imprimir (7.5.19.1). */
export async function buscarExameRealizado(id: string) {
    return prisma.sstExameRealizado.findUnique({
        where: { id },
        select: {
            ...DADOS_DO_EXAME,
            trabalhador: {
                select: {
                    id: true,
                    nome: true,
                    cpf: true,
                    cargo: true,
                    setor: true,
                    dataNascimento: true,
                    dataAdmissao: true,
                    empresa: { select: { id: true, nome: true, cpfCnpj: true, endereco: true } },
                    ghe: {
                        select: {
                            id: true,
                            setor: true,
                            cargo: true,
                            riscos: { select: { id: true, tipo: true, perigo: true, exposicao: true } },
                        },
                    },
                },
            },
            pcmso: {
                select: {
                    id: true,
                    codigo: true,
                    medicoCoordenador: true,
                    crmCoordenador: true,
                    pgr: { select: { codigo: true, grauRisco: true } },
                    // 7.5.19.1 "c": o ASO descreve os riscos que NECESSITAM de
                    // controle médico, não o inventário inteiro do grupo
                    exames: { select: { riscoId: true } },
                },
            },
            examePrevisto: { select: { exame: true, baseLegal: true } },
        },
    });
}

/**
 * Exames clínicos e complementares do mesmo trabalhador no mesmo dia e na
 * mesma natureza: é o conjunto que um ASO atesta (7.5.19.1 "d").
 */
export async function examesDoMesmoAso(exameId: string) {
    const base = await prisma.sstExameRealizado.findUnique({
        where: { id: exameId },
        select: { trabalhadorId: true, natureza: true, dataRealizacao: true },
    });
    if (!base) return [];
    const dia = new Date(base.dataRealizacao);
    const inicio = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate());
    const fim = new Date(inicio.getTime() + 24 * 60 * 60 * 1000);
    return prisma.sstExameRealizado.findMany({
        where: {
            trabalhadorId: base.trabalhadorId,
            natureza: base.natureza,
            dataRealizacao: { gte: inicio, lt: fim },
        },
        select: { id: true, exame: true, especie: true, dataRealizacao: true, interpretacao: true, aptidao: true },
        orderBy: [{ especie: "asc" }, { exame: "asc" }],
    });
}

/** Último exame clínico do trabalhador — base da dispensa do 7.5.11. */
export async function ultimoClinico(trabalhadorId: string) {
    return prisma.sstExameRealizado.findFirst({
        where: { trabalhadorId, especie: "CLINICO" },
        select: { id: true, dataRealizacao: true, natureza: true, aptidao: true },
        orderBy: { dataRealizacao: "desc" },
    });
}

/**
 * Agenda de exames de um PCMSO: para cada trabalhador do grupo e cada exame
 * previsto com periodicidade, quando cai o próximo e qual a situação. É o
 * controle de vencimento que o escritório usa no dia a dia.
 */
export async function agendaDoPcmso(pcmsoId: string, agora = new Date()) {
    const pcmso = await prisma.sstPcmso.findUnique({
        where: { id: pcmsoId },
        select: {
            id: true,
            empresaId: true,
            pgr: { select: { ghes: { select: { id: true, setor: true, cargo: true } } } },
            exames: { select: { id: true, exame: true, gheId: true, periodicidadeMeses: true, periodicidadeTexto: true, naturezas: true } },
        },
    });
    if (!pcmso) return null;

    const gheIds = (pcmso.pgr?.ghes ?? []).map((g) => g.id);
    const trabalhadores = await prisma.sstTrabalhador.findMany({
        where: { empresaId: pcmso.empresaId, situacao: { not: "DEMITIDO" }, ...(gheIds.length ? { gheId: { in: gheIds } } : { id: "" }) },
        select: {
            id: true,
            nome: true,
            cargo: true,
            gheId: true,
            examesRealizados: {
                select: { exame: true, examePrevistoId: true, dataRealizacao: true, especie: true },
                orderBy: { dataRealizacao: "desc" },
            },
        },
        orderBy: { nome: "asc" },
    });

    const linhas = trabalhadores.flatMap((t) =>
        pcmso.exames
            // o exame vale para o grupo do trabalhador, ou para todos quando não tem grupo
            .filter((e) => !e.gheId || e.gheId === t.gheId)
            // sem periodicidade não há vencimento: é exame por evento
            .filter((e) => !!e.periodicidadeMeses)
            .map((e) => {
                const feito = t.examesRealizados.find((r) => r.examePrevistoId === e.id || r.exame === e.exame);
                const vencimento = proximoExame(feito?.dataRealizacao ?? null, e.periodicidadeMeses);
                return {
                    trabalhadorId: t.id,
                    trabalhador: t.nome,
                    cargo: t.cargo,
                    exameId: e.id,
                    exame: e.exame,
                    periodicidadeMeses: e.periodicidadeMeses,
                    ultimoEm: feito?.dataRealizacao ?? null,
                    vencimento,
                    situacao: feito ? situacaoDoVencimento(vencimento, agora) : ("nunca_feito" as const),
                };
            }),
    );

    const conta = (s: string) => linhas.filter((l) => l.situacao === s).length;
    return {
        linhas,
        resumo: {
            total: linhas.length,
            nuncaFeito: conta("nunca_feito"),
            vencidos: conta("vencido"),
            venceLogo: conta("vence_logo"),
            emDia: conta("em_dia"),
            trabalhadores: trabalhadores.length,
        },
    };
}

/**
 * Onde começa o período do relatório.
 *
 * 7.6.2: o relatório é anual "considerando a data do último relatório". No
 * primeiro, não há data anterior — e usar só a data de elaboração deixaria
 * de fora exame feito antes dela e lançado neste programa (programa revisto
 * ou cadastrado depois dos exames). Então o primeiro período começa no mais
 * antigo entre a elaboração e o primeiro exame registrado; na falta dos
 * dois, um ano atrás.
 */
export async function inicioDoPeriodo(
    pcmsoId: string,
    relatorioAnualEm: Date | null,
    dataElaboracao: Date | null,
    agora = new Date(),
): Promise<Date> {
    if (relatorioAnualEm) return relatorioAnualEm;
    const primeiro = await prisma.sstExameRealizado.findFirst({
        where: { pcmsoId },
        select: { dataRealizacao: true },
        orderBy: { dataRealizacao: "asc" },
    });
    const candidatos = [dataElaboracao, primeiro?.dataRealizacao].filter((d): d is Date => !!d);
    if (!candidatos.length) return new Date(agora.getFullYear() - 1, agora.getMonth(), agora.getDate());
    return candidatos.reduce((a, b) => (a < b ? a : b));
}

/**
 * Os números das alíneas "a" a "e" do 7.6.2 para o período do relatório, e
 * os mesmos números do período anterior, para a alínea "f".
 */
export async function numerosDoRelatorio(pcmsoId: string, inicio: Date, fim: Date) {
    const duracao = fim.getTime() - inicio.getTime();
    const inicioAnterior = new Date(inicio.getTime() - duracao);

    const where = (de: Date, ate: Date) => ({ pcmsoId, dataRealizacao: { gte: de, lt: ate } });
    const campos = {
        especie: true,
        natureza: true,
        exame: true,
        aptidao: true,
        interpretacao: true,
        agravoRelacionado: true,
        catEmitida: true,
        numeroCat: true,
        trabalhador: { select: { setor: true, cargo: true, ghe: { select: { setor: true, cargo: true } } } },
    } as const;

    const [doPeriodo, doAnterior] = await Promise.all([
        prisma.sstExameRealizado.findMany({ where: where(inicio, fim), select: campos }),
        prisma.sstExameRealizado.findMany({ where: where(inicioAnterior, inicio), select: campos }),
    ]);

    const paraContagem = (e: (typeof doPeriodo)[number]): ExameContado => ({
        especie: e.especie,
        natureza: e.natureza,
        exame: e.exame,
        aptidao: e.aptidao,
        interpretacao: e.interpretacao,
        agravoRelacionado: e.agravoRelacionado,
        catEmitida: e.catEmitida,
        numeroCat: e.numeroCat,
        lotacao: e.trabalhador.ghe ? `${e.trabalhador.ghe.setor} — ${e.trabalhador.ghe.cargo}` : (e.trabalhador.setor ?? e.trabalhador.cargo),
    });

    return {
        periodo: { inicio, fim },
        periodoAnterior: { inicio: inicioAnterior, fim: inicio },
        atual: contarParaRelatorio(doPeriodo.map(paraContagem)),
        anterior: doAnterior.length ? contarParaRelatorio(doAnterior.map(paraContagem)) : null,
        houveAnterior: doAnterior.length > 0,
    };
}

/** Resumo para a ficha do trabalhador. */
export async function resumoDoTrabalhador(trabalhadorId: string) {
    const t = await prisma.sstTrabalhador.findUnique({
        where: { id: trabalhadorId },
        select: { dataNascimento: true, dataDemissao: true, empresa: { select: { nome: true } } },
    });
    const [clinico, total, alterados] = await Promise.all([
        ultimoClinico(trabalhadorId),
        prisma.sstExameRealizado.count({ where: { trabalhadorId } }),
        prisma.sstExameRealizado.count({ where: { trabalhadorId, interpretacao: "ALTERADO" } }),
    ]);
    return { idade: idadeEm(t?.dataNascimento ?? null), ultimoClinico: clinico, total, alterados };
}

/**
 * O que oferecer no formulário de exame realizado deste trabalhador: os
 * PCMSO do cliente e, em cada um, os exames previstos que alcançam o grupo
 * dele (os do grupo e os de todos os trabalhadores).
 */
export async function opcoesDeExame(trabalhadorId: string) {
    const t = await prisma.sstTrabalhador.findUnique({
        where: { id: trabalhadorId },
        select: { id: true, empresaId: true, gheId: true },
    });
    if (!t) return { pcmsos: [] };

    const pcmsos = await prisma.sstPcmso.findMany({
        where: { empresaId: t.empresaId },
        select: {
            id: true,
            codigo: true,
            estabelecimento: true,
            status: true,
            medicoCoordenador: true,
            crmCoordenador: true,
            exames: {
                where: t.gheId ? { OR: [{ gheId: null }, { gheId: t.gheId }] } : { gheId: null },
                orderBy: { ordem: "asc" },
                select: { id: true, exame: true, naturezas: true, periodicidadeMeses: true, baseLegal: true, gheId: true, codigoProcedimento: true },
            },
        },
        orderBy: [{ anoReferencia: "desc" }, { numeroSequencial: "desc" }],
    });

    return {
        pcmsos: pcmsos.map((p) => ({
            id: p.id,
            rotulo: `${p.codigo} — ${p.estabelecimento}`,
            medicoCoordenador: p.medicoCoordenador,
            crmCoordenador: p.crmCoordenador,
            exames: p.exames.map((e) => ({
                id: e.id,
                exame: e.exame,
                naturezas: e.naturezas,
                periodicidadeMeses: e.periodicidadeMeses,
                baseLegal: e.baseLegal,
                codigoProcedimento: e.codigoProcedimento,
                doGrupo: !!e.gheId,
            })),
        })),
    };
}
