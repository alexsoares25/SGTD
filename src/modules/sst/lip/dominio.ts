/**
 * LIP — laudo de insalubridade (NR-15) e periculosidade (NR-16).
 *
 * O inventário do PGR é o mesmo que alimenta o LTCAT, mas a pergunta é outra,
 * e por isso a resposta pode ser outra:
 *
 *   LTCAT  →  a exposição enseja aposentadoria especial? (Anexo IV do
 *             Decreto 3.048/1999). O EPI eficaz afasta, SALVO no ruído
 *             (STF, ARE 664.335, Tema 555).
 *   LIP    →  a exposição gera adicional de salário? (NR-15 e NR-16). O EPI
 *             que comprovadamente elimina ou neutraliza a exposição AFASTA o
 *             adicional, inclusive no ruído (NR-15, item 15.4.1, "b", e
 *             Súmula 80 do TST) — mas o simples fornecimento não basta:
 *             é preciso comprovar o uso efetivo (Súmula 289 do TST).
 *
 * Nada aqui é arbitrado de memória. O grau de cada anexo vem do quadro
 * "GRAUS DE INSALUBRIDADE" que fecha a NR-15, e as atividades dos Anexos 13 e
 * 14 vêm do texto oficial, em anexos-nr15.ts.
 */

import type { ExposicaoSst, GrauInsalubridade, TipoAvaliacaoAgenteSst, TipoRiscoSst } from "@prisma/client";
import { ATIVIDADES_DOS_ANEXOS } from "./anexos-nr15";

export { ATIVIDADES_DOS_ANEXOS, GRUPOS_DO_ANEXO_13, SEM_EXPOSICAO_PERMITIDA } from "./anexos-nr15";
// quem assina o LIP é o mesmo profissional habilitado do LTCAT (art. 195 da
// CLT; NR-16, item 16.3), por isso os rótulos e a regra da ART são os de lá
export { exigeArt, HABILITACOES, ROTULO_HABILITACAO } from "../ltcat/dominio";

/** "LIP-2026-0001" */
export const formatarCodigo = (ano: number, sequencial: number) => `LIP-${ano}-${String(sequencial).padStart(4, "0")}`;

// ── graus ────────────────────────────────────────────────────────────────

export const ROTULO_GRAU: Record<GrauInsalubridade, string> = {
    NAO_APURADO: "Não apurado",
    NAO_INSALUBRE: "Não insalubre",
    MINIMO: "Mínimo",
    MEDIO: "Médio",
    MAXIMO: "Máximo",
};

/** NR-15, itens 15.2.1 a 15.2.3 */
export const PERCENTUAL_DO_GRAU: Record<GrauInsalubridade, number | null> = {
    NAO_APURADO: null,
    NAO_INSALUBRE: 0,
    MINIMO: 10,
    MEDIO: 20,
    MAXIMO: 40,
};

const ORDEM_DO_GRAU: Record<GrauInsalubridade, number> = {
    NAO_APURADO: -1,
    NAO_INSALUBRE: 0,
    MINIMO: 1,
    MEDIO: 2,
    MAXIMO: 3,
};

/**
 * NR-15, item 15.3: "No caso de incidência de mais de um fator de
 * insalubridade, será apenas considerado o de grau mais elevado, para efeito
 * de acréscimo salarial, sendo vedada a percepção cumulativa."
 */
export function grauMaior(a: GrauInsalubridade, b: GrauInsalubridade): GrauInsalubridade {
    return ORDEM_DO_GRAU[a] >= ORDEM_DO_GRAU[b] ? a : b;
}

/** base de cálculo do adicional de insalubridade, com a ressalva do STF */
export const BASE_INSALUBRIDADE =
    "NR-15, item 15.2: o adicional incide sobre o salário mínimo. A Súmula Vinculante 4 do STF vedou usar o salário mínimo como indexador, mas decidiu que ele continua a servir de base até que lei ou norma coletiva disponha de outro modo (Rcl 6.266). Confira o instrumento coletivo da categoria antes de calcular.";

export const BASE_PERICULOSIDADE =
    "NR-16, item 16.2: adicional de 30% sobre o salário, sem os acréscimos resultantes de gratificações, prêmios ou participação nos lucros da empresa.";

/** NR-16, item 16.2.1 */
export const OPCAO_DO_EMPREGADO =
    "NR-16, item 16.2.1: havendo direito aos dois adicionais, o empregado opta por um deles; não há percepção cumulativa.";

// ── anexos da NR-15 ──────────────────────────────────────────────────────

