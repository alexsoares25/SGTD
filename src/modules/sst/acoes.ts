"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError, z } from "zod";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";
import { EXPOSICOES, formatarCodigo, HIERARQUIA, proximoStatusAcao, STATUS_ACAO, STATUS_PGR, TIPOS_RISCO, vigenciaPadrao } from "./dominio";

/**
 * Ações do PGR. Elaborar e manter é do time técnico; apagar um programa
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
    console.error("[sst] ação falhou:", e instanceof Error ? e.message : e);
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
    revalidatePath("/admin/sst");
    if (id) revalidatePath(`/admin/sst/${id}`);
};

// ─── Programa ───────────────────────────────────────────────────────────────

const esquemaPgr = z.object({
    empresaId: z.string({ error: "Escolha o cliente." }).min(1, "Escolha o cliente."),
    estabelecimento: z.string({ error: "Informe o estabelecimento." }).min(2, "Informe o estabelecimento.").max(200),
    status: z.enum(STATUS_PGR as [string, ...string[]], { error: "Situação inválida." }),
    grauRisco: z.number().int().min(1, "Grau de risco vai de 1 a 4.").max(4, "Grau de risco vai de 1 a 4.").nullable(),
});

export async function salvarPgr(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar PGR");
    const id = campo(form, "id");
    let destino: string;
    try {
        const base = esquemaPgr.parse({
            empresaId: campo(form, "empresaId"),
            estabelecimento: campo(form, "estabelecimento"),
            status: campo(form, "status") ?? "RASCUNHO",
            grauRisco: inteiro(campo(form, "grauRisco")),
        });
        const endereco = {
            logradouro: campo(form, "logradouro"),
            numero: campo(form, "numero"),
            bairro: campo(form, "bairro"),
            cidade: campo(form, "cidade"),
            uf: campo(form, "uf")?.toUpperCase(),
            cep: campo(form, "cep"),
        };
        const elaboracao = dia(campo(form, "dataElaboracao"));
        const dados = {
            empresaId: base.empresaId,
            estabelecimento: base.estabelecimento,
            status: base.status as Prisma.SstPgrCreateInput["status"],
            grauRisco: base.grauRisco,
            endereco: Object.values(endereco).some(Boolean) ? endereco : Prisma.DbNull,
            cnae: campo(form, "cnae") ?? null,
            numeroTrabalhadores: inteiro(campo(form, "numeroTrabalhadores")),
            responsavelId: campo(form, "responsavelId") ?? null,
            dataElaboracao: elaboracao,
            // sem vigência informada: 2 anos da elaboração (NR-01)
            vigenciaAte: dia(campo(form, "vigenciaAte")) ?? (elaboracao ? vigenciaPadrao(elaboracao) : null),
            metodologia: campo(form, "metodologia") ?? null,
            observacoes: campo(form, "observacoes") ?? null,
        };

        if (id) {
            await prisma.sstPgr.update({ where: { id }, data: dados });
            destino = id;
        } else {
            const ano = new Date().getFullYear();
            // dois cadastros ao mesmo tempo podem pegar o mesmo número: a chave
            // única (ano, sequencial) recusa o segundo, que tenta de novo
            let criado: { id: string } | null = null;
            for (let tentativa = 0; tentativa < 3 && !criado; tentativa++) {
                try {
                    criado = await prisma.$transaction(async (tx) => {
                        const ultimo = await tx.sstPgr.aggregate({ where: { anoReferencia: ano }, _max: { numeroSequencial: true } });
                        const sequencial = (ultimo._max.numeroSequencial ?? 0) + 1;
                        return tx.sstPgr.create({
                            data: { ...dados, codigo: formatarCodigo(ano, sequencial), anoReferencia: ano, numeroSequencial: sequencial },
                            select: { id: true },
                        });
                    });
                } catch (e) {
                    if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
                }
            }
            if (!criado) throw new Error("não conseguiu numerar o PGR");
            destino = criado.id;
        }
    } catch (e) {
        return falha(e);
    }
    revalidar(destino);
    redirect(`/admin/sst/${destino}`);
}

/** Nova revisão: revisão + 1, elaboração hoje e vigência de mais 2 anos. */
export async function registrarRevisao(pgrId: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "revisar PGR");
    try {
        const hoje = new Date();
        const p = await prisma.sstPgr.update({
            where: { id: pgrId },
            data: { revisao: { increment: 1 }, dataElaboracao: hoje, vigenciaAte: vigenciaPadrao(hoje), status: "VIGENTE" },
        });
        revalidar(pgrId);
        // o número sozinho não conta o que mudou: o histórico do documento
        // (NR-01, item 1.5.7.3.2) é preenchido logo em seguida, na tela
        return { ok: true, mensagem: `Revisão ${String(p.revisao).padStart(2, "0")} registrada. Descreva o que mudou no histórico de revisões.` };
    } catch (e) {
        return falha(e);
    }
}

