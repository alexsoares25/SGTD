"use server";

import { Prisma } from "@prisma/client";
import type { StatusPgr, TipoExameSst } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";
import { STATUS_PGR } from "../dominio";
import { PROCEDIMENTO_AUDIOMETRIA } from "../esocial/dominio";
import { TIPOS_EXAME } from "../pcmso/dominio";
import {
    analisarHistorico,
    FREQUENCIAS_AEREA,
    FREQUENCIAS_OSSEA,
    formatarCodigo,
    ORELHAS,
    validarLimiares,
    type ExameParaReferencia,
} from "./dominio";
import { lerLimiares } from "./consultas";

/**
 * Ações do PCA. Elaborar o programa e lançar audiograma é do time técnico;
 * apagar é só do administrador — o audiograma é prontuário e sustenta a
 * comparação dos exames seguintes (NR-07, Anexo II, item 5.5).
 */

export interface EstadoDaAcao {
    ok: boolean;
    mensagem?: string;
    erros?: string[];
}

function falha(e: unknown): EstadoDaAcao {
    if (e instanceof SemPermissaoError) return { ok: false, erros: [e.message] };
    console.error("[sst/pca] ação falhou:", e instanceof Error ? e.message : e);
    return { ok: false, erros: ["Não foi possível salvar. Tente de novo."] };
}

