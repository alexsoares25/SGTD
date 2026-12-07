/**
 * Ergonomia — AEP e AET (NR-17, item 17.3).
 *
 * O que a norma exige é escalonado, e o sistema segue o escalonamento:
 *
 *   AEP  de toda situação de trabalho que exija adaptação ao trabalhador
 *        (17.3.1). Registrada (17.3.1.2.1), ouvindo os trabalhadores
 *        (17.3.8), com resultado no inventário do PGR (17.3.5) e plano de
 *        ação (17.3.6).
 *   AET  só quando há gatilho (17.3.2, "a" a "d"), com as seis etapas do
 *        17.3.3, e arquivo por 20 anos (17.3.7). ME e EPP de grau de risco 1
 *        e 2, e o MEI, ficam dispensados — mas a dispensa cai nos gatilhos
 *        "c" e "d" (17.3.4 e 17.3.4.1), e o MEI não tem essa ressalva.
 *
 * Os números que o texto da norma fixa (60 cm, 65 dB(A), 18–25 °C, jornada e
 * pausas do teleatendimento) viram regra aqui. O que a norma deixa ao
 * critério técnico (postura, ritmo, método) NÃO vira número: fica como
 * verificação que o profissional marca, com observação.
 */

import type {
    AbordagemErgonomicaSst,
    GatilhoAetSst,
    HierarquiaControleSst,
    PorteEmpresaSst,
    ResultadoVerificacaoSst,
    TipoErgonomiaSst,
} from "@prisma/client";
import { classeDoRisco, type ClasseRisco } from "../dominio";
import { GRUPOS, ITENS_NR17, ITEM_POR_CHAVE, type EscopoNr17, type GrupoNr17, type ItemNr17 } from "./catalogo";

export { GRUPOS, ITENS_NR17, ITEM_POR_CHAVE, ROTULO_GRUPO } from "./catalogo";
export type { GrupoNr17, ItemNr17 } from "./catalogo";

// ── rótulos ──────────────────────────────────────────────────────────────

export const TIPOS: TipoErgonomiaSst[] = ["AEP", "AET"];

export const ROTULO_TIPO: Record<TipoErgonomiaSst, string> = {
    AEP: "AEP — Avaliação ergonômica preliminar",
    AET: "AET — Análise ergonômica do trabalho",
};

export const ROTULO_PORTE: Record<PorteEmpresaSst, string> = {
    MEI: "Microempreendedor individual",
    ME: "Microempresa",
    EPP: "Empresa de pequeno porte",
    DEMAIS: "Demais empresas",
};
export const PORTES = Object.keys(ROTULO_PORTE) as PorteEmpresaSst[];

/** NR-17, item 17.3.2 */
export const ROTULO_GATILHO: Record<GatilhoAetSst, string> = {
    NECESSIDADE_APROFUNDAR: '17.3.2 "a" — necessidade de avaliação mais aprofundada da situação',
    INADEQUACAO_DAS_ACOES: '17.3.2 "b" — inadequação ou insuficiência das ações adotadas',
    ACOMPANHAMENTO_DE_SAUDE: '17.3.2 "c" — sugerida pelo acompanhamento de saúde (PCMSO)',
    ACIDENTE_OU_DOENCA: '17.3.2 "d" — causa ligada às condições de trabalho em acidente ou doença',
};
export const GATILHOS = Object.keys(ROTULO_GATILHO) as GatilhoAetSst[];

/** os dois que a dispensa de ME/EPP não afasta (17.3.4.1) */
const GATILHOS_SEM_DISPENSA: GatilhoAetSst[] = ["ACOMPANHAMENTO_DE_SAUDE", "ACIDENTE_OU_DOENCA"];

export const ROTULO_ABORDAGEM: Record<AbordagemErgonomicaSst, string> = {
    QUALITATIVA: "Qualitativa",
    SEMIQUANTITATIVA: "Semiquantitativa",
    QUANTITATIVA: "Quantitativa",
};
export const ABORDAGENS = Object.keys(ROTULO_ABORDAGEM) as AbordagemErgonomicaSst[];

export const ROTULO_RESULTADO: Record<ResultadoVerificacaoSst, string> = {
    NAO_AVALIADO: "Não avaliado",
    ATENDE: "Atende",
    NAO_ATENDE: "Não atende",
    NAO_SE_APLICA: "Não se aplica",
};
export const RESULTADOS = Object.keys(ROTULO_RESULTADO) as ResultadoVerificacaoSst[];

