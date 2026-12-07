import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AMBIENTE_PRODUCAO_RESTRITA } from "../esocial/dominio";
import { VERSAO_PROCESSO } from "../esocial/consultas";
import { reciboDaCat, situacaoDaCat, type CatDados, type DadosS2210 } from "./dominio";

export const POR_PAGINA = 20;

export interface FiltrosCat {
    busca?: string;
    empresaId?: string;
    /** "sem_evento" | "a_assinar" | "rejeitada": filtro pela situação derivada dos eventos */
    situacao?: string;
    pagina: number;
}

const CAMPOS_DADOS = {
    tipoCat: true,
    tipoAcidente: true,
    dataAcidente: true,
    horaAcidente: true,
    horasTrabalhadasAntes: true,
    obito: true,
    dataObito: true,
    comunicouPolicia: true,
    situacaoGeradora: true,
    iniciativa: true,
    observacao: true,
    ultimoDiaTrabalhado: true,
    houveAfastamento: true,
    tipoLocal: true,
    descricaoLocal: true,
    tipoLogradouro: true,
    logradouro: true,
    numeroLogradouro: true,
    complementoLocal: true,
    bairro: true,
    cep: true,
    codigoMunicipio: true,
    uf: true,
    pais: true,
    codigoPostal: true,
    localTipoInscricao: true,
    localInscricao: true,
    parteAtingida: true,
    lateralidade: true,
    agenteCausador: true,
    dataAtendimento: true,
    horaAtendimento: true,
    internacao: true,
    duracaoTratamento: true,
    afastamento: true,
    naturezaLesao: true,
    complementoLesao: true,
    diagnosticoProvavel: true,
    cid: true,
    observacaoMedica: true,
    emitenteNome: true,
    emitenteOrgao: true,
    emitenteRegistro: true,
    emitenteUf: true,
} satisfies Prisma.SstCatSelect;

const EVENTOS = {
    select: { id: true, status: true, indicadorRetificacao: true, reciboRetorno: true, prazoDeEnvio: true, createdAt: true },
    orderBy: { createdAt: "desc" as const },
};

/** Lista de CATs, da mais recente para a mais antiga. */
export async function listarCats(f: FiltrosCat) {
    const busca = f.busca?.trim();
    const where: Prisma.SstCatWhereInput = {
        ...(f.empresaId ? { trabalhador: { empresaId: f.empresaId } } : {}),
        ...(busca ? { trabalhador: { ...(f.empresaId ? { empresaId: f.empresaId } : {}), nome: { contains: busca, mode: "insensitive" } } } : {}),
    };
    const linhas = await prisma.sstCat.findMany({
        where,
        select: {
            id: true,
            tipoCat: true,
            tipoAcidente: true,
            dataAcidente: true,
            obito: true,
            dataObito: true,
            cid: true,
            trabalhador: { select: { id: true, nome: true, empresa: { select: { id: true, nome: true } } } },
            eventos: { ...EVENTOS, where: { tipo: "S_2210" } },
        },
        orderBy: [{ dataAcidente: "desc" }, { createdAt: "desc" }],
        take: 500,
    });
    const comSituacao = linhas.map((l) => ({ ...l, situacao: situacaoDaCat(l.eventos), recibo: reciboDaCat(l.eventos) }));
    const filtradas =
        f.situacao === "sem_evento"
            ? comSituacao.filter((l) => l.situacao === "SEM_EVENTO")
            : f.situacao === "a_assinar"
              ? comSituacao.filter((l) => l.situacao === "A_ASSINAR")
              : f.situacao === "rejeitada"
                ? comSituacao.filter((l) => l.situacao === "REJEITADA")
                : comSituacao;
    const total = filtradas.length;
    const itens = filtradas.slice((f.pagina - 1) * POR_PAGINA, f.pagina * POR_PAGINA);
    return { itens, total, paginas: Math.max(1, Math.ceil(total / POR_PAGINA)) };
}

export async function resumoDeCats() {
    const todas = await prisma.sstCat.findMany({
        select: { id: true, obito: true, dataAcidente: true, eventos: { ...EVENTOS, where: { tipo: "S_2210" } } },
    });
    const situacoes = todas.map((c) => situacaoDaCat(c.eventos));
    return {
        total: todas.length,
        semEvento: situacoes.filter((s) => s === "SEM_EVENTO").length,
        aAssinar: situacoes.filter((s) => s === "A_ASSINAR").length,
        rejeitadas: situacoes.filter((s) => s === "REJEITADA").length,
        comObito: todas.filter((c) => c.obito).length,
    };
}

