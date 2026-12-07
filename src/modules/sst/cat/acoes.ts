"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";

import { AMBIENTE_PRODUCAO, AMBIENTE_PRODUCAO_RESTRITA } from "../esocial/dominio";
import { proximoSequencial } from "../esocial/consultas";
import {
    AGENTES_CAUSADORES,
    NATUREZAS_DA_LESAO,
    PARTES_DO_CORPO,
    SITUACOES_GERADORAS,
    TIPOS_DE_LOGRADOURO,
} from "../esocial/tabelasCat";
import { dadosParaS2210 } from "./consultas";
import { CAT_INICIAL, CAT_OBITO, montarS2210, normalizarCid, reciboValido } from "./dominio";
import { buscarNaTabela } from "./tabelas";

/**
 * Ações da CAT. Registrar e gerar o evento é do time técnico; apagar é só do
 * administrador. A ação nunca assina nem transmite: o evento sai pronto para
 * assinar, como os demais do módulo eSocial.
 *
 * O formulário guarda o que o profissional informou, mesmo incompleto: a CAT
 * nasce no dia do acidente e o atestado médico costuma chegar depois. Quem
 * barra o que o leiaute não aceita é a geração do evento, que lista cada
 * pendência com o campo a que ela se refere.
 */

export interface EstadoDaAcao {
    ok: boolean;
    mensagem?: string;
    erros?: string[];
    /** id da CAT salva, para o formulário abrir a página dela */
    id?: string;
}

function falha(e: unknown): EstadoDaAcao {
    if (e instanceof SemPermissaoError) return { ok: false, erros: [e.message] };
    console.error("[sst/cat] ação falhou:", e instanceof Error ? e.message : e);
    return { ok: false, erros: ["Não foi possível concluir. Tente de novo."] };
}