/** "AEP-2026-0001" / "AET-2026-0001" */
export const formatarCodigo = (tipo: TipoErgonomiaSst, ano: number, sequencial: number) =>
    `${tipo}-${ano}-${String(sequencial).padStart(4, "0")}`;

/** As seis etapas da AET (17.3.3), na ordem da norma. */
export const ETAPAS_AET = [
    { alinea: "a", campo: "etapaDemanda", titulo: "Análise da demanda e reformulação do problema", norma: '17.3.3, alínea "a"' },
    { alinea: "b", campo: "etapaFuncionamento", titulo: "Funcionamento da organização, dos processos, das situações de trabalho e da atividade", norma: '17.3.3, alínea "b"' },
    { alinea: "c", campo: "metodologia", titulo: "Métodos, técnicas e ferramentas — descrição e justificativa", norma: '17.3.3, alínea "c"' },
    { alinea: "d", campo: "diagnostico", titulo: "Diagnóstico", norma: '17.3.3, alínea "d"' },
    { alinea: "e", campo: "recomendacoes", titulo: "Recomendações para as situações analisadas", norma: '17.3.3, alínea "e"' },
    { alinea: "f", campo: "restituicao", titulo: "Restituição dos resultados, validação e revisão, com participação dos trabalhadores", norma: '17.3.3, alínea "f"' },
] as const;

export type CampoEtapa = (typeof ETAPAS_AET)[number]["campo"];

// ── regras de exigência da AET ───────────────────────────────────────────

export interface ExigenciaAet {
    situacao: "EXIGIDA" | "DISPENSADA" | "SEM_GATILHO";
    motivo: string;
}

/**
 * NR-17, itens 17.3.2, 17.3.4 e 17.3.4.1. Sem gatilho, a norma não manda
 * fazer AET: a AEP basta. Com gatilho, manda — salvo ME/EPP de grau 1 e 2 e
 * MEI, e a exceção da exceção (alíneas "c" e "d") só existe para ME e EPP.
 */
export function exigenciaDaAet(p: { porte: PorteEmpresaSst; grauRisco: number | null; gatilhos: GatilhoAetSst[] }): ExigenciaAet {
    if (!p.gatilhos.length) {
        return {
            situacao: "SEM_GATILHO",
            motivo: "Nenhum dos gatilhos do item 17.3.2 foi registrado. Sem gatilho a norma não manda fazer AET: a avaliação preliminar (17.3.1) basta.",
        };
    }

    if (p.porte === "MEI") {
        return {
            situacao: "DISPENSADA",
            motivo: "O Microempreendedor Individual não é obrigado a elaborar a AET (item 17.3.4), embora deva atender os demais requisitos da NR-17.",
        };
    }

    if (p.porte === "ME" || p.porte === "EPP") {
        if (p.grauRisco === null) {
            return {
                situacao: "EXIGIDA",
                motivo: "ME e EPP de grau de risco 1 e 2 são dispensadas da AET (17.3.4), mas o grau de risco não está informado — sem ele a dispensa não pode ser aplicada. Informe o grau no PGR.",
            };
        }
        if (p.grauRisco <= 2) {
            const vale = p.gatilhos.filter((g) => GATILHOS_SEM_DISPENSA.includes(g));
            return vale.length
                ? {
                      situacao: "EXIGIDA",
                      motivo: "ME/EPP de grau de risco 1 ou 2 deve fazer a AET quando o acompanhamento de saúde a sugere ou quando acidente/doença aponta causa nas condições de trabalho (17.3.4.1, remetendo às alíneas “c” e “d” do 17.3.2).",
                  }
                : {
                      situacao: "DISPENSADA",
                      motivo: "ME/EPP de grau de risco 1 ou 2 não é obrigada a elaborar a AET (17.3.4); só a faria pelos gatilhos “c” ou “d” do 17.3.2 (17.3.4.1), e eles não foram registrados.",
                  };
        }
    }

    return { situacao: "EXIGIDA", motivo: "Há gatilho do 17.3.2 e a empresa não está na dispensa do 17.3.4: a AET é obrigatória." };
}

