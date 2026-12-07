"use server";

import type { ResultadoInspecaoSst, TipoVerificacaoEpcSst } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";
import { diaBR } from "../epi/dominio";
import { TIPOS_VERIFICACAO, validarEpc, validarVerificacao } from "./dominio";

/**
 * Cadastro de EPC e registro de verificações. Registrar é do time técnico;
 * apagar é só do administrador: o histórico de verificação e ajuste é o que a
 * NR-01 (1.5.5.3.1) manda registrar.
 */

export interface EstadoDaAcao {
    ok: boolean;
    mensagem?: string;
    erros?: string[];
    avisos?: string[];
}

function falha(e: unknown): EstadoDaAcao {
    if (e instanceof SemPermissaoError) return { ok: false, erros: [e.message] };
    console.error("[sst/epc] ação falhou:", e instanceof Error ? e.message : e);
    return { ok: false, erros: ["Não foi possível salvar. Tente de novo."] };
}

const campo = (f: FormData, nome: string) => {
    const v = f.get(nome);
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
const marcado = (f: FormData, nome: string) => f.get(nome) === "on" || f.get(nome) === "true";
const dia = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00-03:00`) : null);

const revalidar = (id?: string) => {
    revalidatePath("/admin/sst/epc");
    if (id) revalidatePath(`/admin/sst/epc/${id}`);
};

export async function salvarEpc(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "cadastrar EPC");
    const id = campo(form, "id");
    let destino: string;
    try {
        const erros: string[] = [];
        const empresaId = campo(form, "empresaId");
        if (!empresaId || !(await prisma.empresa.findUnique({ where: { id: empresaId }, select: { id: true } }))) erros.push("Escolha o cliente.");

        // PGR, grupo e risco precisam ser do cliente e encadeados: grupo do PGR, risco do grupo
        const pgrId = campo(form, "pgrId") ?? null;
        const gheId = campo(form, "gheId") ?? null;
        const riscoId = campo(form, "riscoId") ?? null;
        if (pgrId && empresaId) {
            const pgr = await prisma.sstPgr.findUnique({ where: { id: pgrId }, select: { empresaId: true } });
            if (!pgr || pgr.empresaId !== empresaId) erros.push("O PGR escolhido não é deste cliente.");
        }
        if (gheId) {
            const g = await prisma.sstGhe.findUnique({ where: { id: gheId }, select: { pgrId: true } });
            if (!g || !pgrId || g.pgrId !== pgrId) erros.push("O grupo escolhido não é do PGR escolhido.");
        }
        if (riscoId) {
            const r = await prisma.sstRisco.findUnique({ where: { id: riscoId }, select: { gheId: true } });
            if (!r || !gheId || r.gheId !== gheId) erros.push("O risco escolhido não é do grupo escolhido.");
        }

        const implantadoTexto = campo(form, "implantadoEm");
        const implantadoEm = dia(implantadoTexto);
        if (implantadoTexto && !implantadoEm) erros.push("Data de implantação inválida.");
        const informadosTexto = campo(form, "trabalhadoresInformadosEm");
        const informadosEm = dia(informadosTexto);
        if (informadosTexto && !informadosEm) erros.push("Data da informação aos trabalhadores inválida.");
        const periodoTexto = campo(form, "periodicidadeVerificacaoDias");
        const periodicidade = periodoTexto === undefined ? null : Number(periodoTexto);
        const descricao = campo(form, "descricao") ?? "";
        erros.push(...validarEpc({ descricao, implantadoEm, periodicidadeVerificacaoDias: periodicidade, trabalhadoresInformadosEm: informadosEm }, new Date()));
        if (erros.length || !empresaId) return { ok: false, erros };

        const dados = {
            empresaId,
            pgrId,
            gheId,
            riscoId,
            descricao,
            localizacao: campo(form, "localizacao") ?? null,
            implantadoEm,
            periodicidadeVerificacaoDias: periodicidade,
            trabalhadoresInformados: marcado(form, "trabalhadoresInformados"),
            trabalhadoresInformadosEm: marcado(form, "trabalhadoresInformados") ? informadosEm : null,
            ativo: id ? marcado(form, "ativo") : true,
            observacoes: campo(form, "observacoes") ?? null,
        };
        if (id) {
            if (!(await prisma.sstEpc.findUnique({ where: { id }, select: { id: true } }))) return { ok: false, erros: ["EPC não encontrado."] };
            await prisma.sstEpc.update({ where: { id }, data: dados });
            destino = `/admin/sst/epc/${id}`;
        } else {
            const novo = await prisma.sstEpc.create({ data: dados, select: { id: true } });
            destino = `/admin/sst/epc/${novo.id}`;
        }
        revalidar(id);
    } catch (e) {
        return falha(e);
    }
    redirect(destino);
}

export async function excluirEpc(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar EPC");
    try {
        const n = await prisma.sstEpcVerificacao.count({ where: { epcId: id } });
        if (n > 0) {
            return { ok: false, erros: [`Esta medida tem ${n} verificação(ões) registrada(s) e não pode ser apagada. Desative-a na edição: ela sai das listas e o histórico continua inteiro.`] };
        }
        await prisma.sstEpc.delete({ where: { id } });
        revalidar();
    } catch (e) {
        return falha(e);
    }
    redirect("/admin/sst/epc");
}

export async function registrarVerificacao(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar verificação de EPC");
    try {
        const epcId = campo(form, "epcId");
        const epc = epcId ? await prisma.sstEpc.findUnique({ where: { id: epcId }, select: { id: true, implantadoEm: true } }) : null;
        if (!epc) return { ok: false, erros: ["EPC não encontrado."] };

        const data = dia(campo(form, "data"));
        const tipo = campo(form, "tipo") as TipoVerificacaoEpcSst | undefined;
        const resultado = campo(form, "resultado") as ResultadoInspecaoSst | undefined;
        if (!data) return { ok: false, erros: ["Informe a data da verificação."] };
        if (!tipo || !TIPOS_VERIFICACAO.includes(tipo)) return { ok: false, erros: ["Escolha o tipo da verificação."] };
        if (!resultado) return { ok: false, erros: ["Informe o resultado."] };
        const descricao = campo(form, "descricao") ?? null;

        const erros = validarVerificacao({ data, tipo, resultado, descricao, implantadoEm: epc.implantadoEm }, new Date());
        if (erros.length) return { ok: false, erros };

        await prisma.sstEpcVerificacao.create({ data: { epcId: epc.id, data, tipo, resultado, descricao, responsavel: campo(form, "responsavel") ?? null } });
        revalidar(epc.id);
        return { ok: true, mensagem: "Verificação registrada." };
    } catch (e) {
        return falha(e);
    }
}

export async function excluirVerificacao(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar verificação de EPC");
    try {
        const v = await prisma.sstEpcVerificacao.delete({ where: { id }, select: { epcId: true } });
        revalidar(v.epcId);
        return { ok: true, mensagem: "Verificação apagada." };
    } catch (e) {
        return falha(e);
    }
}

/**
 * Leva a não conformidade de uma verificação ao plano de ação do PGR da
 * medida (1.5.5.2.1). A correção de proteção coletiva é medida de engenharia.
 * Idempotente: se já existe ação com a mesma descrição no PGR, não duplica.
 */
export async function levarAoPlanoDeAcao(verificacaoId: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "levar a não conformidade ao plano de ação");
    try {
        const v = await prisma.sstEpcVerificacao.findUnique({ where: { id: verificacaoId }, select: { data: true, resultado: true, descricao: true, epc: { select: { id: true, descricao: true, pgrId: true, riscoId: true } } } });
        if (!v) return { ok: false, erros: ["Verificação não encontrada."] };
        if (v.resultado !== "NAO_CONFORME") return { ok: false, erros: ["Só a verificação não conforme vai para o plano de ação."] };
        if (!v.epc.pgrId) return { ok: false, erros: ["Ligue a medida a um PGR (na edição) para levar a não conformidade ao plano de ação."] };

        const [a, m, d] = diaBR(v.data).split("-");
        const texto = `Corrigir não conformidade do EPC “${v.epc.descricao.trim()}” (verificação de ${d}/${m}/${a}): ${v.descricao?.trim() ?? ""}`.trim();
        const jaTem = await prisma.sstAcao.findFirst({ where: { pgrId: v.epc.pgrId, descricao: texto }, select: { id: true } });
        if (jaTem) return { ok: true, mensagem: "Esta não conformidade já está no plano de ação." };

        await prisma.sstAcao.create({ data: { pgrId: v.epc.pgrId, riscoId: v.epc.riscoId, descricao: texto, hierarquia: "ENGENHARIA" } });
        revalidatePath(`/admin/sst/${v.epc.pgrId}`);
        return { ok: true, mensagem: "Ação criada no plano de ação do PGR." };
    } catch (e) {
        return falha(e);
    }
}
