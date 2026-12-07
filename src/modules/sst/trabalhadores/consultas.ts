import type { Prisma, SituacaoTrabalhadorSst } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { digitosDoCpf } from "./dominio";

export const POR_PAGINA = 25;

export interface FiltrosTrabalhador {
    busca?: string;
    empresaId?: string;
    situacao?: SituacaoTrabalhadorSst;
    /** sem grupo homogêneo: são estes que o PCMSO não alcança */
    semGhe?: boolean;
    pagina: number;
}

export async function listarTrabalhadores(f: FiltrosTrabalhador) {
    const busca = f.busca?.trim();
    // busca por CPF funciona digitado com ou sem pontuação
    const digitos = busca ? digitosDoCpf(busca) : "";

    const where: Prisma.SstTrabalhadorWhereInput = {
        ...(f.empresaId ? { empresaId: f.empresaId } : {}),
        ...(f.situacao ? { situacao: f.situacao } : {}),
        ...(f.semGhe ? { gheId: null } : {}),
        ...(busca
            ? {
                  OR: [
                      { nome: { contains: busca, mode: "insensitive" } },
                      { cargo: { contains: busca, mode: "insensitive" } },
                      { setor: { contains: busca, mode: "insensitive" } },
                      { matricula: { contains: busca, mode: "insensitive" } },
                      ...(digitos.length >= 3 ? [{ cpf: { contains: digitos } }] : []),
                  ],
              }
            : {}),
    };

    const [total, itens] = await Promise.all([
        prisma.sstTrabalhador.count({ where }),
        prisma.sstTrabalhador.findMany({
            where,
            orderBy: [{ nome: "asc" }],
            skip: (f.pagina - 1) * POR_PAGINA,
            take: POR_PAGINA,
            include: {
                empresa: { select: { id: true, nome: true } },
                ghe: { select: { id: true, setor: true, cargo: true, pgr: { select: { id: true, codigo: true } } } },
            },
        }),
    ]);

    return { total, paginas: Math.max(1, Math.ceil(total / POR_PAGINA)), itens };
}

/** Números do topo da lista. */
export async function resumoTrabalhadores() {
    const [ativos, afastados, demitidos, semGhe] = await Promise.all([
        prisma.sstTrabalhador.count({ where: { situacao: "ATIVO" } }),
        prisma.sstTrabalhador.count({ where: { situacao: "AFASTADO" } }),
        prisma.sstTrabalhador.count({ where: { situacao: "DEMITIDO" } }),
        prisma.sstTrabalhador.count({ where: { gheId: null, situacao: { not: "DEMITIDO" } } }),
    ]);
    return { ativos, afastados, demitidos, semGhe };
}

export async function buscarTrabalhador(id: string) {
    return prisma.sstTrabalhador.findUnique({
        where: { id },
        include: {
            empresa: { select: { id: true, nome: true } },
            ghe: {
                select: {
                    id: true,
                    setor: true,
                    cargo: true,
                    riscos: { select: { id: true, tipo: true, perigo: true, probabilidade: true, severidade: true } },
                    pgr: { select: { id: true, codigo: true, status: true, grauRisco: true } },
                },
            },
        },
    });
}

/**
 * Grupos homogêneos que o trabalhador pode ocupar: os dos PGRs da própria
 * empresa dele. Oferecer GHE de outro cliente só gera cadastro cruzado.
 */
export async function ghesDaEmpresa(empresaId: string) {
    return prisma.sstGhe.findMany({
        where: { pgr: { empresaId } },
        orderBy: [{ pgr: { anoReferencia: "desc" } }, { ordem: "asc" }],
        select: {
            id: true,
            setor: true,
            cargo: true,
            pgr: { select: { codigo: true, estabelecimento: true, status: true } },
        },
    });
}

/**
 * Todos os grupos homogêneos com a empresa a que pertencem, para o formulário
 * filtrar na tela conforme o cliente escolhido — sem ida e volta ao servidor.
 */
export async function ghesComEmpresa() {
    const ghes = await prisma.sstGhe.findMany({
        where: { pgr: { status: { not: "ARQUIVADO" } } },
        orderBy: [{ pgr: { anoReferencia: "desc" } }, { ordem: "asc" }],
        select: {
            id: true,
            setor: true,
            cargo: true,
            pgr: { select: { empresaId: true, codigo: true } },
        },
    });
    return ghes.map((g) => ({
        id: g.id,
        empresaId: g.pgr.empresaId,
        rotulo: `${g.setor} — ${g.cargo} (${g.pgr.codigo})`,
    }));
}

export async function opcoesDoFormulario() {
    const [empresas, ghes] = await Promise.all([
        prisma.empresa.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
        ghesComEmpresa(),
    ]);
    return { empresas, ghes };
}
