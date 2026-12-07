import type { CategoriaEpiSst, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
    AVISO_CA_DIAS,
    conformidadeDoTrabalhador,
    diaBR,
    estadoDoCa,
    situacaoDaTroca,
    type CaExigido,
    type EntregaDoTrabalhador,
    type LinhaDeConformidade,
} from "./dominio";

export const POR_PAGINA = 20;

export interface FiltrosEpi {
    busca?: string;
    empresaId?: string;
    categoria?: CategoriaEpiSst;
    /** CA vencido ou que vence em até 60 dias */
    caAtencao?: boolean;
    inativos?: boolean;
    pagina: number;
}

const diaMais = (dias: number) => new Date(Date.now() + dias * 86_400_000);

export async function listarEpis(f: FiltrosEpi) {
    const where: Prisma.SstEpiWhereInput = {
        ativo: f.inativos ? undefined : true,
        ...(f.empresaId ? { empresaId: f.empresaId } : {}),
        ...(f.categoria ? { categoria: f.categoria } : {}),
        ...(f.caAtencao ? { caValidade: { lte: diaMais(AVISO_CA_DIAS) } } : {}),
        ...(f.busca
            ? {
                  OR: [
                      { descricao: { contains: f.busca, mode: "insensitive" } },
                      { certificadoAprovacao: { contains: f.busca.replace(/\D/g, "") || f.busca, mode: "insensitive" } },
                      { fabricante: { contains: f.busca, mode: "insensitive" } },
                      { empresa: { nome: { contains: f.busca, mode: "insensitive" } } },
                  ],
              }
            : {}),
    };
    const [total, itens] = await Promise.all([
        prisma.sstEpi.count({ where }),
        prisma.sstEpi.findMany({
            where,
            orderBy: [{ empresa: { nome: "asc" } }, { descricao: "asc" }],
            skip: (f.pagina - 1) * POR_PAGINA,
            take: POR_PAGINA,
            include: { empresa: { select: { id: true, nome: true } }, _count: { select: { entregas: true } } },
        }),
    ]);
    return { total, paginas: Math.max(1, Math.ceil(total / POR_PAGINA)), itens };
}

/**
 * Números do topo. A troca vencida só se conta na entrega mais recente de cada
 * trabalhador com cada EPI: a anterior foi substituída.
 */
export async function resumoEpis() {
    const hoje = new Date();
    const [ativos, caVencido, caVenceBreve, semConfirmacao, ultimas] = await Promise.all([
        prisma.sstEpi.count({ where: { ativo: true } }),
        prisma.sstEpi.count({ where: { ativo: true, caValidade: { lt: hoje } } }),
        prisma.sstEpi.count({ where: { ativo: true, caValidade: { gte: hoje, lte: diaMais(AVISO_CA_DIAS) } } }),
        prisma.sstEpiEntrega.count({ where: { confirmadoEm: null, devolvidoEm: null, epi: { descartavel: false } } }),
        prisma.sstEpiEntrega.groupBy({
            by: ["trabalhadorId", "epiId"],
            where: { devolvidoEm: null, epi: { periodicidadeTrocaDias: { not: null }, ativo: true }, trabalhador: { situacao: "ATIVO" } },
            _max: { dataEntrega: true },
        }),
    ]);
    const epis = await prisma.sstEpi.findMany({
        where: { id: { in: [...new Set(ultimas.map((u) => u.epiId))] } },
        select: { id: true, periodicidadeTrocaDias: true },
    });
    const dias = new Map(epis.map((e) => [e.id, e.periodicidadeTrocaDias]));
    const trocasVencidas = ultimas.filter((u) => u._max.dataEntrega && situacaoDaTroca(u._max.dataEntrega, dias.get(u.epiId), hoje) === "VENCIDA").length;
    return { ativos, caVencido, caVenceBreve, semConfirmacao, trocasVencidas };
}

export async function buscarEpi(id: string) {
    return prisma.sstEpi.findUnique({ where: { id }, include: { empresa: { select: { id: true, nome: true } }, _count: { select: { entregas: true } } } });
}

export async function empresasParaEpi() {
    return prisma.empresa.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } });
}

// ── ficha do trabalhador ─────────────────────────────────────────────────

const CAMPOS_ENTREGA = {
    id: true,
    epiId: true,
    dataEntrega: true,
    quantidade: true,
    motivo: true,
    caNaEntrega: true,
    caValidadeNaEntrega: true,
    lote: true,
    tamanho: true,
    validadeProduto: true,
    informacoesRepassadas: true,
    treinamentoRealizado: true,
    formaConfirmacao: true,
    confirmadoEm: true,
    devolvidoEm: true,
    observacoes: true,
    epi: {
        select: {
            id: true,
            descricao: true,
            categoria: true,
            fabricante: true,
            modelo: true,
            descartavel: true,
            exigeTreinamento: true,
            periodicidadeTrocaDias: true,
            caValidade: true,
        },
    },
} satisfies Prisma.SstEpiEntregaSelect;

/** O que o inventário do PGR indica para o grupo do trabalhador, sem repetir CA. */
async function exigidosDoGrupo(gheId: string | null): Promise<CaExigido[]> {
    if (!gheId) return [];
    const riscos = await prisma.sstRisco.findMany({
        where: { gheId },
        select: { epis: { select: { certificadoAprovacao: true, descricao: true } } },
    });
    return riscos.flatMap((r) => r.epis.map((e) => ({ ca: e.certificadoAprovacao, descricao: e.descricao })));
}