export type CaracterizacaoNr15 = "LIMITE_TOLERANCIA" | "ATIVIDADE" | "INSPECAO";

export interface AnexoNr15 {
    numero: string;
    titulo: string;
    caracterizacao: CaracterizacaoNr15;
    /** grau que a norma fixa para o anexo; null quando varia por agente/atividade */
    grauFixo: GrauInsalubridade | null;
    /** graus que o anexo admite, quando varia */
    grausPossiveis: GrauInsalubridade[];
    base: string;
}

export const ROTULO_CARACTERIZACAO: Record<CaracterizacaoNr15, string> = {
    LIMITE_TOLERANCIA: "Por limite de tolerância (medição)",
    ATIVIDADE: "Por atividade descrita no anexo",
    INSPECAO: "Por inspeção no local de trabalho",
};

const TODOS: GrauInsalubridade[] = ["MINIMO", "MEDIO", "MAXIMO"];

/**
 * Os graus abaixo são os do quadro "GRAUS DE INSALUBRIDADE" que encerra a
 * NR-15 — o mesmo que o fiscal consulta. O Anexo 4 não entra: foi revogado
 * pela Portaria MTE nº 3.751, de 23 de novembro de 1990.
 */
export const ANEXOS_NR15: AnexoNr15[] = [
    {
        numero: "1",
        titulo: "Ruído contínuo ou intermitente",
        caracterizacao: "LIMITE_TOLERANCIA",
        grauFixo: "MEDIO",
        grausPossiveis: ["MEDIO"],
        base: "NR-15, Anexo 1, e quadro Graus de Insalubridade: 20% acima do limite do quadro do Anexo 1",
    },
    {
        numero: "2",
        titulo: "Ruído de impacto",
        caracterizacao: "LIMITE_TOLERANCIA",
        grauFixo: "MEDIO",
        grausPossiveis: ["MEDIO"],
        base: "NR-15, Anexo 2, itens 2 e 3; quadro Graus de Insalubridade: 20%",
    },
    {
        numero: "3",
        titulo: "Calor",
        caracterizacao: "LIMITE_TOLERANCIA",
        grauFixo: "MEDIO",
        grausPossiveis: ["MEDIO"],
        base: "NR-15, Anexo 3, item 2.6: as exposições ao calor caracterizadas como insalubres são classificadas em grau médio",
    },
    {
        numero: "5",
        titulo: "Radiações ionizantes",
        caracterizacao: "LIMITE_TOLERANCIA",
        grauFixo: "MAXIMO",
        grausPossiveis: ["MAXIMO"],
        base: "NR-15, Anexo 5 (limites da Norma CNEN-NN-3.01); quadro Graus de Insalubridade: 40%",
    },
    {
        numero: "6",
        titulo: "Trabalho sob condições hiperbáricas",
        caracterizacao: "ATIVIDADE",
        grauFixo: "MAXIMO",
        grausPossiveis: ["MAXIMO"],
        base: "NR-15, Anexo 6, itens 1.3.19 (ar comprimido) e 2.14.2 (mergulho): insalubridade de grau máximo",
    },
    {
        numero: "7",
        titulo: "Radiações não-ionizantes (microondas, ultravioleta e laser)",
        caracterizacao: "INSPECAO",
        grauFixo: "MEDIO",
        grausPossiveis: ["MEDIO"],
        base: "NR-15, Anexo 7, item 2; quadro Graus de Insalubridade: 20%",
    },
    {
        numero: "8",
        titulo: "Vibrações",
        caracterizacao: "INSPECAO",
        grauFixo: "MEDIO",
        grausPossiveis: ["MEDIO"],
        base: "NR-15, Anexo 8, item 2.3: exposição a VMB e VCI acima dos limites é insalubre em grau médio",
    },
    {
        numero: "9",
        titulo: "Frio",
        caracterizacao: "INSPECAO",
        grauFixo: "MEDIO",
        grausPossiveis: ["MEDIO"],
        base: "NR-15, Anexo 9; quadro Graus de Insalubridade: 20%",
    },
    {
        numero: "10",
        titulo: "Umidade",
        caracterizacao: "INSPECAO",
        grauFixo: "MEDIO",
        grausPossiveis: ["MEDIO"],
        base: "NR-15, Anexo 10; quadro Graus de Insalubridade: 20%",
    },
    {
        numero: "11",
        titulo: "Agentes químicos com limite de tolerância",
        caracterizacao: "LIMITE_TOLERANCIA",
        grauFixo: null,
        grausPossiveis: TODOS,
        base: "NR-15, Anexo 11, Quadro 1: o grau está na coluna do próprio quadro, por substância (10%, 20% ou 40%)",
    },
    {
        numero: "12",
        titulo: "Poeiras minerais (asbesto, manganês, sílica livre cristalizada)",
        caracterizacao: "LIMITE_TOLERANCIA",
        grauFixo: "MAXIMO",
        grausPossiveis: ["MAXIMO"],
        base: "NR-15, Anexo 12; quadro Graus de Insalubridade: 40% acima do limite de tolerância do anexo",
    },
    {
        numero: "13",
        titulo: "Agentes químicos caracterizados por atividade",
        caracterizacao: "ATIVIDADE",
        grauFixo: null,
        grausPossiveis: TODOS,
        base: "NR-15, Anexo 13: o grau vem da atividade listada no anexo (10%, 20% ou 40%)",
    },
    {
        numero: "13-A",
        titulo: "Benzeno",
        caracterizacao: "ATIVIDADE",
        grauFixo: null,
        grausPossiveis: TODOS,
        base: "NR-15, Anexo 13-A: regime próprio de prevenção (PPEOB, VRT, monitoramento). O anexo não gradua; o grau sai do Anexo 13, grupo Hidrocarbonetos e outros compostos de carbono",
    },
    {
        numero: "14",
        titulo: "Agentes biológicos",
        caracterizacao: "ATIVIDADE",
        grauFixo: null,
        grausPossiveis: ["MEDIO", "MAXIMO"],
        base: "NR-15, Anexo 14: avaliação qualitativa; o grau vem da atividade listada (20% ou 40%)",
    },
];

