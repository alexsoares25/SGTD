import { prisma } from "@/lib/prisma";
import { situacaoDoEpc, type Acompanhamento, type SituacaoDoEpc } from "./dominio";

export const POR_PAGINA = 20;
const TETO = 2000;

export interface FiltrosEpc {
    busca?: string;
    empresaId?: string;
    /** "atrasados" | "correcao" | "pendencias" */
    situacao?: "atrasados" | "correcao" | "pendencias";
    inativos?: boolean;
    pagina: number;
}

const CAMPOS = {
    id: true,
    descricao: true,
    localizacao: true,
    implantadoEm: true,
    periodicidadeVerificacaoDias: true,
    trabalhadoresInformados: true,
    ativo: true,
    empresa: { select: { id: true, nome: true } },
    ghe: { select: { id: true, setor: true, cargo: true } },
    verificacoes: { orderBy: [{ data: "desc" as const }, { createdAt: "desc" as const }], select: { data: true, tipo: true, resultado: true, createdAt: true } },
};

type LinhaBruta = Awaited<ReturnType<typeof carregar>>[number];

async function carregar(f: Pick<FiltrosEpc, "busca" | "empresaId" | "inativos">) {
    return prisma.sstEpc.findMany({
        where: {
            ...(f.inativos ? {} : { ativo: true }),
            ...(f.empresaId ? { empresaId: f.empresaId } : {}),
            ...(f.busca
                ? {
                      OR: [
                          { descricao: { contains: f.busca, mode: "insensitive" } },
                          { localizacao: { contains: f.busca, mode: "insensitive" } },
                          { empresa: { nome: { contains: f.busca, mode: "insensitive" } } },
                      ],
                  }
                : {}),
        },
        orderBy: [{ empresa: { nome: "asc" } }, { descricao: "asc" }],
        select: CAMPOS,
        take: TETO,
    });
}

const comSituacao = (e: LinhaBruta, hoje: Date) => ({ ...e, situacao: situacaoDoEpc({ ...e, verificacoes: e.verificacoes.map((v) => ({ ...v, criadaEm: v.createdAt })) }, hoje) });
export type ItemDeEpc = ReturnType<typeof comSituacao>;

/**
 * A situação (atraso, correção pendente) é calculada na leitura, não guardada:
 * por isso a lista carrega os candidatos e filtra em memória, até o teto.
 */
export async function listarEpcs(f: FiltrosEpc) {
    const hoje = new Date();
    const todos = (await carregar(f)).map((e) => comSituacao(e, hoje));
    const filtrados = todos.filter((e) =>
        f.situacao === "atrasados" ? e.situacao.acompanhamento === "ATRASADO"
        : f.situacao === "correcao" ? e.situacao.aguardaCorrecao
        : f.situacao === "pendencias" ? e.situacao.pendencias.length > 0
        : true,
    );
    const ini = (f.pagina - 1) * POR_PAGINA;
    return { total: filtrados.length, paginas: Math.max(1, Math.ceil(filtrados.length / POR_PAGINA)), itens: filtrados.slice(ini, ini + POR_PAGINA), truncado: todos.length >= TETO };
}

export async function resumoEpcs() {
    const hoje = new Date();
    const todos = (await carregar({})).map((e) => comSituacao(e, hoje));
    const conta = (a: Acompanhamento) => todos.filter((e) => e.situacao.acompanhamento === a).length;
    return {
        ativos: todos.length,
        atrasados: conta("ATRASADO"),
        aguardaCorrecao: todos.filter((e) => e.situacao.aguardaCorrecao).length,
        naoPlanejados: conta("NAO_PLANEJADO"),
    };
}

export async function buscarEpc(id: string) {
    const e = await prisma.sstEpc.findUnique({
        where: { id },
        include: {
            empresa: { select: { id: true, nome: true } },
            pgr: { select: { id: true, codigo: true } },
            ghe: { select: { id: true, setor: true, cargo: true } },
            risco: { select: { id: true, tipo: true, perigo: true } },
            verificacoes: { orderBy: [{ data: "desc" }, { createdAt: "desc" }] },
        },
    });
    if (!e) return null;
    const situacao: SituacaoDoEpc = situacaoDoEpc({ ...e, verificacoes: e.verificacoes.map((v) => ({ ...v, criadaEm: v.createdAt })) }, new Date());
    return { ...e, situacao };
}

/** Empresas, PGR, grupos e riscos, para os seletores em cascata do formulário. */
export async function opcoesDoEpc() {
    const [empresas, pgrs, ghes, riscos] = await Promise.all([
        prisma.empresa.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
        prisma.sstPgr.findMany({
            where: { status: { not: "ARQUIVADO" } },
            orderBy: [{ anoReferencia: "desc" }, { numeroSequencial: "desc" }],
            select: { id: true, empresaId: true, codigo: true, estabelecimento: true },
        }),
        prisma.sstGhe.findMany({ where: { pgr: { status: { not: "ARQUIVADO" } } }, orderBy: { ordem: "asc" }, select: { id: true, pgrId: true, setor: true, cargo: true } }),
        prisma.sstRisco.findMany({ where: { ghe: { pgr: { status: { not: "ARQUIVADO" } } } }, select: { id: true, gheId: true, tipo: true, perigo: true } }),
    ]);
    return {
        empresas,
        pgrs: pgrs.map((p) => ({ id: p.id, empresaId: p.empresaId, rotulo: `${p.codigo} — ${p.estabelecimento}` })),
        ghes: ghes.map((g) => ({ id: g.id, pgrId: g.pgrId, rotulo: `${g.setor} — ${g.cargo}` })),
        riscos: riscos.map((r) => ({ id: r.id, gheId: r.gheId, rotulo: r.perigo })),
    };
}
export type OpcoesDoEpc = Awaited<ReturnType<typeof opcoesDoEpc>>;