/** NR-17, item 17.3.7: o relatório da AET fica à disposição por 20 anos. */
export function guardarAte(emissao: Date): Date {
    const d = new Date(emissao);
    d.setFullYear(d.getFullYear() + 20);
    return d;
}

// ── dados de uma situação ────────────────────────────────────────────────

export interface DadosDaSituacao {
    prevPausas: boolean;
    prevAlternancia: boolean;
    prevForma: boolean;
    prevOutras: boolean;
    pausasForaDoPosto: boolean | null;
    pausasSemAumentoCadencia: boolean | null;
    manuseioCargas: boolean;
    alcanceHorizontalCm: number | null;
    exigeAtencaoConstante: boolean;
    ruidoDbA: number | null;
    ruidoNormaEspecifica: boolean;
    temperaturaC: number | null;
    ambienteClimatizado: boolean;
    teleatendimento: boolean;
    teleMinutosDia: number | null;
    teleMinutosSemana: number | null;
    telePausas: number | null;
    telePausaMinutos: number | null;
    teleIntervaloMinutos: number | null;
    teleTreinoInicialMin: number | null;
    teleTreinoPeriodicoMeses: number | null;
}

export interface ContextoDeAvaliacao {
    numeroEmpregados: number | null;
}

export interface ArmazenadoDoItem {
    resultado: ResultadoVerificacaoSst;
    observacao?: string | null;
}

export interface ResultadoDoItem {
    resultado: ResultadoVerificacaoSst;
    /** por que o sistema chegou a este resultado, quando saiu de número ou de regra */
    motivo?: string;
    origem: "medicao" | "norma" | "manual";
    /** o requisito é decidido por medição nesta situação (o profissional só pode declarar "não se aplica") */
    porMedicao?: boolean;
}

/** Limites que a norma fixa em número — um lugar só, para a tela e o laudo dizerem o mesmo. */
export const LIMITES = {
    alcanceHorizontalCm: 60, // 17.5.2.1
    ruidoDbA: 65, // 17.8.4.1.2
    temperaturaMinC: 18, // 17.8.4.2
    temperaturaMaxC: 25, // 17.8.4.2
    teleMinutosDia: 6 * 60, // Anexo II, 6.3
    teleMinutosSemana: 36 * 60, // Anexo II, 6.3.1
    telePausasMin: 2, // Anexo II, 6.4.1
    telePausaMinutos: 10, // Anexo II, 6.4.1 e 6.4.3
    teleIntervaloMinutos: 20, // Anexo II, 6.4.2
    teleAteQuatroHoras: 4 * 60, // Anexo II, 6.4.3
    teleTreinoInicialMin: 4 * 60, // Anexo II, 7.1.2.1
    teleTreinoPeriodicoMeses: 6, // Anexo II, 7.1.2.1
    empregadosDispensados: 10, // 17.4.7.1
} as const;

export const SITUACAO_VAZIA: DadosDaSituacao = {
    prevPausas: false,
    prevAlternancia: false,
    prevForma: false,
    prevOutras: false,
    pausasForaDoPosto: null,
    pausasSemAumentoCadencia: null,
    manuseioCargas: false,
    alcanceHorizontalCm: null,
    exigeAtencaoConstante: false,
    ruidoDbA: null,
    ruidoNormaEspecifica: false,
    temperaturaC: null,
    ambienteClimatizado: false,
    teleatendimento: false,
    teleMinutosDia: null,
    teleMinutosSemana: null,
    telePausas: null,
    telePausaMinutos: null,
    teleIntervaloMinutos: null,
    teleTreinoInicialMin: null,
    teleTreinoPeriodicoMeses: null,
};

/** quantas das quatro alternativas do 17.4.3.1 a situação adota */
export const medidasAdotadas = (s: Pick<DadosDaSituacao, "prevPausas" | "prevAlternancia" | "prevForma" | "prevOutras">) =>
    [s.prevPausas, s.prevAlternancia, s.prevForma, s.prevOutras].filter(Boolean).length;

const ok = (motivo?: string): ResultadoDoItem => ({ resultado: "ATENDE", motivo, origem: "medicao" });
const falha = (motivo: string): ResultadoDoItem => ({ resultado: "NAO_ATENDE", motivo, origem: "medicao" });
const faltaMedir = (motivo: string): ResultadoDoItem => ({ resultado: "NAO_AVALIADO", motivo, origem: "medicao" });
const naoSeAplica = (motivo: string): ResultadoDoItem => ({ resultado: "NAO_SE_APLICA", motivo, origem: "norma" });

