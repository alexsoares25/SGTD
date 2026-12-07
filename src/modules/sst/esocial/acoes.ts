"use server";

import { revalidatePath } from "next/cache";
import { ZodError, z } from "zod";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";

import {
    AMBIENTE_PRODUCAO,
    AMBIENTE_PRODUCAO_RESTRITA,
    cpfValido,
    montarS2220,
    montarS2240,
    ORGAOS_DE_CLASSE,
    ufValida,
    UNIDADES_DE_MEDIDA,
    type Pendencia,
} from "./dominio";
import { dadosParaS2220, dadosParaS2240, pcmsoDoAso, proximoSequencial } from "./consultas";
import { agenteNocivoExiste, buscarAgentesNocivos, EXIGEM_LIMITE_TOLERANCIA } from "./tabela24";
import { buscarProcedimentos, procedimentoExiste } from "./tabela27";

/**
 * Ações do eSocial. Gerar evento é do time técnico; apagar evento guardado é
 * de quem pode apagar — o {Id} e o recibo são o que amarra uma retificação
 * ao arquivo original.
 *
 * Nenhuma ação aqui assina nem transmite nada: a assinatura exige
 * certificado digital ICP-Brasil do empregador e a transmissão, o
 * webservice do eSocial. O que o sistema entrega é o XML pronto para
 * assinar, e o controle de prazo e de situação de cada evento.
 */

export interface EstadoDaAcao {
    ok: boolean;
    mensagem?: string;
    erros?: string[];
}

function falha(e: unknown): EstadoDaAcao {
    if (e instanceof ZodError) return { ok: false, erros: e.issues.map((i) => i.message) };
    if (e instanceof SemPermissaoError) return { ok: false, erros: [e.message] };
    console.error("[sst/esocial] ação falhou:", e instanceof Error ? e.message : e);
    return { ok: false, erros: ["Não foi possível concluir. Tente de novo."] };
}

