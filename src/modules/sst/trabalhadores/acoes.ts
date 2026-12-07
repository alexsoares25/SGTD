"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError, z } from "zod";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";
import { cpfValido, digitosDoCpf, SITUACOES } from "./dominio";

/**
 * Ações do cadastro de trabalhador. Cadastrar e manter é do time técnico;
 * apagar é só do administrador — trabalhador apagado leva com ele a ligação
 * com ASO e eventos do eSocial que vierem depois.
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
        return { ok: false, erros: ["Já existe um trabalhador com este CPF nesta empresa."] };
    }
    console.error("[sst/trabalhadores] ação falhou:", e instanceof Error ? e.message : e);
    return { ok: false, erros: ["Não foi possível salvar. Tente de novo."] };
}

const campo = (f: FormData, nome: string) => {
    const v = f.get(nome);
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
/** "2026-10-20" do campo de data = meio-dia em Brasília (meia-noite UTC cairia no dia anterior). */
const dia = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00-03:00`) : null);

const revalidar = (id?: string) => {
    revalidatePath("/admin/sst/trabalhadores");
    if (id) revalidatePath(`/admin/sst/trabalhadores/${id}`);
};

const esquema = z.object({
    empresaId: z.string({ error: "Escolha o cliente." }).min(1, "Escolha o cliente."),
    nome: z.string({ error: "Informe o nome." }).min(3, "Informe o nome completo.").max(200),
    cpf: z
        .string({ error: "Informe o CPF." })
        .transform(digitosDoCpf)
        .refine((v) => v.length === 11, "O CPF tem 11 dígitos.")
        .refine(cpfValido, "CPF inválido: confira os dígitos."),
    cargo: z.string({ error: "Informe o cargo." }).min(2, "Informe o cargo ou função.").max(150),
    situacao: z.enum(SITUACOES as [string, ...string[]], { error: "Situação inválida." }),
});

export async function salvarTrabalhador(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "cadastrar trabalhador");
    const id = campo(form, "id");
    let destino: string;
    try {
        const base = esquema.parse({
            empresaId: campo(form, "empresaId"),
            nome: campo(form, "nome"),
            cpf: campo(form, "cpf"),
            cargo: campo(form, "cargo"),
            situacao: campo(form, "situacao") ?? "ATIVO",
        });

        const admissao = dia(campo(form, "dataAdmissao"));
        const demissao = dia(campo(form, "dataDemissao"));
        if (admissao && demissao && demissao < admissao) {
            return { ok: false, erros: ["A demissão não pode ser antes da admissão."] };
        }

        const gheId = campo(form, "gheId") ?? null;
        // o grupo homogêneo tem de ser de um PGR da mesma empresa
        if (gheId) {
            const g = await prisma.sstGhe.findFirst({
                where: { id: gheId, pgr: { empresaId: base.empresaId } },
                select: { id: true },
            });
            if (!g) return { ok: false, erros: ["O grupo escolhido não é de um PGR deste cliente."] };
        }

        const dados = {
            empresaId: base.empresaId,
            nome: base.nome,
            cpf: base.cpf,
            cargo: base.cargo,
            // demissão lançada manda na situação, para a lista não mentir
            situacao: (demissao ? "DEMITIDO" : base.situacao) as Prisma.SstTrabalhadorCreateInput["situacao"],
            matricula: campo(form, "matricula") ?? null,
            setor: campo(form, "setor") ?? null,
            gheId,
            dataNascimento: dia(campo(form, "dataNascimento")),
            dataAdmissao: admissao,
            dataDemissao: demissao,
            observacoes: campo(form, "observacoes") ?? null,
        };

        if (id) {
            await prisma.sstTrabalhador.update({ where: { id }, data: dados });
            destino = id;
        } else {
            const criado = await prisma.sstTrabalhador.create({ data: dados, select: { id: true } });
            destino = criado.id;
        }
    } catch (e) {
        return falha(e);
    }
    revalidar(destino);
    redirect(`/admin/sst/trabalhadores/${destino}`);
}

export async function excluirTrabalhador(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar trabalhador");
    try {
        await prisma.sstTrabalhador.delete({ where: { id } });
    } catch (e) {
        return falha(e);
    }
    revalidar();
    redirect("/admin/sst/trabalhadores");
}

/** Liga o trabalhador a um grupo homogêneo direto da tela de detalhe. */
export async function vincularGhe(trabalhadorId: string, gheId: string | null): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "vincular grupo homogêneo");
    try {
        const t = await prisma.sstTrabalhador.findUniqueOrThrow({
            where: { id: trabalhadorId },
            select: { empresaId: true },
        });
        if (gheId) {
            const g = await prisma.sstGhe.findFirst({
                where: { id: gheId, pgr: { empresaId: t.empresaId } },
                select: { id: true },
            });
            if (!g) return { ok: false, erros: ["O grupo escolhido não é de um PGR deste cliente."] };
        }
        await prisma.sstTrabalhador.update({ where: { id: trabalhadorId }, data: { gheId } });
        revalidar(trabalhadorId);
        return { ok: true, mensagem: gheId ? "Grupo vinculado." : "Grupo desvinculado." };
    } catch (e) {
        return falha(e);
    }
}
