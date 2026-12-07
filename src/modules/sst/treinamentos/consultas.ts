import type { Prisma, TipoTreinamentoSst } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
    conformidadeDeTreinamentos,
    pendenciasDoCertificado,
    situacaoDoTreinamento,
    validoAte,
    type LinhaDoExigido,
    type SituacaoDoTreinamento,
    type TreinamentoExigido,
} from "./dominio";

export const POR_PAGINA = 20;

export interface FiltrosTreinamento {
    busca?: string;
    empresaId?: string;
    tipo?: TipoTreinamentoSst;
    /** "vencidos" | "logo": só o registro mais recente de cada trabalhador e tema */
    situacao?: "vencidos" | "logo";
    /** certificado com pendência (1.7.1.1 e 1.7.3) */
    certificadoPendente?: boolean;
    pagina: number;
}

const CAMPOS_LISTA = {
    id: true,
    titulo: true,
    norma: true,
    tipo: true,
    dataRealizacao: true,
    aproveitamentoData: true,
    periodicidadeMeses: true,
    treinamentoId: true,
    trabalhadorId: true,
    conteudoProgramatico: true,
    cargaHoraria: true,
    local: true,
    instrutorNome: true,
    instrutorQualificacao: true,
    responsavelTecnicoNome: true,
    assinadoPeloTrabalhador: true,
    assinadoPeloResponsavel: true,
    entregueAoTrabalhador: true,
    copiaArquivada: true,
    trabalhador: { select: { id: true, nome: true, empresa: { select: { id: true, nome: true } } } },
} satisfies Prisma.SstTreinamentoRealizadoSelect;

const chaveDoTema = (r: { trabalhadorId: string; treinamentoId: string | null; titulo: string }) =>
    `${r.trabalhadorId}|${r.treinamentoId ?? r.titulo.trim().toLowerCase()}`;

function whereDe(f: FiltrosTreinamento): Prisma.SstTreinamentoRealizadoWhereInput {
    return {
        ...(f.tipo ? { tipo: f.tipo } : {}),
        ...(f.empresaId ? { trabalhador: { empresaId: f.empresaId } } : {}),
        ...(f.certificadoPendente
            ? {
                  OR: [
                      { conteudoProgramatico: null },
                      { cargaHoraria: null },
                      { local: null },
                      { instrutorNome: null },
                      { instrutorQualificacao: null },
                      { responsavelTecnicoNome: null },
                      { assinadoPeloTrabalhador: false },
                      { assinadoPeloResponsavel: false },
                      { entregueAoTrabalhador: false },
                      { copiaArquivada: false },
                  ],
              }
            : {}),
        ...(f.busca
            ? {
                  AND: [
                      {
                          OR: [
                              { titulo: { contains: f.busca, mode: "insensitive" } },
                              { norma: { contains: f.busca, mode: "insensitive" } },
                              { trabalhador: { nome: { contains: f.busca, mode: "insensitive" } } },
                              { trabalhador: { empresa: { nome: { contains: f.busca, mode: "insensitive" } } } },
                          ],
                      },
                  ],
              }
            : {}),
    };
}

/** Só o registro mais recente de cada trabalhador e tema conta para o vencimento: o anterior foi renovado. */
async function maisRecentesPeriodicos(where: Prisma.SstTreinamentoRealizadoWhereInput) {
    const todos = await prisma.sstTreinamentoRealizado.findMany({
        where: { ...where, periodicidadeMeses: { not: null } },
        select: CAMPOS_LISTA,
        orderBy: { dataRealizacao: "desc" },
        take: 5000,
    });
    const vistos = new Set<string>();
    return todos.filter((r) => {
        const k = chaveDoTema(r);
        if (vistos.has(k)) return false;
        vistos.add(k);
        return true;
    });
}

export function situacaoDoRegistro(r: { dataRealizacao: Date; aproveitamentoData: Date | null; periodicidadeMeses: number | null }, hoje = new Date()): { situacao: SituacaoDoTreinamento; venceEm: Date | null } {
    const venceEm = validoAte(r.dataRealizacao, r.aproveitamentoData, r.periodicidadeMeses);
    return { situacao: situacaoDoTreinamento(venceEm, hoje), venceEm };
}