const campo = (f: FormData, nome: string) => {
    const v = f.get(nome);
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
/** "2026-10-20" do campo de data = meio-dia em Brasília (meia-noite UTC cairia no dia anterior). */
const dia = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00-03:00`) : null);
const tri = (f: FormData, nome: string): boolean | null => {
    const v = campo(f, nome);
    return v === "sim" ? true : v === "nao" ? false : null;
};

const revalidar = (id?: string, trabalhadorId?: string) => {
    revalidatePath("/admin/sst/pca");
    if (id) {
        revalidatePath(`/admin/sst/pca/${id}`);
        revalidatePath(`/admin/sst/pca/${id}/documento`);
    }
    if (trabalhadorId) {
        revalidatePath(`/admin/sst/trabalhadores/${trabalhadorId}`);
        revalidatePath("/admin/sst/exames");
    }
};

// ── o programa ───────────────────────────────────────────────────────────

export async function salvarPca(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar PCA");
    const id = campo(form, "id");
    let destino: string;
    try {
        const erros: string[] = [];
        const empresaId = campo(form, "empresaId");
        if (!empresaId) erros.push("Escolha o cliente.");
        const estabelecimento = campo(form, "estabelecimento");
        if (!estabelecimento || estabelecimento.length < 2) erros.push("Informe o estabelecimento.");
        const status = (campo(form, "status") ?? "RASCUNHO") as StatusPgr;
        if (!STATUS_PGR.includes(status)) erros.push("Situação inválida.");
        if (erros.length || !empresaId || !estabelecimento) return { ok: false, erros };

        const pgrId = campo(form, "pgrId") ?? null;
        if (pgrId) {
            const p = await prisma.sstPgr.findFirst({ where: { id: pgrId, empresaId }, select: { id: true } });
            if (!p) return { ok: false, erros: ["O PGR escolhido não é deste cliente."] };
        }

        const dados = {
            empresaId,
            pgrId,
            estabelecimento,
            status,
            responsavelId: campo(form, "responsavelId") ?? null,
            coordenadorNome: campo(form, "coordenadorNome") ?? null,
            coordenadorRegistro: campo(form, "coordenadorRegistro") ?? null,
            dataElaboracao: dia(campo(form, "dataElaboracao")),
            reavaliarAte: dia(campo(form, "reavaliarAte")),
            objetivo: campo(form, "objetivo") ?? null,
            medidasColetivas: campo(form, "medidasColetivas") ?? null,
            protetorAuditivo: campo(form, "protetorAuditivo") ?? null,
            treinamento: campo(form, "treinamento") ?? null,
            eficacia: campo(form, "eficacia") ?? null,
            observacoes: campo(form, "observacoes") ?? null,
        };

        if (id) {
            await prisma.sstPca.update({ where: { id }, data: dados });
            destino = id;
        } else {
            const ano = new Date().getFullYear();
            // dois cadastros ao mesmo tempo podem pegar o mesmo número: a chave
            // única (ano, sequencial) recusa o segundo, que tenta de novo
            let criado: { id: string } | null = null;
            for (let tentativa = 0; tentativa < 3 && !criado; tentativa++) {
                try {
                    criado = await prisma.$transaction(async (tx) => {
                        const ultimo = await tx.sstPca.aggregate({ where: { anoReferencia: ano }, _max: { numeroSequencial: true } });
                        const sequencial = (ultimo._max.numeroSequencial ?? 0) + 1;
                        return tx.sstPca.create({
                            data: { ...dados, codigo: formatarCodigo(ano, sequencial), anoReferencia: ano, numeroSequencial: sequencial },
                            select: { id: true },
                        });
                    });
                } catch (e) {
                    if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
                }
            }
            if (!criado) throw new Error("não conseguiu numerar o PCA");
            destino = criado.id;
        }
    } catch (e) {
        return falha(e);
    }
    revalidar(destino);
    redirect(`/admin/sst/pca/${destino}`);
}

export async function registrarRevisaoPca(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "revisar PCA");
    try {
        const p = await prisma.sstPca.update({ where: { id }, data: { revisao: { increment: 1 }, dataElaboracao: new Date() }, select: { revisao: true } });
        revalidar(id);
        return { ok: true, mensagem: `Revisão ${String(p.revisao).padStart(2, "0")} registrada.` };
    } catch (e) {
        return falha(e);
    }
}

export async function excluirPca(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar PCA");
    try {
        // os audiogramas ficam: pertencem ao trabalhador, e só perdem o vínculo com o programa
        await prisma.sstPca.delete({ where: { id } });
        revalidar();
    } catch (e) {
        return falha(e);
    }
    redirect("/admin/sst/pca");
}

// ── audiograma ───────────────────────────────────────────────────────────

/** Os campos "aerea.OD.500", "ossea.OE.4000"… do formulário viram o objeto que o domínio valida. */
function limiaresDoFormulario(form: FormData) {
    const bruto: Record<string, Record<string, Record<string, string>>> = { aerea: { OD: {}, OE: {} }, ossea: { OD: {}, OE: {} } };
    for (const via of ["aerea", "ossea"] as const) {
        for (const o of ORELHAS) {
            for (const f of via === "aerea" ? FREQUENCIAS_AEREA : FREQUENCIAS_OSSEA) {
                const v = campo(form, `${via}.${o}.${f}`);
                if (v !== undefined) bruto[via][o][String(f)] = v;
            }
        }
    }
    return bruto;
}

/**
 * Recalcula, para todos os audiogramas do trabalhador, o que depende da ordem
 * cronológica: inicial ou sequencial, e a leitura que o exame 0281 carrega
 * para o S-2220. Roda depois de salvar ou apagar, porque lançar um exame
 * antigo muda a referência dos seguintes (item 5.5).
 *
 * O resultado do eSocial é PROPOSTA do sistema. O {indResult} é sigilo médico:
 * `autorizaEnvioResultado` não é tocado aqui.
 */
async function sincronizar(tx: Prisma.TransactionClient, trabalhadorId: string, pcmsoId: string | null) {
    const todos = await tx.sstAudiometria.findMany({
        where: { trabalhadorId },
        select: { id: true, dataExame: true, limiares: true, natureza: true, exameRealizadoId: true },
    });
    const validos = todos.flatMap((a) => {
        const limiares = lerLimiares(a.limiares);
        return limiares ? [{ ...a, limiares }] : [];
    });
    const porId = new Map(validos.map((a) => [a.id, a]));
    const leituras = analisarHistorico(validos.map<ExameParaReferencia>((a) => ({ id: a.id, dataExame: a.dataExame, limiares: a.limiares })));

    for (const l of leituras) {
        const a = porId.get(l.id)!;
        await tx.sstAudiometria.update({ where: { id: a.id }, data: { ordem: l.ordem } });
        const dados = {
            ordemExame: l.ordem,
            interpretacao: l.interpretacao.interpretacao,
            resultadoEsocial: l.interpretacao.resultadoEsocial,
            dataRealizacao: a.dataExame,
            natureza: a.natureza,
            ...(pcmsoId ? { pcmsoId } : {}),
        };
        if (a.exameRealizadoId) {
            await tx.sstExameRealizado.update({ where: { id: a.exameRealizadoId }, data: dados });
        } else {
            const exame = await tx.sstExameRealizado.create({
                data: {
                    ...dados,
                    trabalhadorId,
                    especie: "COMPLEMENTAR",
                    exame: "Audiometria tonal ocupacional",
                    codigoProcedimento: PROCEDIMENTO_AUDIOMETRIA,
                },
                select: { id: true },
            });
            await tx.sstAudiometria.update({ where: { id: a.id }, data: { exameRealizadoId: exame.id } });
        }
    }
}

/** O PCMSO vigente do estabelecimento do trabalhador: é nele que o relatório anual conta o exame. */
async function pcmsoDoTrabalhador(trabalhadorId: string): Promise<string | null> {
    const t = await prisma.sstTrabalhador.findUnique({ where: { id: trabalhadorId }, select: { empresaId: true, ghe: { select: { pgrId: true } } } });
    if (!t?.ghe?.pgrId) return null;
    const p = await prisma.sstPcmso.findFirst({
        where: { empresaId: t.empresaId, pgrId: t.ghe.pgrId, status: { not: "ARQUIVADO" } },
        orderBy: [{ anoReferencia: "desc" }, { numeroSequencial: "desc" }],
        select: { id: true },
    });
    return p?.id ?? null;
}

export async function salvarAudiometria(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "lançar audiometria");
    const id = campo(form, "id");
    try {
        const erros: string[] = [];

        const trabalhadorId = campo(form, "trabalhadorId");
        if (!trabalhadorId) return { ok: false, erros: ["Trabalhador não informado."] };
        const trabalhador = await prisma.sstTrabalhador.findUnique({
            where: { id: trabalhadorId },
            select: { id: true, empresaId: true, dataAdmissao: true },
        });
        if (!trabalhador) return { ok: false, erros: ["Trabalhador não encontrado."] };

        const dataExame = dia(campo(form, "dataExame"));
        if (!dataExame) erros.push("Informe a data em que o exame foi feito.");
        else if (dataExame > new Date()) erros.push("A data do exame está no futuro. Lance o exame depois de feito.");

        const natureza = campo(form, "natureza") as TipoExameSst | undefined;
        if (!natureza || !TIPOS_EXAME.includes(natureza)) erros.push("Escolha a natureza do exame (admissional, periódico…).");
        if (dataExame && natureza && natureza !== "ADMISSIONAL" && trabalhador.dataAdmissao && dataExame < trabalhador.dataAdmissao) {
            erros.push("A data do exame é anterior à admissão do trabalhador.");
        }

        let repousoHoras: number | null = null;
        const repouso = campo(form, "repousoHoras");
        if (repouso !== undefined) {
            const n = Number(repouso.replace(",", "."));
            if (!Number.isInteger(n) || n < 0 || n > 240) erros.push("Repouso auditivo: informe as horas, em número inteiro.");
            else repousoHoras = n;
        }

        const afericao = dia(campo(form, "afericaoAcusticaEm"));
        if (campo(form, "afericaoAcusticaEm") && !afericao) erros.push("Data da aferição acústica inválida.");
        if (afericao && dataExame && afericao > dataExame) erros.push("A aferição acústica é posterior ao exame.");

        const v = validarLimiares(limiaresDoFormulario(form));
        if (!v.ok) erros.push(...v.erros);

        const pcaId = campo(form, "pcaId") ?? null;
        if (pcaId) {
            const p = await prisma.sstPca.findUnique({ where: { id: pcaId }, select: { empresaId: true } });
            if (!p || p.empresaId !== trabalhador.empresaId) erros.push("O PCA escolhido não é do cliente deste trabalhador.");
        }

        if (id) {
            const atual = await prisma.sstAudiometria.findUnique({ where: { id }, select: { trabalhadorId: true } });
            if (!atual || atual.trabalhadorId !== trabalhadorId) erros.push("Audiograma não encontrado para este trabalhador.");
        }

        if (erros.length || !v.ok || !dataExame || !natureza) return { ok: false, erros };

        const dados = {
            trabalhadorId,
            pcaId,
            dataExame,
            natureza,
            repousoHoras,
            cabinaConforme: tri(form, "cabinaConforme"),
            audiometroFabricante: campo(form, "audiometroFabricante") ?? null,
            audiometroModelo: campo(form, "audiometroModelo") ?? null,
            afericaoAcusticaEm: afericao,
            profissionalNome: campo(form, "profissionalNome") ?? null,
            profissionalRegistro: campo(form, "profissionalRegistro") ?? null,
            limiares: v.limiares as unknown as Prisma.InputJsonValue,
            justificativaSemViaOssea: campo(form, "justificativaSemViaOssea") ?? null,
            conclusaoMedica: campo(form, "conclusaoMedica") ?? null,
            observacoes: campo(form, "observacoes") ?? null,
        };

        const pcmsoId = await pcmsoDoTrabalhador(trabalhadorId);
        await prisma.$transaction(async (tx) => {
            if (id) await tx.sstAudiometria.update({ where: { id }, data: dados });
            // a ordem é provisória: sincronizar() a calcula pelo histórico inteiro
            else await tx.sstAudiometria.create({ data: { ...dados, ordem: "INICIAL" } });
            await sincronizar(tx, trabalhadorId, pcmsoId);
        });

        revalidar(pcaId ?? undefined, trabalhadorId);
        return { ok: true, mensagem: id ? "Audiograma atualizado." : "Audiograma lançado." };
    } catch (e) {
        return falha(e);
    }
}

export async function excluirAudiometria(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar audiograma");
    try {
        const a = await prisma.sstAudiometria.findUnique({ where: { id }, select: { trabalhadorId: true, pcaId: true, exameRealizadoId: true } });
        if (!a) return { ok: false, erros: ["Audiograma não encontrado."] };
        const pcmsoId = await pcmsoDoTrabalhador(a.trabalhadorId);
        await prisma.$transaction(async (tx) => {
            await tx.sstAudiometria.delete({ where: { id } });
            // o exame 0281 nasceu deste audiograma; sem ele, só sobraria um registro vazio
            if (a.exameRealizadoId) await tx.sstExameRealizado.delete({ where: { id: a.exameRealizadoId } });
            await sincronizar(tx, a.trabalhadorId, pcmsoId);
        });
        revalidar(a.pcaId ?? undefined, a.trabalhadorId);
        return { ok: true, mensagem: "Audiograma apagado." };
    } catch (e) {
        return falha(e);
    }
}
