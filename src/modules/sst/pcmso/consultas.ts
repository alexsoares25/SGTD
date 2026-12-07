import type { Prisma, StatusPgr } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { idadeEm } from "../trabalhadores/dominio";
import { relatorioSimplificado } from "./dominio";

export const POR_PAGINA = 20;

export interface FiltrosPcmso {
    busca?: string;
    status?: StatusPgr;
    /** vigentes que vencem em até 60 dias ou já venceram */
    vencendo?: boolean;
    pagina: number;
}

const em60Dias = () => new Date(Date.now() + 60 * 86_400_000);
const umAnoAtras = () => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 1);
    return d;
};

export async function listarPcmsos(f: FiltrosPcmso) {
    const where: Prisma.SstPcmsoWhereInput = {
        ...(f.status ? { status: f.status } : {}),
        ...(f.vencendo ? { status: "VIGENTE", vigenciaAte: { lte: em60Dias() } } : {}),
        ...(f.busca
            ? {
                  OR: [
                      { codigo: { contains: f.busca, mode: "insensitive" } },
                      { estabelecimento: { contains: f.busca, mode: "insensitive" } },
                      { empresa: { nome: { contains: f.busca, mode: "insensitive" } } },
                      { medicoCoordenador: { contains: f.busca, mode: "insensitive" } },
                  ],
              }
            : {}),
    };

    const [total, itens] = await Promise.all([
        prisma.sstPcmso.count({ where }),
        prisma.sstPcmso.findMany({
            where,
            orderBy: [{ anoReferencia: "desc" }, { numeroSequencial: "desc" }],
            skip: (f.pagina - 1) * POR_PAGINA,
            take: POR_PAGINA,
            include: {
                empresa: { select: { id: true, nome: true } },
                pgr: { select: { id: true, codigo: true } },
                responsavel: { select: { nome: true } },
                _count: { select: { exames: true } },
            },
        }),
    ]);

    return { total, paginas: Math.max(1, Math.ceil(total / POR_PAGINA)), itens };
}

/** Números do topo da lista. */
export async function resumoPcmsos() {
    const [vigentes, rascunhos, vencendo, semExame, semRelatorio] = await Promise.all([
        prisma.sstPcmso.count({ where: { status: "VIGENTE" } }),
        prisma.sstPcmso.count({ where: { status: { in: ["RASCUNHO", "EM_REVISAO"] } } }),
        prisma.sstPcmso.count({ where: { status: "VIGENTE", vigenciaAte: { lte: em60Dias() } } }),
        prisma.sstPcmso.count({ where: { status: { not: "ARQUIVADO" }, exames: { none: {} } } }),
        // 7.6.2: o relatório é anual "considerando a data do último
        // relatório". Vence quem nunca emitiu e já passou um ano da
        // elaboração, e quem emitiu há mais de um ano.
        prisma.sstPcmso.count({
            where: {
                status: "VIGENTE",
                OR: [
                    { relatorioAnualEm: null, dataElaboracao: { lte: umAnoAtras() } },
                    { relatorioAnualEm: { lte: umAnoAtras() } },
                ],
            },
        }),
    ]);
    return { vigentes, rascunhos, vencendo, semExame, semRelatorio };
}

export async function buscarPcmso(id: string) {
    return prisma.sstPcmso.findUnique({
        where: { id },
        include: {
            empresa: { select: { id: true, nome: true, cpfCnpj: true, endereco: true } },
            responsavel: { select: { id: true, nome: true } },
            pgr: {
                select: {
                    id: true,
                    codigo: true,
                    status: true,
                    estabelecimento: true,
                    grauRisco: true,
                    cnae: true,
                    ghes: {
                        orderBy: { ordem: "asc" },
                        select: {
                            id: true,
                            ordem: true,
                            setor: true,
                            cargo: true,
                            numeroTrabalhadores: true,
                            // fonteGeradora entra no reconhecimento das atividades
                            // críticas do item 7.5.3: "prensa excêntrica" aparece
                            // na fonte, não no texto do perigo
                            riscos: {
                                select: {
                                    id: true,
                                    tipo: true,
                                    perigo: true,
                                    fonteGeradora: true,
                                    possiveisDanos: true,
                                    exposicao: true,
                                    probabilidade: true,
                                    severidade: true,
                                },
                            },
                        },
                    },
                },
            },
            exames: {
                orderBy: { ordem: "asc" },
                include: {
                    ghe: { select: { id: true, setor: true, cargo: true } },
                    risco: { select: { id: true, tipo: true, perigo: true } },
                },
            },
        },
    });
}

