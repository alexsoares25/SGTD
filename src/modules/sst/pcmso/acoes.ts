"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError, z } from "zod";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";
import { STATUS_PGR } from "../dominio";
import { procedimentoExiste } from "../esocial/tabela27";
import { formatarCodigo, sugerirExames, TIPOS_EXAME, vigenciaPadrao } from "./dominio";

/**
 * Ações do PCMSO. Elaborar e manter é do time técnico; apagar o programa
 * inteiro é só do administrador.
 */

export interface EstadoDaAcao {
    ok: boolean;
    mensagem?: string;
    erros?: string[];
}

function falha(e: unknown): EstadoDaAcao {
    if (e instanceof ZodError) return { ok: false, erros: e.issues.map((i) => i.message) };
    if (e instanceof SemPermissaoError) return { ok: false, erros: [e.message] };
    console.error("[sst/pcmso] ação falhou:", e instanceof Error ? e.message : e);
    return { ok: false, erros: ["Não foi possível salvar. Tente de novo."] };
}

const campo = (f: FormData, nome: string) => {
    const v = f.get(nome);
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
/** "2026-10-20" do campo de data = meio-dia em Brasília (meia-noite UTC cairia no dia anterior). */
const dia = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00-03:00`) : null);
const inteiro = (v: string | undefined) => {
    const n = v ? Number.parseInt(v, 10) : NaN;
    return Number.isFinite(n) ? n : null;
};

const revalidar = (id?: string) => {
    revalidatePath("/admin/sst/pcmso");
    if (id) revalidatePath(`/admin/sst/pcmso/${id}`);
};

// ─── Programa ───────────────────────────────────────────────────────────────

const esquema = z.object({
    empresaId: z.string({ error: "Escolha o cliente." }).min(1, "Escolha o cliente."),
    estabelecimento: z.string({ error: "Informe o estabelecimento." }).min(2, "Informe o estabelecimento.").max(200),
    status: z.enum(STATUS_PGR as [string, ...string[]], { error: "Situação inválida." }),
});

export async function salvarPcmso(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar PCMSO");
    const id = campo(form, "id");
    let destino: string;
    try {
        const base = esquema.parse({
            empresaId: campo(form, "empresaId"),
            estabelecimento: campo(form, "estabelecimento"),
            status: campo(form, "status") ?? "RASCUNHO",
        });

        const pgrId = campo(form, "pgrId") ?? null;
        // o PGR tem de ser do mesmo cliente: é dele que sai o inventário
        if (pgrId) {
            const p = await prisma.sstPgr.findFirst({ where: { id: pgrId, empresaId: base.empresaId }, select: { id: true } });
            if (!p) return { ok: false, erros: ["O PGR escolhido não é deste cliente."] };
        }

        const elaboracao = dia(campo(form, "dataElaboracao"));
        const dados = {
            empresaId: base.empresaId,
            pgrId,
            estabelecimento: base.estabelecimento,
            status: base.status as Prisma.SstPcmsoCreateInput["status"],
            numeroTrabalhadores: inteiro(campo(form, "numeroTrabalhadores")),
            medicoCoordenador: campo(form, "medicoCoordenador") ?? null,
            crmCoordenador: campo(form, "crmCoordenador") ?? null,
            responsavelId: campo(form, "responsavelId") ?? null,
            dataElaboracao: elaboracao,
            // sem vigência informada: 1 ano da elaboração (NR-07)
            vigenciaAte: dia(campo(form, "vigenciaAte")) ?? (elaboracao ? vigenciaPadrao(elaboracao) : null),
            diretrizes: campo(form, "diretrizes") ?? null,
            criteriosConduta: campo(form, "criteriosConduta") ?? null,
            atividadesCriticas: campo(form, "atividadesCriticas") ?? null,
            observacoes: campo(form, "observacoes") ?? null,
        };

        if (id) {
            await prisma.sstPcmso.update({ where: { id }, data: dados });
            destino = id;
        } else {
            const ano = new Date().getFullYear();
            // dois cadastros ao mesmo tempo podem pegar o mesmo número: a chave
            // única (ano, sequencial) recusa o segundo, que tenta de novo
            let criado: { id: string } | null = null;
            for (let tentativa = 0; tentativa < 3 && !criado; tentativa++) {
                try {
                    criado = await prisma.$transaction(async (tx) => {
                        const ultimo = await tx.sstPcmso.aggregate({ where: { anoReferencia: ano }, _max: { numeroSequencial: true } });
                        const sequencial = (ultimo._max.numeroSequencial ?? 0) + 1;
                        return tx.sstPcmso.create({
                            data: { ...dados, codigo: formatarCodigo(ano, sequencial), anoReferencia: ano, numeroSequencial: sequencial },
                            select: { id: true },
                        });
                    });
                } catch (e) {
                    if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
                }
            }
            if (!criado) throw new Error("não conseguiu numerar o PCMSO");
            destino = criado.id;
        }
    } catch (e) {
        return falha(e);
    }
    revalidar(destino);
    redirect(`/admin/sst/pcmso/${destino}`);
}

/** Nova revisão: revisão + 1, elaboração hoje e vigência de mais 1 ano. */
export async function registrarRevisao(pcmsoId: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "revisar PCMSO");
    try {
        const hoje = new Date();
        const p = await prisma.sstPcmso.update({
            where: { id: pcmsoId },
            data: { revisao: { increment: 1 }, dataElaboracao: hoje, vigenciaAte: vigenciaPadrao(hoje), status: "VIGENTE" },
        });
        revalidar(pcmsoId);
        return { ok: true, mensagem: `Revisão ${String(p.revisao).padStart(2, "0")} registrada.` };
    } catch (e) {
        return falha(e);
    }
}

/** Marca a data do relatório analítico anual (NR-07, item 7.6.2). */
export async function marcarRelatorioAnual(pcmsoId: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar o relatório anual do PCMSO");
    try {
        await prisma.sstPcmso.update({ where: { id: pcmsoId }, data: { relatorioAnualEm: new Date() } });
        revalidar(pcmsoId);
        return { ok: true, mensagem: "Relatório anual registrado nesta data." };
    } catch (e) {
        return falha(e);
    }
}

export async function excluirPcmso(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar PCMSO");
    try {
        await prisma.sstPcmso.delete({ where: { id } });
    } catch (e) {
        return falha(e);
    }
    revalidar();
    redirect("/admin/sst/pcmso");
}

// ─── Exames previstos ───────────────────────────────────────────────────────

export async function salvarExame(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar exame do PCMSO");
    const pcmsoId = campo(form, "pcmsoId");
    const id = campo(form, "id");
    const exame = campo(form, "exame");
    if (!pcmsoId || !exame) return { ok: false, erros: ["Informe o exame."] };
    try {
        const naturezas = form.getAll("naturezas").filter((v): v is string => typeof v === "string" && (TIPOS_EXAME as string[]).includes(v));
        if (!naturezas.length) return { ok: false, erros: ["Marque ao menos uma natureza do exame."] };

        const pcmso = await prisma.sstPcmso.findUniqueOrThrow({ where: { id: pcmsoId }, select: { pgrId: true } });
        const gheId = campo(form, "gheId") ?? null;
        const riscoId = campo(form, "riscoId") ?? null;

        // grupo e risco têm de ser do PGR ligado a este PCMSO
        if (gheId) {
            const g = await prisma.sstGhe.findFirst({ where: { id: gheId, pgrId: pcmso.pgrId ?? "" }, select: { id: true } });
            if (!g) return { ok: false, erros: ["O grupo escolhido não é do PGR deste PCMSO."] };
        }
        if (riscoId) {
            const r = await prisma.sstRisco.findFirst({ where: { id: riscoId, ghe: { pgrId: pcmso.pgrId ?? "" } }, select: { id: true } });
            if (!r) return { ok: false, erros: ["O risco escolhido não é do PGR deste PCMSO."] };
        }

        const periodicidade = inteiro(campo(form, "periodicidadeMeses"));
        if (periodicidade !== null && (periodicidade < 1 || periodicidade > 120)) {
            return { ok: false, erros: ["A periodicidade vai de 1 a 120 meses."] };
        }

        // o código do eSocial é opcional no quadro, mas, se vier, é conferido
        // na Tabela 27 aqui e não só na geração do evento
        const codigoProcedimento = campo(form, "codigoProcedimento") ?? null;
        if (codigoProcedimento && !procedimentoExiste(codigoProcedimento)) {
            return { ok: false, erros: [`O código ${codigoProcedimento} não existe na Tabela 27 do eSocial.`] };
        }

        const dados = {
            exame,
            gheId,
            riscoId,
            naturezas: naturezas as Prisma.SstPcmsoExameCreateInput["naturezas"],
            periodicidadeMeses: periodicidade,
            periodicidadeTexto: campo(form, "periodicidadeTexto") ?? null,
            baseLegal: campo(form, "baseLegal") ?? null,
            codigoProcedimento,
            obrigatorio: campo(form, "obrigatorio") === "1",
            observacoes: campo(form, "observacoes") ?? null,
        };

        if (id) {
            await prisma.sstPcmsoExame.update({ where: { id }, data: dados });
        } else {
            const ultimo = await prisma.sstPcmsoExame.aggregate({ where: { pcmsoId }, _max: { ordem: true } });
            await prisma.sstPcmsoExame.create({ data: { ...dados, pcmsoId, ordem: (ultimo._max.ordem ?? 0) + 1 } });
        }
        revalidar(pcmsoId);
        return { ok: true, mensagem: id ? "Exame atualizado." : "Exame acrescentado." };
    } catch (e) {
        return falha(e);
    }
}

export async function removerExame(exameId: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "remover exame do PCMSO");
    try {
        const e = await prisma.sstPcmsoExame.delete({ where: { id: exameId } });
        revalidar(e.pcmsoId);
        return { ok: true };
    } catch (e) {
        return falha(e);
    }
}

/**
 * Gera os exames previstos a partir do inventário de riscos do PGR ligado.
 *
 * É o que a NR-07 pede: o PCMSO parte do inventário. Só acrescenta o que
 * falta — exame já cadastrado no mesmo grupo com o mesmo nome fica como
 * está, para não desfazer o que o médico ajustou à mão.
 */
export async function derivarExamesDoPgr(pcmsoId: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "gerar exames do PCMSO");
    try {
        const pcmso = await prisma.sstPcmso.findUniqueOrThrow({
            where: { id: pcmsoId },
            select: {
                pgrId: true,
                exames: { select: { exame: true, gheId: true } },
                pgr: {
                    select: {
                        ghes: {
                            orderBy: { ordem: "asc" },
                            // avaliacaoQuantitativa entra porque o Quadro 1 do
                            // Anexo III muda a periodicidade do RX conforme a
                            // organização tenha ou não medição do agente
                            select: {
                                id: true,
                                riscos: { select: { id: true, tipo: true, perigo: true, gheId: true, avaliacaoQuantitativa: true } },
                            },
                        },
                    },
                },
            },
        });

        if (!pcmso.pgrId || !pcmso.pgr) {
            return { ok: false, erros: ["Ligue este PCMSO a um PGR primeiro: os exames saem do inventário de riscos dele."] };
        }
        const gheIds = pcmso.pgr.ghes.map((g) => g.id);
        if (!gheIds.length) {
            return { ok: false, erros: ["O PGR ligado não tem grupo homogêneo cadastrado."] };
        }

        const riscos = pcmso.pgr.ghes.flatMap((g) => g.riscos);
        const sugeridos = sugerirExames(riscos, gheIds);

        const jaTem = new Set(pcmso.exames.map((e) => `${e.gheId ?? ""}::${e.exame.toLowerCase()}`));
        const novos = sugeridos.filter((s) => !jaTem.has(`${s.gheId}::${s.exame.toLowerCase()}`));

        if (!novos.length) {
            return { ok: true, mensagem: "Nada a acrescentar: os exames do inventário já estão no programa." };
        }

        const ultimo = await prisma.sstPcmsoExame.aggregate({ where: { pcmsoId }, _max: { ordem: true } });
        let ordem = ultimo._max.ordem ?? 0;

        await prisma.sstPcmsoExame.createMany({
            data: novos.map((s) => ({
                pcmsoId,
                gheId: s.gheId,
                riscoId: s.riscoId,
                ordem: ++ordem,
                exame: s.exame,
                naturezas: s.naturezas,
                periodicidadeMeses: s.periodicidadeMeses,
                periodicidadeTexto: s.periodicidadeTexto ?? null,
                baseLegal: s.baseLegal,
                codigoProcedimento: s.codigoProcedimento,
                observacoes: s.observacoes ?? null,
            })),
        });

        revalidar(pcmsoId);
        const n = novos.length;
        return { ok: true, mensagem: `${n} exame${n > 1 ? "s" : ""} acrescentado${n > 1 ? "s" : ""} a partir do inventário. Confira com o médico coordenador.` };
    } catch (e) {
        return falha(e);
    }
}
