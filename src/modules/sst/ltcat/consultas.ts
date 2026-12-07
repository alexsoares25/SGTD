import type { Prisma, StatusPgr } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const POR_PAGINA = 20;

export interface FiltrosLtcat {
    busca?: string;
    status?: StatusPgr;
    /** vigentes com reavaliação vencida ou a vencer em 60 dias */
    reavaliar?: boolean;
    pagina: number;
}

const em60Dias = () => new Date(Date.now() + 60 * 86_400_000);

export async function listarLtcats(f: FiltrosLtcat) {
    const where: Prisma.SstLtcatWhereInput = {
        ...(f.status ? { status: f.status } : {}),
        ...(f.reavaliar ? { status: "VIGENTE", reavaliarAte: { lte: em60Dias() } } : {}),
        ...(f.busca
            ? {
                  OR: [
                      { codigo: { contains: f.busca, mode: "insensitive" } },
                      { estabelecimento: { contains: f.busca, mode: "insensitive" } },
                      { empresa: { nome: { contains: f.busca, mode: "insensitive" } } },
                      { numeroArt: { contains: f.busca, mode: "insensitive" } },
                  ],
              }
            : {}),
    };

    const [total, itens] = await Promise.all([
        prisma.sstLtcat.count({ where }),
        prisma.sstLtcat.findMany({
            where,
            orderBy: [{ anoReferencia: "desc" }, { numeroSequencial: "desc" }],
            skip: (f.pagina - 1) * POR_PAGINA,
            take: POR_PAGINA,
            include: {
                empresa: { select: { id: true, nome: true } },
                pgr: { select: { id: true, codigo: true, _count: { select: { ghes: true } } } },
                responsavel: { select: { nome: true } },
            },
        }),
    ]);

    return { total, paginas: Math.max(1, Math.ceil(total / POR_PAGINA)), itens };
}

/** Números do topo da lista. */
export async function resumoLtcats() {
    const [vigentes, rascunhos, reavaliar, semPgr] = await Promise.all([
        prisma.sstLtcat.count({ where: { status: "VIGENTE" } }),
        prisma.sstLtcat.count({ where: { status: { in: ["RASCUNHO", "EM_REVISAO"] } } }),
        prisma.sstLtcat.count({ where: { status: "VIGENTE", reavaliarAte: { lte: em60Dias() } } }),
        // sem PGR não há inventário: o laudo teria de ser digitado inteiro
        prisma.sstLtcat.count({ where: { status: { not: "ARQUIVADO" }, pgrId: null } }),
    ]);
    return { vigentes, rascunhos, reavaliar, semPgr };
}

/**
 * O laudo com o inventário que ele avalia. Os campos decimais do risco
 * viram número aqui: Decimal do Prisma não atravessa a fronteira para um
 * componente de cliente, e o enquadramento compara números.
 */
export async function buscarLtcat(id: string) {
    const l = await prisma.sstLtcat.findUnique({
        where: { id },
        include: {
            empresa: { select: { id: true, nome: true, cpfCnpj: true, endereco: true } },
            responsavel: { select: { id: true, nome: true } },
            pgr: {
                select: {
                    id: true,
                    codigo: true,
                    revisao: true,
                    status: true,
                    estabelecimento: true,
                    cnae: true,
                    grauRisco: true,
                    endereco: true,
                    ghes: {
                        orderBy: { ordem: "asc" },
                        select: {
                            id: true,
                            ordem: true,
                            setor: true,
                            cargo: true,
                            descricaoAtividades: true,
                            numeroTrabalhadores: true,
                            riscos: {
                                orderBy: { createdAt: "asc" },
                                select: {
                                    id: true,
                                    tipo: true,
                                    perigo: true,
                                    fonteGeradora: true,
                                    possiveisDanos: true,
                                    exposicao: true,
                                    avaliacaoQuantitativa: true,
                                    medidasExistentes: true,
                                    episIndicados: true,
                                    codigoAgenteNocivo: true,
                                    descricaoAgenteNocivo: true,
                                    tipoAvaliacaoAgente: true,
                                    intensidade: true,
                                    limiteTolerancia: true,
                                    unidadeMedida: true,
                                    tecnicaMedicao: true,
                                    foraDoAnexoIv: true,
                                    usoEpc: true,
                                    epcEficaz: true,
                                    usoEpi: true,
                                    epiEficaz: true,
                                    epis: { select: { certificadoAprovacao: true, descricao: true }, orderBy: { createdAt: "asc" } },
                                },
                            },
                        },
                    },
                },
            },
        },
    });
    if (!l) return null;
    return {
        ...l,
        pgr: l.pgr
            ? {
                  ...l.pgr,
                  ghes: l.pgr.ghes.map((g) => ({
                      ...g,
                      riscos: g.riscos.map((r) => ({
                          ...r,
                          intensidade: r.intensidade === null ? null : Number(r.intensidade),
                          limiteTolerancia: r.limiteTolerancia === null ? null : Number(r.limiteTolerancia),
                      })),
                  })),
              }
            : null,
    };
}

export async function opcoesDoFormulario() {
    const [empresas, responsaveis, pgrs] = await Promise.all([
        prisma.empresa.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
        prisma.usuario.findMany({
            where: { ativo: true, papel: { in: ["ADMIN", "TECNICO", "VISTORIADOR"] } },
            select: { id: true, nome: true },
            orderBy: { nome: "asc" },
        }),
        prisma.sstPgr.findMany({
            where: { status: { not: "ARQUIVADO" } },
            select: { id: true, empresaId: true, codigo: true, estabelecimento: true, revisao: true },
            orderBy: [{ anoReferencia: "desc" }, { numeroSequencial: "desc" }],
        }),
    ]);
    return {
        empresas,
        responsaveis,
        pgrs: pgrs.map((p) => ({
            id: p.id,
            empresaId: p.empresaId,
            rotulo: `${p.codigo} rev${String(p.revisao).padStart(2, "0")} — ${p.estabelecimento}`,
        })),
    };
}
