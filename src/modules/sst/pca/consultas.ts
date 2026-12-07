import type { Prisma, StatusPgr } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CODIGO_RUIDO } from "../ltcat/dominio";
import {
    analisarHistorico,
    enquadrarGrupo,
    proximaAudiometria,
    referenciaVigente,
    situacaoDaPeriodicidade,
    validarLimiares,
    type EnquadramentoDoGrupo,
    type Limiares,
    type SituacaoDaPeriodicidade,
} from "./dominio";

export const POR_PAGINA = 20;

export interface FiltrosPca {
    busca?: string;
    status?: StatusPgr;
    /** vigentes com revisão vencida ou a vencer em 60 dias */
    reavaliar?: boolean;
    pagina: number;
}

const em60Dias = () => new Date(Date.now() + 60 * 86_400_000);

export async function listarPcas(f: FiltrosPca) {
    const where: Prisma.SstPcaWhereInput = {
        ...(f.status ? { status: f.status } : {}),
        ...(f.reavaliar ? { status: "VIGENTE", reavaliarAte: { lte: em60Dias() } } : {}),
        ...(f.busca
            ? {
                  OR: [
                      { codigo: { contains: f.busca, mode: "insensitive" } },
                      { estabelecimento: { contains: f.busca, mode: "insensitive" } },
                      { empresa: { nome: { contains: f.busca, mode: "insensitive" } } },
                      { coordenadorNome: { contains: f.busca, mode: "insensitive" } },
                  ],
              }
            : {}),
    };

    const [total, itens] = await Promise.all([
        prisma.sstPca.count({ where }),
        prisma.sstPca.findMany({
            where,
            orderBy: [{ anoReferencia: "desc" }, { numeroSequencial: "desc" }],
            skip: (f.pagina - 1) * POR_PAGINA,
            take: POR_PAGINA,
            include: {
                empresa: { select: { id: true, nome: true } },
                pgr: { select: { id: true, codigo: true } },
                _count: { select: { audiometrias: true } },
            },
        }),
    ]);

    return { total, paginas: Math.max(1, Math.ceil(total / POR_PAGINA)), itens };
}

export async function resumoPcas() {
    const [vigentes, rascunhos, reavaliar, semPgr] = await Promise.all([
        prisma.sstPca.count({ where: { status: "VIGENTE" } }),
        prisma.sstPca.count({ where: { status: { in: ["RASCUNHO", "EM_REVISAO"] } } }),
        prisma.sstPca.count({ where: { status: "VIGENTE", reavaliarAte: { lte: em60Dias() } } }),
        // sem PGR não há como saber quem está exposto
        prisma.sstPca.count({ where: { status: { not: "ARQUIVADO" }, pgrId: null } }),
    ]);
    return { vigentes, rascunhos, reavaliar, semPgr };
}

const numero = (v: Prisma.Decimal | null) => (v === null ? null : Number(v));