const hm = (min: number) => `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}`;

/**
 * Resultado que sai dos números da situação. `null` = a regra não decide
 * sozinha (falta o enquadramento, ou a norma deixa ao critério técnico) e o
 * que vale é o que o profissional marcou.
 */
function avaliarAutomatico(chave: string, s: DadosDaSituacao): ResultadoDoItem | null {
    switch (chave) {
        case "17.4.3.1": {
            const n = medidasAdotadas(s);
            return n >= 2
                ? ok(`${n} alternativas adotadas (mínimo de duas — 17.4.3.1).`)
                : falha(
                      `${n === 0 ? "Nenhuma" : "Só uma"} das alternativas do 17.4.3.1 foi marcada; a norma pede duas ou mais. Se não for possível alterar a forma de execução nem adotar outra medida técnica (“c” e “d”), pausas e alternância de atividades passam a ser obrigatórias (17.4.3.1.1).`,
                  );
        }
        case "17.4.3.2-a":
            if (!s.prevPausas) return naoSeAplica("A situação não adota pausas; o requisito vale para as pausas instituídas.");
            return s.pausasSemAumentoCadencia === null
                ? faltaMedir("Informe se a introdução das pausas veio acompanhada de aumento da cadência individual.")
                : s.pausasSemAumentoCadencia
                  ? ok()
                  : falha("As pausas vieram acompanhadas de aumento da cadência individual (17.4.3.2, alínea “a”).");
        case "17.4.3.2-b":
            if (!s.prevPausas) return naoSeAplica("A situação não adota pausas; o requisito vale para as pausas instituídas.");
            return s.pausasForaDoPosto === null
                ? faltaMedir("Informe se as pausas são usufruídas fora do posto de trabalho.")
                : s.pausasForaDoPosto
                  ? ok()
                  : falha("As pausas são usufruídas no posto de trabalho (17.4.3.2, alínea “b”).");

        case "17.5.2.1": {
            const cm = s.alcanceHorizontalCm;
            if (cm === null) return faltaMedir("Informe o alcance horizontal da pega, em cm, medido a partir do corpo.");
            return cm > LIMITES.alcanceHorizontalCm
                ? falha(`Alcance horizontal de ${cm} cm, acima de ${LIMITES.alcanceHorizontalCm} cm: levantamento não eventual vedado.`)
                : ok(`Alcance horizontal de ${cm} cm, dentro do limite de ${LIMITES.alcanceHorizontalCm} cm.`);
        }

        case "17.8.4.1.2": {
            // com norma técnica oficial para o ambiente vale o valor dela (17.8.4.1.1)
            if (s.ruidoNormaEspecifica) return null;
            const db = s.ruidoDbA;
            if (db === null) return faltaMedir("Informe o ruído de fundo medido, em dB(A), nível equivalente, circuito Slow.");
            return db > LIMITES.ruidoDbA
                ? falha(`Ruído de fundo de ${db} dB(A), acima de ${LIMITES.ruidoDbA} dB(A).`)
                : ok(`Ruído de fundo de ${db} dB(A), até ${LIMITES.ruidoDbA} dB(A).`);
        }
        case "17.8.4.2": {
            // a faixa de 18 a 25 °C é parâmetro de ambiente climatizado
            if (!s.ambienteClimatizado) return null;
            const t = s.temperaturaC;
            if (t === null) return faltaMedir("Informe a temperatura do ar medida no ambiente climatizado.");
            return t < LIMITES.temperaturaMinC || t > LIMITES.temperaturaMaxC
                ? falha(`Temperatura de ${t} °C, fora da faixa de ${LIMITES.temperaturaMinC} a ${LIMITES.temperaturaMaxC} °C.`)
                : ok(`Temperatura de ${t} °C, dentro da faixa de ${LIMITES.temperaturaMinC} a ${LIMITES.temperaturaMaxC} °C.`);
        }

        case "A2-6.3": {
            const m = s.teleMinutosDia;
            if (m === null) return faltaMedir("Informe o tempo diário de efetiva atividade de teleatendimento.");
            return m > LIMITES.teleMinutosDia
                ? falha(`${hm(m)} diárias de tempo efetivo, acima de 6 horas (a prorrogação só vale nos termos da lei — 6.3.1).`)
                : ok(`${hm(m)} diárias de tempo efetivo, até 6 horas.`);
        }
        case "A2-6.3.1": {
            const m = s.teleMinutosSemana;
            if (m === null) return faltaMedir("Informe o tempo semanal de efetiva atividade de teleatendimento.");
            return m > LIMITES.teleMinutosSemana
                ? falha(`${hm(m)} semanais de tempo efetivo, acima do limite de 36 horas.`)
                : ok(`${hm(m)} semanais de tempo efetivo, até 36 horas.`);
        }
        case "A2-6.4.1": {
            const dia = s.teleMinutosDia;
            if (dia === null) return faltaMedir("Informe o tempo diário de teleatendimento: o número de pausas depende dele.");
            if (dia <= LIMITES.teleAteQuatroHoras) return naoSeAplica("Até 4 horas diárias de tempo efetivo, vale o item 6.4.3 (uma pausa de 10 minutos).");
            if (s.telePausas === null || s.telePausaMinutos === null) return faltaMedir("Informe quantas pausas são concedidas e quantos minutos contínuos cada uma tem.");
            return s.telePausas >= LIMITES.telePausasMin && s.telePausaMinutos >= LIMITES.telePausaMinutos
                ? ok(`${s.telePausas} pausas de ${s.telePausaMinutos} minutos. Confira que ficam após os primeiros e antes dos últimos 60 minutos de trabalho, e fora do posto.`)
                : falha(`${s.telePausas} pausa(s) de ${s.telePausaMinutos} minutos: a norma pede 2 períodos de 10 minutos contínuos.`);
        }
        case "A2-6.4.2": {
            const m = s.teleIntervaloMinutos;
            if (m === null) return faltaMedir("Informe a duração do intervalo para repouso e alimentação.");
            return m >= LIMITES.teleIntervaloMinutos ? ok(`Intervalo de ${m} minutos.`) : falha(`Intervalo de ${m} minutos, abaixo dos 20 minutos do item 6.4.2.`);
        }
        case "A2-6.4.3": {
            const dia = s.teleMinutosDia;
            if (dia === null) return faltaMedir("Informe o tempo diário de teleatendimento: o número de pausas depende dele.");
            if (dia > LIMITES.teleAteQuatroHoras) return naoSeAplica("Acima de 4 horas diárias de tempo efetivo, vale o item 6.4.1 (duas pausas de 10 minutos).");
            if (s.telePausas === null || s.telePausaMinutos === null) return faltaMedir("Informe quantas pausas são concedidas e quantos minutos contínuos cada uma tem.");
            return s.telePausas >= 1 && s.telePausaMinutos >= LIMITES.telePausaMinutos
                ? ok(`${s.telePausas} pausa de ${s.telePausaMinutos} minutos.`)
                : falha(`${s.telePausas} pausa(s) de ${s.telePausaMinutos} minutos: até 4 horas diárias a norma pede 1 pausa contínua de 10 minutos.`);
        }
        case "A2-7.1.2.1": {
            const ini = s.teleTreinoInicialMin;
            const per = s.teleTreinoPeriodicoMeses;
            if (ini === null || per === null) return faltaMedir("Informe a duração do treinamento inicial e a periodicidade do treinamento periódico.");
            const problemas: string[] = [];
            if (ini < LIMITES.teleTreinoInicialMin) problemas.push(`treinamento inicial de ${hm(ini)}, abaixo de 4 horas`);
            if (per > LIMITES.teleTreinoPeriodicoMeses) problemas.push(`treinamento periódico a cada ${per} meses, acima do máximo de 6`);
            return problemas.length ? falha(`${problemas.join("; ")}.`.replace(/^./, (c) => c.toUpperCase())) : ok(`Inicial de ${hm(ini)} e periódico a cada ${per} meses.`);
        }
        default:
            return null;
    }
}

