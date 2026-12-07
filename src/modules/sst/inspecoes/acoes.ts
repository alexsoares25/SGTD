"use server";

import type { HierarquiaControleSst, ResultadoInspecaoSst } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";
import { RESULTADOS_INSPECAO_VALIDOS } from "./constantes";
import { descricaoDaAcao, validarInspecao, validarItem } from "./dominio";

/**
 * Inspeção dos locais e equipamentos (NR-01, 1.5.5.3.2 "b"). Registrar é do
 * time técnico; apagar é só do administrador.
 */

export interface EstadoDaAcao {
    ok: boolean;
    mensagem?: string;
    erros?: string[];
    avisos?: string[];
}

function falha(e: unknown): EstadoDaAcao {
    if (e instanceof SemPermissaoError) return { ok: false, erros: [e.message] };
    console.error("[sst/inspecoes] ação falhou:", e instanceof Error ? e.message : e);
    return { ok: false, erros: ["Não foi possível salvar. Tente de novo."] };
}

const campo = (f: FormData, nome: string) => {
    const v = f.get(nome);
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
const dia = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00-03:00`) : null);
const HIERARQUIAS: HierarquiaControleSst[] = ["ELIMINACAO", "SUBSTITUICAO", "ENGENHARIA", "ADMINISTRATIVA", "EPI"];

const revalidar = (id?: string) => {
    revalidatePath("/admin/sst/inspecoes");
    if (id) revalidatePath(`/admin/sst/inspecoes/${id}`);
};

export async function salvarInspecao(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar inspeção");
    const id = campo(form, "id");
    let destino: string;
    try {
        const erros: string[] = [];
        const empresaId = campo(form, "empresaId");
        if (!empresaId || !(await prisma.empresa.findUnique({ where: { id: empresaId }, select: { id: true } }))) erros.push("Escolha o cliente.");
        const pgrId = campo(form, "pgrId") ?? null;
        const gheId = campo(form, "gheId") ?? null;
        if (pgrId && empresaId) {
            const pgr = await prisma.sstPgr.findUnique({ where: { id: pgrId }, select: { empresaId: true } });
            if (!pgr || pgr.empresaId !== empresaId) erros.push("O PGR escolhido não é deste cliente.");
        }
        if (gheId) {
            const g = await prisma.sstGhe.findUnique({ where: { id: gheId }, select: { pgrId: true } });
            if (!g || !pgrId || g.pgrId !== pgrId) erros.push("O grupo escolhido não é do PGR escolhido.");
        }
        const dataInspecao = dia(campo(form, "dataInspecao"));
        if (!dataInspecao) erros.push("Informe a data da inspeção.");
        const titulo = campo(form, "titulo") ?? "";
        if (dataInspecao) erros.push(...validarInspecao({ titulo, dataInspecao }, new Date()));
        if (erros.length || !empresaId || !dataInspecao) return { ok: false, erros };

        const dados = {
            empresaId,
            pgrId,
            gheId,
            titulo,
            local: campo(form, "local") ?? null,
            dataInspecao,
            responsavel: campo(form, "responsavel") ?? null,
            observacoes: campo(form, "observacoes") ?? null,
        };
        if (id) {
            if (!(await prisma.sstInspecao.findUnique({ where: { id }, select: { id: true } }))) return { ok: false, erros: ["Inspeção não encontrada."] };
            await prisma.sstInspecao.update({ where: { id }, data: dados });
            destino = `/admin/sst/inspecoes/${id}`;
        } else {
            const nova = await prisma.sstInspecao.create({ data: dados, select: { id: true } });
            destino = `/admin/sst/inspecoes/${nova.id}`;
        }
        revalidar(id);
    } catch (e) {
        return falha(e);
    }
    redirect(destino);
}

export async function excluirInspecao(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar inspeção");
    try {
        await prisma.sstInspecao.delete({ where: { id } });
        revalidar();
    } catch (e) {
        return falha(e);
    }
    redirect("/admin/sst/inspecoes");
}

export async function adicionarItem(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar item de inspeção");
    try {
        const inspecaoId = campo(form, "inspecaoId");
        if (!inspecaoId || !(await prisma.sstInspecao.findUnique({ where: { id: inspecaoId }, select: { id: true } }))) return { ok: false, erros: ["Inspeção não encontrada."] };
        const resultado = campo(form, "resultado") as ResultadoInspecaoSst | undefined;
        if (!resultado || !RESULTADOS_INSPECAO_VALIDOS.includes(resultado)) return { ok: false, erros: ["Informe o resultado do item."] };
        const descricao = campo(form, "descricao") ?? "";
        const observacao = campo(form, "observacao") ?? null;
        const erros = validarItem({ descricao, resultado, observacao });
        if (erros.length) return { ok: false, erros };

        const ultima = await prisma.sstInspecaoItem.aggregate({ where: { inspecaoId }, _max: { ordem: true } });
        await prisma.sstInspecaoItem.create({ data: { inspecaoId, ordem: (ultima._max.ordem ?? 0) + 1, descricao, resultado, observacao } });
        revalidar(inspecaoId);
        return { ok: true, mensagem: "Item registrado." };
    } catch (e) {
        return falha(e);
    }
}

export async function excluirItem(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "apagar item de inspeção");
    try {
        const item = await prisma.sstInspecaoItem.findUnique({ where: { id }, select: { inspecaoId: true, acaoId: true } });
        if (!item) return { ok: false, erros: ["Item não encontrado."] };
        if (item.acaoId) return { ok: false, erros: ["Este item já virou ação do plano de ação do PGR. Altere ou cancele a ação lá antes de apagar o item."] };
        await prisma.sstInspecaoItem.delete({ where: { id } });
        revalidar(item.inspecaoId);
        return { ok: true, mensagem: "Item apagado." };
    } catch (e) {
        return falha(e);
    }
}

/**
 * Leva o item não conforme ao plano de ação do PGR da inspeção (1.5.5.2.1).
 * A hierarquia da medida é escolha de quem decide a correção. Idempotente:
 * se o item já aponta para uma ação que ainda existe, não cria outra.
 */
export async function levarAoPlanoDeAcao(itemId: string, hierarquia: string, prazo?: string, responsavel?: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "levar a não conformidade ao plano de ação");
    try {
        if (!HIERARQUIAS.includes(hierarquia as HierarquiaControleSst)) return { ok: false, erros: ["Escolha a hierarquia da medida corretiva."] };
        const prazoData = prazo ? dia(prazo) : null;
        if (prazo && !prazoData) return { ok: false, erros: ["Prazo inválido."] };

        const item = await prisma.sstInspecaoItem.findUnique({
            where: { id: itemId },
            select: { id: true, descricao: true, observacao: true, resultado: true, acaoId: true, inspecao: { select: { id: true, titulo: true, dataInspecao: true, pgrId: true } } },
        });
        if (!item) return { ok: false, erros: ["Item não encontrado."] };
        if (item.resultado !== "NAO_CONFORME") return { ok: false, erros: ["Só o item não conforme vai para o plano de ação."] };
        if (!item.inspecao.pgrId) return { ok: false, erros: ["Ligue a inspeção a um PGR (na edição) para levar a não conformidade ao plano de ação."] };
        const pgrId = item.inspecao.pgrId;

        const resultado = await prisma.$transaction(async (tx) => {
            if (item.acaoId && (await tx.sstAcao.findUnique({ where: { id: item.acaoId }, select: { id: true } }))) return "ja-existe" as const;
            const acao = await tx.sstAcao.create({
                data: { pgrId, descricao: descricaoDaAcao(item.inspecao, item), hierarquia: hierarquia as HierarquiaControleSst, prazo: prazoData, responsavel: responsavel?.trim() || null },
                select: { id: true },
            });
            await tx.sstInspecaoItem.update({ where: { id: item.id }, data: { acaoId: acao.id } });
            return "criada" as const;
        });
        revalidar(item.inspecao.id);
        revalidatePath(`/admin/sst/${pgrId}`);
        return { ok: true, mensagem: resultado === "criada" ? "Ação criada no plano de ação do PGR." : "Este item já está no plano de ação." };
    } catch (e) {
        return falha(e);
    }
}
