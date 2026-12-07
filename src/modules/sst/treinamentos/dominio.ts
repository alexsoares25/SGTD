import type { ModalidadeTreinamentoSst, MotivoEventualSst, TipoTreinamentoSst } from "@prisma/client";
import { diaBR } from "../epi/dominio";

/**
 * Capacitação e treinamento por trabalhador — NR-01, item 1.7.
 *
 * O que a norma fixa e o código segue:
 *  - três tipos: inicial, periódico e eventual (1.7.1.2);
 *  - inicial: antes de o trabalhador iniciar as funções, ou no prazo que a NR
 *    específica der (1.7.1.2.1) — o sistema não conhece o prazo de cada NR,
 *    então só AVISA quando o inicial é posterior à admissão;
 *  - periódico: na periodicidade da NR ou, se não houver, a que o empregador
 *    determinar (1.7.1.2.2) — a periodicidade é dado do registro, não um
 *    número inventado aqui;
 *  - eventual: mudança de processo, acidente grave ou fatal, retorno de
 *    afastamento superior a 180 dias (1.7.1.2.3) — o motivo é obrigatório;
 *  - certificado com nome e assinatura do trabalhador, conteúdo programático,
 *    carga horária, data, local, nome e qualificação dos instrutores e
 *    assinatura do responsável técnico (1.7.1.1), entregue ao trabalhador e
 *    com cópia arquivada (1.7.3);
 *  - aproveitamento de conteúdo (1.7.6) e convalidação (1.7.7): o certificado
 *    registra conteúdo e data do treinamento aproveitado (1.7.6.1) e a
 *    validade conta da data MAIS ANTIGA (1.7.6.1.1 e 1.7.8.1);
 *  - ensino a distância ou semipresencial só com o Anexo II da NR-01 (1.7.9).
 *
 * O que fica por conta do profissional: se o aproveitamento é cabível, se o
 * conteúdo anterior cobre o novo (1.7.6 "a", "c") e o prazo de cada NR.
 */

export const ROTULO_TIPO: Record<TipoTreinamentoSst, string> = {
    INICIAL: "Inicial",
    PERIODICO: "Periódico",
    EVENTUAL: "Eventual",
};
export const TIPOS = Object.keys(ROTULO_TIPO) as TipoTreinamentoSst[];

export const ROTULO_MOTIVO_EVENTUAL: Record<MotivoEventualSst, string> = {
    MUDANCA_DE_PROCESSO: "Mudança nos procedimentos, condições ou operações que altera os riscos",
    ACIDENTE_GRAVE_OU_FATAL: "Acidente grave ou fatal que indica a necessidade de novo treinamento",
    RETORNO_DE_AFASTAMENTO: "Retorno de afastamento superior a 180 dias",
};
export const MOTIVOS_EVENTUAL = Object.keys(ROTULO_MOTIVO_EVENTUAL) as MotivoEventualSst[];

export const ROTULO_MODALIDADE: Record<ModalidadeTreinamentoSst, string> = {
    PRESENCIAL: "Presencial",
    SEMIPRESENCIAL: "Semipresencial",
    A_DISTANCIA: "A distância",
};
export const MODALIDADES = Object.keys(ROTULO_MODALIDADE) as ModalidadeTreinamentoSst[];

export const AVISO_VENCIMENTO_DIAS = 30;
const MS_DIA = 86_400_000;
const dia12 = (s: string) => new Date(`${s}T12:00:00-03:00`);

/**
 * Soma meses a um dia do calendário, sem estourar o fim do mês: 31/01 + 1 mês
 * é 28/02 (ou 29), nunca 03/03.
 */
export function somarMeses(d: Date, meses: number): Date {
    const [a, m, dd] = diaBR(d).split("-").map(Number);
    const total = m - 1 + meses;
    const ano = a + Math.floor(total / 12);
    const mes = ((total % 12) + 12) % 12;
    const ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
    const pad = (n: number) => String(n).padStart(2, "0");
    return dia12(`${ano}-${pad(mes + 1)}-${pad(Math.min(dd, ultimo))}`);
}

/** Data que conta para a validade: a mais antiga entre a realização e o aproveitamento (1.7.6.1.1). */
export function dataBaseDaValidade(realizacao: Date, aproveitamento?: Date | null): Date {
    if (!aproveitamento) return realizacao;
    return diaBR(aproveitamento) < diaBR(realizacao) ? aproveitamento : realizacao;
}

