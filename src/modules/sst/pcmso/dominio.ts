import type { TipoExameSst, TipoRiscoSst } from "@prisma/client";

/**
 * Regras do PCMSO (NR-07), sem banco.
 *
 * FONTE: NR-07 atualizada 2022 (Portaria SEPRT 6.734/2020, alterada pela
 * Portaria MTP 567/2022), texto oficial do Ministério do Trabalho. Cada
 * sugestão abaixo carrega `baseLegal` com o item que a sustenta, e os testes
 * em tests/regressao/sst-pcmso.test.ts conferem item por item. Isso existe
 * porque a primeira versão deste arquivo foi escrita de memória e errou:
 * citava audiometria no Anexo I (é o II), benzeno no Anexo II (é Anexo I,
 * Quadro 1, com a periodicidade no item 7.5.13), espirometria anual (é a
 * cada dois anos) e RX de tórax anual (não tem periodicidade fixa).
 *
 * O PCMSO não se inventa: o item 7.1.1 amarra o programa à avaliação de
 * riscos do PGR, e o 7.5.4 "a" e "b" manda descrever os agravos dos riscos
 * identificados e planejar os exames conforme eles.
 *
 * ATENÇÃO, e isto vale para a tela e para o documento: a sugestão é ponto de
 * partida, não o programa. Quem define exame, periodicidade e indicador
 * biológico é o médico coordenador (7.5.1), que pode reduzir intervalos a
 * seu critério (7.5.8-II-a-1 e Anexo II, item 4.2).
 */

export const ROTULO_TIPO_EXAME: Record<TipoExameSst, string> = {
    ADMISSIONAL: "Admissional",
    PERIODICO: "Periódico",
    RETORNO_AO_TRABALHO: "Retorno ao trabalho",
    MUDANCA_DE_RISCO: "Mudança de função ou de risco ocupacional",
    MONITORACAO_PONTUAL: "Monitoração pontual",
    DEMISSIONAL: "Demissional",
};
export const TIPOS_EXAME = Object.keys(ROTULO_TIPO_EXAME) as TipoExameSst[];

/** Abreviação para caber na tabela da tela e do documento. */
export const SIGLA_TIPO_EXAME: Record<TipoExameSst, string> = {
    ADMISSIONAL: "Adm",
    PERIODICO: "Per",
    RETORNO_AO_TRABALHO: "Ret",
    MUDANCA_DE_RISCO: "Mud",
    MONITORACAO_PONTUAL: "Pon",
    DEMISSIONAL: "Dem",
};

/**
 * Os cinco exames que o item 7.5.6 torna obrigatórios. "Monitoração
 * pontual" NÃO está entre eles: é código do eSocial, não exame da NR-07.
 */
export const EXAMES_OBRIGATORIOS_NR07: TipoExameSst[] = [
    "ADMISSIONAL",
    "PERIODICO",
    "RETORNO_AO_TRABALHO",
    "MUDANCA_DE_RISCO",
    "DEMISSIONAL",
];

/**
 * Código do campo tpExameOcup do evento S-2220 do eSocial (leiautes S-1.0 a
 * S-1.3). Guardado aqui porque é o que o S-2220 vai pedir, e porque o
 * código 3 do eSocial cobre mudança de função *ou* de risco, enquanto a
 * NR-07 (7.5.6 "d") fala só em mudança de riscos ocupacionais.
 */
export const CODIGO_ESOCIAL_EXAME: Record<TipoExameSst, string> = {
    ADMISSIONAL: "0",
    PERIODICO: "1",
    RETORNO_AO_TRABALHO: "2",
    MUDANCA_DE_RISCO: "3",
    MONITORACAO_PONTUAL: "4",
    DEMISSIONAL: "9",
};

/** "PCMSO-2026-0007" */
export const formatarCodigo = (ano: number, sequencial: number) => `PCMSO-${ano}-${String(sequencial).padStart(4, "0")}`;

/**
 * Vigência padrão de 1 ano.
 *
 * A NR-07 **não** fixa validade para o PCMSO: o que ela torna anual é o
 * relatório analítico (7.6.2, "anualmente, considerando a data do último
 * relatório"). O prazo de um ano aqui é controle do escritório, para o
 * programa ser revisto junto com o relatório — não é exigência da norma, e
 * a tela não deve dizer que é.
 */
export function vigenciaPadrao(elaboracao: Date): Date {
    const d = new Date(elaboracao);
    d.setFullYear(d.getFullYear() + 1);
    return d;
}

/** Vencimento do relatório analítico: 1 ano do último (7.6.2). */
export function proximoRelatorioAnual(ultimo: Date | null, elaboracao: Date | null): Date | null {
    const base = ultimo ?? elaboracao;
    if (!base) return null;
    const d = new Date(base);
    d.setFullYear(d.getFullYear() + 1);
    return d;
}

/** PCMSO vigente vencido ou que vence em até 60 dias. */
export function situacaoVigencia(vigenciaAte: Date | null, agora = new Date()): "vencido" | "vence_logo" | null {
    if (!vigenciaAte) return null;
    const dias = (vigenciaAte.getTime() - agora.getTime()) / 86_400_000;
    if (dias < 0) return "vencido";
    if (dias <= 60) return "vence_logo";
    return null;
}

