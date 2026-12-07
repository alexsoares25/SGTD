import type { Prisma, StatusPgr } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { classeDoRisco } from "./dominio";

export const POR_PAGINA = 20;

/** Página pedida na URL, sempre um inteiro >= 1. */
export const pagina = (valor: string | string[] | undefined) => Math.max(1, Number.parseInt(String(valor ?? "1"), 10) || 1);

export interface FiltrosPgr {
    busca?: string;
    status?: StatusPgr;
    /** vigentes que vencem em até 60 dias ou já venceram */
    vencendo?: boolean;
    pagina: number;
}

const em60Dias = () => new Date(Date.now() + 60 * 86_400_000);

export async function listarPgrs(f: FiltrosPgr) {
    const where: Prisma.SstPgrWhereInput = {
        ...(f.status ? { status: f.status } : {}),
        ...(f.vencendo ? { status: "VIGENTE", vigenciaAte: { lte: em60Dias() } } : {}),
        ...(f.busca
            ? {
                  OR: [
                      { codigo: { contains: f.busca, mode: "insensitive" } },
                      { estabelecimento: { contains: f.busca, mode: "insensitive" } },
                      { empresa: { nome: { contains: f.busca, mode: "insensitive" } } },
                  ],
              }
            : {}),
    };

    const [total, itens] = await Promise.all([
        prisma.sstPgr.count({ where }),
        prisma.sstPgr.findMany({
            where,
            orderBy: [{ anoReferencia: "desc" }, { numeroSequencial: "desc" }],
            skip: (f.pagina - 1) * POR_PAGINA,
            take: POR_PAGINA,
            include: {
                empresa: { select: { id: true, nome: true } },
                responsavel: { select: { nome: true } },
                ghes: { select: { riscos: { select: { probabilidade: true, severidade: true } } } },
                _count: { select: { ghes: true } },
            },
        }),
    ]);

    return { total, paginas: Math.max(1, Math.ceil(total / POR_PAGINA)), itens };
}

/** Números do topo da lista. */
export async function resumoPgrs() {
    const agora = new Date();
    const [vigentes, rascunhos, vencendo, acoesAtrasadas, riscosAltos] = await Promise.all([
        prisma.sstPgr.count({ where: { status: "VIGENTE" } }),
        prisma.sstPgr.count({ where: { status: { in: ["RASCUNHO", "EM_REVISAO"] } } }),
        prisma.sstPgr.count({ where: { status: "VIGENTE", vigenciaAte: { lte: em60Dias() } } }),
        prisma.sstAcao.count({ where: { status: { in: ["PENDENTE", "EM_ANDAMENTO"] }, prazo: { lt: agora }, pgr: { status: { not: "ARQUIVADO" } } } }),
        // substancial ou intolerável em programa vigente: a classe vem da matriz, conta aqui
        prisma.sstRisco.findMany({
            where: { ghe: { pgr: { status: "VIGENTE" } }, severidade: { gte: 3 } },
            select: { probabilidade: true, severidade: true },
        }),
    ]);
    return {
        vigentes,
        rascunhos,
        vencendo,
        acoesAtrasadas,
        riscosAltos: riscosAltos.filter((r) => ["SUBSTANCIAL", "INTOLERAVEL"].includes(classeDoRisco(r))).length,
    };
}

export async function buscarPgr(id: string) {
    return prisma.sstPgr.findUnique({
        where: { id },
        include: {
            empresa: { select: { id: true, nome: true, cpfCnpj: true, endereco: true } },
            responsavel: { select: { id: true, nome: true } },
            ghes: {
                orderBy: { ordem: "asc" },
                include: {
                    riscos: {
                        orderBy: { createdAt: "asc" },
                        // os CAs entram no quadro de EPI por função do documento
                        include: { epis: { select: { certificadoAprovacao: true, descricao: true }, orderBy: { createdAt: "asc" } } },
                    },
                },
            },
            acoes: {
                orderBy: [{ prazo: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
                include: { risco: { select: { id: true, perigo: true, ghe: { select: { setor: true, cargo: true } } } } },
            },
            // histórico de revisões e matriz de treinamentos: seções do
            // documento, e o documento é emitido direto desta consulta
            revisoes: { orderBy: { numero: "desc" }, include: { responsavel: { select: { nome: true } } } },
            treinamentos: {
                orderBy: [{ norma: "asc" }, { titulo: "asc" }],
                include: { ghe: { select: { id: true, setor: true, cargo: true } } },
            },
        },
    });
}

/** Listas dos campos de escolha do formulário. */
export async function opcoesDoFormulario() {
    const [empresas, responsaveis] = await Promise.all([
        prisma.empresa.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
        prisma.usuario.findMany({
            where: { ativo: true, papel: { in: ["ADMIN", "TECNICO", "VISTORIADOR"] } },
            select: { id: true, nome: true },
            orderBy: { nome: "asc" },
        }),
    ]);
    return { empresas, responsaveis };
}

/** Quem pode assinar uma revisão do programa. */
export async function responsaveisTecnicos() {
    return prisma.usuario.findMany({
        where: { ativo: true, papel: { in: ["ADMIN", "TECNICO", "VISTORIADOR"] } },
        select: { id: true, nome: true },
        orderBy: { nome: "asc" },
    });
}
