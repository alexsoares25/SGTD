import type { ResultadoInspecaoSst, TipoVerificacaoEpcSst } from "@prisma/client";
import { diaBR } from "../epi/dominio";

/**
 * EPC — equipamento ou medida de proteção coletiva. NR-01, itens 1.5.5.1 e
 * 1.5.5.3.
 *
 * O que a norma fixa e o código segue:
 *  - medida de proteção coletiva vem antes de administrativa e de EPI
 *    (1.5.5.1.2);
 *  - os trabalhadores são informados dos procedimentos e das limitações da
 *    medida (1.5.5.1.3);
 *  - a implantação e os ajustes são registrados (1.5.5.3.1);
 *  - o desempenho é acompanhado "de forma planejada" (1.5.5.3.2) e a medida
 *    que se mostra ineficaz é corrigida (1.5.5.3.2.1).
 *
 * O que a norma NÃO fixa: o intervalo entre verificações. Ele é decisão da
 * organização, guardada na medida; sem ele o acompanhamento aparece como
 * "não planejado", não como número inventado aqui.
 */

export const ROTULO_TIPO_VERIFICACAO: Record<TipoVerificacaoEpcSst, string> = {
    INSPECAO: "Inspeção",
    MANUTENCAO_PREVENTIVA: "Manutenção preventiva",
    MANUTENCAO_CORRETIVA: "Manutenção corretiva",
    AJUSTE: "Ajuste",
};
export const TIPOS_VERIFICACAO = Object.keys(ROTULO_TIPO_VERIFICACAO) as TipoVerificacaoEpcSst[];

export const ROTULO_RESULTADO: Record<ResultadoInspecaoSst, string> = {
    CONFORME: "Conforme",
    NAO_CONFORME: "Não conforme",
    NAO_APLICAVEL: "Não aplicável",
};
/** Resultados que uma verificação de EPC admite: "não aplicável" só faz sentido num item de inspeção. */
export const RESULTADOS_VERIFICACAO: ResultadoInspecaoSst[] = ["CONFORME", "NAO_CONFORME"];

export const AVISO_VERIFICACAO_DIAS = 15;
const MS_DIA = 86_400_000;

export interface VerificacaoDoEpc {
    data: Date;
    tipo: TipoVerificacaoEpcSst;
    resultado: ResultadoInspecaoSst;
    /** desempata verificações do mesmo dia: vale a registrada por último */
    criadaEm?: Date;
}

/** Da mais recente para a mais antiga; no mesmo dia, a registrada depois vem primeiro. */
export const maisRecentePrimeiro = (a: Pick<VerificacaoDoEpc, "data" | "criadaEm">, b: Pick<VerificacaoDoEpc, "data" | "criadaEm">) =>
    b.data.getTime() - a.data.getTime() || (b.criadaEm?.getTime() ?? 0) - (a.criadaEm?.getTime() ?? 0);

export type Acompanhamento = "NAO_PLANEJADO" | "EM_DIA" | "VENCE_LOGO" | "ATRASADO";

export const ROTULO_ACOMPANHAMENTO: Record<Acompanhamento, string> = {
    NAO_PLANEJADO: "Acompanhamento não planejado",
    EM_DIA: "Verificação em dia",
    VENCE_LOGO: "Verificar em breve",
    ATRASADO: "Verificação atrasada",
};

/** Dia em que a próxima verificação vence: a última verificação (ou a implantação) mais a periodicidade. */
export function proximaVerificacao(verificacoes: Pick<VerificacaoDoEpc, "data">[], implantadoEm: Date | null, periodicidadeDias: number | null): Date | null {
    if (!periodicidadeDias || periodicidadeDias < 1) return null;
    const ultima = [...verificacoes].sort((a, b) => b.data.getTime() - a.data.getTime())[0]?.data ?? implantadoEm;
    if (!ultima) return null;
    return new Date(`${diaBR(new Date(ultima.getTime() + periodicidadeDias * MS_DIA))}T12:00:00-03:00`);
}

export interface EpcParaAvaliar {
    periodicidadeVerificacaoDias: number | null;
    implantadoEm: Date | null;
    trabalhadoresInformados: boolean;
    verificacoes: VerificacaoDoEpc[];
}

export interface SituacaoDoEpc {
    acompanhamento: Acompanhamento;
    proxima: Date | null;
    /** a última verificação deu "não conforme" e nada posterior a resolveu (1.5.5.3.2.1) */
    aguardaCorrecao: boolean;
    pendencias: string[];
}