export const ANEXO_NR15_REVOGADO = "4";

export function acharAnexoNr15(numero?: string | null): AnexoNr15 | undefined {
    if (!numero) return undefined;
    return ANEXOS_NR15.find((a) => a.numero === numero);
}

// ── anexos da NR-16 ──────────────────────────────────────────────────────

export interface AnexoNr16 {
    codigo: string;
    titulo: string;
    base: string;
}

export const ANEXOS_NR16: AnexoNr16[] = [
    { codigo: "I", titulo: "Explosivos", base: "NR-16, Anexo 1 (redação da Portaria SSMT nº 2, de 2 de fevereiro de 1979)" },
    { codigo: "II", titulo: "Inflamáveis", base: "NR-16, Anexo 2, com os itens 16.6 e 16.7 da norma" },
    {
        codigo: "III",
        titulo: "Exposição a roubos ou outras espécies de violência física (segurança pessoal ou patrimonial)",
        base: "NR-16, Anexo 3 (Portaria MTE nº 1.885, de 2 de dezembro de 2013)",
    },
    { codigo: "IV", titulo: "Energia elétrica", base: "NR-16, Anexo 4 (Portaria MTE nº 1.078, de 16 de julho de 2014)" },
    {
        codigo: "V",
        titulo: "Atividades perigosas em motocicleta",
        base: "NR-16, Anexo 5, na redação da Portaria MTE nº 2.021, de 3 de dezembro de 2025",
    },
    {
        codigo: "VI",
        titulo: "Atividades perigosas dos agentes das autoridades de trânsito",
        base: "NR-16, Anexo 6 (Portaria MTE nº 1.411, de 22 de agosto de 2025)",
    },
    {
        codigo: "RADIACOES",
        titulo: "Radiações ionizantes ou substâncias radioativas",
        base: "NR-16, anexo aprovado pela Portaria MTE nº 518, de 4 de abril de 2003",
    },
];

export function acharAnexoNr16(codigo?: string | null): AnexoNr16 | undefined {
    if (!codigo) return undefined;
    return ANEXOS_NR16.find((a) => a.codigo === codigo);
}

// ── sugestão a partir do inventário ──────────────────────────────────────

const semAcento = (s: string) =>
    s
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();

interface RiscoParaLip {
    tipo: TipoRiscoSst;
    perigo: string;
    fonteGeradora?: string | null;
    exposicao: ExposicaoSst;
    tipoAvaliacaoAgente?: TipoAvaliacaoAgenteSst | null;
    intensidade?: number | null;
    limiteTolerancia?: number | null;
    unidadeMedida?: number | null;
    codigoAgenteNocivo?: string | null;
    foraDoAnexoIv?: boolean;
    usoEpi?: string | null;
    epiEficaz?: boolean | null;
    usoEpc?: string | null;
    epcEficaz?: boolean | null;
    epiMedidaProtecao?: boolean | null;
    epiCondicoesFuncionamento?: boolean | null;
    epiUsoIninterrupto?: boolean | null;
    epiPrazoValidade?: boolean | null;
    epiPeriodicidadeTroca?: boolean | null;
    epiHigienizacao?: boolean | null;
}

