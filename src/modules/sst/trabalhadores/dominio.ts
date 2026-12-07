import type { SituacaoTrabalhadorSst } from "@prisma/client";

/**
 * Regras do cadastro de trabalhador, sem banco.
 *
 * É o cadastro que faltava no módulo de SST: o PGR descreve o grupo
 * homogêneo, não a pessoa. ASO, ficha de EPI, treinamento e os eventos do
 * eSocial (S-2210, S-2220, S-2240) identificam o trabalhador pelo CPF, então
 * o CPF é guardado só com dígito e conferido no dígito verificador — CPF
 * errado só aparece no eSocial, meses depois, como evento recusado.
 */

export const ROTULO_SITUACAO: Record<SituacaoTrabalhadorSst, string> = {
    ATIVO: "Ativo",
    AFASTADO: "Afastado",
    DEMITIDO: "Demitido",
};
export const SITUACOES = Object.keys(ROTULO_SITUACAO) as SituacaoTrabalhadorSst[];

/** Só os dígitos: é assim que o CPF é guardado e comparado. */
export const digitosDoCpf = (valor: string) => valor.replace(/\D/g, "");

/** "12345678901" → "123.456.789-01" (como aparece na tela e no documento). */
export function formatarCpf(cpf: string): string {
    const d = digitosDoCpf(cpf);
    if (d.length !== 11) return cpf;
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

/**
 * Dígito verificador do CPF. Recusa também os 11 dígitos repetidos
 * (111.111.111-11 passa na conta, mas não é CPF de ninguém).
 */
export function cpfValido(valor: string): boolean {
    const d = digitosDoCpf(valor);
    if (d.length !== 11) return false;
    if (/^(\d)\1{10}$/.test(d)) return false;

    const digito = (ate: number) => {
        let soma = 0;
        for (let i = 0; i < ate; i++) soma += Number(d[i]) * (ate + 1 - i);
        const resto = (soma * 10) % 11;
        return resto === 10 ? 0 : resto;
    };
    return digito(9) === Number(d[9]) && digito(10) === Number(d[10]);
}

/** Idade em anos completos, para o relatório do PCMSO. */
export function idadeEm(nascimento: Date | null | undefined, referencia = new Date()): number | null {
    if (!nascimento) return null;
    const n = new Date(nascimento);
    let anos = referencia.getFullYear() - n.getFullYear();
    const mes = referencia.getMonth() - n.getMonth();
    if (mes < 0 || (mes === 0 && referencia.getDate() < n.getDate())) anos--;
    return anos >= 0 && anos < 130 ? anos : null;
}

/**
 * Situação coerente com as datas: quem tem demissão lançada está demitido,
 * por mais que a situação diga outra coisa.
 */
export const situacaoEfetiva = (t: { situacao: SituacaoTrabalhadorSst; dataDemissao: Date | null }): SituacaoTrabalhadorSst =>
    t.dataDemissao ? "DEMITIDO" : t.situacao;