export async function listarTreinamentos(f: FiltrosTreinamento) {
    const where = whereDe(f);
    const hoje = new Date();

    if (f.situacao) {
        const alvo = f.situacao === "vencidos" ? "VENCIDO" : "VENCE_LOGO";
        const filtrados = (await maisRecentesPeriodicos(where)).filter((r) => situacaoDoRegistro(r, hoje).situacao === alvo);
        const ini = (f.pagina - 1) * POR_PAGINA;
        return { total: filtrados.length, paginas: Math.max(1, Math.ceil(filtrados.length / POR_PAGINA)), itens: filtrados.slice(ini, ini + POR_PAGINA) };
    }

    const [total, itens] = await Promise.all([
        prisma.sstTreinamentoRealizado.count({ where }),
        prisma.sstTreinamentoRealizado.findMany({
            where,
            select: CAMPOS_LISTA,
            orderBy: { dataRealizacao: "desc" },
            skip: (f.pagina - 1) * POR_PAGINA,
            take: POR_PAGINA,
        }),
    ]);
    return { total, paginas: Math.max(1, Math.ceil(total / POR_PAGINA)), itens };
}

export type ItemDeTreinamento = Awaited<ReturnType<typeof listarTreinamentos>>["itens"][number];

export async function resumoTreinamentos() {
    const hoje = new Date();
    const [total, periodicos, certificadoPendente] = await Promise.all([
        prisma.sstTreinamentoRealizado.count(),
        maisRecentesPeriodicos({}),
        prisma.sstTreinamentoRealizado.count({ where: whereDe({ certificadoPendente: true, pagina: 1 }) }),
    ]);
    const sit = periodicos.map((r) => situacaoDoRegistro(r, hoje).situacao);
    return {
        total,
        vencidos: sit.filter((s) => s === "VENCIDO").length,
        vencemLogo: sit.filter((s) => s === "VENCE_LOGO").length,
        certificadoPendente,
    };
}

export function pendenciasDe(r: ItemDeTreinamento) {
    return pendenciasDoCertificado(r);
}

export async function empresasParaTreinamento() {
    return prisma.empresa.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } });
}

export async function buscarRegistro(id: string) {
    return prisma.sstTreinamentoRealizado.findUnique({
        where: { id },
        include: {
            treinamento: { select: { id: true, titulo: true } },
            trabalhador: {
                select: { id: true, nome: true, matricula: true, cargo: true, setor: true, dataAdmissao: true, empresa: { select: { id: true, nome: true, cpfCnpj: true } } },
            },
        },
    });
}

// ── o programa de treinamento do PGR ─────────────────────────────────────

/**
 * Itens obrigatórios do programa de treinamento do PGR que valem para o grupo:
 * os do próprio grupo e os gerais do PGR (sem grupo).
 */
async function exigidosDoGrupo(gheId: string | null): Promise<(TreinamentoExigido & { reciclagemMeses: number | null; cargaHoraria: number | null })[]> {
    if (!gheId) return [];
    const ghe = await prisma.sstGhe.findUnique({ where: { id: gheId }, select: { pgrId: true, pgr: { select: { status: true } } } });
    if (!ghe || ghe.pgr.status === "ARQUIVADO") return [];
    const itens = await prisma.sstTreinamento.findMany({
        where: { pgrId: ghe.pgrId, obrigatorio: true, OR: [{ gheId: null }, { gheId }] },
        orderBy: { titulo: "asc" },
        select: { id: true, titulo: true, norma: true, reciclagemMeses: true, cargaHorariaInicial: true },
    });
    return itens.map((i) => ({ id: i.id, titulo: i.titulo, norma: i.norma, reciclagemMeses: i.reciclagemMeses, cargaHoraria: i.cargaHorariaInicial }));
}

/** Itens do programa, para o formulário sugerir título, norma, carga e periodicidade. */
export async function programaDoTrabalhador(gheId: string | null) {
    return exigidosDoGrupo(gheId);
}