const aplica = (escopo: EscopoNr17, s: DadosDaSituacao) =>
    escopo === "sempre" ||
    (escopo === "cargas" && s.manuseioCargas) ||
    (escopo === "atencao" && s.exigeAtencaoConstante) ||
    (escopo === "tele" && s.teleatendimento);

const MOTIVO_ESCOPO: Record<EscopoNr17, string> = {
    sempre: "",
    cargas: "A situação não tem levantamento, transporte ou descarga manual não eventual de cargas.",
    atencao: "A situação não exige solicitação intelectual e atenção constantes em ambiente interno (17.8.4).",
    tele: "A situação não é de teleatendimento/telemarketing.",
};

/**
 * O resultado de um requisito na situação, em quatro camadas:
 *  1. o requisito não vale para a situação → não se aplica
 *  2. dispensa por porte (17.4.7.1) → não se aplica
 *  3. requisito numérico: a medição decide; o profissional só pode declarar
 *     "não se aplica" (ex.: sem exposição postural, 17.4.3.1 não se cobra)
 *  4. o resto: o que o profissional marcou
 */
export function resultadoDoItem(
    it: ItemNr17,
    s: DadosDaSituacao,
    ctx: ContextoDeAvaliacao,
    armazenado?: ArmazenadoDoItem | null,
): ResultadoDoItem {
    if (!aplica(it.escopo, s)) return naoSeAplica(MOTIVO_ESCOPO[it.escopo]);

    if (it.chave === "17.4.7" && ctx.numeroEmpregados !== null && ctx.numeroEmpregados <= LIMITES.empregadosDispensados) {
        return naoSeAplica(`Organização com até ${LIMITES.empregadosDispensados} empregados fica dispensada (17.4.7.1).`);
    }

    if (it.automatico) {
        const auto = avaliarAutomatico(it.chave, s);
        if (armazenado?.resultado === "NAO_SE_APLICA") {
            return { resultado: "NAO_SE_APLICA", motivo: armazenado.observacao ?? undefined, origem: "manual", porMedicao: auto !== null };
        }
        if (auto) return { ...auto, porMedicao: true };
    }

    return { resultado: armazenado?.resultado ?? "NAO_AVALIADO", motivo: armazenado?.observacao ?? undefined, origem: "manual" };
}