export async function excluirPgr(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar PGR");
    try {
        await prisma.sstPgr.delete({ where: { id } });
    } catch (e) {
        return falha(e);
    }
    revalidar();
    redirect("/admin/sst");
}

// ─── Grupos homogêneos (setor / cargo) ──────────────────────────────────────

export async function salvarGhe(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "cadastrar setor e cargo");
    const pgrId = campo(form, "pgrId");
    const id = campo(form, "id");
    const setor = campo(form, "setor");
    const cargo = campo(form, "cargo");
    if (!pgrId || !setor || !cargo) return { ok: false, erros: ["Informe o setor e o cargo/função."] };
    try {
        const dados = {
            setor,
            cargo,
            descricaoAtividades: campo(form, "descricaoAtividades") ?? null,
            numeroTrabalhadores: inteiro(campo(form, "numeroTrabalhadores")),
        };
        if (id) {
            await prisma.sstGhe.update({ where: { id }, data: dados });
        } else {
            const ultimo = await prisma.sstGhe.aggregate({ where: { pgrId }, _max: { ordem: true } });
            await prisma.sstGhe.create({ data: { ...dados, pgrId, ordem: (ultimo._max.ordem ?? 0) + 1 } });
        }
        revalidar(pgrId);
        return { ok: true, mensagem: id ? "Grupo atualizado." : "Grupo acrescentado." };
    } catch (e) {
        return falha(e);
    }
}

export async function removerGhe(gheId: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "remover setor e cargo");
    try {
        const g = await prisma.sstGhe.delete({ where: { id: gheId } });
        revalidar(g.pgrId);
        return { ok: true };
    } catch (e) {
        return falha(e);
    }
}

// ─── Inventário de riscos ───────────────────────────────────────────────────

const esquemaRisco = z.object({
    tipo: z.enum(TIPOS_RISCO as [string, ...string[]], { error: "Escolha o tipo do risco." }),
    perigo: z.string({ error: "Descreva o perigo ou agente." }).min(2, "Descreva o perigo ou agente.").max(300),
    exposicao: z.enum(EXPOSICOES as [string, ...string[]], { error: "Escolha a exposição." }),
    probabilidade: z.number({ error: "Escolha a probabilidade." }).int().min(1).max(5),
    severidade: z.number({ error: "Escolha a severidade." }).int().min(1).max(5),
});