/**
 * Relatório analítico simplificado (7.6.6): grau de risco 1 ou 2 com até 25
 * empregados, ou grau 3 ou 4 com até 10, pode trazer só as alíneas "a" e
 * "b" do 7.6.2. Sem grau de risco ou sem o número de empregados não há como
 * afirmar, e aí o relatório sai completo.
 */
export function relatorioSimplificado(grauRisco: number | null | undefined, empregados: number | null | undefined): boolean {
    if (!grauRisco || empregados === null || empregados === undefined) return false;
    if (grauRisco <= 2) return empregados <= 25;
    return empregados <= 10;
}

/** Conteúdo mínimo do relatório analítico (7.6.2). */
export const CONTEUDO_RELATORIO_ANUAL = [
    { alinea: "a", texto: "Número de exames clínicos realizados", simplificado: true },
    { alinea: "b", texto: "Número e tipos de exames complementares realizados", simplificado: true },
    { alinea: "c", texto: "Estatística de resultados anormais dos exames complementares, por tipo de exame e por unidade, setor ou função", simplificado: false },
    { alinea: "d", texto: "Incidência e prevalência de doenças relacionadas ao trabalho, por unidade, setor ou função", simplificado: false },
    { alinea: "e", texto: "Número, tipo de eventos e doenças informadas nas CAT emitidas pela organização", simplificado: false },
    { alinea: "f", texto: "Análise comparativa com o relatório anterior e discussão das variações", simplificado: false },
] as const;

export const ROTULO_PERIODICIDADE: Record<number, string> = {
    6: "Semestral",
    12: "Anual",
    24: "Bienal",
};
export const periodicidadeEmTexto = (meses: number | null | undefined, texto?: string | null) => {
    if (texto) return texto;
    if (!meses) return "Por evento";
    return ROTULO_PERIODICIDADE[meses] ?? `A cada ${meses} meses`;
};

export interface Sugestao {
    exame: string;
    naturezas: TipoExameSst[];
    /** meses, quando a norma fixa um número; null quando depende do caso */
    periodicidadeMeses: number | null;
    /** a regra como a norma escreve, quando não cabe num número só */
    periodicidadeTexto?: string;
    /** item da norma que sustenta a sugestão; vai para o documento */
    baseLegal: string;
    /**
     * Código da Tabela 27 do eSocial (campo {procRealizado} do S-2220). Vem
     * junto da sugestão para o exame nascer codificado: sem ele, o evento
     * fica pendente e alguém tem de voltar e classificar à mão. É null
     * quando o código depende do agente — o indicador biológico do Anexo I
     * tem um código por substância, e quem escolhe é o médico.
     */
    codigoProcedimento: string | null;
    observacoes?: string;
}

/** Exames do 7.5.6 que admitem exame complementar junto do clínico. */
const TODOS_OS_CLINICOS: TipoExameSst[] = [...EXAMES_OBRIGATORIOS_NR07];

/**
 * Avaliação clínica: é o próprio exame médico ocupacional (7.5.7).
 *
 * A periodicidade do periódico vem do 7.5.8-II: anual para quem está
 * exposto a risco identificado e classificado no PGR (alínea "a"), e a cada
 * dois anos para os demais empregados (alínea "b"). Por isso depende do
 * grupo: GHE sem risco no inventário é bienal, não anual.
 */
export function exameClinico(temRiscoNoInventario: boolean): Sugestao {
    return {
        exame: "Avaliação clínica ocupacional (anamnese e exame físico)",
                codigoProcedimento: "0295",
        naturezas: TODOS_OS_CLINICOS,
        periodicidadeMeses: temRiscoNoInventario ? 12 : 24,
        baseLegal: temRiscoNoInventario
            ? "NR-07, 7.5.6 e 7.5.8-II-a-1 (anual, ou menos a critério do médico)"
            : "NR-07, 7.5.6 e 7.5.8-II-b (a cada dois anos, grupo sem risco no inventário)",
        observacoes: temRiscoNoInventario
            ? undefined
            : "Grupo sem risco no inventário do PGR: o periódico é bienal. Se um risco for acrescentado, passa a anual.",
    };
}

/**
 * Sugestão pelo texto do perigo, que é mais específica que o tipo do risco:
 * "Ruído contínuo" pede audiometria, e nenhum outro risco físico pede.
 * A primeira regra que casar com o perigo vale; depois disso entra a
 * sugestão genérica do tipo (SUGESTAO_POR_TIPO).
 *
 * `exigeQuantitativa` marca a regra cuja periodicidade muda conforme a
 * organização tenha ou não medição quantitativa do agente — o dado está no
 * campo `avaliacaoQuantitativa` do risco.
 */