export interface LinhaDaVerificacao {
    item: ItemNr17;
    resultado: ResultadoDoItem;
}

/** Todos os requisitos da situação, já resolvidos, na ordem do catálogo. */
export function verificarSituacao(
    s: DadosDaSituacao,
    ctx: ContextoDeAvaliacao,
    armazenadas: { item: string; resultado: ResultadoVerificacaoSst; observacao: string | null }[],
): LinhaDaVerificacao[] {
    const porChave = new Map(armazenadas.map((a) => [a.item, a]));
    return ITENS_NR17.map((item) => ({ item, resultado: resultadoDoItem(item, s, ctx, porChave.get(item.chave)) }));
}

export interface ResumoDaSituacao {
    atende: number;
    naoAtende: number;
    naoAvaliado: number;
    naoSeAplica: number;
    /** requisitos que valem para a situação (atende + não atende + não avaliado) */
    aplicaveis: number;
}

export function resumirSituacao(linhas: LinhaDaVerificacao[]): ResumoDaSituacao {
    const r = { atende: 0, naoAtende: 0, naoAvaliado: 0, naoSeAplica: 0, aplicaveis: 0 };
    for (const l of linhas) {
        if (l.resultado.resultado === "ATENDE") r.atende++;
        else if (l.resultado.resultado === "NAO_ATENDE") r.naoAtende++;
        else if (l.resultado.resultado === "NAO_AVALIADO") r.naoAvaliado++;
        else r.naoSeAplica++;
    }
    r.aplicaveis = r.atende + r.naoAtende + r.naoAvaliado;
    return r;
}

/** Classe do risco pela matriz do PGR, quando a situação já tem probabilidade e severidade. */
export function classeDaSituacao(s: { probabilidade: number | null; severidade: number | null }): ClasseRisco | null {
    if (s.probabilidade === null || s.severidade === null) return null;
    return classeDoRisco({ probabilidade: s.probabilidade, severidade: s.severidade });
}

// ── plano de ação (17.3.6) ───────────────────────────────────────────────

export interface AcaoProposta {
    chave: string;
    descricao: string;
    hierarquia: HierarquiaControleSst;
}

/**
 * NR-17, item 17.3.6: as adequações decorrentes da avaliação entram no plano
 * de ação do PGR. Cada requisito "não atende" vira uma ação, com a norma
 * citada. A hierarquia vem do catálogo: móvel e ambiente são engenharia;
 * pausa, treinamento e escala são administrativas.
 */