export async function historicoDoTrabalhador(trabalhadorId: string) {
    const t = await prisma.sstTrabalhador.findUnique({
        where: { id: trabalhadorId },
        select: {
            id: true,
            nome: true,
            matricula: true,
            cargo: true,
            setor: true,
            situacao: true,
            dataAdmissao: true,
            gheId: true,
            empresa: { select: { id: true, nome: true } },
            ghe: { select: { setor: true, cargo: true } },
            treinamentosRealizados: { orderBy: { dataRealizacao: "desc" }, select: { ...CAMPOS_LISTA, modalidade: true, motivoEventual: true } },
        },
    });
    if (!t) return null;
    const hoje = new Date();
    const programa = await exigidosDoGrupo(t.gheId);
    const conformidade = conformidadeDeTreinamentos(programa, t.treinamentosRealizados, hoje);
    const { treinamentosRealizados, ...trabalhador } = t;
    return { trabalhador, registros: treinamentosRealizados, programa, conformidade, hoje };
}

export interface LinhaDoTrabalhador {
    id: string;
    nome: string;
    grupo: string;
    linhas: LinhaDoExigido[];
}

/** Para cada trabalhador ativo de grupo com programa de treinamento, o estado de cada item obrigatório. */
export async function conformidadeDaEmpresa(empresaId: string) {
    const hoje = new Date();
    const ghes = await prisma.sstGhe.findMany({
        where: { pgr: { empresaId, status: { not: "ARQUIVADO" } } },
        orderBy: { ordem: "asc" },
        select: { id: true, setor: true, cargo: true, pgrId: true },
    });
    const itens = await prisma.sstTreinamento.findMany({
        where: { pgr: { empresaId, status: { not: "ARQUIVADO" } }, obrigatorio: true },
        select: { id: true, titulo: true, norma: true, pgrId: true, gheId: true },
        orderBy: { titulo: "asc" },
    });
    const exigidosPorGhe = new Map<string, TreinamentoExigido[]>(
        ghes.map((g) => [g.id, itens.filter((i) => i.pgrId === g.pgrId && (i.gheId === null || i.gheId === g.id)).map((i) => ({ id: i.id, titulo: i.titulo, norma: i.norma }))]),
    );
    const comPrograma = ghes.filter((g) => (exigidosPorGhe.get(g.id) ?? []).length > 0);
    const semPrograma = ghes.filter((g) => (exigidosPorGhe.get(g.id) ?? []).length === 0);

    const pessoas = comPrograma.length
        ? await prisma.sstTrabalhador.findMany({
              where: { empresaId, situacao: "ATIVO", gheId: { in: comPrograma.map((g) => g.id) } },
              orderBy: { nome: "asc" },
              select: {
                  id: true,
                  nome: true,
                  gheId: true,
                  treinamentosRealizados: { select: { id: true, treinamentoId: true, dataRealizacao: true, aproveitamentoData: true, periodicidadeMeses: true } },
              },
          })
        : [];
    const grupoPorId = new Map(ghes.map((g) => [g.id, `${g.setor} — ${g.cargo}`]));
    const trabalhadores: LinhaDoTrabalhador[] = pessoas.map((p) => ({
        id: p.id,
        nome: p.nome,
        grupo: grupoPorId.get(p.gheId!) ?? "",
        linhas: conformidadeDeTreinamentos(exigidosPorGhe.get(p.gheId!) ?? [], p.treinamentosRealizados, hoje),
    }));
    const linhas = trabalhadores.flatMap((t) => t.linhas);
    return {
        trabalhadores,
        gruposSemPrograma: semPrograma.map((g) => `${g.setor} — ${g.cargo}`),
        totais: {
            trabalhadores: trabalhadores.length,
            exigencias: linhas.length,
            emDia: linhas.filter((l) => l.estado === "EM_DIA").length,
            venceLogo: linhas.filter((l) => l.estado === "VENCE_LOGO").length,
            vencido: linhas.filter((l) => l.estado === "VENCIDO").length,
            semRegistro: linhas.filter((l) => l.estado === "SEM_REGISTRO").length,
        },
    };
}