const POR_PERIGO: {
    quando: RegExp;
    sugestoes: (quantificado: boolean) => Sugestao[];
}[] = [
    {
        // Anexo II: controle médico da exposição a níveis de pressão sonora elevados
        quando: /ru[íi]do|press[ãa]o sonora|ac[úu]stic/i,
        sugestoes: () => [
            {
                exame: "Audiometria tonal (via aérea e óssea)",
                codigoProcedimento: "0281",
                naturezas: ["ADMISSIONAL", "PERIODICO", "DEMISSIONAL"],
                periodicidadeMeses: 12,
                baseLegal: "NR-07, Anexo II, item 4.1 (admissão, anual e demissão)",
                observacoes: "No demissional aceita-se exame feito até 120 dias antes do fim do contrato (Anexo II, 4.1.1). Exige exame de referência e sequenciais (Anexo II, 4.3).",
            },
        ],
    },
    {
        // Anexo III: sílica e asbesto têm quadro próprio de periodicidade (Quadro 1)
        quando: /s[íi]lica|asbesto|amianto/i,
        sugestoes: (quantificado) => [
            {
                exame: "Espirometria",
                codigoProcedimento: "1057",
                naturezas: ["ADMISSIONAL", "PERIODICO"],
                periodicidadeMeses: 24,
                baseLegal: "NR-07, Anexo III, item 3.1 (admissional e a cada dois anos)",
            },
            {
                exame: "Radiografia de tórax (leitura pelos critérios da OIT)",
                codigoProcedimento: "1415",
                naturezas: ["ADMISSIONAL", "PERIODICO", "DEMISSIONAL"],
                periodicidadeMeses: null,
                periodicidadeTexto: quantificado
                    ? "Conforme o Quadro 1 do Anexo III, pela faixa de LSC × LEO medida"
                    : "Na admissão; a cada 2 anos até 15 anos de exposição e, após, a cada ano; na demissão se o último tiver mais de 1 ano",
                baseLegal: "NR-07, Anexo III, Quadro 1 (sílica e asbesto)",
                observacoes: quantificado
                    ? "O risco tem avaliação quantitativa: enquadrar na faixa de LSC × LEO do Quadro 1, que vai de 5 anos a anual."
                    : "Sem avaliação quantitativa do agente, vale a linha 'empresas sem avaliações quantitativas' do Quadro 1.",
            },
        ],
    },
    {
        // demais poeiras minerais: RXTP pela OIT (Anexo III, 1 "a"), mas a
        // periodicidade depende da classificação do particulado (Quadro 1 ou 2)
        quando: /poeira|particulad|areia|cimento|carv[ãa]o|min[ée]rio/i,
        sugestoes: () => [
            {
                exame: "Espirometria",
                codigoProcedimento: "1057",
                naturezas: ["ADMISSIONAL", "PERIODICO"],
                periodicidadeMeses: 24,
                baseLegal: "NR-07, Anexo III, item 3.1 (poeiras minerais: admissional e a cada dois anos)",
                observacoes: "Na função com indicação de proteção respiratória, o empregado com histórico de doença respiratória crônica ou sinais e sintomas faz espirometria também no admissional ou na mudança de risco (Anexo III, item 3.3).",
            },
            {
                exame: "Radiografia de tórax (leitura pelos critérios da OIT)",
                codigoProcedimento: "1415",
                naturezas: ["ADMISSIONAL", "PERIODICO"],
                periodicidadeMeses: null,
                periodicidadeTexto: "Conforme o Quadro 1 ou o Quadro 2 do Anexo III, pela classificação do particulado",
                baseLegal: "NR-07, Anexo III, item 1 'a' e Quadros 1 e 2",
                observacoes: "Quadro 1 para sílica e asbesto; Quadro 2 para partículas insolúveis de baixa toxicidade (PNOS), onde o RX é na admissão e a cada 5 anos. Classificar o agente antes de fixar o intervalo.",
            },
        ],
    },
    {
        // benzeno: indicador biológico no Quadro 1 do Anexo I e agente do Anexo V
        quando: /benzeno/i,
        sugestoes: () => [
            {
                exame: "Indicador biológico de exposição ao benzeno (Quadro 1 do Anexo I)",
                codigoProcedimento: "0130",
                // 7.5.15: os exames do Quadro 1 do Anexo I não são obrigatórios
                // no admissional, retorno, mudança de risco e demissional
                naturezas: ["PERIODICO"],
                periodicidadeMeses: 6,
                baseLegal: "NR-07, 7.5.13 (a cada seis meses, ± 45 dias) e Anexo I, Quadro 1",
                observacoes: "Agente do Anexo V (cancerígeno): o controle médico segue também aquele anexo. O momento da coleta é o do Quadro 1 do Anexo I (7.5.12.1).",
            },
        ],
    },
    {
        // demais agentes químicos com indicador biológico no Anexo I
        quando: /chumbo|merc[úu]rio|cromo|c[áa]dmio|arsênio|ars[êe]nio|tolueno|xileno|metal pesado/i,
        sugestoes: () => [
            {
                exame: "Indicador biológico de exposição conforme o Quadro 1 do Anexo I",
                codigoProcedimento: null,
                naturezas: ["PERIODICO"],
                periodicidadeMeses: 6,
                baseLegal: "NR-07, 7.5.13 (a cada seis meses, ± 45 dias) e Anexo I, Quadro 1",
                observacoes: "Definir o indicador, o momento da coleta e o IBE/EE pelo Quadro 1 do Anexo I. Em atividade sazonal pode ser anual (7.5.14).",
            },
        ],
    },
    {
        quando: /fumos met[áa]lic|solda/i,
        sugestoes: () => [
            {
                exame: "Espirometria",
                codigoProcedimento: "1057",
                naturezas: ["ADMISSIONAL", "PERIODICO"],
                periodicidadeMeses: null,
                periodicidadeTexto: "Se houver sinais ou sintomas respiratórios",
                baseLegal: "NR-07, Anexo III, item 3.2 (agentes agressores pulmonares que não poeiras minerais)",
                observacoes: "Na função com indicação de proteção respiratória, o empregado com histórico de doença respiratória crônica ou sinais e sintomas faz espirometria no admissional ou na mudança de risco (Anexo III, item 3.3).",
            },
        ],
    },
    {
        quando: /vapor|solvent|n[ée]voa de [óo]leo|hidrocarbon|tinta/i,
        sugestoes: () => [
            {
                exame: "Avaliação clínica dirigida e indicador biológico, se o agente constar do Anexo I",
                codigoProcedimento: null,
                naturezas: ["PERIODICO"],
                periodicidadeMeses: 6,
                baseLegal: "NR-07, 7.5.12 'b' e 7.5.13; Anexo I, Quadro 1",
                observacoes: "Obrigatório quando a exposição estiver acima do nível de ação da NR-09 ou a classificação do PGR indicar (7.5.12 'b'). Agente fora do Anexo I: a critério do médico (7.5.18).",
            },
        ],
    },
    {
        quando: /condi[çc][õo]es hiperb[áa]ricas|press[ãa]o hiperb[áa]rica|mergulh|tubul[ãa]o/i,
        sugestoes: () => [
            {
                exame: "Exame médico conforme o Anexo IV",
                codigoProcedimento: "0295",
                naturezas: TODOS_OS_CLINICOS,
                periodicidadeMeses: null,
                periodicidadeTexto: "Conforme a periodicidade do Anexo IV",
                baseLegal: "NR-07, 7.5.8-II-a-2 e Anexo IV",
                observacoes: "O Anexo IV tem periodicidade própria, que se sobrepõe à do periódico comum.",
            },
        ],
    },
    {
        quando: /radia[çc][ãa]o ionizante|raio[- ]?x|radioativ/i,
        sugestoes: () => [
            {
                exame: "Controle médico conforme o Anexo V",
                codigoProcedimento: "0295",
                naturezas: ["ADMISSIONAL", "PERIODICO", "DEMISSIONAL"],
                periodicidadeMeses: 12,
                baseLegal: "NR-07, Anexo V (substâncias cancerígenas e radiações ionizantes)",
                observacoes: "Programa de monitoração individual conforme a norma do setor e o Anexo V.",
            },
        ],
    },
    {
        quando: /vibra[çc][ãa]o/i,
        sugestoes: () => [
            {
                exame: "Avaliação clínica osteomuscular dirigida",
                codigoProcedimento: "0292",
                naturezas: ["ADMISSIONAL", "PERIODICO"],
                periodicidadeMeses: 12,
                baseLegal: "NR-07, 7.5.8-II-a-1 e 7.5.18 (exame a critério do médico responsável)",
            },
        ],
    },
    {
        quando: /trabalho em altura|queda de n[íi]vel diferente/i,
        sugestoes: () => [
            {
                exame: "Avaliação clínica de aptidão para trabalho em altura",
                codigoProcedimento: "0295",
                naturezas: ["ADMISSIONAL", "PERIODICO", "RETORNO_AO_TRABALHO", "MUDANCA_DE_RISCO"],
                periodicidadeMeses: 12,
                // 35.4.1.3 é onde a autorização fica consignada nos documentos
                // funcionais; quem exige o estado de saúde avaliado é o 35.4.1.1,
                // e a aptidão clínica como requisito da autorização é o 35.4.1.2 "c".
                baseLegal: "NR-35, itens 35.4.1.1 e 35.4.1.2 \"c\" (aptidão clínica para a autorização); periodicidade pelo 7.5.8-II-a-1 da NR-07",
                observacoes: "A aptidão específica para a atividade é consignada no ASO (NR-07, 7.5.19.2) e a autorização, nos documentos funcionais (NR-35, 35.4.1.3).",
            },
        ],
    },
    {
        quando: /espa[çc]o confinado/i,
        sugestoes: () => [
            {
                exame: "Avaliação clínica de aptidão para espaço confinado",
                codigoProcedimento: "0295",
                naturezas: ["ADMISSIONAL", "PERIODICO", "RETORNO_AO_TRABALHO", "MUDANCA_DE_RISCO"],
                periodicidadeMeses: 12,
                // A NR-33 não exige exame médico de todo trabalhador autorizado:
                // o texto só fala em aptidão física e mental para a equipe de
                // salvamento (33.4.2). O exame do entrante se sustenta no risco
                // do PGR e na NR-07, não num item da NR-33 que não existe.
                baseLegal: "NR-07, 7.5.8-II-a-1 (risco de espaço confinado classificado no PGR); NR-33, item 33.4.2 para a equipe de salvamento",
                observacoes: "A NR-33 exige aptidão física e mental expressamente para o pessoal de salvamento (33.4.2). Para os demais trabalhadores autorizados, a aptidão para a atividade é consignada no ASO (NR-07, 7.5.19.2).",
            },
        ],
    },
    {
        quando: /eletricidade|el[ée]tric/i,
        sugestoes: () => [
            {
                exame: "Avaliação clínica de aptidão para serviços em eletricidade",
                codigoProcedimento: "0295",
                naturezas: ["ADMISSIONAL", "PERIODICO", "RETORNO_AO_TRABALHO", "MUDANCA_DE_RISCO"],
                periodicidadeMeses: 12,
                // O número do item mudou: a redação da Portaria MTE 737/2026
                // traz o exame de saúde compatível no 10.7.5, e ela só vige a
                // partir de 01/06/2027. Citar os dois evita documento com item
                // que o fiscal não acha no texto do dia.
                baseLegal: "NR-10, exame de saúde compatível com a atividade, conforme a NR-07 (item 10.7.5 na redação da Portaria MTE 737/2026, vigente a partir de 01/06/2027); periodicidade pelo 7.5.8-II-a-1 da NR-07",
                observacoes: "Conferir o número do item na redação da NR-10 vigente na data de emissão. A aptidão é requisito da autorização para intervir em instalações elétricas (10.10.2.1 \"a\") e fica registrada no prontuário médico.",
            },
        ],
    },
    {
        quando: /calor|sobrecarga t[ée]rmica/i,
        sugestoes: () => [
            {
                exame: "Avaliação clínica dirigida à exposição ao calor",
                codigoProcedimento: "0295",
                naturezas: ["ADMISSIONAL", "PERIODICO"],
                periodicidadeMeses: 12,
                baseLegal: "NR-07, 7.5.8-II-a-1; avaliação do agente pela NR-09 e NR-15, Anexo 3",
            },
        ],
    },
    {
        quando: /esgoto|biol[óo]gic|res[íi]duo de servi[çc]os de sa[úu]de|bact[ée]ria|v[íi]rus|fungo/i,
        sugestoes: () => [
            {
                exame: "Avaliação do estado vacinal e clínica dirigida",
                codigoProcedimento: "0295",
                naturezas: ["ADMISSIONAL", "PERIODICO"],
                periodicidadeMeses: 12,
                baseLegal: "NR-07, 7.5.18; NR-32, item 32.2.4.17 quando houver serviço de saúde",
            },
        ],
    },
];