const campo = (f: FormData, nome: string) => {
    const v = f.get(nome);
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
const dia = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00-03:00`) : null);
const inteiro = (v: string | undefined) => (v !== undefined && /^-?\d+$/.test(v) ? Number(v) : null);
const triestado = (v: string | undefined): boolean | null => (v === "1" ? true : v === "0" ? false : null);
const hora = (v: string | undefined) => (v ? v.replace(/\D/g, "") : null);

const revalidar = (trabalhadorId: string, catId?: string) => {
    revalidatePath("/admin/sst/cat");
    revalidatePath(`/admin/sst/cat/trabalhador/${trabalhadorId}`);
    revalidatePath(`/admin/sst/trabalhadores/${trabalhadorId}`);
    revalidatePath("/admin/sst/esocial");
    if (catId) revalidatePath(`/admin/sst/cat/${catId}`);
};

export async function salvarCat(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "registrar CAT");
    const r = await gravarCat(form);
    // o redirect lança uma exceção própria do Next: tem de ficar fora do try da gravação
    if (r.ok && r.id) redirect(`/admin/sst/cat/${r.id}`);
    return r;
}

async function gravarCat(form: FormData): Promise<EstadoDaAcao> {
    try {
        const id = campo(form, "id");
        const trabalhadorId = campo(form, "trabalhadorId");
        if (!trabalhadorId) return { ok: false, erros: ["Trabalhador não informado."] };
        const trabalhador = await prisma.sstTrabalhador.findUnique({ where: { id: trabalhadorId }, select: { id: true } });
        if (!trabalhador) return { ok: false, erros: ["Trabalhador não encontrado."] };

        const erros: string[] = [];
        const tipoAcidente = inteiro(campo(form, "tipoAcidente"));
        if (tipoAcidente === null || ![1, 2, 3].includes(tipoAcidente)) erros.push("Escolha o tipo de acidente.");
        const dataAcidente = dia(campo(form, "dataAcidente"));
        if (!dataAcidente) erros.push("Informe a data do acidente.");
        const tipoCat = inteiro(campo(form, "tipoCat")) ?? CAT_INICIAL;
        if (![1, 2, 3].includes(tipoCat)) erros.push("Escolha o tipo de CAT.");

        const horaAcidente = hora(campo(form, "horaAcidente"));
        const horasAntes = hora(campo(form, "horasTrabalhadasAntes"));
        const horaAtend = hora(campo(form, "horaAtendimento"));
        for (const [valor, nome] of [[horaAcidente, "hora do acidente"], [horasAntes, "horas trabalhadas antes do acidente"], [horaAtend, "hora do atendimento"]] as const) {
            if (valor && !/^\d{4}$/.test(valor)) erros.push(`Preencha a ${nome} com quatro dígitos (HHMM).`);
        }

        const obito = tipoCat === CAT_OBITO || triestado(campo(form, "obito")) === true;
        const dataObito = dia(campo(form, "dataObito"));
        if (campo(form, "dataObito") && !dataObito) erros.push("Data do óbito inválida.");

        const origemId = campo(form, "catOrigemId") ?? null;
        if (tipoCat === CAT_INICIAL && origemId) erros.push("A CAT inicial não tem CAT de origem.");
        if (origemId) {
            const o = await prisma.sstCat.findUnique({ where: { id: origemId }, select: { trabalhadorId: true } });
            if (!o || o.trabalhadorId !== trabalhadorId) erros.push("A CAT de origem tem de ser do mesmo trabalhador.");
            if (id && origemId === id) erros.push("Uma CAT não pode ser origem dela mesma.");
        }

        const cid = campo(form, "cid");
        const outras = [
            [campo(form, "dataAtendimento"), "data do atendimento"],
            [campo(form, "ultimoDiaTrabalhado"), "último dia trabalhado"],
        ] as const;
        for (const [v, nome] of outras) if (v && !dia(v)) erros.push(`Data inválida: ${nome}.`);
        if (erros.length || !dataAcidente || tipoAcidente === null) return { ok: false, erros };

        const duracao = inteiro(campo(form, "duracaoTratamento"));
        const dados = {
            trabalhadorId,
            tipoCat,
            catOrigemId: origemId,
            tipoAcidente,
            dataAcidente,
            // doença ocupacional não leva hora nem horas trabalhadas (MOS 4.2)
            horaAcidente: tipoAcidente === 2 ? null : horaAcidente,
            horasTrabalhadasAntes: tipoAcidente === 2 ? null : horasAntes,
            obito,
            dataObito: obito ? dataObito : null,
            comunicouPolicia: triestado(campo(form, "comunicouPolicia")) === true,
            situacaoGeradora: campo(form, "situacaoGeradora") ?? null,
            iniciativa: inteiro(campo(form, "iniciativa")) ?? 1,
            observacao: campo(form, "observacao") ?? null,
            ultimoDiaTrabalhado: dia(campo(form, "ultimoDiaTrabalhado")),
            houveAfastamento: triestado(campo(form, "houveAfastamento")),
            tipoLocal: inteiro(campo(form, "tipoLocal")),
            descricaoLocal: campo(form, "descricaoLocal") ?? null,
            tipoLogradouro: campo(form, "tipoLogradouro")?.toUpperCase() ?? null,
            logradouro: campo(form, "logradouro") ?? null,
            numeroLogradouro: campo(form, "numeroLogradouro") ?? null,
            complementoLocal: campo(form, "complementoLocal") ?? null,
            bairro: campo(form, "bairro") ?? null,
            cep: campo(form, "cep")?.replace(/\D/g, "") || null,
            codigoMunicipio: campo(form, "codigoMunicipio")?.replace(/\D/g, "") || null,
            uf: campo(form, "uf")?.toUpperCase() ?? null,
            pais: campo(form, "pais")?.replace(/\D/g, "") || null,
            codigoPostal: campo(form, "codigoPostal") ?? null,
            localTipoInscricao: inteiro(campo(form, "localTipoInscricao")),
            localInscricao: campo(form, "localInscricao")?.replace(/\D/g, "") || null,
            parteAtingida: campo(form, "parteAtingida") ?? null,
            lateralidade: inteiro(campo(form, "lateralidade")),
            agenteCausador: campo(form, "agenteCausador") ?? null,
            dataAtendimento: dia(campo(form, "dataAtendimento")),
            horaAtendimento: horaAtend,
            internacao: triestado(campo(form, "internacao")),
            duracaoTratamento: duracao,
            afastamento: triestado(campo(form, "afastamento")),
            naturezaLesao: campo(form, "naturezaLesao") ?? null,
            complementoLesao: campo(form, "complementoLesao") ?? null,
            diagnosticoProvavel: campo(form, "diagnosticoProvavel") ?? null,
            cid: cid ? normalizarCid(cid) : null,
            observacaoMedica: campo(form, "observacaoMedica") ?? null,
            emitenteNome: campo(form, "emitenteNome") ?? null,
            emitenteOrgao: inteiro(campo(form, "emitenteOrgao")),
            emitenteRegistro: campo(form, "emitenteRegistro") ?? null,
            emitenteUf: campo(form, "emitenteUf")?.toUpperCase() ?? null,
        };

        if (id) {
            const atual = await prisma.sstCat.findUnique({ where: { id }, select: { trabalhadorId: true } });
            if (!atual || atual.trabalhadorId !== trabalhadorId) return { ok: false, erros: ["CAT não encontrada para este trabalhador."] };
            await prisma.sstCat.update({ where: { id }, data: dados });
            revalidar(trabalhadorId, id);
            return { ok: true, id, mensagem: "CAT atualizada." };
        }
        const criada = await prisma.sstCat.create({ data: dados, select: { id: true } });
        revalidar(trabalhadorId, criada.id);
        return { ok: true, id: criada.id, mensagem: "CAT registrada." };
    } catch (e) {
        return falha(e);
    }
}

export async function excluirCat(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar CAT");
    try {
        const c = await prisma.sstCat.findUnique({
            where: { id },
            select: {
                trabalhadorId: true,
                derivadas: { select: { id: true } },
                eventos: { select: { id: true, status: true } },
            },
        });
        if (!c) return { ok: false, erros: ["CAT não encontrada."] };
        if (c.derivadas.length > 0) {
            return { ok: false, erros: ["Há reabertura ou comunicação de óbito apoiada nesta CAT. Apague essas antes."] };
        }
        if (c.eventos.some((e) => e.status !== "GERADO")) {
            return {
                ok: false,
                erros: ["O evento desta CAT já foi transmitido: apagar a CAT apagaria o recibo. Para desfazer, use o S-3000 (exclusão) no eSocial."],
            };
        }
        // eventos só gerados, nunca transmitidos, não têm recibo a preservar
        await prisma.$transaction([
            prisma.sstEventoEsocial.deleteMany({ where: { catId: id } }),
            prisma.sstCat.delete({ where: { id } }),
        ]);
        revalidar(c.trabalhadorId);
        return { ok: true, mensagem: "CAT apagada." };
    } catch (e) {
        return falha(e);
    }
}

export async function gerarEventoS2210(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "gerar evento S-2210");
    try {
        const catId = campo(form, "catId");
        if (!catId) return { ok: false, erros: ["CAT não informada."] };
        const cat = await prisma.sstCat.findUnique({
            where: { id: catId },
            select: {
                trabalhadorId: true,
                trabalhador: { select: { empresaId: true } },
                eventos: { where: { tipo: "S_2210" }, select: { status: true, reciboRetorno: true } },
            },
        });
        if (!cat) return { ok: false, erros: ["CAT não encontrada."] };

        const recibo = campo(form, "numeroRecibo");
        if (recibo) {
            if (!reciboValido(recibo)) {
                return { ok: false, erros: ["O recibo tem 23 posições, no formato 1.x.xxxxxxxxxxxxxxxxxxx."] };
            }
            if (!cat.eventos.some((e) => e.status === "ACEITO" && e.reciboRetorno === recibo)) {
                return { ok: false, erros: ["Este recibo não é de um evento desta CAT aceito pelo eSocial. Marque o evento como aceito, com o recibo, antes de retificar."] };
            }
        } else if (cat.eventos.some((e) => e.status !== "REJEITADO")) {
            return {
                ok: false,
                erros: ["Esta CAT já tem evento gerado. Para corrigir um evento já aceito, gere a retificação; um evento só gerado, apague e gere de novo."],
            };
        }

        const dados = await dadosParaS2210(catId, {
            ambiente: campo(form, "ambiente") === "1" ? AMBIENTE_PRODUCAO : AMBIENTE_PRODUCAO_RESTRITA,
            sequencial: await proximoSequencial(cat.trabalhador.empresaId),
            retificacao: recibo ? { recibo } : undefined,
        });
        if (!dados) return { ok: false, erros: ["CAT não encontrada."] };

        const montagem = montarS2210(dados);
        if (!montagem.xml || !montagem.idEvento) {
            return { ok: false, erros: montagem.pendencias.map((p) => `${p.campo}: ${p.mensagem}`) };
        }

        const usuario = await getCurrentUser();
        await prisma.sstEventoEsocial.create({
            data: {
                empresaId: cat.trabalhador.empresaId,
                tipo: "S_2210",
                trabalhadorId: cat.trabalhadorId,
                catId,
                idEvento: montagem.idEvento,
                ambiente: dados.ambiente,
                indicadorRetificacao: dados.indicadorRetificacao ?? 1,
                numeroRecibo: dados.numeroRecibo,
                versaoProcesso: dados.versaoProcesso,
                xml: montagem.xml,
                prazoDeEnvio: montagem.prazoDeEnvio,
                geradoPorId: usuario?.id ?? null,
            },
        });
        revalidar(cat.trabalhadorId, catId);
        revalidatePath(`/admin/sst/esocial/cliente/${cat.trabalhador.empresaId}`);
        return { ok: true, mensagem: "S-2210 gerado. O arquivo ainda precisa ser assinado com o certificado digital do empregador." };
    } catch (e) {
        return falha(e);
    }
}

/** Busca nas tabelas 13, 14, 15, 17 e 20 do leiaute (campos de código da CAT). */
export async function procurarNaTabelaCat(tabela: "parte" | "agente" | "situacao" | "lesao" | "logradouro", termo: string) {
    await exigirPapel(PAPEIS_TECNICOS, "consultar tabelas do eSocial");
    const itens =
        tabela === "parte"
            ? PARTES_DO_CORPO
            : tabela === "agente"
              ? tabela14e15()
              : tabela === "situacao"
                ? SITUACOES_GERADORAS
                : tabela === "lesao"
                  ? NATUREZAS_DA_LESAO
                  : TIPOS_DE_LOGRADOURO;
    const daTabela15 = new Set(SITUACOES_GERADORAS.map((i) => i.codigo));
    return buscarNaTabela(itens, termo, 25).map((i) => ({
        codigo: i.codigo,
        nome: tabela === "agente" && daTabela15.has(i.codigo) ? `${i.descricao} [Tabela 15]` : i.descricao,
    }));
}

/** O agente causador aceita a Tabela 14 e, em doença ou acidente antigo, a 15. */
const tabela14e15 = () => [...AGENTES_CAUSADORES, ...SITUACOES_GERADORAS];
