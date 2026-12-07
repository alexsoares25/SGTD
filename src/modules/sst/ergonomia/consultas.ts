import type { Prisma, StatusPgr, TipoErgonomiaSst } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { DadosDaSituacao } from "./dominio";

export const POR_PAGINA = 20;

export interface FiltrosErgonomia {
    busca?: string;
    tipo?: TipoErgonomiaSst;
    status?: StatusPgr;
    /** vigentes com reavaliação vencida ou a vencer em 60 dias */
    reavaliar?: boolean;
    pagina: number;
}

const em60Dias = () => new Date(Date.now() + 60 * 86_400_000);

export async function listarErgonomias(f: FiltrosErgonomia) {
    const where: Prisma.SstErgonomiaWhereInput = {
        ...(f.tipo ? { tipo: f.tipo } : {}),
        ...(f.status ? { status: f.status } : {}),
        ...(f.reavaliar ? { status: "VIGENTE", reavaliarAte: { lte: em60Dias() } } : {}),
        ...(f.busca
            ? {
                  OR: [
                      { codigo: { contains: f.busca, mode: "insensitive" } },
                      { estabelecimento: { contains: f.busca, mode: "insensitive" } },
                      { empresa: { nome: { contains: f.busca, mode: "insensitive" } } },
                      { elaboradoPor: { contains: f.busca, mode: "insensitive" } },
                  ],
              }
            : {}),
    };

    const [total, itens] = await Promise.all([
        prisma.sstErgonomia.count({ where }),
        prisma.sstErgonomia.findMany({
            where,
            orderBy: [{ anoReferencia: "desc" }, { createdAt: "desc" }],
            skip: (f.pagina - 1) * POR_PAGINA,
            take: POR_PAGINA,
            include: {
                empresa: { select: { id: true, nome: true } },
                pgr: { select: { id: true, codigo: true } },
                _count: { select: { situacoes: true } },
            },
        }),
    ]);

    return { total, paginas: Math.max(1, Math.ceil(total / POR_PAGINA)), itens };
}

export async function resumoErgonomias() {
    const [vigentes, rascunhos, reavaliar, semSituacao, semOitiva] = await Promise.all([
        prisma.sstErgonomia.count({ where: { status: "VIGENTE" } }),
        prisma.sstErgonomia.count({ where: { status: { in: ["RASCUNHO", "EM_REVISAO"] } } }),
        prisma.sstErgonomia.count({ where: { status: "VIGENTE", reavaliarAte: { lte: em60Dias() } } }),
        prisma.sstErgonomia.count({ where: { status: { not: "ARQUIVADO" }, situacoes: { none: {} } } }),
        // 17.3.8: documento vigente em que ninguém registrou a oitiva dos trabalhadores
        prisma.sstErgonomia.count({ where: { status: "VIGENTE", trabalhadoresOuvidos: false } }),
    ]);
    return { vigentes, rascunhos, reavaliar, semSituacao, semOitiva };
}

const numero = (v: Prisma.Decimal | null) => (v === null ? null : Number(v));

export async function buscarErgonomia(id: string) {
    const e = await prisma.sstErgonomia.findUnique({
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
                    numeroTrabalhadores: true,
                    endereco: true,
                    ghes: { orderBy: { ordem: "asc" }, select: { id: true, ordem: true, setor: true, cargo: true, descricaoAtividades: true, numeroTrabalhadores: true } },
                },
            },
            situacoes: {
                orderBy: { ordem: "asc" },
                include: {
                    ghe: { select: { id: true, setor: true, cargo: true } },
                    risco: { select: { id: true, perigo: true } },
                    verificacoes: { select: { item: true, resultado: true, observacao: true } },
                },
            },
        },
    });
    if (!e) return null;

    return {
        ...e,
        situacoes: e.situacoes.map((s) => ({ ...s, ruidoDbA: numero(s.ruidoDbA), temperaturaC: numero(s.temperaturaC) })),
    };
}

export type ErgonomiaCompleta = NonNullable<Awaited<ReturnType<typeof buscarErgonomia>>>;
export type SituacaoCompleta = ErgonomiaCompleta["situacoes"][number];

/** A linha do banco como as regras de domínio a leem. */
export function dadosDaSituacao(s: SituacaoCompleta): DadosDaSituacao {
    return {
        prevPausas: s.prevPausas,
        prevAlternancia: s.prevAlternancia,
        prevForma: s.prevForma,
        prevOutras: s.prevOutras,
        pausasForaDoPosto: s.pausasForaDoPosto,
        pausasSemAumentoCadencia: s.pausasSemAumentoCadencia,
        manuseioCargas: s.manuseioCargas,
        alcanceHorizontalCm: s.alcanceHorizontalCm,
        exigeAtencaoConstante: s.exigeAtencaoConstante,
        ruidoDbA: s.ruidoDbA,
        ruidoNormaEspecifica: s.ruidoNormaEspecifica,
        temperaturaC: s.temperaturaC,
        ambienteClimatizado: s.ambienteClimatizado,
        teleatendimento: s.teleatendimento,
        teleMinutosDia: s.teleMinutosDia,
        teleMinutosSemana: s.teleMinutosSemana,
        telePausas: s.telePausas,
        telePausaMinutos: s.telePausaMinutos,
        teleIntervaloMinutos: s.teleIntervaloMinutos,
        teleTreinoInicialMin: s.teleTreinoInicialMin,
        teleTreinoPeriodicoMeses: s.teleTreinoPeriodicoMeses,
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