/** Sugestão genérica, quando o texto do perigo não casa com nenhuma regra. */
const SUGESTAO_POR_TIPO: Partial<Record<TipoRiscoSst, Sugestao[]>> = {
    QUIMICO: [
        {
            exame: "Avaliação clínica dirigida ao agente químico",
                codigoProcedimento: "0295",
            naturezas: ["ADMISSIONAL", "PERIODICO"],
            periodicidadeMeses: 12,
            baseLegal: "NR-07, 7.5.8-II-a-1 e 7.5.12",
            observacoes: "Se o agente constar do Quadro 1 do Anexo I, o indicador biológico é semestral (7.5.13) e não é exigido no admissional, retorno, mudança de risco nem demissional (7.5.15).",
        },
    ],
    BIOLOGICO: [
        {
            exame: "Avaliação do estado vacinal e clínica dirigida",
                codigoProcedimento: "0295",
            naturezas: ["ADMISSIONAL", "PERIODICO"],
            periodicidadeMeses: 12,
            baseLegal: "NR-07, 7.5.18",
        },
    ],
    ERGONOMICO: [
        {
            exame: "Avaliação clínica osteomuscular dirigida",
                codigoProcedimento: "0292",
            naturezas: ["ADMISSIONAL", "PERIODICO"],
            periodicidadeMeses: 12,
            baseLegal: "NR-07, 7.5.8-II-a-1 e 7.5.18",
        },
    ],
    PSICOSSOCIAL: [
        {
            exame: "Avaliação clínica de saúde mental relacionada ao trabalho",
                codigoProcedimento: "0289",
            naturezas: ["ADMISSIONAL", "PERIODICO"],
            periodicidadeMeses: 12,
            baseLegal: "NR-07, 7.5.8-II-a-1 e 7.3.2 'a' (rastrear agravos relacionados ao trabalho)",
            observacoes: "Risco psicossocial entrou no inventário do GRO na atualização da NR-01.",
        },
    ],
};