export async function buscarCat(id: string) {
    const c = await prisma.sstCat.findUnique({
        where: { id },
        select: {
            id: true,
            ...CAMPOS_DADOS,
            createdAt: true,
            updatedAt: true,
            catOrigemId: true,
            catOrigem: { select: { id: true, tipoCat: true, dataAcidente: true } },
            derivadas: { select: { id: true, tipoCat: true, dataAcidente: true }, orderBy: { createdAt: "asc" } },
            trabalhador: {
                select: {
                    id: true,
                    nome: true,
                    cpf: true,
                    matricula: true,
                    cargo: true,
                    setor: true,
                    dataNascimento: true,
                    dataAdmissao: true,
                    empresa: { select: { id: true, nome: true, cpfCnpj: true } },
                },
            },
            eventos: {
                where: { tipo: "S_2210" },
                select: {
                    id: true,
                    idEvento: true,
                    status: true,
                    indicadorRetificacao: true,
                    numeroRecibo: true,
                    reciboRetorno: true,
                    prazoDeEnvio: true,
                    enviadoEm: true,
                    ambiente: true,
                    createdAt: true,
                },
                orderBy: { createdAt: "desc" },
            },
        },
    });
    if (!c) return null;
    return { ...c, situacao: situacaoDaCat(c.eventos), recibo: reciboDaCat(c.eventos) };
}

/** Outras CATs do trabalhador: candidatas a origem de uma reabertura ou de um óbito. */
export async function catsDoTrabalhador(trabalhadorId: string, exceto?: string) {
    return prisma.sstCat.findMany({
        where: { trabalhadorId, ...(exceto ? { id: { not: exceto } } : {}) },
        select: { id: true, tipoCat: true, dataAcidente: true },
        orderBy: { dataAcidente: "desc" },
    });
}

export async function trabalhadoresParaCat() {
    return prisma.sstTrabalhador.findMany({
        select: { id: true, nome: true, matricula: true, empresa: { select: { nome: true } } },
        orderBy: [{ empresa: { nome: "asc" } }, { nome: "asc" }],
        take: 2000,
    });
}

export async function contextoDoTrabalhador(trabalhadorId: string) {
    return prisma.sstTrabalhador.findUnique({
        where: { id: trabalhadorId },
        select: {
            id: true,
            nome: true,
            cargo: true,
            setor: true,
            dataAdmissao: true,
            dataDemissao: true,
            empresa: { select: { id: true, nome: true, cpfCnpj: true } },
        },
    });
}

export async function catsDoTrabalhadorComSituacao(trabalhadorId: string) {
    const lista = await prisma.sstCat.findMany({
        where: { trabalhadorId },
        select: {
            id: true,
            tipoCat: true,
            tipoAcidente: true,
            dataAcidente: true,
            obito: true,
            eventos: { ...EVENTOS, where: { tipo: "S_2210" } },
        },
        orderBy: { dataAcidente: "desc" },
    });
    return lista.map((l) => ({ ...l, situacao: situacaoDaCat(l.eventos), recibo: reciboDaCat(l.eventos) }));
}

/**
 * Monta os dados do S-2210 de uma CAT: o empregador é o cliente do
 * trabalhador, e a origem, quando há, leva o recibo aceito mais recente.
 */
export async function dadosParaS2210(
    catId: string,
    opcoes: { ambiente?: number; sequencial?: number; geradoEm?: Date; retificacao?: { recibo: string } } = {},
): Promise<DadosS2210 | null> {
    const c = await prisma.sstCat.findUnique({
        where: { id: catId },
        select: {
            ...CAMPOS_DADOS,
            catOrigem: {
                select: {
                    dataAcidente: true,
                    ultimoDiaTrabalhado: true,
                    eventos: { where: { tipo: "S_2210" }, select: { status: true, reciboRetorno: true, createdAt: true } },
                },
            },
            trabalhador: {
                select: {
                    cpf: true,
                    matricula: true,
                    dataAdmissao: true,
                    empresa: { select: { cpfCnpj: true, tipoPessoa: true, naturezaJuridica: true } },
                },
            },
        },
    });
    if (!c) return null;
    const { catOrigem, trabalhador, ...dados } = c;
    const inscricao = (trabalhador.empresa.cpfCnpj ?? "").replace(/\D/g, "");
    const cat: CatDados = dados;
    return {
        empregador: {
            tipoInscricao: inscricao.length === 11 ? 2 : 1,
            inscricao,
            naturezaJuridica: trabalhador.empresa.naturezaJuridica,
        },
        vinculo: { cpf: trabalhador.cpf, matricula: trabalhador.matricula },
        dataAdmissao: trabalhador.dataAdmissao,
        cat,
        origem: catOrigem
            ? {
                  dataAcidente: catOrigem.dataAcidente,
                  ultimoDiaTrabalhado: catOrigem.ultimoDiaTrabalhado,
                  recibo: reciboDaCat(catOrigem.eventos),
              }
            : null,
        ambiente: opcoes.ambiente ?? AMBIENTE_PRODUCAO_RESTRITA,
        versaoProcesso: VERSAO_PROCESSO,
        indicadorRetificacao: opcoes.retificacao ? 2 : 1,
        numeroRecibo: opcoes.retificacao?.recibo ?? null,
        geradoEm: opcoes.geradoEm ?? new Date(),
        sequencial: opcoes.sequencial ?? 1,
    };
}
