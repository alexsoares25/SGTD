"use server";

import { revalidatePath } from "next/cache";
import { ZodError, z } from "zod";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";
import { EXIGEM_OBSERVACAO, PROCEDIMENTO_AUDIOMETRIA, ufValida } from "../esocial/dominio";
import { procedimentoExiste } from "../esocial/tabela27";
import { TIPOS_EXAME } from "../pcmso/dominio";
import { APTIDOES, ESPECIES, INTERPRETACOES } from "./dominio";

/**
 * Registro do exame realizado. Guardar é do time técnico; apagar registro de
 * saúde é só de quem pode apagar — é dado que sustenta ASO e relatório, e
 * que o prontuário tem de manter por 20 anos (7.6.1.1).
 */

export interface EstadoDaAcao {
    ok: boolean;
    mensagem?: string;
    erros?: string[];
}

function falha(e: unknown): EstadoDaAcao {
    if (e instanceof ZodError) return { ok: false, erros: e.issues.map((i) => i.message) };
    if (e instanceof SemPermissaoError) return { ok: false, erros: [e.message] };
    console.error("[sst/exames] ação falhou:", e instanceof Error ? e.message : e);
    return { ok: false, erros: ["Não foi possível salvar. Tente de novo."] };
}

const campo = (f: FormData, nome: string) => {
    const v = f.get(nome);
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
const dia = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00-03:00`) : null);

const revalidar = (trabalhadorId: string, pcmsoId?: string | null) => {
    revalidatePath(`/admin/sst/trabalhadores/${trabalhadorId}`);
    revalidatePath("/admin/sst/exames");
    if (pcmsoId) {
        revalidatePath(`/admin/sst/pcmso/${pcmsoId}`);
        revalidatePath(`/admin/sst/pcmso/${pcmsoId}/relatorio-anual`);
    }
};

const esquema = z
    .object({
        trabalhadorId: z.string({ error: "Trabalhador não informado." }).min(1, "Trabalhador não informado."),
        exame: z.string({ error: "Informe o exame." }).min(2, "Informe o exame.").max(200),
        natureza: z.enum(TIPOS_EXAME as [string, ...string[]], { error: "Natureza inválida." }),
        especie: z.enum(ESPECIES as [string, ...string[]], { error: "Diga se é exame clínico ou complementar." }),
        dataRealizacao: z.date({ error: "Informe a data em que o exame foi feito." }),
        aptidao: z.enum(APTIDOES as [string, ...string[]]).nullable(),
        interpretacao: z.enum(INTERPRETACOES as [string, ...string[]]).nullable(),
    })
    .refine((v) => v.especie !== "CLINICO" || !!v.aptidao, {
        message: "O exame clínico tem de concluir por apto ou inapto: é o que vai no ASO (NR-07, 7.5.19.1 'e').",
        path: ["aptidao"],
    })
    .refine((v) => v.especie !== "COMPLEMENTAR" || !!v.interpretacao, {
        message: "O exame complementar precisa da leitura (normal, alterado ou inconclusivo): é o que alimenta a estatística do 7.6.2 'c'.",
        path: ["interpretacao"],
    });

export async function salvarExameRealizado(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar exame realizado");
    const id = campo(form, "id");
    try {
        const base = esquema.parse({
            trabalhadorId: campo(form, "trabalhadorId"),
            exame: campo(form, "exame"),
            natureza: campo(form, "natureza"),
            especie: campo(form, "especie"),
            dataRealizacao: dia(campo(form, "dataRealizacao")),
            aptidao: campo(form, "aptidao") ?? null,
            interpretacao: campo(form, "interpretacao") ?? null,
        });

        const trabalhador = await prisma.sstTrabalhador.findUnique({
            where: { id: base.trabalhadorId },
            select: { id: true, empresaId: true, dataAdmissao: true },
        });
        if (!trabalhador) return { ok: false, erros: ["Trabalhador não encontrado."] };

        // o exame não pode ser anterior à admissão nem estar no futuro
        const hoje = new Date();
        if (base.dataRealizacao > hoje) {
            return { ok: false, erros: ["A data do exame está no futuro. Registre o exame depois de feito."] };
        }
        if (trabalhador.dataAdmissao && base.natureza !== "ADMISSIONAL" && base.dataRealizacao < trabalhador.dataAdmissao) {
            return { ok: false, erros: ["A data do exame é anterior à admissão do trabalhador."] };
        }

        const pcmsoId = campo(form, "pcmsoId") ?? null;
        if (pcmsoId) {
            // o programa tem de ser do mesmo cliente: senão o relatório anual
            // de um cliente contaria exame de outro
            const pcmso = await prisma.sstPcmso.findUnique({ where: { id: pcmsoId }, select: { empresaId: true } });
            if (!pcmso || pcmso.empresaId !== trabalhador.empresaId) {
                return { ok: false, erros: ["O PCMSO escolhido não é deste cliente."] };
            }
        }

        const examePrevistoId = campo(form, "examePrevistoId") ?? null;
        if (examePrevistoId) {
            const previsto = await prisma.sstPcmsoExame.findUnique({ where: { id: examePrevistoId }, select: { pcmsoId: true } });
            if (!previsto || (pcmsoId && previsto.pcmsoId !== pcmsoId)) {
                return { ok: false, erros: ["O exame previsto escolhido não é do programa informado."] };
            }
        }

        // ── eSocial (S-2220) ───────────────────────────────────────────
        // O código da Tabela 27 é opcional no cadastro (o exame pode ser
        // registrado antes de alguém classificá-lo), mas se vier tem de ser
        // válido, e as regras do leiaute que dependem dele valem já aqui:
        // é mais barato cobrar no formulário que descobrir na rejeição.
        const codigoProcedimento = campo(form, "codigoProcedimento") ?? null;
        if (codigoProcedimento && !procedimentoExiste(codigoProcedimento)) {
            return { ok: false, erros: [`O código ${codigoProcedimento} não existe na Tabela 27 do eSocial.`] };
        }
        const observacaoProcedimento = campo(form, "observacaoProcedimento") ?? null;
        if (codigoProcedimento && EXIGEM_OBSERVACAO.includes(codigoProcedimento) && !observacaoProcedimento) {
            return {
                ok: false,
                erros: [`O procedimento ${codigoProcedimento} exige observação no eSocial: descreva o que foi feito.`],
            };
        }
        const ordemExame = campo(form, "ordemExame") ?? null;
        if (codigoProcedimento === PROCEDIMENTO_AUDIOMETRIA && !ordemExame) {
            return {
                ok: false,
                erros: ["A audiometria tonal ocupacional (0281) exige dizer se é exame inicial ou sequencial (S-2220, campo ordExame)."],
            };
        }
        const ufCrmExaminador = campo(form, "ufCrmExaminador") ?? null;
        if (ufCrmExaminador && !ufValida(ufCrmExaminador)) {
            return { ok: false, erros: ["A UF do CRM do médico examinador não é uma sigla válida."] };
        }
        const resultadoEsocial = campo(form, "resultadoEsocial") ?? null;
        const autorizaEnvioResultado = form.get("autorizaEnvioResultado") === "1";

        const dados = {
            trabalhadorId: base.trabalhadorId,
            pcmsoId,
            examePrevistoId,
            exame: base.exame,
            natureza: base.natureza as never,
            especie: base.especie as never,
            dataRealizacao: base.dataRealizacao,
            aptidao: (base.especie === "CLINICO" ? base.aptidao : null) as never,
            interpretacao: (base.especie === "COMPLEMENTAR" ? base.interpretacao : null) as never,
            agravoRelacionado: campo(form, "agravoRelacionado") ?? null,
            catEmitida: form.get("catEmitida") === "1",
            numeroCat: campo(form, "numeroCat") ?? null,
            medicoExaminador: campo(form, "medicoExaminador") ?? null,
            crmExaminador: campo(form, "crmExaminador") ?? null,
            ufCrmExaminador: ufCrmExaminador ? ufCrmExaminador.toUpperCase() : null,
            asoEmitidoEm: dia(campo(form, "asoEmitidoEm")),
            observacoes: campo(form, "observacoes") ?? null,
            codigoProcedimento,
            observacaoProcedimento,
            ordemExame: ordemExame as never,
            resultadoEsocial: resultadoEsocial as never,
            autorizaEnvioResultado,
        };

        if (id) await prisma.sstExameRealizado.update({ where: { id }, data: dados });
        else await prisma.sstExameRealizado.create({ data: dados });

        revalidar(base.trabalhadorId, pcmsoId);
        return { ok: true, mensagem: id ? "Exame atualizado." : "Exame registrado." };
    } catch (e) {
        return falha(e);
    }
}

/** Marca que o ASO deste exame clínico foi emitido e entregue. */
export async function registrarAso(id: string, data: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar ASO");
    try {
        const quando = dia(data);
        if (!quando) return { ok: false, erros: ["Data do ASO inválida."] };
        const e = await prisma.sstExameRealizado.update({
            where: { id },
            data: { asoEmitidoEm: quando },
            select: { trabalhadorId: true, pcmsoId: true },
        });
        revalidar(e.trabalhadorId, e.pcmsoId);
        return { ok: true, mensagem: "ASO registrado." };
    } catch (e) {
        return falha(e);
    }
}

export async function removerExameRealizado(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar registro de exame");
    try {
        const e = await prisma.sstExameRealizado.delete({ where: { id }, select: { trabalhadorId: true, pcmsoId: true } });
        revalidar(e.trabalhadorId, e.pcmsoId);
        return { ok: true, mensagem: "Registro apagado." };
    } catch (e) {
        return falha(e);
    }
}