export async function fichaDoTrabalhador(trabalhadorId: string) {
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
            empresa: { select: { id: true, nome: true, cpfCnpj: true } },
            ghe: { select: { setor: true, cargo: true } },
            epiEntregas: { orderBy: { dataEntrega: "desc" }, select: CAMPOS_ENTREGA },
        },
    });
    if (!t) return null;

    const hoje = new Date();
    const exigidos = await exigidosDoGrupo(t.gheId);
    const paraEstado: EntregaDoTrabalhador[] = t.epiEntregas.map((e) => ({
        id: e.id,
        epiId: e.epiId,
        caNaEntrega: e.caNaEntrega,
        dataEntrega: e.dataEntrega,
        devolvidoEm: e.devolvidoEm,
        validadeProduto: e.validadeProduto,
        periodicidadeTrocaDias: e.epi.periodicidadeTrocaDias,
    }));
    const conformidade = conformidadeDoTrabalhador(exigidos, paraEstado, hoje);
    // a entrega mais recente de cada CA é a que está "em uso": só nela a troca conta
    const emUso = new Map(paraEstado.map((e) => [e.caNaEntrega, estadoDoCa(e.caNaEntrega, paraEstado, hoje).entregaId]));
    const idsEmUso = new Set([...emUso.values()].filter((x): x is string => !!x));

    const { epiEntregas, ...trabalhador } = t;
    return { trabalhador, entregas: epiEntregas, conformidade, idsEmUso, hoje };
}

export type FichaDoTrabalhador = NonNullable<Awaited<ReturnType<typeof fichaDoTrabalhador>>>;

/** EPIs ativos do cliente, para o formulário de fornecimento. */
export async function episParaEntrega(empresaId: string) {
    const epis = await prisma.sstEpi.findMany({
        where: { empresaId, ativo: true },
        orderBy: { descricao: "asc" },
        select: {
            id: true,
            descricao: true,
            certificadoAprovacao: true,
            caValidade: true,
            descartavel: true,
            exigeTreinamento: true,
            periodicidadeTrocaDias: true,
        },
    });
    return epis;
}

// ── conformidade do cliente com o inventário ─────────────────────────────

export interface LinhaDoTrabalhador {
    id: string;
    nome: string;
    grupo: string;
    linhas: LinhaDeConformidade[];
}

/**
 * Para cada trabalhador ativo de um grupo do PGR, o estado de cada EPI que o
 * inventário indica (NR-06, 6.5.2.1: a seleção do EPI integra o PGR).
 * Grupo sem EPI no inventário não aparece: não há o que cobrar.
 */
export async function conformidadeDaEmpresa(empresaId: string) {
    const hoje = new Date();
    const ghes = await prisma.sstGhe.findMany({
        where: { pgr: { empresaId, status: { not: "ARQUIVADO" } } },
        orderBy: { ordem: "asc" },
        select: {
            id: true,
            setor: true,
            cargo: true,
            riscos: { select: { epis: { select: { certificadoAprovacao: true, descricao: true } } } },
        },
    });
    const exigidosPorGhe = new Map(
        ghes.map((g) => [g.id, g.riscos.flatMap((r) => r.epis.map((e): CaExigido => ({ ca: e.certificadoAprovacao, descricao: e.descricao })))]),
    );
    const comEpi = ghes.filter((g) => (exigidosPorGhe.get(g.id) ?? []).length > 0);
    const semEpi = ghes.filter((g) => (exigidosPorGhe.get(g.id) ?? []).length === 0);

    const pessoas = comEpi.length
        ? await prisma.sstTrabalhador.findMany({
              where: { empresaId, situacao: "ATIVO", gheId: { in: comEpi.map((g) => g.id) } },
              orderBy: { nome: "asc" },
              select: {
                  id: true,
                  nome: true,
                  gheId: true,
                  epiEntregas: {
                      select: {
                          id: true,
                          epiId: true,
                          caNaEntrega: true,
                          dataEntrega: true,
                          devolvidoEm: true,
                          validadeProduto: true,
                          epi: { select: { periodicidadeTrocaDias: true } },
                      },
                  },
              },
          })
        : [];

    const grupoPorId = new Map(ghes.map((g) => [g.id, `${g.setor} — ${g.cargo}`]));
    const trabalhadores: LinhaDoTrabalhador[] = pessoas.map((p) => ({
        id: p.id,
        nome: p.nome,
        grupo: grupoPorId.get(p.gheId!) ?? "",
        linhas: conformidadeDoTrabalhador(
            exigidosPorGhe.get(p.gheId!) ?? [],
            p.epiEntregas.map((e) => ({
                id: e.id,
                epiId: e.epiId,
                caNaEntrega: e.caNaEntrega,
                dataEntrega: e.dataEntrega,
                devolvidoEm: e.devolvidoEm,
                validadeProduto: e.validadeProduto,
                periodicidadeTrocaDias: e.epi.periodicidadeTrocaDias,
            })),
            hoje,
        ),
    }));

    const linhas = trabalhadores.flatMap((t) => t.linhas);
    return {
        trabalhadores,
        gruposSemEpi: semEpi.map((g) => `${g.setor} — ${g.cargo}`),
        totais: {
            trabalhadores: trabalhadores.length,
            exigencias: linhas.length,
            ok: linhas.filter((l) => l.estado === "OK").length,
            semEntrega: linhas.filter((l) => l.estado === "SEM_ENTREGA").length,
            trocaVencida: linhas.filter((l) => l.estado === "TROCA_VENCIDA").length,
            produtoVencido: linhas.filter((l) => l.estado === "PRODUTO_VENCIDO").length,
        },
        hoje: diaBR(hoje),
    };
}

/** Um fornecimento para edição. */
export async function buscarEntrega(id: string) {
    return prisma.sstEpiEntrega.findUnique({ where: { id }, select: { ...CAMPOS_ENTREGA, trabalhadorId: true } });
}