export interface RiscoParaSugestao {
    id: string;
    tipo: TipoRiscoSst;
    perigo: string;
    gheId: string;
    /** medição do agente; vazio = só avaliação qualitativa */
    avaliacaoQuantitativa?: string | null;
}

export interface ExameSugerido extends Sugestao {
    gheId: string;
    riscoId: string | null;
}

/**
 * Diz se o risco, pelas regras acima, pede algum exame específico além do
 * clínico. Serve para a tela não cobrar exame de risco que não pede: risco
 * de acidente sem regra própria (queda de mesmo nível, por exemplo) é
 * tratado pelo plano de ação do PGR, não por exame.
 */
export function riscoPedeExameEspecifico(risco: { tipo: TipoRiscoSst; perigo: string }): boolean {
    if (POR_PERIGO.some((p) => p.quando.test(risco.perigo))) return true;
    return !!SUGESTAO_POR_TIPO[risco.tipo]?.length;
}

/**
 * Monta os exames previstos a partir do inventário de riscos de um PGR.
 *
 * Um exame clínico por grupo homogêneo, com a periodicidade do 7.5.8-II
 * conforme o grupo tenha ou não risco. Depois, um exame por risco que peça
 * exame específico. Repetição de exame no mesmo grupo é descartada — dois
 * riscos de ruído no mesmo GHE não geram duas audiometrias.
 */
