import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { conclusaoDaInspecao, resumoDaInspecao } from "./dominio";

export const POR_PAGINA = 20;

export interface FiltrosInspecao {
    busca?: string;
    empresaId?: string;
    /** só inspeções com não conformidade ainda sem ação no plano */
    semAcao?: boolean;
    pagina: number;
}

export async function listarInspecoes(f: FiltrosInspecao) {
    const where: Prisma.SstInspecaoWhereInput = {
        ...(f.empresaId ? { empresaId: f.empresaId } : {}),
        ...(f.semAcao ? { itens: { some: { resultado: "NAO_CONFORME", acaoId: null } } } : {}),
        ...(f.busca
            ? {
                  OR: [
                      { titulo: { contains: f.busca, mode: "insensitive" } },
                      { local: { contains: f.busca, mode: "insensitive" } },
                      { responsavel: { contains: f.busca, mode: "insensitive" } },
                      { empresa: { nome: { contains: f.busca, mode: "insensitive" } } },
                  ],
              }
            : {}),
    };
    const [total, itens] = await Promise.all([
        prisma.sstInspecao.count({ where }),
        prisma.sstInspecao.findMany({
            where,
            orderBy: { dataInspecao: "desc" },
            skip: (f.pagina - 1) * POR_PAGINA,
            take: POR_PAGINA,
            include: { empresa: { select: { id: true, nome: true } }, itens: { select: { resultado: true, acaoId: true } } },
        }),
    ]);
    return {
        total,
        paginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
        itens: itens.map((i) => ({ ...i, resumo: resumoDaInspecao(i.itens), conclusao: conclusaoDaInspecao(i.itens) })),
    };
}

export async function resumoInspecoes() {
    const [total, comNaoConformidade, semAcao] = await Promise.all([
        prisma.sstInspecao.count(),
        prisma.sstInspecao.count({ where: { itens: { some: { resultado: "NAO_CONFORME" } } } }),
        prisma.sstInspecaoItem.count({ where: { resultado: "NAO_CONFORME", acaoId: null } }),
    ]);
    return { total, comNaoConformidade, semAcao };
}

export async function buscarInspecao(id: string) {
    const i = await prisma.sstInspecao.findUnique({
        where: { id },
        include: {
            empresa: { select: { id: true, nome: true, cpfCnpj: true } },
            pgr: { select: { id: true, codigo: true } },
            ghe: { select: { id: true, setor: true, cargo: true } },
            itens: { orderBy: { ordem: "asc" }, include: { acao: { select: { id: true, status: true, prazo: true, responsavel: true } } } },
        },
    });
    if (!i) return null;
    return { ...i, resumo: resumoDaInspecao(i.itens), conclusao: conclusaoDaInspecao(i.itens) };
}
