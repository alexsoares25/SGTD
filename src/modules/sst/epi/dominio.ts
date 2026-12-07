/**
 * EPI — cadastro, fornecimento e conferência com o inventário.
 *
 * Fonte: NR-06, redação da Portaria MTP 2.175/2022 (alterada pela 4.219/2022).
 *
 *   6.4.1    só se utiliza EPI com a indicação do CA.
 *   6.5.1 "d" registrar o fornecimento ao empregado (livro, ficha, sistema
 *            eletrônico, inclusive biométrico); 6.5.1.1: o sistema eletrônico
 *            tem de permitir a extração de relatório.
 *   6.5.1 "g" substituir imediatamente quando danificado ou extraviado.
 *   6.5.1.2  descartável e creme protetor: se o registro for inviável, a
 *            organização garante a disponibilização no local de trabalho.
 *   6.5.2.1  a seleção do EPI é registrada e pode integrar o PGR.
 *   6.7.2    no fornecimento, informações sobre o equipamento (alíneas "a" a "f");
 *   6.7.2.1  treinamento quando as características do EPI o requeiram.
 *   6.9.2.1  o EPI é comercializado com CA válido; 6.9.2.1.1: depois de
 *            adquirido, o fornecimento observa as condições de armazenamento
 *            e o prazo de validade informados pelo fabricante.
 *
 * Duas leituras que o código segue e que ficam registradas aqui:
 *  • CA vencido NÃO barra o fornecimento. A norma exige CA válido para
 *    COMERCIALIZAR (6.9.2.1); para fornecer, exige respeitar a validade do
 *    PRODUTO (6.9.2.1.1). O sistema avisa e pede a validade do produto; só
 *    barra o produto com validade vencida.
 *  • A NR-06 não fixa prazo de troca. A periodicidade vem do fabricante e da
 *    avaliação da organização (6.5.1.3); o sistema só cobra a que foi cadastrada.
 */

import type { CategoriaEpiSst, FormaConfirmacaoEpiSst, MotivoEntregaEpiSst } from "@prisma/client";

// ── tabelas de rótulos ───────────────────────────────────────────────────

export const ROTULO_CATEGORIA: Record<CategoriaEpiSst, string> = {
    CABECA: "A — Proteção da cabeça",
    OLHOS_FACE: "B — Proteção dos olhos e face",
    AUDITIVA: "C — Proteção auditiva",
    RESPIRATORIA: "D — Proteção respiratória",
    TRONCO: "E — Proteção do tronco",
    MEMBROS_SUPERIORES: "F — Proteção dos membros superiores",
    MEMBROS_INFERIORES: "G — Proteção dos membros inferiores",
    CORPO_INTEIRO: "H — Proteção do corpo inteiro",
    QUEDAS: "I — Proteção contra quedas com diferença de nível",
};
export const CATEGORIAS = Object.keys(ROTULO_CATEGORIA) as CategoriaEpiSst[];

export const ROTULO_MOTIVO: Record<MotivoEntregaEpiSst, string> = {
    PRIMEIRO_FORNECIMENTO: "Primeiro fornecimento",
    TROCA_PERIODICA: "Troca periódica",
    SUBSTITUICAO_DANIFICADO: "Substituição — danificado",
    SUBSTITUICAO_EXTRAVIADO: "Substituição — extraviado",
    MUDANCA_DE_FUNCAO: "Mudança de função",
    COMPLEMENTO: "Complemento",
};
export const MOTIVOS = Object.keys(ROTULO_MOTIVO) as MotivoEntregaEpiSst[];

export const ROTULO_FORMA: Record<FormaConfirmacaoEpiSst, string> = {
    ASSINATURA_NA_FICHA: "Assinatura na ficha",
    ASSINATURA_ELETRONICA: "Assinatura eletrônica",
    BIOMETRIA: "Biometria",
};
export const FORMAS = Object.keys(ROTULO_FORMA) as FormaConfirmacaoEpiSst[];

// ── datas: o dia vale em Brasília ────────────────────────────────────────

/** "2026-12-07" do dia em Brasília; é com esse texto que as datas se comparam. */
export const diaBR = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
const MS_DIA = 86_400_000;

// ── CA ───────────────────────────────────────────────────────────────────

/**
 * "CA 12.345", " 12345 " e "12345" são o mesmo CA. O resultado é só dígitos,
 * ou null se não for um número de CA (1 a 7 dígitos).
 */
export function normalizarCa(bruto: string | null | undefined): string | null {
    if (!bruto) return null;
    const limpo = bruto.trim().replace(/^c\.?a\.?\s*/i, "").replace(/[.\s-]/g, "");
    return /^\d{1,7}$/.test(limpo) ? limpo.replace(/^0+(?=\d)/, "") : null;
}

export type SituacaoDoCa = "NAO_INFORMADO" | "VALIDO" | "VENCE_EM_BREVE" | "VENCIDO";

