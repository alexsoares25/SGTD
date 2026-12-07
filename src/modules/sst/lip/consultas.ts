import type { Prisma, StatusPgr } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const POR_PAGINA = 20;

export interface FiltrosLip {
    busca?: string;
    status?: StatusPgr;
    /** vigentes com reavaliação vencida ou a vencer em 60 dias */
    reavaliar?: boolean;
    pagina: number;
}

const em60Dias = () => new Date(Date.now() + 60 * 86_400_000);

export async function listarLips(f: FiltrosLip) {
    const where: Prisma.SstLipWhereInput = {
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
        prisma.sstLip.count({ where }),
        prisma.sstLip.findMany({
            where,
            orderBy: [{ anoReferencia: "desc" }, { numeroSequencial: "desc" }],
            skip: (f.pagina - 1) * POR_PAGINA,
            take: POR_PAGINA,
            include: {
                empresa: { select: { id: true, nome: true } },
                pgr: { select: { id: true, codigo: true, _count: { select: { ghes: true } } } },
                responsavel: { select: { nome: true } },
                _count: { select: { itens: true } },
            },
        }),
    ]);

    return { total, paginas: Math.max(1, Math.ceil(total / POR_PAGINA)), itens };
}

export async function resumoLips() {
    const [vigentes, rascunhos, reavaliar, semItem] = await Promise.all([
        prisma.sstLip.count({ where: { status: "VIGENTE" } }),
        prisma.sstLip.count({ where: { status: { in: ["RASCUNHO", "EM_REVISAO"] } } }),
        prisma.sstLip.count({ where: { status: "VIGENTE", reavaliarAte: { lte: em60Dias() } } }),
        prisma.sstLip.count({ where: { status: { not: "ARQUIVADO" }, itens: { none: {} } } }),
    ]);
    return { vigentes, rascunhos, reavaliar, semItem };
}

const RISCO = {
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
    epiMedidaProtecao: true,
    epiCondicoesFuncionamento: true,
    epiUsoIninterrupto: true,
    epiPrazoValidade: true,
    epiPeriodicidadeTroca: true,
    epiHigienizacao: true,
    epis: { select: { certificadoAprovacao: true, descricao: true }, orderBy: { createdAt: "asc" } },
} satisfies Prisma.SstRiscoSelect;

/** Decimal do Prisma não atravessa a fronteira servidor→cliente; vira número aqui. */
const numero = (v: Prisma.Decimal | null) => (v === null ? null : Number(v));

export async function buscarLip(id: string) {
    const l = await prisma.sstLip.findUnique({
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
                            riscos: { orderBy: { createdAt: "asc" }, select: RISCO },
                        },
                    },
                },
            },
            itens: { orderBy: { createdAt: "asc" }, include: { risco: { select: { ...RISCO, gheId: true } } } },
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
                      riscos: g.riscos.map((r) => ({ ...r, intensidade: numero(r.intensidade), limiteTolerancia: numero(r.limiteTolerancia) })),
                  })),
              }
            : null,
        itens: l.itens.map((i) => ({
            ...i,
            risco: { ...i.risco, intensidade: numero(i.risco.intensidade), limiteTolerancia: numero(i.risco.limiteTolerancia) },
        })),
    };
}

export type LipCompleto = NonNullable<Awaited<ReturnType<typeof buscarLip>>>;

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
            orderBy: [{ anoReferencia: "desc" }, { numeroSequencial: "desc" }],
            select: { id: true, empresaId: true, codigo: true, estabelecimento: true, _count: { select: { ghes: true } } },
        }),
    ]);
    return {
        empresas,
        responsaveis,
        pgrs: pgrs.map((p) => ({
            id: p.id,
            empresaId: p.empresaId,
            rotulo: `${p.codigo} — ${p.estabelecimento} (${p._count.ghes} grupo${p._count.ghes === 1 ? "" : "s"})`,
        })),
    };
}