const texto = (r: RiscoParaLip) => semAcento(`${r.perigo} ${r.fonteGeradora ?? ""}`);

/** palavras que apontam cada anexo da NR-15, sem acento */
const PISTAS_NR15: Array<{ anexo: string; termos: string[] }> = [
    { anexo: "2", termos: ["ruido de impacto", "impacto"] },
    { anexo: "1", termos: ["ruido"] },
    { anexo: "3", termos: ["calor", "sobrecarga termica", "ibutg"] },
    { anexo: "5", termos: ["radiacao ionizante", "raio x", "raios x", "radioativ", "gamagrafia"] },
    { anexo: "6", termos: ["hiperbarica", "ar comprimido", "mergulho", "tunel pressurizado"] },
    { anexo: "7", termos: ["ultravioleta", "radiacao nao ionizante", "laser", "microonda", "solda eletrica"] },
    { anexo: "8", termos: ["vibracao", "vci", "vmb"] },
    { anexo: "9", termos: ["frio", "camara fria", "camara frigorifica"] },
    { anexo: "10", termos: ["umidade", "alagad", "encharcad"] },
    { anexo: "12", termos: ["silica", "asbesto", "amianto", "manganes", "poeira mineral"] },
    { anexo: "13-A", termos: ["benzeno"] },
    { anexo: "14", termos: ["biologic", "paciente", "esgoto", "lixo", "residuo de servico de saude", "necropsia", "autopsia"] },
];

/**
 * Qual anexo da NR-15 provavelmente caracteriza este risco.
 *
 * É sugestão, não decisão: a tela mostra qual foi e por quê, e quem assina
 * troca em um clique. Risco ergonômico, de acidente e psicossocial não tem
 * anexo na NR-15 — devolve undefined de propósito.
 */
export function sugerirAnexoNr15(r: RiscoParaLip): string | undefined {
    const t = texto(r);
    for (const pista of PISTAS_NR15) if (pista.termos.some((termo) => t.includes(termo))) return pista.anexo;
    if (r.tipo === "BIOLOGICO") return "14";
    if (r.tipo === "QUIMICO") return r.tipoAvaliacaoAgente === "QUANTITATIVO" ? "11" : "13";
    return undefined;
}

const PISTAS_NR16: Array<{ codigo: string; termos: string[] }> = [
    { codigo: "I", termos: ["explosiv", "detona", "polvora", "dinamite", "emulsao explosiva"] },
    { codigo: "II", termos: ["inflamav", "combustivel", "gasolina", "diesel", "glp", "etanol", "posto de abastecimento", "tanque de combustivel"] },
    { codigo: "III", termos: ["vigilan", "seguranca patrimonial", "seguranca pessoal", "roubo", "escolta", "transporte de valores"] },
    { codigo: "IV", termos: ["energia eletrica", "eletricidade", "sistema eletrico de potencia", "rede eletrica", "alta tensao", "sep"] },
    { codigo: "V", termos: ["motocicleta", "motoboy", "mototaxi", "motofrete"] },
    { codigo: "VI", termos: ["agente de transito", "fiscalizacao de transito"] },
    { codigo: "RADIACOES", termos: ["radiacao ionizante", "radioativ", "raio x", "raios x", "gamagrafia"] },
];

export function sugerirAnexoNr16(r: RiscoParaLip): string | undefined {
    const t = texto(r);
    for (const pista of PISTAS_NR16) if (pista.termos.some((termo) => t.includes(termo))) return pista.codigo;
    return undefined;
}

/** grau que a norma já fixa para o anexo, quando fixa */
export function grauSugerido(anexo?: string | null): GrauInsalubridade {
    return acharAnexoNr15(anexo)?.grauFixo ?? "NAO_APURADO";
}

/** atividades do Anexo 13 ou 14 que o anexo escolhido oferece */
export function atividadesDoAnexo(anexo?: string | null) {
    if (anexo !== "13" && anexo !== "14") return [];
    return ATIVIDADES_DOS_ANEXOS.filter((a) => a.anexo === anexo);
}

