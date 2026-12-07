import type { ExposicaoSst, HierarquiaControleSst, StatusAcaoSst, StatusPgr, TipoRiscoSst } from "@prisma/client";

/**
 * Regras e nomes do PGR (NR-01), sem banco: matriz de risco, hierarquia de
 * controle, vigência e o que aparece na tela e no documento.
 */

export const ROTULO_STATUS_PGR: Record<StatusPgr, string> = {
    RASCUNHO: "Rascunho",
    VIGENTE: "Vigente",
    EM_REVISAO: "Em revisão",
    ARQUIVADO: "Arquivado",
};
export const STATUS_PGR = Object.keys(ROTULO_STATUS_PGR) as StatusPgr[];

export const ROTULO_TIPO_RISCO: Record<TipoRiscoSst, string> = {
    FISICO: "Físico",
    QUIMICO: "Químico",
    BIOLOGICO: "Biológico",
    ERGONOMICO: "Ergonômico",
    PSICOSSOCIAL: "Psicossocial",
    ACIDENTE: "Acidente / mecânico",
};
export const TIPOS_RISCO = Object.keys(ROTULO_TIPO_RISCO) as TipoRiscoSst[];

/** Cor convencional do mapa de riscos: verde, vermelho, marrom, amarelo, amarelo, azul. */
export const COR_TIPO_RISCO: Record<TipoRiscoSst, string> = {
    FISICO: "#16a34a",
    QUIMICO: "#dc2626",
    BIOLOGICO: "#92400e",
    ERGONOMICO: "#ca8a04",
    PSICOSSOCIAL: "#a16207",
    ACIDENTE: "#2563eb",
};

/** Exemplos para o campo "perigo" (só sugestão; o texto é livre). */
export const EXEMPLOS_PERIGO: Record<TipoRiscoSst, string[]> = {
    FISICO: ["Ruído contínuo ou intermitente", "Vibração de corpo inteiro", "Vibração de mãos e braços", "Calor", "Frio", "Radiação não ionizante", "Umidade"],
    QUIMICO: ["Poeira mineral (sílica)", "Fumos metálicos", "Névoas de óleo", "Vapores orgânicos", "Gases de combustão", "Produtos de limpeza"],
    BIOLOGICO: ["Bactérias", "Fungos", "Vírus", "Contato com esgoto", "Resíduos de serviços de saúde"],
    ERGONOMICO: ["Postura inadequada", "Levantamento e transporte de peso", "Movimentos repetitivos", "Trabalho em pé prolongado", "Mobiliário inadequado"],
    PSICOSSOCIAL: ["Sobrecarga e ritmo de trabalho", "Jornada prolongada / turnos", "Assédio moral ou sexual", "Baixa autonomia", "Conflitos interpessoais", "Trabalho isolado"],
    ACIDENTE: ["Trabalho em altura", "Eletricidade", "Máquinas e equipamentos sem proteção", "Espaço confinado", "Queda de mesmo nível", "Atropelamento", "Projeção de partículas", "Incêndio / explosão"],
};

export const ROTULO_EXPOSICAO: Record<ExposicaoSst, string> = {
    HABITUAL_PERMANENTE: "Contínua / permanente",
    HABITUAL_INTERMITENTE: "Intermitente",
    OCASIONAL: "Eventual / ocasional",
};
export const EXPOSICOES = Object.keys(ROTULO_EXPOSICAO) as ExposicaoSst[];

export const ROTULO_PROBABILIDADE = ["", "1 — Rara", "2 — Pouco provável", "3 — Possível", "4 — Provável", "5 — Muito provável"];
export const ROTULO_SEVERIDADE = ["", "1 — Leve", "2 — Baixa", "3 — Moderada", "4 — Alta", "5 — Extrema"];

export type ClasseRisco = "TRIVIAL" | "TOLERAVEL" | "MODERADO" | "SUBSTANCIAL" | "INTOLERAVEL";

export const ROTULO_CLASSE: Record<ClasseRisco, string> = {
    TRIVIAL: "Trivial",
    TOLERAVEL: "Tolerável",
    MODERADO: "Moderado",
    SUBSTANCIAL: "Substancial",
    INTOLERAVEL: "Intolerável",
};
export const CLASSES: ClasseRisco[] = ["INTOLERAVEL", "SUBSTANCIAL", "MODERADO", "TOLERAVEL", "TRIVIAL"];

/** Método de controle da Fundacentro para estimativa certa (vai no inventário e no documento). */
export const CRITERIO_CLASSE: Record<ClasseRisco, string> = {
    TRIVIAL: "Nenhuma ação é necessária.",
    TOLERAVEL: "Nenhum controle adicional é necessário.",
    MODERADO: "Controle adicional, se possível e viável.",
    SUBSTANCIAL: "Controle necessário.",
    INTOLERAVEL: "Ação imediata ou interrupção da atividade.",
};

/** Nível = probabilidade × severidade (1 a 25), cada uma de 1 a 5. */
export function nivelDeRisco(probabilidade: number, severidade: number): number {
    return limitar(probabilidade) * limitar(severidade);
}

