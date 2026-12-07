"use server";

import type { ModalidadeTreinamentoSst, MotivoEventualSst, TipoTreinamentoSst } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";
import { MODALIDADES, MOTIVOS_EVENTUAL, TIPOS, validarTreinamento } from "./dominio";

/**
 * Registro de treinamento realizado. Registrar é do time técnico; apagar é só
 * do administrador: o certificado é documento que a NR-01 (1.7.3) manda
 * arquivar.
 */

export interface EstadoDaAcao {
    ok: boolean;
    mensagem?: string;
    erros?: string[];
    avisos?: string[];
}

function falha(e: unknown): EstadoDaAcao {
    if (e instanceof SemPermissaoError) return { ok: false, erros: [e.message] };
    console.error("[sst/treinamentos] ação falhou:", e instanceof Error ? e.message : e);
    return { ok: false, erros: ["Não foi possível salvar. Tente de novo."] };
}

const campo = (f: FormData, nome: string) => {
    const v = f.get(nome);
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
const marcado = (f: FormData, nome: string) => f.get(nome) === "on" || f.get(nome) === "true";
const dia = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00-03:00`) : null);
const inteiro = (v: string | undefined) => (v === undefined ? null : Number(v));

const revalidar = (trabalhadorId?: string) => {
    revalidatePath("/admin/sst/treinamentos");
    revalidatePath("/admin/sst/treinamentos/conformidade");
    if (trabalhadorId) revalidatePath(`/admin/sst/treinamentos/trabalhador/${trabalhadorId}`);
};

export async function salvarTreinamento(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar treinamento");
    const id = campo(form, "id");
    try {
        const erros: string[] = [];
        const trabalhadorId = campo(form, "trabalhadorId");
        if (!trabalhadorId) return { ok: false, erros: ["Trabalhador não informado."] };
        const trabalhador = await prisma.sstTrabalhador.findUnique({ where: { id: trabalhadorId }, select: { id: true, gheId: true, dataAdmissao: true } });
        if (!trabalhador) return { ok: false, erros: ["Trabalhador não encontrado."] };

        const tipo = campo(form, "tipo") as TipoTreinamentoSst | undefined;
        if (!tipo || !TIPOS.includes(tipo)) erros.push("Escolha o tipo: inicial, periódico ou eventual.");
        const motivoBruto = campo(form, "motivoEventual") as MotivoEventualSst | undefined;
        if (motivoBruto && !MOTIVOS_EVENTUAL.includes(motivoBruto)) erros.push("Motivo do treinamento eventual inválido.");
        const modalidade = (campo(form, "modalidade") ?? null) as ModalidadeTreinamentoSst | null;
        if (modalidade && !MODALIDADES.includes(modalidade)) erros.push("Modalidade inválida.");

        const dataRealizacao = dia(campo(form, "dataRealizacao"));
        if (!dataRealizacao) erros.push("Informe a data de realização.");
        const aproveitamentoTexto = campo(form, "aproveitamentoData");
        const aproveitamentoData = dia(aproveitamentoTexto);
        if (aproveitamentoTexto && !aproveitamentoData) erros.push("Data do treinamento aproveitado inválida.");

        // o vínculo com o programa precisa ser de um item do PGR do trabalhador
        const treinamentoId = campo(form, "treinamentoId") ?? null;
        if (treinamentoId) {
            const item = await prisma.sstTreinamento.findUnique({ where: { id: treinamentoId }, select: { gheId: true, ghe: { select: { pgrId: true } }, pgrId: true } });
            const ghe = trabalhador.gheId ? await prisma.sstGhe.findUnique({ where: { id: trabalhador.gheId }, select: { pgrId: true } }) : null;
            if (!item || !ghe || item.pgrId !== ghe.pgrId || (item.gheId && item.gheId !== trabalhador.gheId)) {
                erros.push("Este item do programa não é do PGR do trabalhador.");
            }
        }

        if (id) {
            const atual = await prisma.sstTreinamentoRealizado.findUnique({ where: { id }, select: { trabalhadorId: true } });
            if (!atual || atual.trabalhadorId !== trabalhadorId) erros.push("Registro não encontrado para este trabalhador.");
        }
        if (erros.length || !tipo || !dataRealizacao) return { ok: false, erros };

        const dados = {
            trabalhadorId,
            treinamentoId,
            titulo: campo(form, "titulo") ?? "",
            norma: campo(form, "norma") ?? null,
            tipo,
            motivoEventual: tipo === "EVENTUAL" ? (motivoBruto ?? null) : null,
            modalidade,
            dataRealizacao,
            cargaHoraria: inteiro(campo(form, "cargaHoraria")),
            local: campo(form, "local") ?? null,
            periodicidadeMeses: inteiro(campo(form, "periodicidadeMeses")),
            conteudoProgramatico: campo(form, "conteudoProgramatico") ?? null,
            instrutorNome: campo(form, "instrutorNome") ?? null,
            instrutorQualificacao: campo(form, "instrutorQualificacao") ?? null,
            responsavelTecnicoNome: campo(form, "responsavelTecnicoNome") ?? null,
            aproveitamentoConteudo: campo(form, "aproveitamentoConteudo") ?? null,
            aproveitamentoData,
            assinadoPeloTrabalhador: marcado(form, "assinadoPeloTrabalhador"),
            assinadoPeloResponsavel: marcado(form, "assinadoPeloResponsavel"),
            entregueAoTrabalhador: marcado(form, "entregueAoTrabalhador"),
            copiaArquivada: marcado(form, "copiaArquivada"),
            observacoes: campo(form, "observacoes") ?? null,
        };

        const v = validarTreinamento({ ...dados, dataAdmissao: trabalhador.dataAdmissao }, new Date());
        if (v.erros.length) return { ok: false, erros: v.erros };

        if (id) await prisma.sstTreinamentoRealizado.update({ where: { id }, data: dados });
        else await prisma.sstTreinamentoRealizado.create({ data: dados });

        revalidar(trabalhadorId);
        return { ok: true, mensagem: id ? "Treinamento atualizado." : "Treinamento registrado.", avisos: v.avisos };
    } catch (e) {
        return falha(e);
    }
}

export async function excluirTreinamento(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar registro de treinamento");
    try {
        const r = await prisma.sstTreinamentoRealizado.delete({ where: { id }, select: { trabalhadorId: true } });
        revalidar(r.trabalhadorId);
        return { ok: true, mensagem: "Registro apagado." };
    } catch (e) {
        return falha(e);
    }
}