export async function buscarPca(id: string) {
    return prisma.sstPca.findUnique({
        where: { id },
        include: {
            empresa: { select: { id: true, nome: true, cpfCnpj: true, endereco: true } },
            responsavel: { select: { id: true, nome: true } },
            pgr: { select: { id: true, codigo: true, revisao: true, status: true, estabelecimento: true } },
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

// ── audiogramas ──────────────────────────────────────────────────────────

/** O JSON do banco volta a ser Limiares só se passar pela mesma validação da entrada. */
export function lerLimiares(bruto: unknown): Limiares | null {
    const v = validarLimiares(bruto);
    return v.ok ? v.limiares : null;
}

const CAMPOS_AUDIOMETRIA = {
    id: true,
    dataExame: true,
    natureza: true,
    ordem: true,
    repousoHoras: true,
    cabinaConforme: true,
    audiometroFabricante: true,
    audiometroModelo: true,
    afericaoAcusticaEm: true,
    profissionalNome: true,
    profissionalRegistro: true,
    limiares: true,
    justificativaSemViaOssea: true,
    conclusaoMedica: true,
    observacoes: true,
    pcaId: true,
    exameRealizadoId: true,
} satisfies Prisma.SstAudiometriaSelect;

export async function buscarAudiometria(id: string) {
    const a = await prisma.sstAudiometria.findUnique({
        where: { id },
        select: {
            ...CAMPOS_AUDIOMETRIA,
            trabalhador: { select: { id: true, nome: true, cargo: true, setor: true, empresaId: true, dataDemissao: true } },
        },
    });
    if (!a) return null;
    return { ...a, limiares: lerLimiares(a.limiares) };
}

/**
 * Histórico do trabalhador, com a leitura de cada exame calculada agora, em
 * ordem de data. A classificação nunca vem do banco.
 */
export async function historicoDoTrabalhador(trabalhadorId: string) {
    const brutos = await prisma.sstAudiometria.findMany({
        where: { trabalhadorId },
        orderBy: { dataExame: "asc" },
        select: CAMPOS_AUDIOMETRIA,
    });
    const validos = brutos.flatMap((b) => {
        const limiares = lerLimiares(b.limiares);
        return limiares ? [{ ...b, limiares }] : [];
    });
    const leituras = new Map(analisarHistorico(validos).map((l) => [l.id, l]));
    return {
        // exame cujo JSON não passa na validação aparece, sem leitura, para alguém corrigir
        itens: brutos.map((b) => ({ ...b, limiares: lerLimiares(b.limiares), leitura: leituras.get(b.id) ?? null })),
        referencia: referenciaVigente(validos),
    };
}

export type HistoricoDoTrabalhador = Awaited<ReturnType<typeof historicoDoTrabalhador>>;

// ── painel do programa ───────────────────────────────────────────────────

export interface GrupoDoPainel {
    id: string;
    setor: string;
    cargo: string;
    numeroTrabalhadores: number | null;
    enquadramento: EnquadramentoDoGrupo;
}

export interface TrabalhadorDoPainel {
    id: string;
    nome: string;
    gheId: string;
    grupo: string;
    nivel: number;
    ultimoExame: Date | null;
    proximo: Date | null;
    periodicidade: SituacaoDaPeriodicidade;
    resultado: "NORMAL" | "SUGESTIVO_PAINPSE" | "ALTERADO_NAO_SUGESTIVO" | null;
    evolucao: "DESENCADEAMENTO" | "AGRAVAMENTO" | null;
    audiogramas: number;
}

/**
 * Quem o programa alcança e em que pé está cada um. A população é a do
 * inventário do PGR ligado: os trabalhadores ATIVOS dos grupos homogêneos cujo
 * pior nível de ruído passa do nível de ação. Quem não está em grupo nenhum não
 * entra aqui — e o painel mostra quantos são, porque é falha de cadastro.
 *
 * Nenhum CPF nem data de nascimento sai daqui: o painel é para gestão, e o
 * relatório que o cliente recebe não pode carregar dado pessoal além do nome.
 */
export async function painelDoPca(pcaId: string) {
    const pca = await prisma.sstPca.findUnique({ where: { id: pcaId }, select: { id: true, empresaId: true, pgrId: true } });
    if (!pca) return null;

    const agora = new Date();
    if (!pca.pgrId) {
        return { grupos: [] as GrupoDoPainel[], trabalhadores: [] as TrabalhadorDoPainel[], semGrupo: 0, semPgr: true, agora };
    }

    const ghes = await prisma.sstGhe.findMany({
        where: { pgrId: pca.pgrId },
        orderBy: { ordem: "asc" },
        select: {
            id: true,
            setor: true,
            cargo: true,
            numeroTrabalhadores: true,
            riscos: { select: { codigoAgenteNocivo: true, intensidade: true } },
        },
    });

    const grupos: GrupoDoPainel[] = ghes.map((g) => ({
        id: g.id,
        setor: g.setor,
        cargo: g.cargo,
        numeroTrabalhadores: g.numeroTrabalhadores,
        enquadramento: enquadrarGrupo(
            g.riscos.map((r) => ({ codigoAgenteNocivo: r.codigoAgenteNocivo, intensidade: numero(r.intensidade) })),
            CODIGO_RUIDO,
        ),
    }));

    const expostos = new Map(grupos.flatMap((g) => (g.enquadramento.tipo === "ENTRA" ? [[g.id, g] as const] : [])));

    const [pessoas, semGrupo] = await Promise.all([
        expostos.size
            ? prisma.sstTrabalhador.findMany({
                  where: { empresaId: pca.empresaId, situacao: "ATIVO", gheId: { in: [...expostos.keys()] } },
                  orderBy: { nome: "asc" },
                  select: {
                      id: true,
                      nome: true,
                      gheId: true,
                      audiometrias: { orderBy: { dataExame: "asc" }, select: { id: true, dataExame: true, limiares: true } },
                  },
              })
            : Promise.resolve([]),
        prisma.sstTrabalhador.count({ where: { empresaId: pca.empresaId, situacao: "ATIVO", gheId: null } }),
    ]);

    const trabalhadores: TrabalhadorDoPainel[] = pessoas.map((p) => {
        const g = expostos.get(p.gheId!)!;
        const exames = p.audiometrias.flatMap((a) => {
            const limiares = lerLimiares(a.limiares);
            return limiares ? [{ id: a.id, dataExame: a.dataExame, limiares }] : [];
        });
        const leituras = analisarHistorico(exames);
        const ultima = leituras.length ? leituras[leituras.length - 1] : null;
        const ultimo = exames.length ? exames[exames.length - 1].dataExame : null;

        const classes = ultima ? (["OD", "OE"] as const).map((o) => ultima.interpretacao.orelhas[o]) : [];
        const resultado = !ultima
            ? null
            : classes.some((c) => c.classificacao.classe === "SUGESTIVO_PAINPSE")
              ? "SUGESTIVO_PAINPSE"
              : classes.some((c) => c.classificacao.classe === "ALTERADO_NAO_SUGESTIVO")
                ? "ALTERADO_NAO_SUGESTIVO"
                : "NORMAL";
        const evolucoes = classes.map((c) => c.comparacao?.evolucao);
        const evolucao = evolucoes.includes("AGRAVAMENTO") ? "AGRAVAMENTO" : evolucoes.includes("DESENCADEAMENTO") ? "DESENCADEAMENTO" : null;

        return {
            id: p.id,
            nome: p.nome,
            gheId: g.id,
            grupo: `${g.setor} — ${g.cargo}`,
            nivel: (g.enquadramento as Extract<EnquadramentoDoGrupo, { tipo: "ENTRA" }>).nivel,
            ultimoExame: ultimo,
            proximo: ultimo ? proximaAudiometria(ultimo) : null,
            periodicidade: situacaoDaPeriodicidade(ultimo, agora),
            resultado,
            evolucao,
            audiogramas: p.audiometrias.length,
        };
    });

    return { grupos, trabalhadores, semGrupo, semPgr: false, agora };
}

export type PainelDoPca = NonNullable<Awaited<ReturnType<typeof painelDoPca>>>;

/**
 * O que a tela de lançamento precisa: quem é o trabalhador e contra qual
 * exame o novo será comparado. Ao editar um exame antigo, a referência é a
 * que valia na data dele, e não a de hoje.
 */
export async function contextoDoLancamento(trabalhadorId: string, audiometriaId?: string) {
    const t = await prisma.sstTrabalhador.findUnique({
        where: { id: trabalhadorId },
        select: {
            id: true,
            nome: true,
            cargo: true,
            setor: true,
            situacao: true,
            empresa: { select: { id: true, nome: true } },
            ghe: { select: { setor: true, cargo: true } },
            audiometrias: { orderBy: { dataExame: "asc" }, select: { id: true, dataExame: true, limiares: true } },
        },
    });
    if (!t) return null;

    const todos = t.audiometrias.flatMap((a) => {
        const limiares = lerLimiares(a.limiares);
        return limiares ? [{ id: a.id, dataExame: a.dataExame, limiares }] : [];
    });
    const edicao = audiometriaId ? t.audiometrias.find((a) => a.id === audiometriaId) : undefined;
    if (audiometriaId && !edicao) return null;

    const outros = todos.filter((a) => a.id !== audiometriaId);
    const ref = referenciaVigente(outros, edicao?.dataExame);
    const { audiometrias: _historico, ...trabalhador } = t;
    void _historico;
    return { trabalhador, referencia: ref?.limiares ?? null, referenciaEm: ref?.dataExame ?? null, totalDeExames: t.audiometrias.length };
}

/**
 * O registro do exame com o que o item 3.5 do Anexo II manda constar: nome,
 * idade, CPF e função; razão social e CNPJ; repouso; audiômetro; traçado e
 * profissional. É o único lugar do módulo que carrega CPF — porque a norma
 * exige — e só sai para o prontuário do trabalhador, nunca para relatório.
 */
export async function registroDoExame(audiometriaId: string) {
    const a = await prisma.sstAudiometria.findUnique({
        where: { id: audiometriaId },
        select: {
            ...CAMPOS_AUDIOMETRIA,
            trabalhador: {
                select: {
                    id: true,
                    nome: true,
                    cpf: true,
                    cargo: true,
                    setor: true,
                    dataNascimento: true,
                    empresa: { select: { nome: true, cpfCnpj: true } },
                },
            },
        },
    });
    if (!a) return null;
    const limiares = lerLimiares(a.limiares);
    if (!limiares) return { ...a, limiares: null, leitura: null, referencia: null };

    const { itens } = await historicoDoTrabalhador(a.trabalhador.id);
    const leitura = itens.find((i) => i.id === a.id)?.leitura ?? null;
    const referencia = leitura?.referenciaId ? (itens.find((i) => i.id === leitura.referenciaId) ?? null) : null;
    return { ...a, limiares, leitura, referencia: referencia?.limiares ?? null };
}
