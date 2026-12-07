import type { ResultadoInspecaoSst } from "@prisma/client";
import { diaBR } from "../epi/dominio";

/**
 * Inspeção dos locais e equipamentos de trabalho — NR-01, item 1.5.5.3.2 "b".
 *
 * O desempenho das medidas de prevenção é acompanhado de forma planejada, e a
 * medida que se mostra ineficaz é corrigida (1.5.5.3.2.1). A inspeção é o
 * registro dessa verificação: cada item recebe conforme, não conforme ou não
 * aplicável, e o item não conforme pode virar ação do plano de ação do PGR
 * (1.5.5.2.1), com cronograma e responsável.
 *
 * O sistema não traz lista de itens pronta: o que inspecionar depende do
 * local, do equipamento e da norma aplicável, e quem inspeciona monta a lista.
 */

export interface ItemDeInspecao {
    resultado: ResultadoInspecaoSst;
    acaoId: string | null;
}

export function resumoDaInspecao(itens: ItemDeInspecao[]) {
    const conformes = itens.filter((i) => i.resultado === "CONFORME").length;
    const naoConformes = itens.filter((i) => i.resultado === "NAO_CONFORME").length;
    const naoAplicaveis = itens.filter((i) => i.resultado === "NAO_APLICAVEL").length;
    return {
        total: itens.length,
        conformes,
        naoConformes,
        naoAplicaveis,
        /** não conformidade que ainda não foi para o plano de ação */
        semAcao: itens.filter((i) => i.resultado === "NAO_CONFORME" && !i.acaoId).length,
        /** itens avaliados, sem contar os não aplicáveis */
        avaliados: conformes + naoConformes,
    };
}

export type ConclusaoDaInspecao = "SEM_ITENS" | "CONFORME" | "COM_NAO_CONFORMIDADE";

export const ROTULO_CONCLUSAO: Record<ConclusaoDaInspecao, string> = {
    SEM_ITENS: "Sem itens",
    CONFORME: "Sem não conformidade",
    COM_NAO_CONFORMIDADE: "Com não conformidade",
};

export function conclusaoDaInspecao(itens: ItemDeInspecao[]): ConclusaoDaInspecao {
    if (itens.length === 0) return "SEM_ITENS";
    return itens.some((i) => i.resultado === "NAO_CONFORME") ? "COM_NAO_CONFORMIDADE" : "CONFORME";
}

export function validarInspecao(i: { titulo: string; dataInspecao: Date }, hoje: Date): string[] {
    const erros: string[] = [];
    if (i.titulo.trim().length < 3) erros.push("Dê um título à inspeção.");
    if (diaBR(i.dataInspecao) > diaBR(hoje)) erros.push("A data da inspeção está no futuro. Registre depois de feita.");
    return erros;
}

export function validarItem(i: { descricao: string; resultado: ResultadoInspecaoSst; observacao: string | null }): string[] {
    const erros: string[] = [];
    if (i.descricao.trim().length < 3) erros.push("Descreva o item inspecionado.");
    if (i.resultado === "NAO_CONFORME" && !i.observacao?.trim()) erros.push("Descreva a não conformidade encontrada: sem isso não há o que corrigir.");
    return erros;
}

/**
 * Texto da ação criada no plano de ação. Cita a inspeção e o item, para a
 * ação ser compreensível sem abrir a inspeção.
 */
export function descricaoDaAcao(inspecao: { titulo: string; dataInspecao: Date }, item: { descricao: string; observacao: string | null }): string {
    const [a, m, d] = diaBR(inspecao.dataInspecao).split("-");
    const base = `Corrigir não conformidade da inspeção “${inspecao.titulo.trim()}” de ${d}/${m}/${a}: ${item.descricao.trim()}`;
    return item.observacao?.trim() ? `${base} — ${item.observacao.trim()}` : base;
}
