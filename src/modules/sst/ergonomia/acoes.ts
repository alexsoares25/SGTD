"use server";

import { Prisma } from "@prisma/client";
import type { AbordagemErgonomicaSst, GatilhoAetSst, PorteEmpresaSst, ResultadoVerificacaoSst, StatusPgr, TipoErgonomiaSst } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, SemPermissaoError } from "@/modules/auth/permissoes";
import { STATUS_PGR } from "../dominio";
import { dadosDaSituacao, buscarErgonomia } from "./consultas";
import {
    ABORDAGENS,
    acoesDaSituacao,
    formatarCodigo,
    GATILHOS,
    ITEM_POR_CHAVE,
    PORTES,
    RESULTADOS,
    riscoParaInventario,
    TIPOS,
    verificarSituacao,
} from "./dominio";

/**
 * Ações da AEP/AET. Elaborar é do time técnico; apagar é só do
 * administrador: o relatório da AET tem de ficar à disposição por 20 anos
 * (NR-17, item 17.3.7), e sumir com ele é descumprir a norma.
 */

export interface EstadoDaAcao {
    ok: boolean;
    mensagem?: string;
    erros?: string[];
}

function falha(e: unknown): EstadoDaAcao {
    if (e instanceof SemPermissaoError) return { ok: false, erros: [e.message] };
    console.error("[sst/ergonomia] ação falhou:", e instanceof Error ? e.message : e);
    return { ok: false, erros: ["Não foi possível salvar. Tente de novo."] };
}