/**
 * Vale a verificação mais recente: uma não conformidade fica aberta até uma
 * verificação posterior dar "conforme". O próprio dia do vencimento ainda vale.
 */
export function situacaoDoEpc(e: EpcParaAvaliar, hoje: Date): SituacaoDoEpc {
    const ordenadas = [...e.verificacoes].sort(maisRecentePrimeiro);
    const ultima = ordenadas[0];
    const aguardaCorrecao = ultima?.resultado === "NAO_CONFORME";
    const proxima = proximaVerificacao(e.verificacoes, e.implantadoEm, e.periodicidadeVerificacaoDias);

    let acompanhamento: Acompanhamento;
    if (!e.periodicidadeVerificacaoDias) acompanhamento = "NAO_PLANEJADO";
    else if (!proxima) acompanhamento = "NAO_PLANEJADO";
    else if (diaBR(proxima) < diaBR(hoje)) acompanhamento = "ATRASADO";
    else acompanhamento = diaBR(proxima) <= diaBR(new Date(hoje.getTime() + AVISO_VERIFICACAO_DIAS * MS_DIA)) ? "VENCE_LOGO" : "EM_DIA";

    const pendencias: string[] = [];
    if (!e.periodicidadeVerificacaoDias) pendencias.push("Defina de quanto em quanto tempo a medida é verificada: o desempenho é acompanhado de forma planejada (NR-01, 1.5.5.3.2).");
    else if (!proxima) pendencias.push("Registre a data de implantação ou a primeira verificação para o sistema calcular a próxima (NR-01, 1.5.5.3.1).");
    if (!e.implantadoEm) pendencias.push("Data de implantação não registrada (NR-01, 1.5.5.3.1).");
    if (!e.trabalhadoresInformados) pendencias.push("Trabalhadores ainda não informados dos procedimentos e das limitações da medida (NR-01, 1.5.5.1.3).");
    if (aguardaCorrecao) pendencias.push("A última verificação deu não conforme: a medida deve ser corrigida (NR-01, 1.5.5.3.2.1).");
    if (e.verificacoes.length === 0) pendencias.push("Nenhuma verificação registrada.");

    return { acompanhamento, proxima, aguardaCorrecao, pendencias };
}

// ── validação ────────────────────────────────────────────────────────────

export function validarEpc(e: { descricao: string; implantadoEm: Date | null; periodicidadeVerificacaoDias: number | null; trabalhadoresInformadosEm: Date | null }, hoje: Date): string[] {
    const erros: string[] = [];
    if (e.descricao.trim().length < 3) erros.push("Descreva a medida de proteção coletiva.");
    if (e.implantadoEm && diaBR(e.implantadoEm) > diaBR(hoje)) erros.push("A data de implantação está no futuro. Deixe em branco enquanto a medida não estiver implantada.");
    if (e.periodicidadeVerificacaoDias !== null && (!Number.isInteger(e.periodicidadeVerificacaoDias) || e.periodicidadeVerificacaoDias < 1 || e.periodicidadeVerificacaoDias > 3650)) {
        erros.push("Periodicidade: informe de 1 a 3.650 dias, ou deixe em branco.");
    }
    if (e.trabalhadoresInformadosEm && diaBR(e.trabalhadoresInformadosEm) > diaBR(hoje)) erros.push("A data da informação aos trabalhadores está no futuro.");
    return erros;
}

export function validarVerificacao(v: { data: Date; tipo: TipoVerificacaoEpcSst; resultado: ResultadoInspecaoSst; descricao: string | null; implantadoEm: Date | null }, hoje: Date): string[] {
    const erros: string[] = [];
    if (diaBR(v.data) > diaBR(hoje)) erros.push("A data da verificação está no futuro. Registre depois de feita.");
    if (v.implantadoEm && diaBR(v.data) < diaBR(v.implantadoEm)) erros.push("A verificação é anterior à implantação da medida.");
    if (!TIPOS_VERIFICACAO.includes(v.tipo)) erros.push("Escolha o tipo da verificação.");
    if (!RESULTADOS_VERIFICACAO.includes(v.resultado)) erros.push("Resultado: conforme ou não conforme.");
    if (v.resultado === "NAO_CONFORME" && !v.descricao?.trim()) erros.push("Descreva a não conformidade encontrada: sem isso não há o que corrigir.");
    return erros;
}