const campo = (f: FormData, nome: string) => {
    const v = f.get(nome);
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
const dia = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00-03:00`) : null);
/** Três estados: sim, não e "não respondido" — o leiaute distingue os três. */
const triestado = (v: string | undefined): boolean | null => (v === "1" ? true : v === "0" ? false : null);
const decimal = (v: string | undefined): number | null => {
    if (!v) return null;
    const n = Number(v.replace(",", "."));
    return Number.isFinite(n) ? n : null;
};

const ambienteEscolhido = (f: FormData) => (campo(f, "ambiente") === "1" ? AMBIENTE_PRODUCAO : AMBIENTE_PRODUCAO_RESTRITA);

const comoErros = (p: Pendencia[]) => p.map((x) => `${x.campo}: ${x.mensagem}`);

const revalidar = (empresaId: string, trabalhadorId?: string) => {
    revalidatePath("/admin/sst/esocial");
    revalidatePath(`/admin/sst/esocial/cliente/${empresaId}`);
    if (trabalhadorId) revalidatePath(`/admin/sst/trabalhadores/${trabalhadorId}`);
};

async function usuarioAtual(): Promise<string | null> {
    const usuario = await getCurrentUser();
    return usuario?.id ?? null;
}

// ───────────────────────────────────────────────────────────────────────────
// Gerar eventos
// ───────────────────────────────────────────────────────────────────────────

export async function gerarEventoS2220(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "gerar evento S-2220");
    try {
        const trabalhadorId = campo(form, "trabalhadorId");
        const asoEmitidoEm = dia(campo(form, "asoEmitidoEm"));
        if (!trabalhadorId || !asoEmitidoEm) return { ok: false, erros: ["Informe o trabalhador e a data de emissão do ASO."] };

        const trabalhador = await prisma.sstTrabalhador.findUnique({
            where: { id: trabalhadorId },
            select: { empresaId: true },
        });
        if (!trabalhador) return { ok: false, erros: ["Trabalhador não encontrado."] };

        const recibo = campo(form, "numeroRecibo");
        const dados = await dadosParaS2220(trabalhadorId, asoEmitidoEm, {
            ambiente: ambienteEscolhido(form),
            sequencial: await proximoSequencial(trabalhador.empresaId),
            retificacao: recibo ? { recibo } : undefined,
        });
        if (!dados) {
            return { ok: false, erros: ["Não há exame com ASO emitido nesta data para este trabalhador."] };
        }

        const montagem = montarS2220(dados);
        if (!montagem.xml || !montagem.idEvento) return { ok: false, erros: comoErros(montagem.pendencias) };

        await prisma.sstEventoEsocial.create({
            data: {
                empresaId: trabalhador.empresaId,
                tipo: "S_2220",
                trabalhadorId,
                asoEmitidoEm,
                pcmsoId: await pcmsoDoAso(trabalhadorId, asoEmitidoEm),
                idEvento: montagem.idEvento,
                ambiente: dados.ambiente,
                indicadorRetificacao: dados.indicadorRetificacao ?? 1,
                numeroRecibo: dados.numeroRecibo,
                versaoProcesso: dados.versaoProcesso,
                xml: montagem.xml,
                prazoDeEnvio: montagem.prazoDeEnvio,
                geradoPorId: await usuarioAtual(),
            },
        });

        revalidar(trabalhador.empresaId, trabalhadorId);
        return { ok: true, mensagem: "S-2220 gerado. O arquivo ainda precisa ser assinado com o certificado digital do empregador." };
    } catch (e) {
        return falha(e);
    }
}

export async function gerarEventoS2240(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "gerar evento S-2240");
    try {
        const trabalhadorId = campo(form, "trabalhadorId");
        const inicio = dia(campo(form, "inicioDaCondicao"));
        if (!trabalhadorId || !inicio) return { ok: false, erros: ["Informe o trabalhador e a data de início da condição."] };

        const trabalhador = await prisma.sstTrabalhador.findUnique({ where: { id: trabalhadorId }, select: { empresaId: true } });
        if (!trabalhador) return { ok: false, erros: ["Trabalhador não encontrado."] };

        const recibo = campo(form, "numeroRecibo");
        const montado = await dadosParaS2240(trabalhadorId, inicio, {
            ambiente: ambienteEscolhido(form),
            sequencial: await proximoSequencial(trabalhador.empresaId),
            retificacao: recibo ? { recibo } : undefined,
            observacoes: campo(form, "observacoes") ?? null,
        });
        if (!montado) return { ok: false, erros: ["Trabalhador não encontrado."] };

        const montagem = montarS2240(montado.dados);
        if (!montagem.xml || !montagem.idEvento) return { ok: false, erros: comoErros(montagem.pendencias) };

        await prisma.sstEventoEsocial.create({
            data: {
                empresaId: trabalhador.empresaId,
                tipo: "S_2240",
                trabalhadorId,
                inicioDaCondicao: inicio,
                pgrId: montado.pgrId,
                idEvento: montagem.idEvento,
                ambiente: montado.dados.ambienteEsocial,
                indicadorRetificacao: montado.dados.indicadorRetificacao ?? 1,
                numeroRecibo: montado.dados.numeroRecibo,
                versaoProcesso: montado.dados.versaoProcesso,
                xml: montagem.xml,
                prazoDeEnvio: montagem.prazoDeEnvio,
                geradoPorId: await usuarioAtual(),
            },
        });

        revalidar(trabalhador.empresaId, trabalhadorId);
        return { ok: true, mensagem: "S-2240 gerado. O arquivo ainda precisa ser assinado com o certificado digital do empregador." };
    } catch (e) {
        return falha(e);
    }
}

// ───────────────────────────────────────────────────────────────────────────
// Situação do evento
// ───────────────────────────────────────────────────────────────────────────

const ESQUEMA_SITUACAO = z.object({
    id: z.string().min(1),
    status: z.enum(["GERADO", "ENVIADO", "ACEITO", "REJEITADO"], { error: "Situação inválida." }),
    recibo: z.string().max(40).nullable(),
    mensagem: z.string().max(1000).nullable(),
});

/**
 * Registra o que aconteceu com o evento depois de sair daqui. Quem assina e
 * transmite é outro sistema (ou o portal do eSocial): esta ação guarda o
 * recibo devolvido, que é o que uma retificação precisa informar em
 * {nrRecibo}.
 */
export async function atualizarSituacaoDoEvento(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "atualizar situação de evento do eSocial");
    try {
        const d = ESQUEMA_SITUACAO.parse({
            id: campo(form, "id"),
            status: campo(form, "status"),
            recibo: campo(form, "recibo") ?? null,
            mensagem: campo(form, "mensagem") ?? null,
        });
        if ((d.status === "ENVIADO" || d.status === "ACEITO") && !d.recibo) {
            return { ok: false, erros: ["Informe o número do recibo devolvido pelo eSocial: é ele que uma retificação tem de citar."] };
        }
        if (d.status === "REJEITADO" && !d.mensagem) {
            return { ok: false, erros: ["Informe a mensagem de rejeição, para saber o que corrigir antes de reenviar."] };
        }
        const evento = await prisma.sstEventoEsocial.update({
            where: { id: d.id },
            data: {
                status: d.status,
                reciboRetorno: d.recibo,
                mensagemRetorno: d.mensagem,
                enviadoEm: d.status === "GERADO" ? null : new Date(),
            },
            select: { empresaId: true, trabalhadorId: true },
        });
        revalidar(evento.empresaId, evento.trabalhadorId);
        revalidatePath(`/admin/sst/esocial/${d.id}`);
        return { ok: true, mensagem: "Situação atualizada." };
    } catch (e) {
        return falha(e);
    }
}

export async function removerEvento(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar evento do eSocial");
    try {
        const e = await prisma.sstEventoEsocial.delete({ where: { id }, select: { empresaId: true, trabalhadorId: true } });
        revalidar(e.empresaId, e.trabalhadorId);
        return { ok: true, mensagem: "Evento apagado." };
    } catch (e) {
        return falha(e);
    }
}

// ───────────────────────────────────────────────────────────────────────────
// Codificação do risco para o eSocial (S-2240)
// ───────────────────────────────────────────────────────────────────────────

export async function salvarCodificacaoDoRisco(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "codificar risco para o eSocial");
    try {
        const riscoId = campo(form, "riscoId");
        if (!riscoId) return { ok: false, erros: ["Risco não informado."] };

        // risco que não é agente do Anexo IV (ergonômico, de acidente, em
        // regra) sai do S-2240 inteiro: o PGR continua a gerenciá-lo, e o
        // evento do trabalhador deixa de travar por falta de um código que
        // não existe para ele
        const foraDoAnexoIv = form.get("foraDoAnexoIv") === "1";

        const codigo = foraDoAnexoIv ? null : (campo(form, "codigoAgenteNocivo") ?? null);
        if (foraDoAnexoIv && campo(form, "codigoAgenteNocivo")) {
            return {
                ok: false,
                erros: ["Ou o risco tem código da Tabela 24, ou está fora do Anexo IV. Desmarque um dos dois."],
            };
        }
        if (codigo && !agenteNocivoExiste(codigo)) {
            return { ok: false, erros: [`O código ${codigo} não existe na Tabela 24 do eSocial.`] };
        }
        const unidade = campo(form, "unidadeMedida");
        if (unidade && !UNIDADES_DE_MEDIDA[Number(unidade)]) {
            return { ok: false, erros: ["Unidade de medida fora dos valores válidos do leiaute (1 a 30)."] };
        }
        const processo = campo(form, "processoJudicial") ?? null;
        if (processo) {
            const digitos = processo.replace(/\D/g, "").length;
            if (digitos !== 17 && digitos !== 20 && digitos !== 21) {
                return { ok: false, erros: ["O número do processo tem de ter 17, 20 ou 21 dígitos, como manda o leiaute."] };
            }
        }

        const risco = await prisma.sstRisco.findUnique({ where: { id: riscoId }, select: { ghe: { select: { pgrId: true } } } });
        if (!risco) return { ok: false, erros: ["Risco não encontrado."] };

        const tipoAvaliacao = foraDoAnexoIv ? null : (campo(form, "tipoAvaliacaoAgente") ?? null);
        const quantitativo = tipoAvaliacao === "QUANTITATIVO";

        // marcado como fora do Anexo IV, nada do S-2240 fica guardado: um
        // resto de codificação antiga voltaria ao evento se a marca caísse
        if (foraDoAnexoIv) {
            await prisma.sstRisco.update({
                where: { id: riscoId },
                data: {
                    foraDoAnexoIv: true,
                    codigoAgenteNocivo: null,
                    descricaoAgenteNocivo: null,
                    tipoAvaliacaoAgente: null,
                    intensidade: null,
                    limiteTolerancia: null,
                    unidadeMedida: null,
                    tecnicaMedicao: null,
                    processoJudicial: null,
                    usoEpc: null,
                    epcEficaz: null,
                    usoEpi: null,
                    epiEficaz: null,
                    epiMedidaProtecao: null,
                    epiCondicoesFuncionamento: null,
                    epiUsoIninterrupto: null,
                    epiPrazoValidade: null,
                    epiPeriodicidadeTroca: null,
                    epiHigienizacao: null,
                },
            });
            await prisma.sstRiscoEpi.deleteMany({ where: { riscoId } });
            if (risco.ghe?.pgrId) revalidatePath(`/admin/sst/${risco.ghe.pgrId}`);
            revalidatePath("/admin/sst/esocial");
            return { ok: true, mensagem: "Risco marcado como fora do Anexo IV: não entra no S-2240." };
        }

        await prisma.sstRisco.update({
            where: { id: riscoId },
            data: {
                foraDoAnexoIv: false,
                codigoAgenteNocivo: codigo,
                descricaoAgenteNocivo: campo(form, "descricaoAgenteNocivo") ?? null,
                tipoAvaliacaoAgente: tipoAvaliacao as never,
                // fora da avaliação quantitativa o leiaute não aceita estes
                // campos; guardar e não enviar enganaria quem confere a tela
                intensidade: quantitativo ? decimal(campo(form, "intensidade")) : null,
                // o limite de tolerância só existe no leiaute para os dois
                // códigos de limite variável (MOS, item 7.1). Fora deles o
                // formulário nem mostra o campo — e sem apagar aqui, um valor
                // gravado sob outro código ficaria no banco travando o evento
                // sem que a tela tivesse como tirá-lo.
                limiteTolerancia:
                    quantitativo && codigo && EXIGEM_LIMITE_TOLERANCIA.includes(codigo)
                        ? decimal(campo(form, "limiteTolerancia"))
                        : null,
                unidadeMedida: quantitativo && unidade ? Number(unidade) : null,
                tecnicaMedicao: quantitativo ? (campo(form, "tecnicaMedicao") ?? null) : null,
                processoJudicial: processo,
                usoEpc: (campo(form, "usoEpc") ?? null) as never,
                epcEficaz: triestado(campo(form, "epcEficaz")),
                usoEpi: (campo(form, "usoEpi") ?? null) as never,
                epiEficaz: triestado(campo(form, "epiEficaz")),
                epiMedidaProtecao: triestado(campo(form, "epiMedidaProtecao")),
                epiCondicoesFuncionamento: triestado(campo(form, "epiCondicoesFuncionamento")),
                epiUsoIninterrupto: triestado(campo(form, "epiUsoIninterrupto")),
                epiPrazoValidade: triestado(campo(form, "epiPrazoValidade")),
                epiPeriodicidadeTroca: triestado(campo(form, "epiPeriodicidadeTroca")),
                epiHigienizacao: triestado(campo(form, "epiHigienizacao")),
            },
        });

        if (risco.ghe?.pgrId) revalidatePath(`/admin/sst/${risco.ghe.pgrId}`);
        revalidatePath("/admin/sst/esocial");
        return { ok: true, mensagem: "Codificação do eSocial salva." };
    } catch (e) {
        return falha(e);
    }
}

export async function adicionarEpiDoRisco(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "cadastrar EPI do risco");
    try {
        const riscoId = campo(form, "riscoId");
        const ca = campo(form, "certificadoAprovacao");
        if (!riscoId || !ca) return { ok: false, erros: ["Informe o risco e o CA (ou documento de avaliação) do EPI."] };

        const quantos = await prisma.sstRiscoEpi.count({ where: { riscoId } });
        if (quantos >= 50) return { ok: false, erros: ["O grupo [epi] do S-2240 aceita no máximo 50 EPIs por agente nocivo."] };

        const risco = await prisma.sstRisco.findUnique({ where: { id: riscoId }, select: { ghe: { select: { pgrId: true } } } });
        if (!risco) return { ok: false, erros: ["Risco não encontrado."] };

        await prisma.sstRiscoEpi.create({
            data: { riscoId, certificadoAprovacao: ca.slice(0, 255), descricao: campo(form, "descricao") ?? null },
        });
        if (risco.ghe?.pgrId) revalidatePath(`/admin/sst/${risco.ghe.pgrId}`);
        return { ok: true, mensagem: "EPI cadastrado." };
    } catch (e) {
        return falha(e);
    }
}

export async function removerEpiDoRisco(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "remover EPI do risco");
    try {
        const epi = await prisma.sstRiscoEpi.delete({
            where: { id },
            select: { risco: { select: { ghe: { select: { pgrId: true } } } } },
        });
        if (epi.risco.ghe?.pgrId) revalidatePath(`/admin/sst/${epi.risco.ghe.pgrId}`);
        return { ok: true, mensagem: "EPI removido." };
    } catch (e) {
        return falha(e);
    }
}

// ───────────────────────────────────────────────────────────────────────────
// Dados do PGR que o S-2240 exige
// ───────────────────────────────────────────────────────────────────────────

export async function salvarDadosEsocialDoPgr(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "salvar dados do eSocial no PGR");
    try {
        const pgrId = campo(form, "pgrId");
        if (!pgrId) return { ok: false, erros: ["PGR não informado."] };

        const tipoInscricao = campo(form, "tipoInscricaoEstabelecimento");
        const inscricao = campo(form, "inscricaoEstabelecimento") ?? null;
        if (inscricao) {
            const digitos = inscricao.replace(/\D/g, "").length;
            if (digitos !== 12 && digitos !== 14) {
                return { ok: false, erros: ["A inscrição do estabelecimento tem de ter 14 dígitos (CNPJ) ou 12 (CAEPF ou CNO)."] };
            }
            if (!tipoInscricao) return { ok: false, erros: ["Diga se a inscrição do estabelecimento é CNPJ, CAEPF ou CNO."] };
        }

        const cpf = campo(form, "respRegistrosCpf") ?? null;
        if (cpf && !cpfValido(cpf)) return { ok: false, erros: ["O CPF do responsável pelos registros ambientais não é válido."] };

        const orgao = campo(form, "respRegistrosOrgao");
        if (orgao && !ORGAOS_DE_CLASSE[Number(orgao)]) return { ok: false, erros: ["Órgão de classe fora dos valores válidos (CRM, CREA ou outros)."] };

        const uf = campo(form, "respRegistrosUf") ?? null;
        if (uf && !ufValida(uf)) return { ok: false, erros: ["A UF do órgão de classe não é uma sigla válida."] };

        await prisma.sstPgr.update({
            where: { id: pgrId },
            data: {
                tipoInscricaoEstabelecimento: tipoInscricao ? Number(tipoInscricao) : null,
                inscricaoEstabelecimento: inscricao,
                localEstabelecimento: campo(form, "localEstabelecimento") === "2" ? 2 : 1,
                respRegistrosCpf: cpf,
                respRegistrosOrgao: orgao ? Number(orgao) : null,
                respRegistrosDescricaoOrgao: campo(form, "respRegistrosDescricaoOrgao") ?? null,
                respRegistrosNumero: campo(form, "respRegistrosNumero") ?? null,
                respRegistrosUf: uf ? uf.toUpperCase() : null,
            },
        });
        revalidatePath(`/admin/sst/${pgrId}`);
        revalidatePath("/admin/sst/esocial");
        return { ok: true, mensagem: "Dados do eSocial salvos no PGR." };
    } catch (e) {
        return falha(e);
    }
}

/** Natureza jurídica do cliente: muda a formação do {Id} do evento. */
export async function salvarNaturezaJuridica(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "salvar natureza jurídica do cliente");
    try {
        const empresaId = campo(form, "empresaId");
        if (!empresaId) return { ok: false, erros: ["Cliente não informado."] };
        const codigo = campo(form, "naturezaJuridica") ?? null;
        if (codigo && !/^\d{3}-?\d$/.test(codigo)) {
            return { ok: false, erros: ["A natureza jurídica tem quatro dígitos, como 2062 ou 206-2."] };
        }
        await prisma.empresa.update({
            where: { id: empresaId },
            data: { naturezaJuridica: codigo ? codigo.replace(/\D/g, "") : null },
        });
        revalidar(empresaId);
        return { ok: true, mensagem: "Natureza jurídica salva." };
    } catch (e) {
        return falha(e);
    }
}

// ───────────────────────────────────────────────────────────────────────────
// Busca nas tabelas oficiais (usada pelos campos de código das telas)
// ───────────────────────────────────────────────────────────────────────────

/** Tabela 27: procedimentos diagnósticos. */
export async function procurarProcedimento(termo: string) {
    await exigirPapel(PAPEIS_TECNICOS, "consultar a Tabela 27 do eSocial");
    return buscarProcedimentos(termo, 20);
}

/** Tabela 24: agentes nocivos. */
export async function procurarAgenteNocivo(termo: string) {
    await exigirPapel(PAPEIS_TECNICOS, "consultar a Tabela 24 do eSocial");
    return buscarAgentesNocivos(termo, 20);
}

/** Conferência do código digitado à mão, sem gerar o evento. */
export async function conferirProcedimento(codigo: string) {
    await exigirPapel(PAPEIS_TECNICOS, "consultar a Tabela 27 do eSocial");
    return procedimentoExiste(codigo);
}
