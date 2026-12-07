"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError, z } from "zod";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";
import { STATUS_PGR } from "../dominio";
import {
    ANEXOS_NR15,
    ANEXOS_NR16,
    concluirFuncao,
    conclusaoAutomatica,
    enquadrarItem,
    formatarCodigo,
    grauDaAtividade,
    grauSugerido,
    HABILITACOES,
    sugerirAnexoNr15,
    sugerirAnexoNr16,
} from "./dominio";

/**
 * Ações do LIP. Elaborar e periciar é do time técnico; apagar é só do
 * administrador — o laudo prova (ou afasta) adicional de salário, e sumir
 * com ele é apagar prova.
 */

export interface EstadoDaAcao {
    ok: boolean;
    mensagem?: string;
    erros?: string[];
}

function falha(e: unknown): EstadoDaAcao {
    if (e instanceof ZodError) return { ok: false, erros: e.issues.map((i) => i.message) };
    if (e instanceof SemPermissaoError) return { ok: false, erros: [e.message] };
    console.error("[sst/lip] ação falhou:", e instanceof Error ? e.message : e);
    return { ok: false, erros: ["Não foi possível salvar. Tente de novo."] };
}

const campo = (f: FormData, nome: string) => {
    const v = f.get(nome);
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
const marcado = (f: FormData, nome: string) => f.get(nome) === "on" || f.get(nome) === "true";
/** "2026-10-20" do campo de data = meio-dia em Brasília (meia-noite UTC cairia no dia anterior). */
const dia = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00-03:00`) : null);

const revalidar = (id?: string) => {
    revalidatePath("/admin/sst/lip");
    if (id) {
        revalidatePath(`/admin/sst/lip/${id}`);
        revalidatePath(`/admin/sst/lip/${id}/documento`);
    }
};

const esquema = z.object({
    empresaId: z.string({ error: "Escolha o cliente." }).min(1, "Escolha o cliente."),
    estabelecimento: z.string({ error: "Informe o estabelecimento." }).min(2, "Informe o estabelecimento.").max(200),
    status: z.enum(STATUS_PGR as [string, ...string[]], { error: "Situação inválida." }),
    habilitacao: z.enum(HABILITACOES as [string, ...string[]], { error: "Habilitação inválida." }).nullable(),
});

export async function salvarLip(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar LIP");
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
        if (pgrId) {
            const p = await prisma.sstPgr.findFirst({ where: { id: pgrId, empresaId: base.empresaId }, select: { id: true } });
            if (!p) return { ok: false, erros: ["O PGR escolhido não é deste cliente."] };
        }

        const inicio = dia(campo(form, "levantamentoInicio"));
        const fim = dia(campo(form, "levantamentoFim"));
        if (inicio && fim && fim < inicio) return { ok: false, erros: ["O fim do levantamento é anterior ao início."] };

        const apuraInsalubridade = marcado(form, "apuraInsalubridade");
        const apuraPericulosidade = marcado(form, "apuraPericulosidade");
        if (!apuraInsalubridade && !apuraPericulosidade) {
            return { ok: false, erros: ["O laudo tem de apurar insalubridade, periculosidade ou as duas."] };
        }

        const dados = {
            empresaId: base.empresaId,
            pgrId,
            estabelecimento: base.estabelecimento,
            status: base.status as Prisma.SstLipCreateInput["status"],
            apuraInsalubridade,
            apuraPericulosidade,
            responsavelId: campo(form, "responsavelId") ?? null,
            habilitacao: base.habilitacao as Prisma.SstLipCreateInput["habilitacao"],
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
            await prisma.sstLip.update({ where: { id }, data: dados });
            destino = id;
        } else {
            const ano = new Date().getFullYear();
            // dois cadastros ao mesmo tempo podem pegar o mesmo número: a
            // chave única (ano, sequencial) recusa o segundo, que tenta de novo
            let criado: { id: string } | null = null;
            for (let tentativa = 0; tentativa < 3 && !criado; tentativa++) {
                try {
                    criado = await prisma.$transaction(async (tx) => {
                        const ultimo = await tx.sstLip.aggregate({ where: { anoReferencia: ano }, _max: { numeroSequencial: true } });
                        const sequencial = (ultimo._max.numeroSequencial ?? 0) + 1;
                        return tx.sstLip.create({
                            data: { ...dados, codigo: formatarCodigo(ano, sequencial), anoReferencia: ano, numeroSequencial: sequencial },
                            select: { id: true },
                        });
                    });
                } catch (e) {
                    if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
                }
            }
            if (!criado) throw new Error("não conseguiu numerar o LIP");
            destino = criado.id;
        }
    } catch (e) {
        return falha(e);
    }
    revalidar(destino);
    redirect(`/admin/sst/lip/${destino}`);
}

/**
 * Traz para perícia os riscos do inventário que ainda não estão no laudo,
 * já com a proposta de anexo e de grau que a norma permite deduzir.
 *
 * Idempotente: roda de novo depois de o PGR ganhar riscos novos e só
 * acrescenta o que falta. Nunca mexe no que o profissional já ajustou.
 */
export async function trazerRiscosDoInventario(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar LIP");
    try {
        const l = await prisma.sstLip.findUnique({
            where: { id },
            select: {
                apuraInsalubridade: true,
                apuraPericulosidade: true,
                itens: { select: { riscoId: true } },
                pgr: {
                    select: {
                        ghes: {
                            orderBy: { ordem: "asc" },
                            select: {
                                riscos: {
                                    orderBy: { createdAt: "asc" },
                                    select: {
                                        id: true,
                                        tipo: true,
                                        perigo: true,
                                        fonteGeradora: true,
                                        exposicao: true,
                                        tipoAvaliacaoAgente: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
        if (!l) return { ok: false, erros: ["Laudo não encontrado."] };
        if (!l.pgr) return { ok: false, erros: ["Sem PGR ligado não há inventário para periciar. Ligue um PGR na edição."] };

        const jaTem = new Set(l.itens.map((i) => i.riscoId));
        const riscos = l.pgr.ghes.flatMap((g) => g.riscos).filter((r) => !jaTem.has(r.id));
        if (!riscos.length) return { ok: true, mensagem: "O laudo já tem todos os riscos do inventário." };

        await prisma.sstLipItem.createMany({
            data: riscos.map((r) => {
                const anexo15 = l.apuraInsalubridade ? (sugerirAnexoNr15(r) ?? null) : null;
                const anexo16 = l.apuraPericulosidade ? (sugerirAnexoNr16(r) ?? null) : null;
                return {
                    lipId: id,
                    riscoId: r.id,
                    anexoNr15: anexo15,
                    // sem anexo na NR-15 o risco já nasce não insalubre: é o
                    // caso dos ergonômicos, de acidente e psicossociais, que o
                    // PGR gerencia e nenhum anexo alcança. Virar pendência aí
                    // seria cobrar do perito uma decisão que a norma já deu.
                    grau: anexo15 ? grauSugerido(anexo15) : "NAO_INSALUBRE",
                    anexoNr16: anexo16,
                    perigosa: anexo16 !== null,
                };
            }),
            skipDuplicates: true,
        });
        revalidar(id);
        return {
            ok: true,
            mensagem: `${riscos.length} risco(s) trazido(s) do inventário. O anexo e o grau sugeridos vêm da norma — confira um a um antes de emitir.`,
        };
    } catch (e) {
        return falha(e);
    }
}

const esquemaItem = z.object({
    anexoNr15: z
        .string()
        .nullable()
        .refine((v) => v === null || ANEXOS_NR15.some((a) => a.numero === v), "Anexo da NR-15 inválido."),
    anexoNr16: z
        .string()
        .nullable()
        .refine((v) => v === null || ANEXOS_NR16.some((a) => a.codigo === v), "Anexo da NR-16 inválido."),
    grau: z.enum(["NAO_APURADO", "NAO_INSALUBRE", "MINIMO", "MEDIO", "MAXIMO"], { error: "Grau inválido." }),
});

/** Ajuste do enquadramento de um agente neste laudo. */
export async function salvarItem(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar LIP");
    try {
        const itemId = campo(form, "itemId");
        if (!itemId) return { ok: false, erros: ["Item não informado."] };

        const atual = await prisma.sstLipItem.findUnique({ where: { id: itemId }, select: { lipId: true } });
        if (!atual) return { ok: false, erros: ["Item não encontrado."] };

        const base = esquemaItem.parse({
            anexoNr15: campo(form, "anexoNr15") ?? null,
            anexoNr16: campo(form, "anexoNr16") ?? null,
            grau: campo(form, "grau") ?? "NAO_APURADO",
        });

        const atividade = campo(form, "atividadeAnexo") ?? null;
        // a atividade do Anexo 13/14 manda no grau: é ela que a norma gradua
        const grauDela = grauDaAtividade(atividade);

        await prisma.sstLipItem.update({
            where: { id: itemId },
            data: {
                anexoNr15: base.anexoNr15,
                atividadeAnexo: atividade,
                grau: (grauDela ?? base.grau) as Prisma.SstLipItemUpdateInput["grau"],
                neutralizado: marcado(form, "neutralizado"),
                justificativaNeutra: campo(form, "justificativaNeutra") ?? null,
                anexoNr16: base.anexoNr16,
                perigosa: marcado(form, "perigosa") && base.anexoNr16 !== null,
                fundamentacao: campo(form, "fundamentacao") ?? null,
            },
        });
        revalidar(atual.lipId);
        return { ok: true, mensagem: "Enquadramento do agente atualizado." };
    } catch (e) {
        return falha(e);
    }
}

export async function removerItem(itemId: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar LIP");
    try {
        const item = await prisma.sstLipItem.delete({ where: { id: itemId }, select: { lipId: true } });
        revalidar(item.lipId);
        return { ok: true, mensagem: "Agente retirado da perícia." };
    } catch (e) {
        return falha(e);
    }
}

export async function registrarRevisao(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "revisar LIP");
    try {
        const l = await prisma.sstLip.update({
            where: { id },
            data: { revisao: { increment: 1 }, dataEmissao: new Date(), status: "VIGENTE" },
        });
        revalidar(id);
        return {
            ok: true,
            mensagem: `Revisão ${String(l.revisao).padStart(2, "0")} registrada. Confira o período do levantamento: o laudo vale para as condições que ele verificou.`,
        };
    } catch (e) {
        return falha(e);
    }
}

/**
 * Grava a conclusão que o sistema propõe a partir dos itens periciados. É
 * ponto de partida para o profissional editar, por isso grava no campo em
 * vez de imprimir direto.
 */
export async function trazerConclusaoProposta(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar LIP");
    try {
        const l = await prisma.sstLip.findUnique({
            where: { id },
            select: {
                conclusao: true,
                apuraInsalubridade: true,
                apuraPericulosidade: true,
                pgr: { select: { ghes: { orderBy: { ordem: "asc" }, select: { id: true, setor: true, cargo: true } } } },
                itens: {
                    include: {
                        risco: {
                            select: {
                                id: true,
                                gheId: true,
                                tipo: true,
                                perigo: true,
                                fonteGeradora: true,
                                exposicao: true,
                                tipoAvaliacaoAgente: true,
                                intensidade: true,
                                limiteTolerancia: true,
                                epiEficaz: true,
                                epcEficaz: true,
                                epiMedidaProtecao: true,
                                epiCondicoesFuncionamento: true,
                                epiUsoIninterrupto: true,
                                epiPrazoValidade: true,
                                epiPeriodicidadeTroca: true,
                                epiHigienizacao: true,
                            },
                        },
                    },
                },
            },
        });
        if (!l) return { ok: false, erros: ["Laudo não encontrado."] };
        if (!l.itens.length) return { ok: false, erros: ["Traga os riscos do inventário antes de concluir."] };
        if (l.conclusao?.trim()) {
            return { ok: false, erros: ["Este laudo já tem conclusão escrita. Apague-a antes, para não sobrescrever o texto do profissional."] };
        }

        const avaliados = l.itens.map((i) => ({
            gheId: i.risco.gheId,
            riscoId: i.riscoId,
            perigo: i.risco.perigo,
            enquadramento: enquadrarItem(
                {
                    ...i.risco,
                    intensidade: i.risco.intensidade === null ? null : Number(i.risco.intensidade),
                    limiteTolerancia: i.risco.limiteTolerancia === null ? null : Number(i.risco.limiteTolerancia),
                },
                i,
            ),
        }));

        const funcoes = (l.pgr?.ghes ?? []).map((g) => ({
            setor: g.setor,
            cargo: g.cargo,
            conclusao: concluirFuncao(avaliados.filter((a) => a.gheId === g.id)),
        }));

        await prisma.sstLip.update({
            where: { id },
            data: {
                conclusao: conclusaoAutomatica(funcoes, {
                    insalubridade: l.apuraInsalubridade,
                    periculosidade: l.apuraPericulosidade,
                }),
            },
        });
        revalidar(id);
        return { ok: true, mensagem: "Conclusão proposta gravada. Revise o texto antes de emitir." };
    } catch (e) {
        return falha(e);
    }
}

export async function excluirLip(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar LIP");
    try {
        await prisma.sstLip.delete({ where: { id } });
    } catch (e) {
        return falha(e);
    }
    revalidar();
    redirect("/admin/sst/lip");
}