export const ROTULO_SITUACAO_CA: Record<SituacaoDoCa, string> = {
    NAO_INFORMADO: "Validade não informada",
    VALIDO: "CA válido",
    VENCE_EM_BREVE: "CA vence em breve",
    VENCIDO: "CA vencido",
};

export const AVISO_CA_DIAS = 60;

/** O CA vale até o fim do dia da validade. */
export function situacaoDoCa(validade: Date | null | undefined, hoje: Date): SituacaoDoCa {
    if (!validade) return "NAO_INFORMADO";
    const v = diaBR(validade);
    const h = diaBR(hoje);
    if (v < h) return "VENCIDO";
    const limite = diaBR(new Date(hoje.getTime() + AVISO_CA_DIAS * MS_DIA));
    return v <= limite ? "VENCE_EM_BREVE" : "VALIDO";
}

// ── troca ────────────────────────────────────────────────────────────────

export const AVISO_TROCA_DIAS = 15;

export type SituacaoDaTroca = "SEM_PERIODICIDADE" | "EM_DIA" | "VENCE_LOGO" | "VENCIDA";

export const ROTULO_SITUACAO_TROCA: Record<SituacaoDaTroca, string> = {
    SEM_PERIODICIDADE: "Sem periodicidade cadastrada",
    EM_DIA: "Em dia",
    VENCE_LOGO: "Troca em breve",
    VENCIDA: "Troca vencida",
};

export function proximaTroca(dataEntrega: Date, periodicidadeDias: number | null | undefined): Date | null {
    if (!periodicidadeDias || periodicidadeDias <= 0) return null;
    return new Date(dataEntrega.getTime() + periodicidadeDias * MS_DIA);
}

export function situacaoDaTroca(dataEntrega: Date, periodicidadeDias: number | null | undefined, hoje: Date): SituacaoDaTroca {
    const proxima = proximaTroca(dataEntrega, periodicidadeDias);
    if (!proxima) return "SEM_PERIODICIDADE";
    const p = diaBR(proxima);
    const h = diaBR(hoje);
    if (p < h) return "VENCIDA";
    return p <= diaBR(new Date(hoje.getTime() + AVISO_TROCA_DIAS * MS_DIA)) ? "VENCE_LOGO" : "EM_DIA";
}

// ── validação de uma entrega ─────────────────────────────────────────────

export interface EntregaParaValidar {
    dataEntrega: Date;
    quantidade: number;
    validadeProduto: Date | null;
    devolvidoEm: Date | null;
    confirmadoEm: Date | null;
    formaConfirmacao: FormaConfirmacaoEpiSst | null;
    dataAdmissao: Date | null;
    caValidade: Date | null;
}

/**
 * Erros impedem gravar. Avisos não: o registro é gravado e a pendência
 * aparece na ficha, porque entrega que aconteceu tem de constar mesmo
 * incompleta — esconder o fato é pior que mostrar a falta.
 */
export function validarEntrega(e: EntregaParaValidar, hoje: Date): { erros: string[]; avisos: string[] } {
    const erros: string[] = [];
    const avisos: string[] = [];
    const entrega = diaBR(e.dataEntrega);

    if (entrega > diaBR(hoje)) erros.push("A data da entrega está no futuro. Registre o fornecimento depois de feito.");
    if (e.dataAdmissao && entrega < diaBR(e.dataAdmissao)) erros.push("A data da entrega é anterior à admissão do trabalhador.");
    if (!Number.isInteger(e.quantidade) || e.quantidade < 1 || e.quantidade > 10_000) erros.push("Quantidade: informe um número inteiro de 1 a 10.000.");
    if (e.validadeProduto && diaBR(e.validadeProduto) < entrega) {
        erros.push("O produto estava com a validade vencida na data da entrega. O fornecimento observa o prazo de validade do fabricante (NR-06, item 6.9.2.1.1).");
    }
    if (e.devolvidoEm && diaBR(e.devolvidoEm) < entrega) erros.push("A devolução é anterior à entrega.");
    if (e.confirmadoEm && diaBR(e.confirmadoEm) < entrega) erros.push("A confirmação de recebimento é anterior à entrega.");
    if (e.confirmadoEm && diaBR(e.confirmadoEm) > diaBR(hoje)) erros.push("A confirmação de recebimento está no futuro.");
    if (e.confirmadoEm && !e.formaConfirmacao) erros.push("Diga como o recebimento foi confirmado: assinatura na ficha, assinatura eletrônica ou biometria.");
    if (!e.confirmadoEm && e.formaConfirmacao) erros.push("Informe a data da confirmação de recebimento.");

    if (situacaoDoCa(e.caValidade, e.dataEntrega) === "VENCIDO") {
        avisos.push(
            e.validadeProduto
                ? "O CA já estava vencido na data da entrega. O item 6.9.2.1 exige CA válido na comercialização; o fornecimento de unidade comprada antes do vencimento é possível se o produto está dentro da validade (6.9.2.1.1)."
                : "O CA já estava vencido na data da entrega e não há validade do produto registrada. Registre a validade informada pelo fabricante para sustentar o fornecimento (6.9.2.1.1).",
        );
    }
    return { erros, avisos };
}

