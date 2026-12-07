"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { ZodError, z } from "zod";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";
import { MOTIVOS_REVISAO, TREINAMENTOS_DA_NORMA } from "./dominio";

/**
 * Ações das seções escritas do PGR: histórico de revisões, matriz de
 * treinamentos e preparação para emergências. Tudo do time técnico — não há
 * exclusão de programa aqui, então não entra o papel de administrador.
 */

export interface EstadoDaAcao {
    ok: boolean;
    mensagem?: string;
    erros?: string[];
}

function falha(e: unknown): EstadoDaAcao {
    if (e instanceof ZodError) return { ok: false, erros: e.issues.map((i) => i.message) };
    if (e instanceof SemPermissaoError) return { ok: false, erros: [e.message] };
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        return { ok: false, erros: ["Já existe uma linha do histórico com esse número de revisão."] };
    }
    console.error("[sst/documento] ação falhou:", e instanceof Error ? e.message : e);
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

const revalidar = (pgrId: string) => {
    revalidatePath("/admin/sst");
    revalidatePath(`/admin/sst/${pgrId}`);
    revalidatePath(`/admin/sst/${pgrId}/documento`);
};

// ─── Histórico de revisões ─────────────────────────────────────────────────

const esquemaRevisao = z.object({
    numero: z.number({ error: "Informe o número da revisão." }).int("Número da revisão inválido.").min(0, "A revisão não pode ser negativa.").max(999),
    data: z.date({ error: "Informe a data da revisão." }),
    descricao: z.string({ error: "Descreva o que mudou nesta revisão." }).min(5, "Descreva o que mudou nesta revisão.").max(2000),
    motivo: z.enum(MOTIVOS_REVISAO as [string, ...string[]], { error: "Escolha o motivo da revisão." }),
});

export async function salvarRevisaoDoHistorico(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar revisão do PGR");
    const pgrId = campo(form, "pgrId");
    const id = campo(form, "id");
    if (!pgrId) return { ok: false, erros: ["Programa não informado."] };
    try {
        const base = esquemaRevisao.parse({
            numero: inteiro(campo(form, "numero")) ?? undefined,
            data: dia(campo(form, "data")) ?? undefined,
            descricao: campo(form, "descricao"),
            motivo: campo(form, "motivo") ?? "PERIODICA",
        });
        const responsavelId = campo(form, "responsavelId") ?? null;
        const dados = {
            numero: base.numero,
            data: base.data,
            descricao: base.descricao,
            motivo: base.motivo as Prisma.SstPgrRevisaoCreateInput["motivo"],
            responsavelId,
            // nome digitado só serve quando não há usuário escolhido: evita
            // duas assinaturas diferentes na mesma linha do documento
            responsavelNome: responsavelId ? null : (campo(form, "responsavelNome") ?? null),
        };
        if (id) await prisma.sstPgrRevisao.update({ where: { id }, data: dados });
        else await prisma.sstPgrRevisao.create({ data: { ...dados, pgrId } });
        revalidar(pgrId);
        return { ok: true, mensagem: id ? "Linha do histórico atualizada." : "Revisão registrada no histórico." };
    } catch (e) {
        return falha(e);
    }
}

export async function removerRevisaoDoHistorico(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "remover revisão do PGR");
    try {
        const r = await prisma.sstPgrRevisao.delete({ where: { id }, select: { pgrId: true } });
        revalidar(r.pgrId);
        return { ok: true };
    } catch (e) {
        return falha(e);
    }
}

// ─── Matriz de treinamentos ────────────────────────────────────────────────

const esquemaTreinamento = z.object({
    titulo: z.string({ error: "Informe o treinamento." }).min(3, "Informe o treinamento.").max(200),
    norma: z.string().max(20, "A norma cabe em 20 caracteres, ex.: NR-35.").nullable(),
    cargaHorariaInicial: z.number().int().min(1, "Carga horária inicial inválida.").max(500, "Carga horária inicial inválida.").nullable(),
    cargaHorariaReciclagem: z.number().int().min(1, "Carga horária da reciclagem inválida.").max(500, "Carga horária da reciclagem inválida.").nullable(),
    reciclagemMeses: z.number().int().min(1, "A reciclagem vai de 1 a 120 meses.").max(120, "A reciclagem vai de 1 a 120 meses.").nullable(),
});