export function grauDaAtividade(textoDaAtividade?: string | null): GrauInsalubridade | undefined {
    if (!textoDaAtividade) return undefined;
    return ATIVIDADES_DOS_ANEXOS.find((a) => a.texto === textoDaAtividade)?.grau;
}

// ── neutralização (NR-15, item 15.4) ─────────────────────────────────────

/** os seis requisitos do grupo [epiCompl], que a Súmula 289 cobra na prática */
const REQUISITOS_EPI = [
    ["epiMedidaProtecao", "o EPI é medida de proteção adequada ao risco"],
    ["epiCondicoesFuncionamento", "está em condições de funcionamento"],
    ["epiUsoIninterrupto", "o uso é ininterrupto durante a exposição"],
    ["epiPrazoValidade", "o prazo de validade é observado"],
    ["epiPeriodicidadeTroca", "a periodicidade de troca é observada"],
    ["epiHigienizacao", "a higienização é feita"],
] as const;

export interface AvaliacaoDaNeutralizacao {
    neutraliza: boolean;
    /** requisitos da NR-06 que faltam comprovar */
    faltam: string[];
    motivo: string;
}

/**
 * A proteção registrada no inventário elimina ou neutraliza a exposição?
 *
 * Súmula 80 do TST: a eliminação da insalubridade por EPI aprovado exclui o
 * adicional. Súmula 289: o simples fornecimento não exime — cabe ao
 * empregador garantir o uso efetivo. Por isso aqui não basta "epiEficaz":
 * os seis requisitos do grupo [epiCompl] têm de estar comprovados. Enquanto
 * faltar um, o laudo diz o que falta em vez de afastar o adicional.
 */
export function avaliarNeutralizacao(r: RiscoParaLip): AvaliacaoDaNeutralizacao {
    if (r.epcEficaz === true) {
        return {
            neutraliza: true,
            faltam: [],
            motivo: "Medida de proteção coletiva registrada como eficaz — NR-15, item 15.4.1, \"a\": o ambiente é mantido dentro dos limites de tolerância.",
        };
    }
    if (r.epiEficaz !== true) {
        return {
            neutraliza: false,
            faltam: [],
            motivo: "Não há proteção registrada como comprovadamente eficaz para esta exposição.",
        };
    }
    const faltam = REQUISITOS_EPI.filter(([campo]) => r[campo] !== true).map(([, rotulo]) => rotulo);
    if (faltam.length) {
        return {
            neutraliza: false,
            faltam,
            motivo: `EPI registrado como eficaz, mas os requisitos da NR-06 não estão todos comprovados — Súmula 289 do TST: o simples fornecimento não exime o empregador. Falta comprovar: ${faltam.join("; ")}.`,
        };
    }
    return {
        neutraliza: true,
        faltam: [],
        motivo: "EPI comprovadamente eficaz, com os seis requisitos da NR-06 atendidos — NR-15, item 15.4.1, \"b\", e Súmula 80 do TST: a neutralização exclui o adicional.",
    };
}

// ── limite de tolerância conhecido ───────────────────────────────────────

/**
 * Único limite que o sistema afirma sozinho, porque a norma o fixa num
 * número só: 85 dB(A) para jornada de 8 horas. Calor depende da taxa
 * metabólica, químicos dependem da substância e poeiras dependem do teor de
 * quartzo — nesses o sistema pede o limite em vez de arbitrar.
 */
export const LIMITE_NR15: Record<string, { valor: number; unidade: string; base: string }> = {
    "1": { valor: 85, unidade: "dB(A)", base: "NR-15, Anexo 1: 85 dB(A) para 8 horas de exposição diária" },
};

// ── enquadramento de um item ─────────────────────────────────────────────

export type SituacaoItem = "INSALUBRE" | "NAO_INSALUBRE" | "PENDENTE";

export interface ItemDoLaudo {
    anexoNr15?: string | null;
    atividadeAnexo?: string | null;
    grau: GrauInsalubridade;
    neutralizado: boolean;
    anexoNr16?: string | null;
    perigosa: boolean;
}

export interface EnquadramentoDoItem {
    insalubridade: { situacao: SituacaoItem; grau: GrauInsalubridade; motivo: string };
    periculosidade: { perigosa: boolean; motivo: string };
}

/**
 * Decide um item: insalubridade pela NR-15, periculosidade pela NR-16.
 *
 * Ordem da insalubridade:
 *   1. risco sem anexo escolhido            → pendente
 *   2. anexo 4 (revogado)                   → não insalubre
 *   3. neutralizado (15.4)                  → não insalubre
 *   4. anexo por limite, com medição abaixo → não insalubre
 *   5. anexo por limite, sem o limite       → pendente
 *   6. anexo 13/14 sem atividade apontada   → pendente
 *   7. grau não apurado                     → pendente
 *   8. demais casos                         → insalubre, no grau apurado
 */