const campo = (f: FormData, nome: string) => {
    const v = f.get(nome);
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
const marcado = (f: FormData, nome: string) => f.get(nome) === "on" || f.get(nome) === "true";
/** "2026-10-20" do campo de data = meio-dia em Brasília (meia-noite UTC cairia no dia anterior). */
const dia = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00-03:00`) : null);

/** Booleano de três estados: "" (não verificado), "sim" ou "nao". */
const tri = (f: FormData, nome: string): boolean | null => {
    const v = campo(f, nome);
    return v === "sim" ? true : v === "nao" ? false : null;
};

/** Inteiro opcional dentro de [min, max]; devolve o erro em vez de lançar. */
function inteiro(f: FormData, nome: string, rotulo: string, min: number, max: number, erros: string[]): number | null {
    const v = campo(f, nome);
    if (v === undefined) return null;
    const n = Number(v.replace(",", "."));
    if (!Number.isInteger(n) || n < min || n > max) {
        erros.push(`${rotulo}: informe um número inteiro entre ${min} e ${max}.`);
        return null;
    }
    return n;
}

function decimal(f: FormData, nome: string, rotulo: string, min: number, max: number, erros: string[]): number | null {
    const v = campo(f, nome);
    if (v === undefined) return null;
    const n = Number(v.replace(",", "."));
    if (!Number.isFinite(n) || n < min || n > max) {
        erros.push(`${rotulo}: informe um número entre ${min} e ${max}.`);
        return null;
    }
    return Math.round(n * 10) / 10;
}

const revalidar = (id?: string) => {
    revalidatePath("/admin/sst/ergonomia");
    if (id) {
        revalidatePath(`/admin/sst/ergonomia/${id}`);
        revalidatePath(`/admin/sst/ergonomia/${id}/documento`);
    }
};

const lista = <T extends string>(f: FormData, nome: string, validos: readonly T[]): T[] =>
    f.getAll(nome).filter((v): v is T => typeof v === "string" && (validos as readonly string[]).includes(v));

export async function salvarErgonomia(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar AEP/AET");
    const id = campo(form, "id");
    let destino: string;
    try {
        const erros: string[] = [];

        const empresaId = campo(form, "empresaId");
        if (!empresaId) erros.push("Escolha o cliente.");
        const estabelecimento = campo(form, "estabelecimento");
        if (!estabelecimento || estabelecimento.length < 2) erros.push("Informe o estabelecimento.");
        const status = (campo(form, "status") ?? "RASCUNHO") as StatusPgr;
        if (!STATUS_PGR.includes(status)) erros.push("Situação inválida.");
        const porte = (campo(form, "porte") ?? "DEMAIS") as PorteEmpresaSst;
        if (!PORTES.includes(porte)) erros.push("Porte da empresa inválido.");
        const numeroEmpregados = inteiro(form, "numeroEmpregados", "Número de empregados", 0, 1_000_000, erros);

        let tipo: TipoErgonomiaSst;
        if (id) {
            // o tipo faz parte do código (AEP-… / AET-…) e não muda depois de criado
            const atual = await prisma.sstErgonomia.findUnique({ where: { id }, select: { tipo: true } });
            if (!atual) return { ok: false, erros: ["Documento não encontrado."] };
            tipo = atual.tipo;
        } else {
            const t = campo(form, "tipo") as TipoErgonomiaSst | undefined;
            if (!t || !TIPOS.includes(t)) {
                erros.push("Escolha AEP ou AET.");
                tipo = "AEP";
            } else tipo = t;
        }

        const inicio = dia(campo(form, "avaliacaoInicio"));
        const fim = dia(campo(form, "avaliacaoFim"));
        if (inicio && fim && fim < inicio) erros.push("O fim da avaliação é anterior ao início.");

        if (erros.length || !empresaId || !estabelecimento) return { ok: false, erros };

        const pgrId = campo(form, "pgrId") ?? null;
        if (pgrId) {
            const p = await prisma.sstPgr.findFirst({ where: { id: pgrId, empresaId }, select: { id: true } });
            if (!p) return { ok: false, erros: ["O PGR escolhido não é deste cliente."] };
        }

        const restituicaoEm = dia(campo(form, "restituicaoEm"));
        const abordagens = lista<AbordagemErgonomicaSst>(form, "abordagens", ABORDAGENS);
        const gatilhos = tipo === "AET" ? lista<GatilhoAetSst>(form, "gatilhos", GATILHOS) : [];

        const dados = {
            empresaId,
            pgrId,
            estabelecimento,
            porte,
            numeroEmpregados,
            status,
            responsavelId: campo(form, "responsavelId") ?? null,
            elaboradoPor: campo(form, "elaboradoPor") ?? null,
            formacao: campo(form, "formacao") ?? null,
            registroProfissional: campo(form, "registroProfissional") ?? null,
            avaliacaoInicio: inicio,
            avaliacaoFim: fim,
            dataEmissao: dia(campo(form, "dataEmissao")),
            reavaliarAte: dia(campo(form, "reavaliarAte")),
            abordagens,
            gatilhos,
            gatilhoDescricao: tipo === "AET" ? (campo(form, "gatilhoDescricao") ?? null) : null,
            trabalhadoresOuvidos: marcado(form, "trabalhadoresOuvidos"),
            ouvidosDescricao: campo(form, "ouvidosDescricao") ?? null,
            objetivo: campo(form, "objetivo") ?? null,
            metodologia: campo(form, "metodologia") ?? null,
            etapaDemanda: campo(form, "etapaDemanda") ?? null,
            etapaFuncionamento: campo(form, "etapaFuncionamento") ?? null,
            diagnostico: campo(form, "diagnostico") ?? null,
            recomendacoes: campo(form, "recomendacoes") ?? null,
            restituicao: campo(form, "restituicao") ?? null,
            restituicaoEm,
            conclusao: campo(form, "conclusao") ?? null,
            observacoes: campo(form, "observacoes") ?? null,
        };

        if (id) {
            await prisma.sstErgonomia.update({ where: { id }, data: dados });
            destino = id;
        } else {
            const ano = new Date().getFullYear();
            // dois cadastros ao mesmo tempo podem pegar o mesmo número: a
            // chave única (tipo, ano, sequencial) recusa o segundo, que tenta de novo
            let criado: { id: string } | null = null;
            for (let tentativa = 0; tentativa < 3 && !criado; tentativa++) {
                try {
                    criado = await prisma.$transaction(async (tx) => {
                        const ultimo = await tx.sstErgonomia.aggregate({ where: { tipo, anoReferencia: ano }, _max: { numeroSequencial: true } });
                        const sequencial = (ultimo._max.numeroSequencial ?? 0) + 1;
                        return tx.sstErgonomia.create({
                            data: { ...dados, tipo, codigo: formatarCodigo(tipo, ano, sequencial), anoReferencia: ano, numeroSequencial: sequencial },
                            select: { id: true },
                        });
                    });
                } catch (e) {
                    if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
                }
            }
            if (!criado) throw new Error("não conseguiu numerar a AEP/AET");
            destino = criado.id;
        }
    } catch (e) {
        return falha(e);
    }
    revalidar(destino);
    redirect(`/admin/sst/ergonomia/${destino}`);
}

/**
 * Cria uma situação de trabalho para cada grupo homogêneo do PGR ligado que
 * ainda não tem uma. Idempotente: roda de novo depois de o PGR ganhar grupos
 * e só acrescenta o que falta.
 */
export async function trazerGruposDoPgr(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar AEP/AET");
    try {
        const e = await prisma.sstErgonomia.findUnique({
            where: { id },
            select: {
                situacoes: { select: { gheId: true, ordem: true } },
                pgr: { select: { ghes: { orderBy: { ordem: "asc" }, select: { id: true, setor: true, cargo: true, descricaoAtividades: true, numeroTrabalhadores: true } } } },
            },
        });
        if (!e) return { ok: false, erros: ["Documento não encontrado."] };
        if (!e.pgr) return { ok: false, erros: ["Sem PGR ligado não há grupos para trazer. Ligue um PGR na edição."] };

        const jaTem = new Set(e.situacoes.map((s) => s.gheId).filter(Boolean));
        const faltam = e.pgr.ghes.filter((g) => !jaTem.has(g.id));
        if (!faltam.length) return { ok: true, mensagem: "Todos os grupos do PGR já têm uma situação de trabalho." };

        const base = Math.max(0, ...e.situacoes.map((s) => s.ordem));
        await prisma.sstErgonomiaSituacao.createMany({
            data: faltam.map((g, i) => ({
                ergonomiaId: id,
                gheId: g.id,
                ordem: base + i + 1,
                nome: `${g.setor} — ${g.cargo}`,
                descricao: g.descricaoAtividades,
                trabalhadoresExpostos: g.numeroTrabalhadores,
            })),
        });
        revalidar(id);
        return { ok: true, mensagem: `${faltam.length} situação(ões) criada(s) a partir dos grupos do PGR. Abra cada uma para registrar as medições e verificar os requisitos.` };
    } catch (e) {
        return falha(e);
    }
}

export async function salvarSituacao(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar AEP/AET");
    try {
        const ergonomiaId = campo(form, "ergonomiaId");
        if (!ergonomiaId) return { ok: false, erros: ["Documento não informado."] };
        const doc = await prisma.sstErgonomia.findUnique({ where: { id: ergonomiaId }, select: { id: true, pgrId: true } });
        if (!doc) return { ok: false, erros: ["Documento não encontrado."] };

        const erros: string[] = [];
        const nome = campo(form, "nome");
        if (!nome || nome.length < 2) erros.push("Dê um nome à situação de trabalho.");

        const gheId = campo(form, "gheId") ?? null;
        if (gheId) {
            const g = doc.pgrId ? await prisma.sstGhe.findFirst({ where: { id: gheId, pgrId: doc.pgrId }, select: { id: true } }) : null;
            if (!g) erros.push("O grupo escolhido não é do PGR deste documento.");
        }

        const probabilidade = inteiro(form, "probabilidade", "Probabilidade", 1, 5, erros);
        const severidade = inteiro(form, "severidade", "Severidade", 1, 5, erros);
        if ((probabilidade === null) !== (severidade === null)) erros.push("Informe probabilidade e severidade juntas, ou nenhuma das duas.");

        const teleatendimento = marcado(form, "teleatendimento");
        const climatizado = marcado(form, "ambienteClimatizado");

        const dados = {
            nome: nome ?? "",
            gheId,
            descricao: campo(form, "descricao") ?? null,
            trabalhadoresExpostos: inteiro(form, "trabalhadoresExpostos", "Trabalhadores expostos", 0, 1_000_000, erros),
            prevPausas: marcado(form, "prevPausas"),
            prevAlternancia: marcado(form, "prevAlternancia"),
            prevForma: marcado(form, "prevForma"),
            prevOutras: marcado(form, "prevOutras"),
            pausasForaDoPosto: tri(form, "pausasForaDoPosto"),
            pausasSemAumentoCadencia: tri(form, "pausasSemAumentoCadencia"),
            medidasDescricao: campo(form, "medidasDescricao") ?? null,
            manuseioCargas: marcado(form, "manuseioCargas"),
            alcanceHorizontalCm: inteiro(form, "alcanceHorizontalCm", "Alcance horizontal", 0, 400, erros),
            exigeAtencaoConstante: marcado(form, "exigeAtencaoConstante"),
            ruidoDbA: decimal(form, "ruidoDbA", "Ruído de fundo", 0, 200, erros),
            ruidoNormaEspecifica: marcado(form, "ruidoNormaEspecifica"),
            temperaturaC: decimal(form, "temperaturaC", "Temperatura", -30, 80, erros),
            ambienteClimatizado: climatizado,
            teleatendimento,
            teleMinutosDia: inteiro(form, "teleMinutosDia", "Tempo diário de teleatendimento", 0, 1440, erros),
            teleMinutosSemana: inteiro(form, "teleMinutosSemana", "Tempo semanal de teleatendimento", 0, 10080, erros),
            telePausas: inteiro(form, "telePausas", "Número de pausas", 0, 20, erros),
            telePausaMinutos: inteiro(form, "telePausaMinutos", "Duração de cada pausa", 0, 240, erros),
            teleIntervaloMinutos: inteiro(form, "teleIntervaloMinutos", "Intervalo para repouso e alimentação", 0, 240, erros),
            teleTreinoInicialMin: inteiro(form, "teleTreinoInicialMin", "Treinamento inicial", 0, 2400, erros),
            teleTreinoPeriodicoMeses: inteiro(form, "teleTreinoPeriodicoMeses", "Periodicidade do treinamento", 0, 120, erros),
            probabilidade,
            severidade,
            diagnostico: campo(form, "diagnostico") ?? null,
            recomendacoes: campo(form, "recomendacoes") ?? null,
        };
        if (erros.length) return { ok: false, erros };

        const situacaoId = campo(form, "situacaoId");
        if (situacaoId) {
            const atual = await prisma.sstErgonomiaSituacao.findFirst({ where: { id: situacaoId, ergonomiaId }, select: { id: true } });
            if (!atual) return { ok: false, erros: ["Situação não encontrada."] };
            await prisma.sstErgonomiaSituacao.update({ where: { id: situacaoId }, data: dados });
        } else {
            const ultima = await prisma.sstErgonomiaSituacao.aggregate({ where: { ergonomiaId }, _max: { ordem: true } });
            await prisma.sstErgonomiaSituacao.create({ data: { ...dados, ergonomiaId, ordem: (ultima._max.ordem ?? 0) + 1 } });
        }
        revalidar(ergonomiaId);
        return { ok: true, mensagem: situacaoId ? "Situação atualizada." : "Situação criada." };
    } catch (e) {
        return falha(e);
    }
}

export async function removerSituacao(situacaoId: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar AEP/AET");
    try {
        const s = await prisma.sstErgonomiaSituacao.delete({ where: { id: situacaoId }, select: { ergonomiaId: true } });
        revalidar(s.ergonomiaId);
        return { ok: true, mensagem: "Situação retirada." };
    } catch (e) {
        return falha(e);
    }
}

/**
 * Grava as respostas aos requisitos da NR-17 de uma situação. Cada requisito
 * chega como `r:<chave>` (resultado) e `o:<chave>` (observação). Chave fora
 * do catálogo e resultado fora da lista são recusados — nada entra no laudo
 * que a norma não tenha.
 */
export async function salvarVerificacoes(_: EstadoDaAcao, form: FormData): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar AEP/AET");
    try {
        const situacaoId = campo(form, "situacaoId");
        if (!situacaoId) return { ok: false, erros: ["Situação não informada."] };
        const s = await prisma.sstErgonomiaSituacao.findUnique({ where: { id: situacaoId }, select: { ergonomiaId: true } });
        if (!s) return { ok: false, erros: ["Situação não encontrada."] };

        const linhas: { item: string; resultado: ResultadoVerificacaoSst; observacao: string | null }[] = [];
        for (const [nome, valor] of form.entries()) {
            if (!nome.startsWith("r:") || typeof valor !== "string") continue;
            const chave = nome.slice(2);
            if (!ITEM_POR_CHAVE.has(chave)) return { ok: false, erros: [`Requisito desconhecido: ${chave}.`] };
            if (!(RESULTADOS as string[]).includes(valor)) return { ok: false, erros: [`Resultado inválido para ${chave}.`] };
            linhas.push({ item: chave, resultado: valor as ResultadoVerificacaoSst, observacao: campo(form, `o:${chave}`) ?? null });
        }

        await prisma.$transaction(
            linhas.map((l) =>
                prisma.sstErgonomiaVerificacao.upsert({
                    where: { situacaoId_item: { situacaoId, item: l.item } },
                    create: { situacaoId, item: l.item, resultado: l.resultado, observacao: l.observacao },
                    update: { resultado: l.resultado, observacao: l.observacao },
                }),
            ),
        );
        revalidar(s.ergonomiaId);
        return { ok: true, mensagem: "Verificação da NR-17 salva." };
    } catch (e) {
        return falha(e);
    }
}

/**
 * Leva a situação ao PGR: o risco entra no inventário do grupo (17.3.5,
 * alínea "a") e cada requisito não atendido vira ação do plano (17.3.6,
 * alínea "a").
 *
 * Idempotente. Rodar de novo atualiza o risco que já foi criado em vez de
 * duplicá-lo, e só acrescenta as ações que ainda não existem (a descrição
 * cita a norma e identifica a ação).
 */
export async function levarAoInventario(situacaoId: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "levar a avaliação ergonômica ao PGR");
    try {
        const s = await prisma.sstErgonomiaSituacao.findUnique({ where: { id: situacaoId }, select: { ergonomiaId: true } });
        if (!s) return { ok: false, erros: ["Situação não encontrada."] };
        const e = await buscarErgonomia(s.ergonomiaId);
        const sit = e?.situacoes.find((x) => x.id === situacaoId);
        if (!e || !sit) return { ok: false, erros: ["Situação não encontrada."] };

        if (!e.pgrId) return { ok: false, erros: ["Ligue o documento a um PGR (na edição) para levar a situação ao inventário."] };
        if (!sit.gheId) return { ok: false, erros: ["A situação precisa estar ligada a um grupo homogêneo do PGR: é nele que o risco entra."] };
        const grupo = await prisma.sstGhe.findFirst({ where: { id: sit.gheId, pgrId: e.pgrId }, select: { id: true } });
        if (!grupo) return { ok: false, erros: ["O grupo da situação não é do PGR ligado ao documento."] };

        const linhas = verificarSituacao(dadosDaSituacao(sit), { numeroEmpregados: e.numeroEmpregados }, sit.verificacoes);
        const risco = riscoParaInventario({ ...dadosDaSituacao(sit), ...sit }, linhas);
        if ("erro" in risco) return { ok: false, erros: [risco.erro] };

        const acoes = acoesDaSituacao(linhas, sit.nome);
        const pgrId = e.pgrId;

        const resultado = await prisma.$transaction(async (tx) => {
            const { tipo, perigo, fonteGeradora, possiveisDanos, avaliacaoQuantitativa, medidasExistentes, probabilidade, severidade, foraDoAnexoIv } = risco;
            const campos = { tipo, perigo, fonteGeradora, possiveisDanos, avaliacaoQuantitativa, medidasExistentes, probabilidade, severidade, foraDoAnexoIv };

            // o risco criado antes pode ter sido apagado do PGR: nesse caso cria de novo
            const existente = sit.riscoId ? await tx.sstRisco.findUnique({ where: { id: sit.riscoId }, select: { id: true } }) : null;
            const r = existente
                ? await tx.sstRisco.update({ where: { id: existente.id }, data: campos, select: { id: true } })
                : await tx.sstRisco.create({ data: { ...campos, gheId: grupo.id }, select: { id: true } });
            if (r.id !== sit.riscoId) await tx.sstErgonomiaSituacao.update({ where: { id: situacaoId }, data: { riscoId: r.id } });

            const jaTem = new Set(
                (await tx.sstAcao.findMany({ where: { pgrId, riscoId: r.id }, select: { descricao: true } })).map((a) => a.descricao),
            );
            const novas = acoes.filter((a) => !jaTem.has(a.descricao));
            if (novas.length) {
                await tx.sstAcao.createMany({ data: novas.map((a) => ({ pgrId, riscoId: r.id, descricao: a.descricao, hierarquia: a.hierarquia })) });
            }
            return { criado: !existente, acoes: novas.length };
        });

        revalidar(e.id);
        revalidatePath(`/admin/sst/${pgrId}`);
        return {
            ok: true,
            mensagem: `${resultado.criado ? "Risco ergonômico criado" : "Risco ergonômico atualizado"} no inventário do PGR. ${
                resultado.acoes ? `${resultado.acoes} ação(ões) nova(s) no plano de ação.` : "Nenhuma ação nova a acrescentar."
            }`,
        };
    } catch (e) {
        return falha(e);
    }
}

export async function registrarRevisao(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_TECNICOS, "revisar AEP/AET");
    try {
        const e = await prisma.sstErgonomia.update({
            where: { id },
            data: { revisao: { increment: 1 }, dataEmissao: new Date(), status: "VIGENTE" },
        });
        revalidar(id);
        return { ok: true, mensagem: `Revisão ${String(e.revisao).padStart(2, "0")} registrada. A NR-17 pede reavaliação quando muda a situação de trabalho: confira se as medições ainda valem.` };
    } catch (e) {
        return falha(e);
    }
}

export async function excluirErgonomia(id: string): Promise<EstadoDaAcao> {
    await exigirPapel(PAPEIS_QUE_APAGAM, "apagar AEP/AET");
    try {
        await prisma.sstErgonomia.delete({ where: { id } });
    } catch (e) {
        return falha(e);
    }
    revalidar();
    redirect("/admin/sst/ergonomia");
}
