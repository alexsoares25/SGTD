import type { ClasseRisco } from "../dominio";

/** Cores da classe de risco, iguais na tela, na matriz e no documento. */
export const COR_CLASSE: Record<ClasseRisco, { fundo: string; texto: string }> = {
    TRIVIAL: { fundo: "#15803d", texto: "#ffffff" },
    TOLERAVEL: { fundo: "#65a30d", texto: "#ffffff" },
    MODERADO: { fundo: "#eab308", texto: "#1c1917" },
    SUBSTANCIAL: { fundo: "#ea580c", texto: "#ffffff" },
    INTOLERAVEL: { fundo: "#b91c1c", texto: "#ffffff" },
};