export function sugerirExames(riscos: RiscoParaSugestao[], gheIds: string[]): ExameSugerido[] {
    const resultado: ExameSugerido[] = [];
    const vistos = new Set<string>();

    const acrescentar = (gheId: string, riscoId: string | null, s: Sugestao) => {
        const chave = `${gheId}::${s.exame.toLowerCase()}`;
        if (vistos.has(chave)) return;
        vistos.add(chave);
        resultado.push({ ...s, gheId, riscoId });
    };

    // 7.5.8-II: a periodicidade do clínico depende de haver risco no grupo
    for (const gheId of gheIds) {
        const temRisco = riscos.some((r) => r.gheId === gheId);
        acrescentar(gheId, null, exameClinico(temRisco));
    }

    for (const r of riscos) {
        const regra = POR_PERIGO.find((p) => p.quando.test(r.perigo));
        const sugestoes = regra
            ? regra.sugestoes(!!r.avaliacaoQuantitativa?.trim())
            : (SUGESTAO_POR_TIPO[r.tipo] ?? []);
        for (const s of sugestoes) acrescentar(r.gheId, r.id, s);
    }

    return resultado;
}

/**
 * Possíveis agravos à saúde relacionados a cada risco.
 *
 * Conteúdo obrigatório do documento: o item 7.5.4 "a" manda o PCMSO conter
 * "a identificação dos possíveis agravos à saúde relacionados aos riscos
 * ocupacionais identificados". Sem isto o documento está incompleto, e era
 * exatamente o que faltava na primeira versão desta tela.
 *
 * A fonte dos agravos é a Lista de Doenças Relacionadas ao Trabalho
 * (Portaria GM/MS 1.999/2023, que substituiu a Portaria 1.339/1999) e os
 * próprios anexos da NR-07. É texto de apoio ao médico coordenador: ele
 * amplia ou corrige conforme o caso concreto.
 */
const AGRAVOS_POR_PERIGO: { quando: RegExp; agravos: string }[] = [
    { quando: /ru[íi]do|press[ãa]o sonora|ac[úu]stic/i, agravos: "Perda auditiva induzida por níveis de pressão sonora elevados (PAIR), zumbido, efeitos extra-auditivos (hipertensão, distúrbio do sono)" },
    { quando: /s[íi]lica/i, agravos: "Silicose, fibrose pulmonar, tuberculose associada à silicose, doença pulmonar obstrutiva crônica, câncer de pulmão" },
    { quando: /asbesto|amianto/i, agravos: "Asbestose, placas pleurais, mesotelioma de pleura e de peritônio, câncer de pulmão" },
    { quando: /poeira|particulad|areia|cimento|carv[ãa]o|min[ée]rio/i, agravos: "Pneumoconiose, bronquite crônica, asma ocupacional, irritação de vias aéreas superiores e dermatite de contato" },
    { quando: /benzeno/i, agravos: "Benzenismo: mielotoxicidade com leucopenia, neutropenia, plaquetopenia e anemia aplásica; leucemias (agente cancerígeno do Anexo V)" },
    { quando: /chumbo/i, agravos: "Saturnismo: anemia, cólica abdominal, neuropatia periférica, encefalopatia, nefropatia e redução da fertilidade" },
    { quando: /merc[úu]rio/i, agravos: "Hidrargirismo: tremor, eretismo, gengivoestomatite, ataxia e nefropatia" },
    { quando: /cromo|c[áa]dmio|ars[êe]nio|arsênio|n[íi]quel/i, agravos: "Ulceração e perfuração do septo nasal, dermatite, nefropatia e câncer (pulmão, vias aéreas superiores, pele), conforme o agente" },
    { quando: /tolueno|xileno|solvent|hidrocarbon|tinta|n[ée]voa de [óo]leo/i, agravos: "Encefalopatia tóxica, neuropatia periférica, hepatopatia, dermatite de contato e irritação de mucosas" },
    { quando: /fumos met[áa]lic|solda/i, agravos: "Febre dos fumos metálicos, bronquite, asma ocupacional, pneumoconiose do soldador e ceratoconjuntivite actínica" },
    { quando: /condi[çc][õo]es hiperb[áa]ricas|press[ãa]o hiperb[áa]rica|mergulh|tubul[ãa]o/i, agravos: "Doença descompressiva, barotrauma de ouvido e de seios da face, osteonecrose asséptica e embolia gasosa" },
    { quando: /radia[çc][ãa]o ionizante|raio[- ]?x|radioativ/i, agravos: "Radiodermite, catarata, depressão medular, efeitos sobre a fertilidade e neoplasias (agente cancerígeno)" },
    { quando: /radia[çc][ãa]o n[ãa]o ionizante|ultravioleta|solar|infravermelh/i, agravos: "Queimadura, ceratoconjuntivite, catarata, envelhecimento cutâneo e câncer de pele" },
    { quando: /vibra[çc][ãa]o de m[ãa]os|vibra[çc][ãa]o localizada/i, agravos: "Síndrome de vibração de mãos e braços: fenômeno de Raynaud ocupacional, neuropatia e osteoartrose de punho e cotovelo" },
    { quando: /vibra[çc][ãa]o/i, agravos: "Lombalgia, discopatia e doença degenerativa da coluna lombar; desconforto e distúrbio vestibular" },
    { quando: /calor|sobrecarga t[ée]rmica/i, agravos: "Exaustão pelo calor, câimbra, síncope, intermação (heat stroke), desidratação, nefrolitíase e agravamento de cardiopatia" },
    { quando: /frio|c[âa]mara fria/i, agravos: "Hipotermia, enregelamento, fenômeno de Raynaud, agravamento de doença reumática e respiratória" },
    { quando: /umidade/i, agravos: "Dermatomicose, dermatite de contato e doença respiratória" },
    { quando: /esgoto|res[íi]duo de servi[çc]os de sa[úu]de/i, agravos: "Hepatites A e B, leptospirose, tétano, parasitoses intestinais, dermatoses e infecção de ferida" },
    { quando: /biol[óo]gic|bact[ée]ria|v[íi]rus|fungo|material biol[óo]gic|paciente/i, agravos: "Hepatites B e C, HIV, tuberculose, influenza, micoses e demais doenças transmissíveis conforme o agente" },
    { quando: /trabalho em altura|queda de n[íi]vel diferente/i, agravos: "Trauma por queda: fratura, traumatismo cranioencefálico e óbito. A vigilância é da aptidão para a tarefa (NR-35)" },
    { quando: /espa[çc]o confinado/i, agravos: "Asfixia, intoxicação aguda, inconsciência súbita e óbito. A vigilância é da aptidão para a tarefa (NR-33)" },
    { quando: /eletricidade|el[ée]tric/i, agravos: "Choque elétrico, queimadura por arco voltaico, fibrilação ventricular e trauma por queda após o choque" },
    { quando: /repetitiv|postur|esfor[çc]o f[íi]sico|levantamento|mobili[áa]rio|ergon[ôo]mic|peso/i, agravos: "Lesões por esforço repetitivo e distúrbios osteomusculares relacionados ao trabalho (LER/DORT): tendinite, tenossinovite, síndrome do túnel do carpo, epicondilite, bursite, cervicalgia e lombalgia" },
    { quando: /ass[ée]dio|sobrecarga|jornada|press[ãa]o por|ritmo|viol[êe]ncia|noturn|turno/i, agravos: "Transtornos mentais relacionados ao trabalho: episódio depressivo, transtorno de ansiedade, reação ao estresse grave, síndrome de burnout e transtorno do ciclo sono-vigília" },
];