export function enquadrarItem(r: RiscoParaLip, item: ItemDoLaudo): EnquadramentoDoItem {
    const anexo = acharAnexoNr15(item.anexoNr15);
    const neutra = avaliarNeutralizacao(r);

    const insalubridade = ((): EnquadramentoDoItem["insalubridade"] => {
        if (item.anexoNr15 === ANEXO_NR15_REVOGADO) {
            return {
                situacao: "NAO_INSALUBRE",
                grau: "NAO_INSALUBRE",
                motivo: "Anexo 4 da NR-15 (iluminação) foi revogado pela Portaria MTE nº 3.751, de 23 de novembro de 1990: não caracteriza insalubridade.",
            };
        }
        // declarar não insalubre vem antes de tudo: é decisão do profissional,
        // e é assim que risco ergonômico, de acidente e psicossocial sai da
        // perícia sem virar pendência — a NR-15 não tem anexo para eles
        if (item.grau === "NAO_INSALUBRE") {
            return {
                situacao: "NAO_INSALUBRE",
                grau: "NAO_INSALUBRE",
                motivo: anexo
                    ? `Avaliado pelo ${anexo.base.split(";")[0]} e considerado não insalubre pelo profissional.`
                    : "Nenhum anexo da NR-15 alcança este risco: é gerenciado pelo PGR e não gera adicional de insalubridade.",
            };
        }
        if (!anexo) {
            return {
                situacao: "PENDENTE",
                grau: "NAO_APURADO",
                motivo: "Nenhum anexo da NR-15 apontado para este risco. Aponte o anexo ou marque o risco como não insalubre.",
            };
        }
        if (item.neutralizado || neutra.neutraliza) {
            return {
                situacao: "NAO_INSALUBRE",
                grau: "NAO_INSALUBRE",
                motivo: item.neutralizado
                    ? "Exposição eliminada ou neutralizada, conforme registrado neste laudo — NR-15, item 15.4: cessa o pagamento do adicional."
                    : neutra.motivo,
            };
        }
        // só vale dizer "acima do limite" quando houve mesmo comparação com
        // um limite: num anexo que caracteriza por atividade a medição pode
        // existir no inventário sem nada a comparar
        let acimaDoLimite: string | null = null;
        if (anexo.caracterizacao === "LIMITE_TOLERANCIA" && r.tipoAvaliacaoAgente === "QUANTITATIVO") {
            const limite = r.limiteTolerancia ?? LIMITE_NR15[anexo.numero]?.valor ?? null;
            if (r.intensidade === null || r.intensidade === undefined) {
                return {
                    situacao: "PENDENTE",
                    grau: "NAO_APURADO",
                    motivo: `${anexo.titulo} caracteriza-se por limite de tolerância (${anexo.base}), mas o inventário não traz a intensidade medida.`,
                };
            }
            if (limite === null) {
                return {
                    situacao: "PENDENTE",
                    grau: "NAO_APURADO",
                    motivo: `Medição de ${r.intensidade} registrada, mas falta o limite de tolerância do ${anexo.titulo.toLowerCase()} para comparar. Informe o limite do anexo aplicável.`,
                };
            }
            if (r.intensidade <= limite) {
                return {
                    situacao: "NAO_INSALUBRE",
                    grau: "NAO_INSALUBRE",
                    motivo: `Intensidade medida (${r.intensidade}) dentro do limite de tolerância (${limite}) — ${anexo.base}.`,
                };
            }
            acimaDoLimite = `Intensidade medida (${r.intensidade}) acima do limite de tolerância (${limite}). `;
        }
        if ((anexo.numero === "13" || anexo.numero === "14") && !item.atividadeAnexo) {
            return {
                situacao: "PENDENTE",
                grau: "NAO_APURADO",
                motivo: `O Anexo ${anexo.numero} caracteriza por atividade: aponte a atividade do anexo que descreve o trabalho, e o grau vem dela.`,
            };
        }
        const grau = item.grau !== "NAO_APURADO" ? item.grau : (grauDaAtividade(item.atividadeAnexo) ?? anexo.grauFixo ?? "NAO_APURADO");
        if (grau === "NAO_APURADO") {
            return {
                situacao: "PENDENTE",
                grau,
                motivo: `${anexo.titulo}: o anexo admite ${anexo.grausPossiveis.map((g) => ROTULO_GRAU[g].toLowerCase()).join(", ")}. Informe o grau apurado.`,
            };
        }
        return {
            situacao: "INSALUBRE",
            grau,
            motivo: `${acimaDoLimite ?? ""}${anexo.base}. Grau ${ROTULO_GRAU[grau].toLowerCase()} — adicional de ${PERCENTUAL_DO_GRAU[grau]}%.`,
        };
    })();

    const anexo16 = acharAnexoNr16(item.anexoNr16);
    const periculosidade = ((): EnquadramentoDoItem["periculosidade"] => {
        if (!item.perigosa || !anexo16) {
            return { perigosa: false, motivo: "Não enquadrado em anexo da NR-16." };
        }
        if (r.exposicao === "OCASIONAL") {
            return {
                perigosa: false,
                motivo: `${anexo16.titulo}: exposição registrada como ocasional. Súmula 364 do TST: o contato eventual, assim considerado o fortuito ou o que se dá por tempo extremamente reduzido, não dá direito ao adicional.`,
            };
        }
        return {
            perigosa: true,
            motivo: `${anexo16.titulo} — ${anexo16.base}. ${
                r.exposicao === "HABITUAL_INTERMITENTE"
                    ? "Exposição habitual intermitente: Súmula 364 do TST assegura o adicional integral, sem proporcionalidade ao tempo de exposição. "
                    : ""
            }${BASE_PERICULOSIDADE}`,
        };
    })();

    return { insalubridade, periculosidade };
}