export function acoesDaSituacao(linhas: LinhaDaVerificacao[], nomeDaSituacao: string): AcaoProposta[] {
    return linhas
        .filter((l) => l.resultado.resultado === "NAO_ATENDE")
        .map((l) => ({
            chave: l.item.chave,
            hierarquia: l.item.hierarquia,
            descricao: `${nomeDaSituacao} — adequar ao ${l.item.norma.replace(/^NR-17, /, "")}: ${l.item.texto}`,
        }));
}

// ── inventário do PGR (17.3.5) ───────────────────────────────────────────

export interface RiscoParaInventario {
    tipo: "ERGONOMICO";
    perigo: string;
    fonteGeradora: string | null;
    possiveisDanos: string | null;
    avaliacaoQuantitativa: string | null;
    medidasExistentes: string | null;
    probabilidade: number;
    severidade: number;
    foraDoAnexoIv: true;
}

/** Medições que a situação registrou, em uma linha — vai no campo de avaliação do risco. */
export function medicoesDaSituacao(s: DadosDaSituacao): string | null {
    const m: string[] = [];
    if (s.alcanceHorizontalCm !== null) m.push(`alcance horizontal da pega: ${s.alcanceHorizontalCm} cm (limite ${LIMITES.alcanceHorizontalCm} cm, 17.5.2.1)`);
    if (s.ruidoDbA !== null) m.push(`ruído de fundo: ${s.ruidoDbA} dB(A)${s.ruidoNormaEspecifica ? "" : ` (limite ${LIMITES.ruidoDbA} dB(A), 17.8.4.1.2)`}`);
    if (s.temperaturaC !== null) m.push(`temperatura do ar: ${s.temperaturaC} °C${s.ambienteClimatizado ? ` (faixa ${LIMITES.temperaturaMinC}–${LIMITES.temperaturaMaxC} °C, 17.8.4.2)` : ""}`);
    if (s.teleatendimento && s.teleMinutosDia !== null) m.push(`teleatendimento: ${hm(s.teleMinutosDia)} diárias de tempo efetivo`);
    return m.length ? m.join("; ") : null;
}

/**
 * O que a AEP/AET leva ao inventário do PGR (17.3.5, alínea "a"). Exige
 * probabilidade e severidade: sem elas o risco não entra na matriz, e o
 * sistema recusa em vez de inventar um nível.
 */
export function riscoParaInventario(
    s: DadosDaSituacao & { nome: string; descricao: string | null; probabilidade: number | null; severidade: number | null; diagnostico: string | null; medidasDescricao: string | null },
    linhas: LinhaDaVerificacao[],
): RiscoParaInventario | { erro: string } {
    if (s.probabilidade === null || s.severidade === null) {
        return { erro: "Classifique a situação (probabilidade e severidade, 1 a 5) antes de levá-la ao inventário: sem isso ela não entra na matriz de risco." };
    }
    const naoAtendidos = linhas.filter((l) => l.resultado.resultado === "NAO_ATENDE").map((l) => l.item.norma.replace(/^NR-17, /, ""));
    return {
        tipo: "ERGONOMICO",
        perigo: `Ergonomia — ${s.nome}`,
        fonteGeradora: s.descricao,
        possiveisDanos: s.diagnostico,
        avaliacaoQuantitativa: [medicoesDaSituacao(s), naoAtendidos.length ? `requisitos não atendidos: ${naoAtendidos.join(", ")}` : null]
            .filter(Boolean)
            .join(" | ") || null,
        medidasExistentes: s.medidasDescricao,
        probabilidade: s.probabilidade,
        severidade: s.severidade,
        foraDoAnexoIv: true,
    };
}

// ── pendências do documento ──────────────────────────────────────────────

export interface Pendencia {
    /** "obrigatoria" = a norma pede e falta; "recomendada" = melhora o laudo mas não é exigência da norma */
    gravidade: "obrigatoria" | "recomendada";
    texto: string;
}