/** Agravo esperado quando o perigo não casa com nenhuma linha da tabela. */
const AGRAVOS_POR_TIPO: Record<TipoRiscoSst, string> = {
    FISICO: "Agravos conforme o agente físico e a intensidade da exposição, a definir pelo médico coordenador",
    QUIMICO: "Intoxicação aguda ou crônica, dermatose e irritação de mucosas conforme o agente e a via de absorção",
    BIOLOGICO: "Doença infecciosa ou parasitária conforme o agente biológico presente na atividade",
    ERGONOMICO: "Distúrbios osteomusculares relacionados ao trabalho e fadiga",
    ACIDENTE: "Lesão traumática decorrente do evento; o controle é pelo plano de ação do PGR, sem exame específico",
    PSICOSSOCIAL: "Sofrimento mental relacionado ao trabalho, fadiga e absenteísmo",
};

/** Possíveis agravos à saúde do risco, para o item 7.5.4 "a" do documento. */
export function agravosPossiveis(risco: { tipo: TipoRiscoSst; perigo: string }): string {
    const linha = AGRAVOS_POR_PERIGO.find((a) => a.quando.test(risco.perigo));
    return linha ? linha.agravos : AGRAVOS_POR_TIPO[risco.tipo];
}

// ─── Atividades críticas (NR-07, item 7.5.3) ───────────────────────────────

/**
 * Atividades críticas são, no glossário da NR-07, "aquelas que exijam
 * avaliação médica específica para definir a aptidão do empregado", e o
 * item 7.5.3 manda o PCMSO incluir essa avaliação, considerando as
 * patologias que possam impedir o exercício da atividade com segurança.
 *
 * A lista sai do inventário do PGR, pelo mesmo princípio do resto do
 * módulo: o documento só afirma o que foi levantado. Cada linha cita o
 * item da norma que exige a avaliação, quando a norma específica o traz.
 */
export interface AtividadeCritica {
    rotulo: string;
    base: string;
    /** o que o médico tem de investigar para definir a aptidão */
    investigar: string;
    /** termos do perigo ou da fonte, em minúsculas e sem acento */
    termos: string[];
}

