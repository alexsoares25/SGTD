import {
    AGENTES_CAUSADORES,
    NATUREZAS_DA_LESAO,
    PARTES_DO_CORPO,
    SITUACOES_GERADORAS,
    TIPOS_DE_LOGRADOURO,
    type ItemDeTabela,
} from "../esocial/tabelasCat";

/**
 * Consulta às tabelas de domínio do S-2210. O conteúdo vem do arquivo gerado
 * a partir do leiaute oficial (esocial/tabelasCat.ts); aqui só ficam a
 * conferência de código e a busca usada pelos campos das telas.
 */

const indice = (itens: ItemDeTabela[]) => new Map(itens.map((i) => [i.codigo, i]));

const PARTES = indice(PARTES_DO_CORPO);
const AGENTES = indice(AGENTES_CAUSADORES);
const SITUACOES = indice(SITUACOES_GERADORAS);
const LESOES = indice(NATUREZAS_DA_LESAO);
const LOGRADOUROS = indice(TIPOS_DE_LOGRADOURO);

export const parteDoCorpo = (c: string | null | undefined) => (c ? PARTES.get(c) ?? null : null);
export const agenteCausador = (c: string | null | undefined) => (c ? AGENTES.get(c) ?? null : null);
export const situacaoGeradora = (c: string | null | undefined) => (c ? SITUACOES.get(c) ?? null : null);
export const naturezaDaLesao = (c: string | null | undefined) => (c ? LESOES.get(c) ?? null : null);
export const tipoDeLogradouro = (c: string | null | undefined) => (c ? LOGRADOUROS.get(c) ?? null : null);

export const existeNaTabela14 = (c: string | null | undefined) => !!c && AGENTES.has(c);
export const existeNaTabela15 = (c: string | null | undefined) => !!c && SITUACOES.has(c);

const semAcento = (t: string) =>
    t
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .trim();

/** Busca por código (prefixo) ou por trecho da descrição, sem acento. */
export function buscarNaTabela<T extends ItemDeTabela>(itens: T[], termo: string, limite = 30): T[] {
    const alvo = semAcento(termo);
    if (alvo.length < 2) return [];
    return itens.filter((i) => i.codigo.startsWith(termo.trim()) || semAcento(i.descricao).includes(alvo)).slice(0, limite);
}

export const TABELA_PARTES = PARTES_DO_CORPO;
export const TABELA_AGENTES = AGENTES_CAUSADORES;
export const TABELA_SITUACOES = SITUACOES_GERADORAS;
export const TABELA_LESOES = NATUREZAS_DA_LESAO;
export const TABELA_LOGRADOUROS = TIPOS_DE_LOGRADOURO;