export interface DocumentoParaConferir {
    tipo: TipoErgonomiaSst;
    porte: PorteEmpresaSst;
    grauRisco: number | null;
    pgrId: string | null;
    elaboradoPor: string | null;
    abordagens: AbordagemErgonomicaSst[];
    gatilhos: GatilhoAetSst[];
    trabalhadoresOuvidos: boolean;
    ouvidosDescricao: string | null;
    etapas: Record<CampoEtapa, string | null>;
    restituicaoEm: Date | null;
    situacoes: { nome: string; resumo: ResumoDaSituacao; probabilidade: number | null; severidade: number | null; levadaAoInventario: boolean; diagnostico: string | null }[];
}

const preenchido = (v: string | null | undefined) => !!v && v.trim().length > 0;

/**
 * O que ainda falta para o documento poder ser emitido. Cada pendência
 * "obrigatória" aponta o item da norma que a torna obrigatória; só o que
 * melhora o laudo sem ser exigência fica "recomendada".
 */
export function pendenciasDoDocumento(d: DocumentoParaConferir): Pendencia[] {
    const p: Pendencia[] = [];
    const obrig = (texto: string) => p.push({ gravidade: "obrigatoria", texto });
    const recom = (texto: string) => p.push({ gravidade: "recomendada", texto });

    if (!d.situacoes.length) obrig("Nenhuma situação de trabalho foi avaliada (item 17.3.1).");
    if (!preenchido(d.elaboradoPor)) obrig("Identifique quem elaborou o documento: nome, formação e registro.");
    if (!d.abordagens.length) obrig("Informe a abordagem da avaliação: qualitativa, semiquantitativa, quantitativa ou combinação (17.3.1.1).");

    if (!d.trabalhadoresOuvidos) obrig("Registre que os trabalhadores foram ouvidos (item 17.3.8).");
    else if (!preenchido(d.ouvidosDescricao)) recom("Descreva como os trabalhadores foram ouvidos (entrevistas, datas, quantos).");

    if (!d.pgrId) recom("Ligue o documento a um PGR: o resultado deve integrar o inventário e as medidas, o plano de ação (17.3.5 e 17.3.6).");

    for (const s of d.situacoes) {
        if (s.resumo.naoAvaliado) obrig(`${s.nome}: ${s.resumo.naoAvaliado} requisito(s) da NR-17 ainda não avaliado(s).`);
        if (s.probabilidade === null || s.severidade === null) recom(`${s.nome}: classifique probabilidade e severidade para a situação entrar na matriz do PGR.`);
        else if (d.pgrId && !s.levadaAoInventario && s.resumo.naoAtende) recom(`${s.nome}: tem requisito não atendido e ainda não foi levada ao inventário do PGR (17.3.5).`);
        if (s.resumo.naoAtende && !preenchido(s.diagnostico)) recom(`${s.nome}: há requisito não atendido sem diagnóstico escrito.`);
    }

    if (d.tipo === "AET") {
        const e = exigenciaDaAet({ porte: d.porte, grauRisco: d.grauRisco, gatilhos: d.gatilhos });
        if (e.situacao === "SEM_GATILHO") recom("Registre qual gatilho do 17.3.2 motivou a AET; sem ele, a avaliação preliminar bastaria.");
        for (const et of ETAPAS_AET) {
            if (!preenchido(d.etapas[et.campo])) obrig(`Etapa da AET sem conteúdo — ${et.titulo} (${et.norma}).`);
        }
        if (preenchido(d.etapas.restituicao) && !d.restituicaoEm) recom("Informe a data da restituição dos resultados aos trabalhadores (17.3.3, alínea “f”).");
    }
    return p;
}

export const ROTULO_GRUPO_CURTO: Record<GrupoNr17, string> = {
    ORGANIZACAO: "Organização do trabalho",
    CARGAS: "Cargas",
    MOBILIARIO: "Mobiliário",
    EQUIPAMENTOS: "Equipamentos e ferramentas",
    CONFORTO: "Conforto ambiental",
    TELEATENDIMENTO: "Teleatendimento",
};

/** Requisitos agrupados na ordem da norma, para a tela e o documento. */
export function agruparLinhas(linhas: LinhaDaVerificacao[]): { grupo: GrupoNr17; linhas: LinhaDaVerificacao[] }[] {
    return GRUPOS.map((grupo) => ({ grupo, linhas: linhas.filter((l) => l.item.grupo === grupo) })).filter((g) => g.linhas.length);
}

export const itemDoCatalogo = (chave: string) => ITEM_POR_CHAVE.get(chave);