export async function salvarTreinamento(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "cadastrar treinamento");
    const pgrId = campo(form, "pgrId");
    const id = campo(form, "id");
    if (!pgrId) return { ok: false, erros: ["Programa não informado."] };
    try {
        const base = esquemaTreinamento.parse({
            titulo: campo(form, "titulo"),
            norma: campo(form, "norma") ?? null,
            cargaHorariaInicial: inteiro(campo(form, "cargaHorariaInicial")),
            cargaHorariaReciclagem: inteiro(campo(form, "cargaHorariaReciclagem")),
            reciclagemMeses: inteiro(campo(form, "reciclagemMeses")),
        });
        const gheId = campo(form, "gheId") ?? null;
        // o grupo tem de ser deste programa: senão o quadro do documento
        // mostraria uma função de outro estabelecimento
        if (gheId) {
            const g = await prisma.sstGhe.findFirst({ where: { id: gheId, pgrId }, select: { id: true } });
            if (!g) return { ok: false, erros: ["O grupo escolhido não é deste PGR."] };
        }
        const dados = {
            gheId,
            titulo: base.titulo,
            norma: base.norma,
            cargaHorariaInicial: base.cargaHorariaInicial,
            cargaHorariaReciclagem: base.cargaHorariaReciclagem,
            reciclagemMeses: base.reciclagemMeses,
            obrigatorio: form.get("obrigatorio") !== null,
            observacoes: campo(form, "observacoes") ?? null,
        };
        if (id) await prisma.sstTreinamento.update({ where: { id }, data: dados });
        else await prisma.sstTreinamento.create({ data: { ...dados, pgrId } });
        revalidar(pgrId);
        return { ok: true, mensagem: id ? "Treinamento atualizado." : "Treinamento acrescentado." };
    } catch (e) {
        return falha(e);
    }
}

export async function removerTreinamento(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "remover treinamento");
    try {
        const t = await prisma.sstTreinamento.delete({ where: { id }, select: { pgrId: true } });
        revalidar(t.pgrId);
        return { ok: true };
    } catch (e) {
        return falha(e);
    }
}

/**
 * Traz para a matriz do programa os treinamentos que o inventário exige e
 * que ainda não estão lá, com a carga horária e a reciclagem que a norma
 * fixa. Grava só o que falta: rodar duas vezes não duplica linha.
 */
export async function trazerTreinamentosDaNorma(pgrId: string, normas: string[]): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "cadastrar treinamento");
    try {
        const cadastrados = await prisma.sstTreinamento.findMany({ where: { pgrId }, select: { titulo: true, norma: true } });
        const temos = new Set(cadastrados.map((t) => `${(t.norma ?? "").trim()}|${t.titulo.trim().toLowerCase()}`));
        const escolhidos = new Set(normas);
        const novos = TREINAMENTOS_DA_NORMA.filter(
            (t) => escolhidos.has(`${t.norma}|${t.titulo}`) && !temos.has(`${t.norma}|${t.titulo.toLowerCase()}`),
        );
        if (!novos.length) return { ok: true, mensagem: "A matriz já tem esses treinamentos." };
        await prisma.sstTreinamento.createMany({
            data: novos.map((t) => ({
                pgrId,
                titulo: t.titulo,
                norma: t.norma,
                cargaHorariaInicial: t.cargaHorariaInicial,
                cargaHorariaReciclagem: t.cargaHorariaReciclagem,
                reciclagemMeses: t.reciclagemMeses,
                observacoes: t.observacoes,
            })),
        });
        revalidar(pgrId);
        return { ok: true, mensagem: `${novos.length} treinamento(s) acrescentado(s) à matriz.` };
    } catch (e) {
        return falha(e);
    }
}

// ─── Preparação para emergências (NR-01, item 1.5.6) ───────────────────────

export async function salvarEmergencia(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar plano de emergência");
    const pgrId = campo(form, "pgrId");
    if (!pgrId) return { ok: false, erros: ["Programa não informado."] };
    try {
        await prisma.sstPgr.update({
            where: { id: pgrId },
            data: {
                planoEmergencia: campo(form, "planoEmergencia") ?? null,
                recursosEmergencia: campo(form, "recursosEmergencia") ?? null,
            },
        });
        revalidar(pgrId);
        return { ok: true, mensagem: "Preparação para emergências salva." };
    } catch (e) {
        return falha(e);
    }
}
