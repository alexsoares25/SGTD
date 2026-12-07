"use server";

import { Prisma } from "@prisma/client";
import type { CategoriaEpiSst, FormaConfirmacaoEpiSst, MotivoEntregaEpiSst } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";
import { CATEGORIAS, diaBR, FORMAS, MOTIVOS, normalizarCa, validarEntrega } from "./dominio";

/**
 * Cadastro de EPI e registro de fornecimento. Registrar é do time técnico;
 * apagar é só do administrador: a ficha é o registro que o 6.5.1 "d" manda
 * manter, e quem a apaga apaga a prova de que o EPI foi entregue.
 */

export interface EstadoDaAcao {
    ok: boolean;
    mensagem?: string;
    erros?: string[];
    avisos?: string[];
}

function falha(e: unknown): EstadoDaAcao {
    if (e instanceof SemPermissaoError) return { ok: false, erros: [e.message] };
    console.error("[sst/epi] ação falhou:", e instanceof Error ? e.message : e);
    return { ok: false, erros: ["Não foi possível salvar. Tente de novo."] };
}

const campo = (f: FormData, nome: string) => {
    const v = f.get(nome);
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
const marcado = (f: FormData, nome: string) => f.get(nome) === "on" || f.get(nome) === "true";
const dia = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00-03:00`) : null);

const revalidar = (trabalhadorId?: string) => {
    revalidatePath("/admin/sst/epi");
    revalidatePath("/admin/sst/epi/conformidade");
    if (trabalhadorId) {
        revalidatePath(`/admin/sst/epi/trabalhador/${trabalhadorId}`);
        revalidatePath(`/admin/sst/epi/trabalhador/${trabalhadorId}/ficha`);
    }
};

// ── cadastro ─────────────────────────────────────────────────────────────

export async function salvarEpi(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "cadastrar EPI");
    const id = campo(form, "id");
    try {
        const erros: string[] = [];
        const empresaId = campo(form, "empresaId");
        if (!empresaId) erros.push("Escolha o cliente.");
        const descricao = campo(form, "descricao");
        if (!descricao || descricao.length < 3) erros.push("Descreva o EPI (ex.: Protetor auricular de inserção).");
        const categoria = campo(form, "categoria") as CategoriaEpiSst | undefined;
        if (!categoria || !CATEGORIAS.includes(categoria)) erros.push("Escolha a categoria do Anexo I da NR-06.");
        const ca = normalizarCa(campo(form, "certificadoAprovacao"));
        if (!ca) erros.push("Informe o número do CA, só com números. Sem CA o EPI não pode ser utilizado (NR-06, item 6.4.1).");

        const validadeTexto = campo(form, "caValidade");
        const caValidade = dia(validadeTexto);
        if (validadeTexto && !caValidade) erros.push("Validade do CA inválida.");

        let periodicidadeTrocaDias: number | null = null;
        const per = campo(form, "periodicidadeTrocaDias");
        if (per !== undefined) {
            const n = Number(per);
            if (!Number.isInteger(n) || n < 1 || n > 3650) erros.push("Periodicidade de troca: informe os dias, em número inteiro de 1 a 3.650.");
            else periodicidadeTrocaDias = n;
        }
        if (erros.length || !empresaId || !descricao || !categoria || !ca) return { ok: false, erros };

        const dados = {
            empresaId,
            descricao,
            categoria,
            certificadoAprovacao: ca,
            caValidade,
            fabricante: campo(form, "fabricante") ?? null,
            modelo: campo(form, "modelo") ?? null,
            descartavel: marcado(form, "descartavel"),
            periodicidadeTrocaDias,
            exigeTreinamento: marcado(form, "exigeTreinamento"),
            ativo: id ? marcado(form, "ativo") : true,
            observacoes: campo(form, "observacoes") ?? null,
        };
        if (id) {
            // trocar o cliente de um EPI que já foi entregue falsificaria a ficha dos trabalhadores
            const atual = await prisma.sstEpi.findUnique({ where: { id }, select: { empresaId: true, _count: { select: { entregas: true } } } });
            if (!atual) return { ok: false, erros: ["EPI não encontrado."] };
            if (atual.empresaId !== empresaId && atual._count.entregas > 0) {
                return { ok: false, erros: ["Este EPI já tem fornecimentos registrados; não dá para mudá-lo de cliente."] };
            }
            await prisma.sstEpi.update({ where: { id }, data: dados });
        } else {
            await prisma.sstEpi.create({ data: dados });
        }
    } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
            return { ok: false, erros: ["Este cliente já tem um EPI cadastrado com esse CA. Edite o existente."] };
        }
        return falha(e);
    }
    revalidar();
    redirect("/admin/sst/epi");
}

export async function excluirEpi(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar EPI");
    try {
        const n = await prisma.sstEpiEntrega.count({ where: { epiId: id } });
        if (n > 0) {
            return { ok: false, erros: [`Este EPI tem ${n} fornecimento(s) registrado(s) e não pode ser apagado. Desative-o na edição: ele sai das listas e a ficha continua inteira.`] };
        }
        await prisma.sstEpi.delete({ where: { id } });
        revalidar();
    } catch (e) {
        return falha(e);
    }
    redirect("/admin/sst/epi");
}

// ── fornecimento ─────────────────────────────────────────────────────────

export async function registrarEntrega(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar fornecimento de EPI");
    const id = campo(form, "id");
    try {
        const erros: string[] = [];
        const trabalhadorId = campo(form, "trabalhadorId");
        if (!trabalhadorId) return { ok: false, erros: ["Trabalhador não informado."] };
        const trabalhador = await prisma.sstTrabalhador.findUnique({ where: { id: trabalhadorId }, select: { id: true, empresaId: true, dataAdmissao: true } });
        if (!trabalhador) return { ok: false, erros: ["Trabalhador não encontrado."] };

        const epiId = campo(form, "epiId");
        const epi = epiId ? await prisma.sstEpi.findUnique({ where: { id: epiId }, select: { id: true, empresaId: true, certificadoAprovacao: true, caValidade: true, ativo: true } }) : null;
        if (!epi) erros.push("Escolha o EPI.");
        else if (epi.empresaId !== trabalhador.empresaId) erros.push("Este EPI é de outro cliente.");

        const dataEntrega = dia(campo(form, "dataEntrega"));
        if (!dataEntrega) erros.push("Informe a data da entrega.");
        const motivo = campo(form, "motivo") as MotivoEntregaEpiSst | undefined;
        if (!motivo || !MOTIVOS.includes(motivo)) erros.push("Escolha o motivo do fornecimento.");
        const forma = (campo(form, "formaConfirmacao") ?? null) as FormaConfirmacaoEpiSst | null;
        if (forma && !FORMAS.includes(forma)) erros.push("Forma de confirmação inválida.");
        const quantidade = Number(campo(form, "quantidade") ?? "1");

        const validadeProdutoTexto = campo(form, "validadeProduto");
        const validadeProduto = dia(validadeProdutoTexto);
        if (validadeProdutoTexto && !validadeProduto) erros.push("Validade do produto inválida.");
        const devolvidoEm = dia(campo(form, "devolvidoEm"));
        const confirmadoEm = dia(campo(form, "confirmadoEm"));

        if (id) {
            const atual = await prisma.sstEpiEntrega.findUnique({ where: { id }, select: { trabalhadorId: true } });
            if (!atual || atual.trabalhadorId !== trabalhadorId) erros.push("Fornecimento não encontrado para este trabalhador.");
        }
        if (erros.length || !epi || !dataEntrega || !motivo) return { ok: false, erros };

        // o CA da ficha é o do dia da entrega; ao editar, mantém o que já estava gravado
        const anterior = id ? await prisma.sstEpiEntrega.findUnique({ where: { id }, select: { epiId: true, caNaEntrega: true, caValidadeNaEntrega: true } }) : null;
        const mesmoEpi = anterior?.epiId === epi.id;
        const caNaEntrega = mesmoEpi ? anterior!.caNaEntrega : epi.certificadoAprovacao;
        const caValidadeNaEntrega = mesmoEpi ? anterior!.caValidadeNaEntrega : epi.caValidade;

        const v = validarEntrega(
            { dataEntrega, quantidade, validadeProduto, devolvidoEm, confirmadoEm, formaConfirmacao: forma, dataAdmissao: trabalhador.dataAdmissao, caValidade: caValidadeNaEntrega },
            new Date(),
        );
        if (v.erros.length) return { ok: false, erros: v.erros };

        const dados = {
            trabalhadorId,
            epiId: epi.id,
            dataEntrega,
            quantidade,
            motivo,
            caNaEntrega,
            caValidadeNaEntrega,
            lote: campo(form, "lote") ?? null,
            tamanho: campo(form, "tamanho") ?? null,
            validadeProduto,
            informacoesRepassadas: marcado(form, "informacoesRepassadas"),
            treinamentoRealizado: marcado(form, "treinamentoRealizado"),
            formaConfirmacao: forma,
            confirmadoEm,
            devolvidoEm,
            observacoes: campo(form, "observacoes") ?? null,
        };
        if (id) await prisma.sstEpiEntrega.update({ where: { id }, data: dados });
        else await prisma.sstEpiEntrega.create({ data: dados });

        revalidar(trabalhadorId);
        return { ok: true, mensagem: id ? "Fornecimento atualizado." : "Fornecimento registrado.", avisos: v.avisos };
    } catch (e) {
        return falha(e);
    }
}

/** Confirmação de recebimento pelo empregado (6.5.1 "d"), depois de a entrega estar registrada. */
export async function confirmarRecebimento(id: string, data: string, forma: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "confirmar recebimento de EPI");
    try {
        const quando = dia(data);
        if (!quando) return { ok: false, erros: ["Data da confirmação inválida."] };
        if (!FORMAS.includes(forma as FormaConfirmacaoEpiSst)) return { ok: false, erros: ["Escolha como o recebimento foi confirmado."] };
        const e = await prisma.sstEpiEntrega.findUnique({ where: { id }, select: { dataEntrega: true, trabalhadorId: true } });
        if (!e) return { ok: false, erros: ["Fornecimento não encontrado."] };
        if (diaBR(quando) < diaBR(e.dataEntrega)) return { ok: false, erros: ["A confirmação é anterior à entrega."] };
        if (diaBR(quando) > diaBR(new Date())) return { ok: false, erros: ["A confirmação está no futuro."] };
        await prisma.sstEpiEntrega.update({ where: { id }, data: { confirmadoEm: quando, formaConfirmacao: forma as FormaConfirmacaoEpiSst } });
        revalidar(e.trabalhadorId);
        return { ok: true, mensagem: "Recebimento confirmado." };
    } catch (e) {
        return falha(e);
    }
}

export async function registrarDevolucao(id: string, data: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar devolução de EPI");
    try {
        const quando = dia(data);
        if (!quando) return { ok: false, erros: ["Data da devolução inválida."] };
        const e = await prisma.sstEpiEntrega.findUnique({ where: { id }, select: { dataEntrega: true, trabalhadorId: true } });
        if (!e) return { ok: false, erros: ["Fornecimento não encontrado."] };
        if (diaBR(quando) < diaBR(e.dataEntrega)) return { ok: false, erros: ["A devolução é anterior à entrega."] };
        await prisma.sstEpiEntrega.update({ where: { id }, data: { devolvidoEm: quando } });
        revalidar(e.trabalhadorId);
        return { ok: true, mensagem: "Devolução registrada." };
    } catch (e) {
        return falha(e);
    }
}

export async function excluirEntrega(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar fornecimento de EPI");
    try {
        const e = await prisma.sstEpiEntrega.delete({ where: { id }, select: { trabalhadorId: true } });
        revalidar(e.trabalhadorId);
        return { ok: true, mensagem: "Fornecimento apagado." };
    } catch (e) {
        return falha(e);
    }
}