// ── pendências de uma entrega já gravada ─────────────────────────────────

export interface EntregaParaPendencia {
    informacoesRepassadas: boolean;
    treinamentoRealizado: boolean;
    confirmadoEm: Date | null;
    devolvidoEm: Date | null;
    validadeProduto: Date | null;
    dataEntrega: Date;
    caValidadeNaEntrega: Date | null;
}
export interface EpiParaPendencia {
    descartavel: boolean;
    exigeTreinamento: boolean;
}

export function pendenciasDaEntrega(e: EntregaParaPendencia, epi: EpiParaPendencia): string[] {
    const p: string[] = [];
    if (!e.informacoesRepassadas) p.push("Informações ao empregado não registradas (NR-06, 6.7.2): descrição, risco, limitações, uso e ajuste, manutenção e substituição, limpeza e guarda.");
    if (epi.exigeTreinamento && !e.treinamentoRealizado) p.push("EPI que exige treinamento sem treinamento registrado (NR-06, 6.7.2.1).");
    if (!e.confirmadoEm && !epi.descartavel) p.push("Falta a confirmação de recebimento pelo empregado (NR-06, 6.5.1 “d”).");
    if (situacaoDoCa(e.caValidadeNaEntrega, e.dataEntrega) === "VENCIDO" && !e.validadeProduto) {
        p.push("CA vencido na entrega e sem validade do produto registrada (NR-06, 6.9.2.1.1).");
    }
    return p;
}

// ── o que o trabalhador tem em mãos ──────────────────────────────────────

export interface EntregaDoTrabalhador {
    id: string;
    epiId: string;
    caNaEntrega: string;
    dataEntrega: Date;
    devolvidoEm: Date | null;
    validadeProduto: Date | null;
    periodicidadeTrocaDias: number | null;
}

export type EstadoDoEpi = "OK" | "TROCA_VENCIDA" | "PRODUTO_VENCIDO" | "SEM_ENTREGA";

export const ROTULO_ESTADO_EPI: Record<EstadoDoEpi, string> = {
    OK: "Fornecido",
    TROCA_VENCIDA: "Troca vencida",
    PRODUTO_VENCIDO: "Produto com validade vencida",
    SEM_ENTREGA: "Sem fornecimento registrado",
};

/**
 * Estado de um CA exigido para um trabalhador: vale o fornecimento mais
 * recente ainda não devolvido com aquele CA. O produto vencido pesa mais que
 * a troca vencida, porque é o que o 6.9.2.1.1 trata.
 */
export function estadoDoCa(ca: string, entregas: EntregaDoTrabalhador[], hoje: Date): { estado: EstadoDoEpi; entregaId: string | null } {
    const alvo = normalizarCa(ca) ?? ca.trim().toUpperCase();
    const doCa = entregas
        .filter((e) => !e.devolvidoEm && (normalizarCa(e.caNaEntrega) ?? e.caNaEntrega.trim().toUpperCase()) === alvo)
        .sort((a, b) => b.dataEntrega.getTime() - a.dataEntrega.getTime());
    const e = doCa[0];
    if (!e) return { estado: "SEM_ENTREGA", entregaId: null };
    if (e.validadeProduto && diaBR(e.validadeProduto) < diaBR(hoje)) return { estado: "PRODUTO_VENCIDO", entregaId: e.id };
    if (situacaoDaTroca(e.dataEntrega, e.periodicidadeTrocaDias, hoje) === "VENCIDA") return { estado: "TROCA_VENCIDA", entregaId: e.id };
    return { estado: "OK", entregaId: e.id };
}

export interface CaExigido {
    ca: string;
    descricao: string | null;
}

export interface LinhaDeConformidade {
    ca: string;
    descricao: string | null;
    estado: EstadoDoEpi;
}

/** Para cada trabalhador do grupo, o estado de cada CA que o inventário indica. */
export function conformidadeDoTrabalhador(exigidos: CaExigido[], entregas: EntregaDoTrabalhador[], hoje: Date): LinhaDeConformidade[] {
    const vistos = new Set<string>();
    const unicos = exigidos.filter((x) => {
        const k = normalizarCa(x.ca) ?? x.ca.trim().toUpperCase();
        if (vistos.has(k)) return false;
        vistos.add(k);
        return true;
    });
    return unicos.map((x) => ({ ca: x.ca, descricao: x.descricao, estado: estadoDoCa(x.ca, entregas, hoje).estado }));
}