export const ATIVIDADES_CRITICAS: AtividadeCritica[] = [
    {
        rotulo: "Trabalho em altura",
        base: "NR-35, itens 35.4.4 e 35.4.4.1",
        investigar:
            "Patologias que possam originar mal súbito e queda: epilepsia e outras crises convulsivas, arritmia, cardiopatia descompensada, hipertensão não controlada, diabetes com hipoglicemia de repetição, vertigem e labirintopatia, deficit visual não corrigido, uso de medicação sedativa e transtornos que comprometam o equilíbrio ou a atenção, considerados também os fatores psicossociais. A aptidão é consignada no ASO.",
        termos: ["altura", "queda de nivel", "andaime", "telhado", "escada", "plataforma elevatoria", "cobertura"],
    },
    {
        rotulo: "Trabalho em espaço confinado",
        base: "NR-33, item 33.3.4.1",
        investigar:
            "Exames específicos para a função, incluídos os fatores de risco psicossociais, com emissão do ASO: claustrofobia e transtornos de ansiedade, pneumopatia e deficit de função respiratória que impeça o uso de proteção respiratória, cardiopatia, crise convulsiva e qualquer condição que dificulte o resgate.",
        termos: ["espaco confinado", "silo", "galeria", "poco", "caixa de inspecao", "tanque"],
    },
    {
        rotulo: "Serviços em instalações elétricas",
        base: "NR-10, item 10.7.5",
        investigar:
            "Exame de saúde compatível com a atividade, registrado em prontuário: crise convulsiva, arritmia, uso de marca-passo, deficit visual e auditivo não corrigido, condição que comprometa o equilíbrio e, nos serviços em altura, as patologias do trabalho em altura.",
        termos: ["eletric", "energia eletrica", "choque", "alta tensao", "baixa tensao", "painel eletrico"],
    },
    {
        rotulo: "Operação de máquinas e de equipamentos de movimentação de carga",
        base: "NR-07, item 7.5.3 (com as NR-11 e NR-12)",
        investigar:
            "Acuidade visual e auditiva, visão de profundidade, tempo de reação, crise convulsiva, sonolência excessiva, uso de medicação que reduza a atenção e condição osteomuscular que impeça a operação segura.",
        termos: ["empilhadeira", "ponte rolante", "talha", "guindaste", "movimentacao de carga", "icamento", "prensa", "injetora", "torno"],
    },
    {
        rotulo: "Condução de veículo a serviço da organização",
        base: "NR-07, item 7.5.3",
        investigar:
            "Acuidade visual, campo visual, audição, crise convulsiva, apneia do sono e sonolência diurna, cardiopatia, diabetes descompensado e uso de medicação sedativa; aptidão compatível com a categoria da habilitação.",
        termos: ["direcao de veiculo", "motorista", "conducao de veiculo", "motocicleta", "caminhao", "empilhadeira"],
    },
    {
        rotulo: "Trabalho sob condições hiperbáricas",
        base: "NR-07, Anexo IV (condições hiperbáricas)",
        investigar:
            "Avaliação específica do Anexo IV, com os exames nele previstos e investigação de doença descompressiva prévia; é vedada a atividade a quem não cumprir os requisitos do anexo.",
        termos: ["hiperbaric", "ar comprimido", "mergulh", "tubulao", "camara de trabalho"],
    },
    {
        rotulo: "Exposição a radiação ionizante",
        base: "NR-07, item 7.5.3 (com a NR-15, Anexo 5)",
        investigar:
            "Avaliação definida pelo médico responsável pelo PCMSO — usualmente hemograma completo com contagem de plaquetas —, associada ao acompanhamento dosimétrico individual mantido pela área de proteção radiológica.",
        termos: ["radiacao ionizante", "raio x", "raios x", "gamagrafia", "radiografia industrial"],
    },
];

const semAcentoPcmso = (s: string) =>
    s
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();

/**
 * Atividades críticas que o inventário deste PGR revela, com o perigo que
 * as revelou. Sem perigo correspondente não entra: um PCMSO que afirma
 * avaliar trabalho em altura onde não há altura é falso.
 */
export function atividadesCriticasDoInventario(
    riscos: { perigo: string; fonteGeradora?: string | null }[],
): { atividade: AtividadeCritica; motivo: string }[] {
    const saida: { atividade: AtividadeCritica; motivo: string }[] = [];
    for (const atividade of ATIVIDADES_CRITICAS) {
        const achado = riscos.find((r) => {
            const texto = semAcentoPcmso(`${r.perigo} ${r.fonteGeradora ?? ""}`);
            return atividade.termos.some((t) => texto.includes(t));
        });
        if (achado) saida.push({ atividade, motivo: `Inventário registra "${achado.perigo}".` });
    }
    return saida;
}

export interface LinhaDaGradeDeExames {
    /** "Todos os trabalhadores" ou "Setor / cargo" */
    publico: string;
    exame: string;
    naturezas: TipoExameSst[];
    periodicidade: string;
    obrigatorio: boolean;
    baseLegal: string | null;
}

/**
 * Grade consolidada de exames: uma linha por exame e público, com as
 * naturezas marcadas. É o quadro que o auditor lê primeiro — a tela mostra
 * exame por grupo, mas o documento precisa do resumo numa página.
 */
export function gradeDeExames(
    exames: {
        exame: string;
        naturezas: TipoExameSst[];
        periodicidadeMeses: number | null;
        periodicidadeTexto: string | null;
        obrigatorio: boolean;
        baseLegal: string | null;
        ghe?: { setor: string; cargo: string } | null;
    }[],
): LinhaDaGradeDeExames[] {
    return exames
        .map((e) => ({
            publico: e.ghe ? `${e.ghe.setor} / ${e.ghe.cargo}` : "Todos os trabalhadores",
            exame: e.exame,
            naturezas: e.naturezas,
            periodicidade: periodicidadeEmTexto(e.periodicidadeMeses, e.periodicidadeTexto),
            obrigatorio: e.obrigatorio,
            baseLegal: e.baseLegal,
        }))
        .sort((a, b) => {
            const geralA = a.publico === "Todos os trabalhadores" ? 0 : 1;
            const geralB = b.publico === "Todos os trabalhadores" ? 0 : 1;
            if (geralA !== geralB) return geralA - geralB;
            if (a.publico !== b.publico) return a.publico.localeCompare(b.publico, "pt-BR");
            return a.exame.localeCompare(b.exame, "pt-BR");
        });
}