export function validoAte(realizacao: Date, aproveitamento: Date | null | undefined, periodicidadeMeses: number | null | undefined): Date | null {
    if (!periodicidadeMeses || periodicidadeMeses < 1) return null;
    return somarMeses(dataBaseDaValidade(realizacao, aproveitamento), periodicidadeMeses);
}

export type SituacaoDoTreinamento = "SEM_PERIODICIDADE" | "EM_DIA" | "VENCE_LOGO" | "VENCIDO";

export const ROTULO_SITUACAO: Record<SituacaoDoTreinamento, string> = {
    SEM_PERIODICIDADE: "Sem reciclagem periódica",
    EM_DIA: "Em dia",
    VENCE_LOGO: "Vence em breve",
    VENCIDO: "Vencido",
};

/** O próprio dia do vencimento ainda vale; vence no dia seguinte. */
export function situacaoDoTreinamento(vence: Date | null, hoje: Date): SituacaoDoTreinamento {
    if (!vence) return "SEM_PERIODICIDADE";
    const v = diaBR(vence);
    const h = diaBR(hoje);
    if (v < h) return "VENCIDO";
    return v <= diaBR(new Date(hoje.getTime() + AVISO_VENCIMENTO_DIAS * MS_DIA)) ? "VENCE_LOGO" : "EM_DIA";
}

// ── validação de um registro ─────────────────────────────────────────────

export interface TreinamentoParaValidar {
    titulo: string;
    tipo: TipoTreinamentoSst;
    motivoEventual: MotivoEventualSst | null;
    modalidade: ModalidadeTreinamentoSst | null;
    dataRealizacao: Date;
    cargaHoraria: number | null;
    periodicidadeMeses: number | null;
    aproveitamentoConteudo: string | null;
    aproveitamentoData: Date | null;
    dataAdmissao: Date | null;
}

/** Erros impedem gravar; avisos não — o treinamento que aconteceu tem de constar. */
export function validarTreinamento(t: TreinamentoParaValidar, hoje: Date): { erros: string[]; avisos: string[] } {
    const erros: string[] = [];
    const avisos: string[] = [];
    const real = diaBR(t.dataRealizacao);

    if (t.titulo.trim().length < 3) erros.push("Informe o título do treinamento.");
    if (real > diaBR(hoje)) erros.push("A data de realização está no futuro. Registre o treinamento depois de feito.");
    if (t.cargaHoraria !== null && (!Number.isInteger(t.cargaHoraria) || t.cargaHoraria < 1 || t.cargaHoraria > 1000)) {
        erros.push("Carga horária: informe um número inteiro de horas, de 1 a 1.000.");
    }
    if (t.periodicidadeMeses !== null && (!Number.isInteger(t.periodicidadeMeses) || t.periodicidadeMeses < 1 || t.periodicidadeMeses > 120)) {
        erros.push("Periodicidade: informe de 1 a 120 meses, ou deixe em branco se não há reciclagem.");
    }
    if (t.tipo === "EVENTUAL" && !t.motivoEventual) {
        erros.push("Treinamento eventual precisa do motivo: mudança de processo, acidente grave ou fatal, ou retorno de afastamento superior a 180 dias (NR-01, 1.7.1.2.3).");
    }
    if (!!t.aproveitamentoConteudo?.trim() !== !!t.aproveitamentoData) {
        erros.push("O aproveitamento registra o conteúdo E a data do treinamento aproveitado (NR-01, 1.7.6.1): preencha os dois ou nenhum.");
    }
    if (t.aproveitamentoData) {
        if (diaBR(t.aproveitamentoData) > real) erros.push("O treinamento aproveitado é posterior ao novo treinamento.");
        if (diaBR(t.aproveitamentoData) > diaBR(hoje)) erros.push("A data do treinamento aproveitado está no futuro.");
    }

    if (t.tipo === "INICIAL" && t.dataAdmissao && real > diaBR(t.dataAdmissao)) {
        avisos.push("Treinamento inicial posterior à admissão. O inicial deve ocorrer antes de o trabalhador iniciar as funções, ou no prazo que a NR específica admitir (NR-01, 1.7.1.2.1): confira a norma do tema.");
    }
    if (t.modalidade && t.modalidade !== "PRESENCIAL") {
        avisos.push("Ensino a distância ou semipresencial exige os requisitos do Anexo II da NR-01 (item 1.7.9), e o conteúdo prático só pode ser a distância se a NR específica previr (1.7.9.1).");
    }
    return { erros, avisos };
}