// ── conclusão por função ─────────────────────────────────────────────────

export interface ItemAvaliado {
    riscoId: string;
    perigo: string;
    enquadramento: EnquadramentoDoItem;
}

export interface ConclusaoDaFuncao {
    grau: GrauInsalubridade;
    percentual: number | null;
    /** agentes que sustentam o grau apurado */
    porInsalubridade: string[];
    perigosa: boolean;
    porPericulosidade: string[];
    pendentes: string[];
    /** há direito aos dois adicionais: o empregado opta (16.2.1) */
    haOpcao: boolean;
}

export function concluirFuncao(itens: ItemAvaliado[]): ConclusaoDaFuncao {
    let grau: GrauInsalubridade = "NAO_INSALUBRE";
    for (const i of itens) if (i.enquadramento.insalubridade.situacao === "INSALUBRE") grau = grauMaior(grau, i.enquadramento.insalubridade.grau);

    const porInsalubridade = itens
        .filter((i) => i.enquadramento.insalubridade.situacao === "INSALUBRE" && i.enquadramento.insalubridade.grau === grau)
        .map((i) => i.perigo);
    const porPericulosidade = itens.filter((i) => i.enquadramento.periculosidade.perigosa).map((i) => i.perigo);
    const pendentes = itens.filter((i) => i.enquadramento.insalubridade.situacao === "PENDENTE").map((i) => i.perigo);
    const perigosa = porPericulosidade.length > 0;

    return {
        grau: porInsalubridade.length ? grau : "NAO_INSALUBRE",
        percentual: porInsalubridade.length ? PERCENTUAL_DO_GRAU[grau] : 0,
        porInsalubridade,
        perigosa,
        porPericulosidade,
        pendentes,
        haOpcao: porInsalubridade.length > 0 && perigosa,
    };
}

// ── conclusão proposta e pendências do laudo ─────────────────────────────

export interface FuncaoDoLaudo {
    setor: string;
    cargo: string;
    conclusao: ConclusaoDaFuncao;
}