export async function opcoesDoFormulario() {
    const [empresas, responsaveis, pgrs] = await Promise.all([
        prisma.empresa.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
        prisma.usuario.findMany({
            where: { ativo: true, papel: { in: ["ADMIN", "TECNICO", "VISTORIADOR"] } },
            select: { id: true, nome: true },
            orderBy: { nome: "asc" },
        }),
        // o formulário filtra pelo cliente escolhido: só PGR do mesmo cliente
        // pode alimentar o PCMSO, porque é dele que sai o inventário
        prisma.sstPgr.findMany({
            where: { status: { not: "ARQUIVADO" } },
            orderBy: [{ anoReferencia: "desc" }, { numeroSequencial: "desc" }],
            select: {
                id: true,
                empresaId: true,
                codigo: true,
                estabelecimento: true,
                _count: { select: { ghes: true } },
            },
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

/**
 * Dados do relatório analítico anual (NR-07, item 7.6.2).
 *
 * ESCOPO: o PCMSO é de um estabelecimento, e o estabelecimento é
 * representado pelos grupos homogêneos do PGR ligado. Então o relatório
 * conta só os trabalhadores vinculados a esses grupos. Antes esta consulta
 * trazia todos os trabalhadores da empresa, e um cliente com dois
 * estabelecimentos recebia a lista inteira em cada um dos dois relatórios.
 *
 * Quem está sem grupo nenhum entra à parte, como "não alcançado": é falha
 * de cadastro que o relatório precisa mostrar, não número para somar.
 *
 * O que a norma pede nas alíneas "a" a "e" do 7.6.2 — exames realizados,
 * resultados anormais, doenças, CAT e comparação com o ano anterior — não
 * sai daqui: sai dos exames lançados na ficha do trabalhador, contados por
 * numerosDoRelatorio (exames/consultas.ts). Esta consulta só delimita o
 * estabelecimento e o quadro de pessoal.
 */
export async function dadosDoRelatorioAnual(pcmsoId: string) {
    const pcmso = await buscarPcmso(pcmsoId);
    if (!pcmso) return null;

    const gheIds = (pcmso.pgr?.ghes ?? []).map((g) => g.id);

    const campos = {
        id: true,
        nome: true,
        cargo: true,
        setor: true,
        situacao: true,
        dataNascimento: true,
        dataAdmissao: true,
        gheId: true,
    } as const;

    const [doEstabelecimento, semGrupo] = await Promise.all([
        gheIds.length
            ? prisma.sstTrabalhador.findMany({
                  where: { empresaId: pcmso.empresaId, gheId: { in: gheIds } },
                  select: campos,
                  orderBy: { nome: "asc" },
              })
            : Promise.resolve([]),
        prisma.sstTrabalhador.findMany({
            where: { empresaId: pcmso.empresaId, gheId: null, situacao: { not: "DEMITIDO" } },
            select: campos,
            orderBy: { nome: "asc" },
        }),
    ]);

    const ativos = doEstabelecimento.filter((t) => t.situacao === "ATIVO");
    const idades = ativos.map((t) => idadeEm(t.dataNascimento)).filter((n): n is number => n !== null);

    // quantos trabalhadores ativos em cada grupo homogêneo do PGR
    const porGhe = new Map<string, number>();
    for (const t of ativos) if (t.gheId) porGhe.set(t.gheId, (porGhe.get(t.gheId) ?? 0) + 1);

    const quadro = {
        total: doEstabelecimento.length,
        ativos: ativos.length,
        afastados: doEstabelecimento.filter((t) => t.situacao === "AFASTADO").length,
        demitidos: doEstabelecimento.filter((t) => t.situacao === "DEMITIDO").length,
        semGrupo: semGrupo.length,
        idadeMedia: idades.length ? Math.round(idades.reduce((a, b) => a + b, 0) / idades.length) : null,
    };

    return {
        pcmso,
        trabalhadores: doEstabelecimento,
        naoAlcancados: semGrupo,
        quadro,
        porGhe,
        /// 7.6.6: o número que decide o relatório simplificado é o de
        /// empregados; usa o cadastro e, se estiver vazio, o informado no
        /// programa
        empregadosParaRegra: quadro.ativos || pcmso.numeroTrabalhadores,
        simplificado: relatorioSimplificado(pcmso.pgr?.grauRisco, quadro.ativos || pcmso.numeroTrabalhadores),
    };
}