const limitar = (n: number) => Math.min(5, Math.max(1, Math.round(n)));

const T = "TRIVIAL", B = "TOLERAVEL", M = "MODERADO", S = "SUBSTANCIAL", I = "INTOLERAVEL";
/**
 * Matriz 5×5 da AIHA recomendada pela Fundacentro: linha = probabilidade,
 * coluna = severidade. Não é faixa do produto: a severidade pesa mais
 * (P2×S3 é moderado, P3×S2 é tolerável; P3×S5 já é intolerável). Antes a
 * classe saía do produto e 8 das 25 células ficavam abaixo da matriz usada
 * nos PGRs da Soares — risco grave aparecia como tolerável.
 */
const MATRIZ: Record<number, ClasseRisco[]> = {
    5: [B, M, S, I, I],
    4: [B, B, M, S, I],
    3: [T, B, M, S, I],
    2: [T, B, M, M, S],
    1: [T, T, B, M, M],
} as Record<number, ClasseRisco[]>;

export function classeDaCelula(probabilidade: number, severidade: number): ClasseRisco {
    return MATRIZ[limitar(probabilidade)][limitar(severidade) - 1];
}

export const classeDoRisco = (r: { probabilidade: number; severidade: number }) => classeDaCelula(r.probabilidade, r.severidade);

/** Prioridade do plano de ação: 1 intolerável … 5 trivial. */
export const PRIORIDADE_CLASSE: Record<ClasseRisco, number> = { INTOLERAVEL: 1, SUBSTANCIAL: 2, MODERADO: 3, TOLERAVEL: 4, TRIVIAL: 5 };

/** Risco que exige plano de ação (moderado para cima). */
export const exigeAcao = (r: { probabilidade: number; severidade: number }) => PRIORIDADE_CLASSE[classeDoRisco(r)] <= 3;

export const ROTULO_HIERARQUIA: Record<HierarquiaControleSst, string> = {
    ELIMINACAO: "Eliminação",
    SUBSTITUICAO: "Substituição",
    ENGENHARIA: "Controle de engenharia / coletivo",
    ADMINISTRATIVA: "Medida administrativa / organizacional",
    EPI: "EPI",
};
/** Na ordem da NR-01: primeiro o que tira o perigo, por último o EPI. */
export const HIERARQUIA: HierarquiaControleSst[] = ["ELIMINACAO", "SUBSTITUICAO", "ENGENHARIA", "ADMINISTRATIVA", "EPI"];

export const ROTULO_STATUS_ACAO: Record<StatusAcaoSst, string> = {
    PENDENTE: "Pendente",
    EM_ANDAMENTO: "Em andamento",
    CONCLUIDA: "Concluída",
    CANCELADA: "Cancelada",
};
export const STATUS_ACAO = Object.keys(ROTULO_STATUS_ACAO) as StatusAcaoSst[];
/** Clique na ação: pendente → em andamento → concluída → pendente. */
export const proximoStatusAcao = (s: StatusAcaoSst): StatusAcaoSst =>
    s === "PENDENTE" ? "EM_ANDAMENTO" : s === "EM_ANDAMENTO" ? "CONCLUIDA" : "PENDENTE";

export const acaoAtrasada = (a: { status: StatusAcaoSst; prazo: Date | null }, agora = new Date()) =>
    !!a.prazo && (a.status === "PENDENTE" || a.status === "EM_ANDAMENTO") && a.prazo.getTime() < agora.getTime();

/** "PGR-2026-0007" */
export const formatarCodigo = (ano: number, sequencial: number) => `PGR-${ano}-${String(sequencial).padStart(4, "0")}`;

/** Vigência padrão: 2 anos a partir da elaboração (NR-01). */
export function vigenciaPadrao(elaboracao: Date): Date {
    const d = new Date(elaboracao);
    d.setFullYear(d.getFullYear() + 2);
    return d;
}

/** PGR vigente vencido ou que vence em até 60 dias. */
export function situacaoVigencia(vigenciaAte: Date | null, agora = new Date()): "vencido" | "vence_logo" | null {
    if (!vigenciaAte) return null;
    const dias = (vigenciaAte.getTime() - agora.getTime()) / 86_400_000;
    if (dias < 0) return "vencido";
    if (dias <= 60) return "vence_logo";
    return null;
}

/** Quantos riscos em cada classe — o resumo da matriz. */
export function contagemPorClasse(riscos: { probabilidade: number; severidade: number }[]): Record<ClasseRisco, number> {
    const c: Record<ClasseRisco, number> = { TRIVIAL: 0, TOLERAVEL: 0, MODERADO: 0, SUBSTANCIAL: 0, INTOLERAVEL: 0 };
    for (const r of riscos) c[classeDoRisco(r)]++;
    return c;
}

/** Riscos por célula da matriz: chave "p-s". */
export function riscosPorCelula(riscos: { probabilidade: number; severidade: number }[]): Map<string, number> {
    const m = new Map<string, number>();
    for (const r of riscos) {
        const k = `${r.probabilidade}-${r.severidade}`;
        m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
}