export async function salvarRisco(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar risco");
    const gheId = campo(form, "gheId");
    const id = campo(form, "id");
    if (!gheId) return { ok: false, erros: ["Grupo não informado."] };
    try {
        const base = esquemaRisco.parse({
            tipo: campo(form, "tipo"),
            perigo: campo(form, "perigo"),
            exposicao: campo(form, "exposicao") ?? "HABITUAL_INTERMITENTE",
            probabilidade: inteiro(campo(form, "probabilidade")) ?? undefined,
            severidade: inteiro(campo(form, "severidade")) ?? undefined,
        });
        const dados = {
            tipo: base.tipo as Prisma.SstRiscoCreateInput["tipo"],
            perigo: base.perigo,
            exposicao: base.exposicao as Prisma.SstRiscoCreateInput["exposicao"],
            probabilidade: base.probabilidade,
            severidade: base.severidade,
            fonteGeradora: campo(form, "fonteGeradora") ?? null,
            possiveisDanos: campo(form, "possiveisDanos") ?? null,
            avaliacaoQuantitativa: campo(form, "avaliacaoQuantitativa") ?? null,
            medidasExistentes: campo(form, "medidasExistentes") ?? null,
            episIndicados: campo(form, "episIndicados") ?? null,
        };
        const r = id
            ? await prisma.sstRisco.update({ where: { id }, data: dados, select: { ghe: { select: { pgrId: true } } } })
            : await prisma.sstRisco.create({ data: { ...dados, gheId }, select: { ghe: { select: { pgrId: true } } } });
        revalidar(r.ghe.pgrId);
        return { ok: true, mensagem: id ? "Risco atualizado." : "Risco registrado." };
    } catch (e) {
        return falha(e);
    }
}

export async function removerRisco(riscoId: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "remover risco");
    try {
        const r = await prisma.sstRisco.delete({ where: { id: riscoId }, select: { ghe: { select: { pgrId: true } } } });
        revalidar(r.ghe.pgrId);
        return { ok: true };
    } catch (e) {
        return falha(e);
    }
}

// ─── Plano de ação ──────────────────────────────────────────────────────────

export async function salvarAcao(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar ação do PGR");
    const pgrId = campo(form, "pgrId");
    const descricao = campo(form, "descricao");
    const hierarquia = campo(form, "hierarquia");
    const status = campo(form, "status") ?? "PENDENTE";
    if (!pgrId || !descricao) return { ok: false, erros: ["Descreva a ação."] };
    if (!hierarquia || !(HIERARQUIA as string[]).includes(hierarquia)) return { ok: false, erros: ["Escolha o tipo de controle."] };
    if (!(STATUS_ACAO as string[]).includes(status)) return { ok: false, erros: ["Situação inválida."] };
    try {
        const riscoId = campo(form, "riscoId") ?? null;
        // o risco tem de ser deste programa
        if (riscoId) {
            const r = await prisma.sstRisco.findFirst({ where: { id: riscoId, ghe: { pgrId } }, select: { id: true } });
            if (!r) return { ok: false, erros: ["O risco escolhido não é deste PGR."] };
        }
        await prisma.sstAcao.create({
            data: {
                pgrId,
                riscoId,
                descricao,
                hierarquia: hierarquia as Prisma.SstAcaoCreateInput["hierarquia"],
                status: status as Prisma.SstAcaoCreateInput["status"],
                responsavel: campo(form, "responsavel") ?? null,
                prazo: dia(campo(form, "prazo")),
                concluidaEm: status === "CONCLUIDA" ? new Date() : null,
            },
        });
        revalidar(pgrId);
        return { ok: true, mensagem: "Ação registrada." };
    } catch (e) {
        return falha(e);
    }
}

export async function alternarAcao(acaoId: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "atualizar ação do PGR");
    try {
        const a = await prisma.sstAcao.findUniqueOrThrow({ where: { id: acaoId } });
        const status = proximoStatusAcao(a.status);
        await prisma.sstAcao.update({ where: { id: acaoId }, data: { status, concluidaEm: status === "CONCLUIDA" ? new Date() : null } });
        revalidar(a.pgrId);
        return { ok: true };
    } catch (e) {
        return falha(e);
    }
}

export async function removerAcao(acaoId: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "remover ação do PGR");
    try {
        const a = await prisma.sstAcao.delete({ where: { id: acaoId } });
        revalidar(a.pgrId);
        return { ok: true };
    } catch (e) {
        return falha(e);
    }
}