// ── certificado ──────────────────────────────────────────────────────────

export interface RegistroParaCertificado {
    conteudoProgramatico: string | null;
    cargaHoraria: number | null;
    local: string | null;
    instrutorNome: string | null;
    instrutorQualificacao: string | null;
    responsavelTecnicoNome: string | null;
    assinadoPeloTrabalhador: boolean;
    assinadoPeloResponsavel: boolean;
    entregueAoTrabalhador: boolean;
    copiaArquivada: boolean;
}

const vazio = (v: string | null | undefined) => !v || !v.trim();

/** O que falta para o certificado cumprir o 1.7.1.1 e o 1.7.3. */
export function pendenciasDoCertificado(r: RegistroParaCertificado): string[] {
    const p: string[] = [];
    if (vazio(r.conteudoProgramatico)) p.push("Conteúdo programático (1.7.1.1).");
    if (!r.cargaHoraria) p.push("Carga horária (1.7.1.1).");
    if (vazio(r.local)) p.push("Local de realização (1.7.1.1).");
    if (vazio(r.instrutorNome)) p.push("Nome do instrutor (1.7.1.1).");
    if (vazio(r.instrutorQualificacao)) p.push("Qualificação do instrutor (1.7.1.1).");
    if (vazio(r.responsavelTecnicoNome)) p.push("Responsável técnico do treinamento (1.7.1.1).");
    if (!r.assinadoPeloTrabalhador) p.push("Assinatura do trabalhador no certificado (1.7.1.1).");
    if (!r.assinadoPeloResponsavel) p.push("Assinatura do responsável técnico no certificado (1.7.1.1).");
    if (!r.entregueAoTrabalhador) p.push("Certificado ainda não disponibilizado ao trabalhador (1.7.3).");
    if (!r.copiaArquivada) p.push("Cópia do certificado não arquivada na organização (1.7.3).");
    return p;
}

// ── o que o programa do PGR exige de cada trabalhador ────────────────────

export interface TreinamentoExigido {
    id: string;
    titulo: string;
    norma: string | null;
}

export interface RegistroDoTrabalhador {
    id: string;
    treinamentoId: string | null;
    dataRealizacao: Date;
    aproveitamentoData: Date | null;
    periodicidadeMeses: number | null;
}

export type EstadoDoExigido = "EM_DIA" | "VENCE_LOGO" | "VENCIDO" | "SEM_REGISTRO";

export const ROTULO_ESTADO_EXIGIDO: Record<EstadoDoExigido, string> = {
    EM_DIA: "Em dia",
    VENCE_LOGO: "Vence em breve",
    VENCIDO: "Vencido",
    SEM_REGISTRO: "Sem treinamento registrado",
};

export interface LinhaDoExigido {
    treinamentoId: string;
    titulo: string;
    norma: string | null;
    estado: EstadoDoExigido;
    registroId: string | null;
    venceEm: Date | null;
}

/**
 * Para cada treinamento que o programa exige, vale o registro mais recente
 * ligado a ele. Registro sem periodicidade nunca vence: se a norma ou o
 * programa não pedem reciclagem, o treinamento cumprido continua cumprido.
 */
export function conformidadeDeTreinamentos(exigidos: TreinamentoExigido[], registros: RegistroDoTrabalhador[], hoje: Date): LinhaDoExigido[] {
    return exigidos.map((x) => {
        const r = registros
            .filter((g) => g.treinamentoId === x.id)
            .sort((a, b) => b.dataRealizacao.getTime() - a.dataRealizacao.getTime())[0];
        if (!r) return { treinamentoId: x.id, titulo: x.titulo, norma: x.norma, estado: "SEM_REGISTRO", registroId: null, venceEm: null };
        const vence = validoAte(r.dataRealizacao, r.aproveitamentoData, r.periodicidadeMeses);
        const s = situacaoDoTreinamento(vence, hoje);
        const estado: EstadoDoExigido = s === "VENCIDO" ? "VENCIDO" : s === "VENCE_LOGO" ? "VENCE_LOGO" : "EM_DIA";
        return { treinamentoId: x.id, titulo: x.titulo, norma: x.norma, estado, registroId: r.id, venceEm: vence };
    });
}
