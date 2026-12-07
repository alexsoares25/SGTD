"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError, z } from "zod";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";
import { STATUS_PGR } from "../dominio";
import { conclusaoAutomatica, enquadramentoDaFuncao, formatarCodigo, HABILITACOES } from "./dominio";

/**
 * Ações do LTCAT. Elaborar e manter é do time técnico; apagar o laudo é só
 * do administrador — ele é prova do período trabalhado perante o INSS.
 */

export interface EstadoDaAcao {
    ok: boolean;
    mensagem?: string;
    erros?: string[];
}

function falha(e: unknown): EstadoDaAcao {
    if (e instanceof ZodError) return { ok: false, erros: e.issues.map((i) => i.message) };
    if (e instanceof SemPermissaoError) return { ok: false, erros: [e.message] };
    console.error("[sst/ltcat] ação falhou:", e instanceof Error ? e.message : e);
    return { ok: false, erros: ["Não foi possível salvar. Tente de novo."] };
}

const campo = (f: FormData, nome: string) => {
    const v = f.get(nome);
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
/** "2026-10-20" do campo de data = meio-dia em Brasília (meia-noite UTC cairia no dia anterior). */
const dia = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00-03:00`) : null);

const revalidar = (id?: string) => {
    revalidatePath("/admin/sst/ltcat");
    if (id) {
        revalidatePath(`/admin/sst/ltcat/${id}`);
        revalidatePath(`/admin/sst/ltcat/${id}/documento`);
    }
};

const esquema = z.object({
    empresaId: z.string({ error: "Escolha o cliente." }).min(1, "Escolha o cliente."),
    estabelecimento: z.string({ error: "Informe o estabelecimento." }).min(2, "Informe o estabelecimento.").max(200),
    status: z.enum(STATUS_PGR as [string, ...string[]], { error: "Situação inválida." }),
    habilitacao: z.enum(HABILITACOES as [string, ...string[]], { error: "Habilitação inválida." }).nullable(),
});

export async function salvarLtcat(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar LTCAT");
    const id = campo(form, "id");
    let destino: string;
    try {
        const base = esquema.parse({
            empresaId: campo(form, "empresaId"),
            estabelecimento: campo(form, "estabelecimento"),
            status: campo(form, "status") ?? "RASCUNHO",
            habilitacao: campo(form, "habilitacao") ?? null,
        });

        const pgrId = campo(form, "pgrId") ?? null;
        // o PGR tem de ser do mesmo cliente: é dele que sai o inventário
        if (pgrId) {
            const p = await prisma.sstPgr.findFirst({ where: { id: pgrId, empresaId: base.empresaId }, select: { id: true } });
            if (!p) return { ok: false, erros: ["O PGR escolhido não é deste cliente."] };
        }

        const inicio = dia(campo(form, "levantamentoInicio"));
        const fim = dia(campo(form, "levantamentoFim"));
        if (inicio && fim && fim < inicio) return { ok: false, erros: ["O fim do levantamento é anterior ao início."] };

        const dados = {
            empresaId: base.empresaId,
            pgrId,
            estabelecimento: base.estabelecimento,
            status: base.status as Prisma.SstLtcatCreateInput["status"],
            responsavelId: campo(form, "responsavelId") ?? null,
            habilitacao: base.habilitacao as Prisma.SstLtcatCreateInput["habilitacao"],
            registroConselho: campo(form, "registroConselho") ?? null,
            numeroArt: campo(form, "numeroArt") ?? null,
            levantamentoInicio: inicio,
            levantamentoFim: fim,
            dataEmissao: dia(campo(form, "dataEmissao")),
            reavaliarAte: dia(campo(form, "reavaliarAte")),
            objetivo: campo(form, "objetivo") ?? null,
            metodologia: campo(form, "metodologia") ?? null,
            equipamentos: campo(form, "equipamentos") ?? null,
            conclusao: campo(form, "conclusao") ?? null,
            observacoes: campo(form, "observacoes") ?? null,
        };

        if (id) {
            await prisma.sstLtcat.update({ where: { id }, data: dados });
            destino = id;
        } else {
            const ano = new Date().getFullYear();
            // dois cadastros ao mesmo tempo podem pegar o mesmo número: a
            // chave única (ano, sequencial) recusa o segundo, que tenta de novo
            let criado: { id: string } | null = null;
            for (let tentativa = 0; tentativa < 3 && !criado; tentativa++) {
                try {
                    criado = await prisma.$transaction(async (tx) => {
                        const ultimo = await tx.sstLtcat.aggregate({ where: { anoReferencia: ano }, _max: { numeroSequencial: true } });
                        const sequencial = (ultimo._max.numeroSequencial ?? 0) + 1;
                        return tx.sstLtcat.create({
                            data: { ...dados, codigo: formatarCodigo(ano, sequencial), anoReferencia: ano, numeroSequencial: sequencial },
                            select: { id: true },
                        });
                    });
                } catch (e) {
                    if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
                }
            }
            if (!criado) throw new Error("não conseguiu numerar o LTCAT");
            destino = criado.id;
        }
    } catch (e) {
        return falha(e);
    }
    revalidar(destino);
    redirect(`/admin/sst/ltcat/${destino}`);
}

/** Nova revisão do laudo: revisão + 1 e emissão hoje. */
export async function registrarRevisao(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "revisar LTCAT");
    try {
        const l = await prisma.sstLtcat.update({
            where: { id },
            data: { revisao: { increment: 1 }, dataEmissao: new Date(), status: "VIGENTE" },
        });
        revalidar(id);
        return {
            ok: true,
            mensagem: `Revisão ${String(l.revisao).padStart(2, "0")} registrada. Confira o período do levantamento: o laudo vale para o período que ele mediu.`,
        };
    } catch (e) {
        return falha(e);
    }
}

/**
 * Grava, como conclusão do laudo, a que o sistema propõe a partir do
 * inventário. É um ponto de partida para o profissional editar — por isso
 * grava no campo e não imprime direto no documento.
 */
export async function trazerConclusaoProposta(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar LTCAT");
    try {
        const l = await prisma.sstLtcat.findUnique({
            where: { id },
            select: {
                conclusao: true,
                pgr: {
                    select: {
                        ghes: {
                            orderBy: { ordem: "asc" },
                            select: {
                                setor: true,
                                cargo: true,
                                riscos: {
                                    orderBy: { createdAt: "asc" },
                                    select: {
                                        perigo: true,
                                        codigoAgenteNocivo: true,
                                        descricaoAgenteNocivo: true,
                                        foraDoAnexoIv: true,
                                        exposicao: true,
                                        tipoAvaliacaoAgente: true,
                                        intensidade: true,
                                        limiteTolerancia: true,
                                        epiEficaz: true,
                                        epcEficaz: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
        if (!l) return { ok: false, erros: ["Laudo não encontrado."] };
        if (!l.pgr) return { ok: false, erros: ["Sem PGR ligado não há inventário para concluir. Ligue um PGR na edição."] };
        if (l.conclusao?.trim()) return { ok: false, erros: ["Este laudo já tem conclusão escrita. Apague-a antes, para não sobrescrever o texto do profissional."] };

        const funcoes = l.pgr.ghes.map((g) => ({
            setor: g.setor,
            cargo: g.cargo,
            enquadramento: enquadramentoDaFuncao(
                g.riscos.map((r) => ({
                    ...r,
                    intensidade: r.intensidade === null ? null : Number(r.intensidade),
                    limiteTolerancia: r.limiteTolerancia === null ? null : Number(r.limiteTolerancia),
                })),
            ),
        }));
        await prisma.sstLtcat.update({ where: { id }, data: { conclusao: conclusaoAutomatica(funcoes) } });
        revalidar(id);
        return { ok: true, mensagem: "Conclusão proposta gravada. Revise o texto antes de emitir." };
    } catch (e) {
        return falha(e);
    }
}

export async function excluirLtcat(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar LTCAT");
    try {
        await prisma.sstLtcat.delete({ where: { id } });
    } catch (e) {
        return falha(e);
    }
    revalidar();
    redirect("/admin/sst/ltcat");
}