export function conclusaoAutomatica(funcoes: FuncaoDoLaudo[], apura: { insalubridade: boolean; periculosidade: boolean }): string {
    if (!funcoes.length) return "Nenhuma função foi periciada neste laudo.";
    const partes: string[] = [];
    const nome = (f: FuncaoDoLaudo) => `${f.setor} / ${f.cargo}`;

    if (apura.insalubridade) {
        const insalubres = funcoes.filter((f) => f.conclusao.percentual !== null && f.conclusao.percentual > 0);
        if (insalubres.length) {
            const porGrau = (["MAXIMO", "MEDIO", "MINIMO"] as GrauInsalubridade[])
                .map((g) => {
                    const lista = insalubres.filter((f) => f.conclusao.grau === g);
                    return lista.length
                        ? `grau ${ROTULO_GRAU[g].toLowerCase()} (${PERCENTUAL_DO_GRAU[g]}%): ${lista.map(nome).join("; ")}`
                        : null;
                })
                .filter(Boolean)
                .join("; ");
            partes.push(
                `Das ${funcoes.length} função(ões) periciada(s), ${insalubres.length} exerce(m) atividade insalubre nos termos da NR-15 — ${porGrau}. ${BASE_INSALUBRIDADE}`,
            );
        } else {
            partes.push(`Nenhuma das ${funcoes.length} função(ões) periciada(s) exerce atividade insalubre nos termos da NR-15.`);
        }
    }

    if (apura.periculosidade) {
        const perigosas = funcoes.filter((f) => f.conclusao.perigosa);
        partes.push(
            perigosas.length
                ? `${perigosas.length} função(ões) exerce(m) atividade perigosa nos termos da NR-16: ${perigosas.map(nome).join("; ")}. ${BASE_PERICULOSIDADE}`
                : "Nenhuma das funções periciadas exerce atividade perigosa nos termos da NR-16.",
        );
    }

    if (funcoes.some((f) => f.conclusao.haOpcao)) partes.push(OPCAO_DO_EMPREGADO);

    const pendentes = funcoes.filter((f) => f.conclusao.pendentes.length);
    if (pendentes.length) {
        partes.push(
            `${pendentes.length} função(ões) ainda tem(êm) agente sem enquadramento concluído: ${pendentes.map((f) => `${nome(f)} (${f.conclusao.pendentes.join(", ")})`).join("; ")}.`,
        );
    }

    partes.push(
        "Este laudo reflete as condições verificadas no período do levantamento e deve ser revisto sempre que houver alteração no ambiente, no processo ou nas medidas de proteção que modifique a exposição.",
    );
    return partes.join(" ");
}

export interface LaudoParaPendencias {
    responsavelId?: string | null;
    habilitacao?: string | null;
    registroConselho?: string | null;
    numeroArt?: string | null;
    levantamentoInicio?: Date | null;
    levantamentoFim?: Date | null;
    metodologia?: string | null;
    equipamentos?: string | null;
    conclusao?: string | null;
    apuraInsalubridade: boolean;
    apuraPericulosidade: boolean;
}

export function pendenciasDoLaudo(l: LaudoParaPendencias, itens: ItemAvaliado[], temMedicao: boolean): string[] {
    const p: string[] = [];
    if (!l.responsavelId) p.push("O laudo tem de ser assinado por médico do trabalho ou engenheiro de segurança do trabalho (art. 195 da CLT; NR-16, item 16.3).");
    if (!l.habilitacao) p.push("Informe a habilitação de quem assina.");
    if (!l.registroConselho) p.push("Informe o registro no conselho de quem assina.");
    if (l.habilitacao === "ENGENHEIRO_SEGURANCA" && !l.numeroArt) p.push("Laudo assinado por engenheiro: informe o número da ART recolhida.");
    if (!l.levantamentoInicio || !l.levantamentoFim) p.push("Informe o período do levantamento de campo.");
    else if (l.levantamentoFim < l.levantamentoInicio) p.push("O fim do levantamento é anterior ao início.");
    if (!l.metodologia?.trim()) p.push("A NR-15, item 15.6, manda o perito descrever no laudo a técnica utilizada.");
    if (temMedicao && !l.equipamentos?.trim()) p.push("Há avaliação quantitativa: a NR-15, item 15.6, manda descrever também a aparelhagem, com número de série e calibração.");
    if (!itens.length) p.push("Nenhum risco do inventário foi trazido para perícia.");
    const pend = itens.filter((i) => i.enquadramento.insalubridade.situacao === "PENDENTE");
    if (pend.length) p.push(`${pend.length} agente(s) sem enquadramento concluído: ${pend.map((i) => i.perigo).join("; ")}.`);
    if (!l.conclusao?.trim()) p.push("O laudo precisa de conclusão. Você pode partir da conclusão proposta pelo sistema.");
    return p;
}

/**
 * NR-15, item 15.4.1.3, e NR-16, item 16.3.1, ambos inseridos pela Portaria
 * MTE nº 2.021, de 3 de dezembro de 2025, em vigor desde 3 de abril de 2026.
 */
export const DEVER_DE_DISPONIBILIZAR =
    "Este laudo deve estar disponível aos trabalhadores, aos sindicatos das categorias profissionais e à inspeção do trabalho (NR-15, item 15.4.1.3, e NR-16, item 16.3.1, inseridos pela Portaria MTE nº 2.021/2025, em vigor desde 3 de abril de 2026).";
