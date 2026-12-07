/**
 * Requisitos da NR-17 que a AEP/AET verifica, um por item da norma.
 *
 * Fonte: texto da NR-17 (edição de 2023, última alteração: Portaria MTP
 * 4.219/2022) e do seu Anexo II (teleatendimento/telemarketing), lidos do
 * original. Cada requisito cita o item exato, para o laudo poder ser
 * conferido contra a norma; o texto é um resumo do que verificar, não a
 * transcrição.
 *
 * `automatico`: o resultado sai de um número medido na situação (60 cm, 65
 * dB(A), 18–25 °C, jornada, pausas, treinamento), em dominio.ts. Esses
 * requisitos não são marcados à mão — marcar "atende" com a medição acima do
 * limite seria o laudo contradizer a si mesmo.
 */

import type { HierarquiaControleSst } from "@prisma/client";

export type GrupoNr17 = "ORGANIZACAO" | "CARGAS" | "MOBILIARIO" | "EQUIPAMENTOS" | "CONFORTO" | "TELEATENDIMENTO";

/**
 * Quando o requisito vale:
 *  - sempre:  toda situação de trabalho
 *  - cargas:  só onde há levantamento/transporte não eventual (17.5)
 *  - atencao: só onde a atividade exige solicitação intelectual e atenção
 *             constantes em ambiente interno (17.8.4, "caput")
 *  - tele:    só em teleatendimento/telemarketing (Anexo II)
 */
export type EscopoNr17 = "sempre" | "cargas" | "atencao" | "tele";

export interface ItemNr17 {
    chave: string;
    grupo: GrupoNr17;
    norma: string;
    texto: string;
    hierarquia: HierarquiaControleSst;
    escopo: EscopoNr17;
    automatico?: boolean;
}

export const ROTULO_GRUPO: Record<GrupoNr17, string> = {
    ORGANIZACAO: "Organização do trabalho (17.4)",
    CARGAS: "Levantamento, transporte e descarga de cargas (17.5)",
    MOBILIARIO: "Mobiliário dos postos de trabalho (17.6)",
    EQUIPAMENTOS: "Máquinas, equipamentos e ferramentas manuais (17.7)",
    CONFORTO: "Condições de conforto no ambiente (17.8)",
    TELEATENDIMENTO: "Teleatendimento/telemarketing (Anexo II)",
};

export const GRUPOS: GrupoNr17[] = ["ORGANIZACAO", "CARGAS", "MOBILIARIO", "EQUIPAMENTOS", "CONFORTO", "TELEATENDIMENTO"];

const item = (
    chave: string,
    grupo: GrupoNr17,
    norma: string,
    texto: string,
    hierarquia: HierarquiaControleSst,
    escopo: EscopoNr17 = "sempre",
    automatico = false,
): ItemNr17 => ({ chave, grupo, norma, texto, hierarquia, escopo, ...(automatico ? { automatico } : {}) });

const nr = (it: string) => `NR-17, item ${it}`;
const an = (it: string) => `NR-17, Anexo II, item ${it}`;

export const ITENS_NR17: ItemNr17[] = [
    // ── 17.4 organização do trabalho ───────────────────────────────────────
    item("17.4.1", "ORGANIZACAO", nr("17.4.1"), "A organização do trabalho considera normas de produção, modo operatório, exigência de tempo, ritmo, conteúdo das tarefas e aspectos cognitivos.", "ADMINISTRATIVA"),
    item("17.4.2", "ORGANIZACAO", nr("17.4.2"), "Onde há sobrecarga muscular estática ou dinâmica de tronco, pescoço, cabeça ou membros, há medidas técnicas, organizacionais ou administrativas para eliminá-la ou reduzi-la.", "ENGENHARIA"),
    item("17.4.3", "ORGANIZACAO", nr("17.4.3"), "Há medidas que evitam, de forma contínua e repetitiva: posturas extremas ou nocivas, movimentos bruscos de impacto, uso excessivo de força, frequência de movimentos nociva, vibrações (NR-09, Anexo I) e exigência cognitiva que comprometa a saúde.", "ENGENHARIA"),
    item("17.4.3.1", "ORGANIZACAO", nr("17.4.3.1"), "As medidas de prevenção incluem duas ou mais alternativas: pausas, alternância de atividades, alteração da forma de execução ou outras medidas técnicas.", "ADMINISTRATIVA", "sempre", true),
    item("17.4.3.2-a", "ORGANIZACAO", nr('17.4.3.2, alínea "a"'), "A introdução das pausas não vem acompanhada de aumento da cadência individual.", "ADMINISTRATIVA", "sempre", true),
    item("17.4.3.2-b", "ORGANIZACAO", nr('17.4.3.2, alínea "b"'), "As pausas são usufruídas fora dos postos de trabalho.", "ADMINISTRATIVA", "sempre", true),
    item("17.4.3.3", "ORGANIZACAO", nr("17.4.3.3"), "É assegurada a saída do posto para as necessidades fisiológicas, independentemente das pausas.", "ADMINISTRATIVA"),
    item("17.4.4", "ORGANIZACAO", nr("17.4.4"), "O sistema de avaliação de desempenho para fins de remuneração e vantagens leva em conta as repercussões sobre a saúde.", "ADMINISTRATIVA"),
    item("17.4.5", "ORGANIZACAO", nr("17.4.5"), "A concepção do posto considera fatores organizacionais e ambientais, a natureza da tarefa e facilita a alternância de posturas.", "ENGENHARIA"),
    item("17.4.6", "ORGANIZACAO", nr("17.4.6"), "Os espaços de trabalho e de circulação permitem mover os segmentos corporais livremente, sem posturas extremas ou nocivas.", "ENGENHARIA"),
    item("17.4.7", "ORGANIZACAO", nr("17.4.7"), "Os superiores diretos são orientados a facilitar a compreensão das atribuições, manter o diálogo, facilitar o trabalho em equipe e estimular tratamento justo e respeitoso (dispensado a quem tem até 10 empregados — 17.4.7.1).", "ADMINISTRATIVA"),

    // ── 17.5 cargas ─────────────────────────────────────────────────────────
    item("17.5.1", "CARGAS", nr("17.5.1"), "Não se exige nem admite transporte manual de carga cujo peso possa comprometer a saúde ou a segurança.", "ENGENHARIA", "cargas"),
    item("17.5.1.1", "CARGAS", nr("17.5.1.1"), "A carga é reduzida para trabalhadora mulher e para trabalhador menor, nas atividades permitidas por lei.", "ADMINISTRATIVA", "cargas"),
    item("17.5.2-a", "CARGAS", nr('17.5.2, alínea "a"'), "Pega e depósito organizados (cargas, acessos, espaços, alturas) de modo a não exigir flexões, extensões e rotações excessivas do tronco.", "ENGENHARIA", "cargas"),
    item("17.5.2-b", "CARGAS", nr('17.5.2, alínea "b"'), "Cargas e equipamentos o mais próximo possível do trabalhador, com espaço para os pés.", "ENGENHARIA", "cargas"),
    item("17.5.2.1", "CARGAS", nr("17.5.2.1"), "É vedado o levantamento não eventual quando o alcance horizontal da pega passa de 60 cm do corpo.", "ENGENHARIA", "cargas", true),
    item("17.5.3", "CARGAS", nr("17.5.3"), "No transporte por impulsão ou tração (carros, vagonetes) observam-se carga, frequência, pega e distância percorrida.", "ENGENHARIA", "cargas"),
    item("17.5.4", "CARGAS", nr("17.5.4"), "Há uma ou mais medidas: meios técnicos facilitadores, ajuste de peso e tamanho, limite de duração/frequência, redução de distâncias, alternância ou pausas em períodos de até duas horas.", "ENGENHARIA", "cargas"),
    item("17.5.5", "CARGAS", nr("17.5.5"), "Quem transporta carga manualmente de forma não eventual recebe orientação sobre levantamento, carregamento e deposição.", "ADMINISTRATIVA", "cargas"),

    // ── 17.6 mobiliário ─────────────────────────────────────────────────────
    item("17.6.1", "MOBILIARIO", nr("17.6.1"), "O mobiliário tem regulagem em um ou mais elementos, adaptável às medidas antropométricas do conjunto dos trabalhadores e à natureza do trabalho.", "ENGENHARIA"),
    item("17.6.2", "MOBILIARIO", nr("17.6.2"), "Quando o trabalho permite alternar a posição de pé e sentada, o posto favorece a alternância.", "ENGENHARIA"),
    item("17.6.3-a", "MOBILIARIO", nr('17.6.3, alínea "a"'), "Plano de trabalho com dimensões que não geram amplitudes articulares excessivas nem posturas nocivas.", "ENGENHARIA"),
    item("17.6.3-b", "MOBILIARIO", nr('17.6.3, alínea "b"'), "Altura e superfície do plano compatíveis com a atividade, a distância olhos–campo de trabalho e a altura do assento.", "ENGENHARIA"),
    item("17.6.3-c", "MOBILIARIO", nr('17.6.3, alínea "c"'), "Área de trabalho dentro da zona de alcance manual e de fácil visualização.", "ENGENHARIA"),
    item("17.6.3-d", "MOBILIARIO", nr('17.6.3, alínea "d"'), "Trabalho sentado: espaço para pernas e pés sob o plano, com a região plantar completamente posicionada.", "ENGENHARIA"),
    item("17.6.3-e", "MOBILIARIO", nr('17.6.3, alínea "e"'), "Trabalho em pé: espaço para os pés na base do plano, para aproximar-se do ponto de operação.", "ENGENHARIA"),
    item("17.6.4", "MOBILIARIO", nr("17.6.4"), "Apoio para os pés quando o trabalhador não consegue manter a planta dos pés completamente apoiada no piso.", "ENGENHARIA"),
    item("17.6.5", "MOBILIARIO", nr("17.6.5"), "Pedais e comandos de pé com posicionamento e dimensões de fácil alcance.", "ENGENHARIA"),
    item("17.6.6-a", "MOBILIARIO", nr('17.6.6, alínea "a"'), "Assento com altura ajustável à estatura do trabalhador e à função.", "ENGENHARIA"),
    item("17.6.6-b", "MOBILIARIO", nr('17.6.6, alínea "b"'), "Sistemas de ajuste e manuseio do assento acessíveis.", "ENGENHARIA"),
    item("17.6.6-c", "MOBILIARIO", nr('17.6.6, alínea "c"'), "Base do assento com pouca ou nenhuma conformação.", "ENGENHARIA"),
    item("17.6.6-d", "MOBILIARIO", nr('17.6.6, alínea "d"'), "Borda frontal do assento arredondada.", "ENGENHARIA"),
    item("17.6.6-e", "MOBILIARIO", nr('17.6.6, alínea "e"'), "Encosto adaptado ao corpo para proteção da região lombar.", "ENGENHARIA"),
    item("17.6.7", "MOBILIARIO", nr("17.6.7"), "Trabalho em pé: há assentos com encosto para descanso, onde possam ser usados nas pausas.", "ENGENHARIA"),

    // ── 17.7 máquinas, equipamentos e ferramentas ───────────────────────────
    item("17.7.1", "EQUIPAMENTOS", nr("17.7.1"), "Máquinas e equipamentos atendem à NR-12 e ao capítulo 17.7.", "ENGENHARIA"),
    item("17.7.2.1", "EQUIPAMENTOS", nr("17.7.2.1"), "Painel de controle e comandos posicionados para facilitar acesso, manejo seguro e visibilidade da informação do processo.", "ENGENHARIA"),
    item("17.7.3", "EQUIPAMENTOS", nr("17.7.3"), "Equipamentos com terminal de vídeo permitem ao trabalhador ajustá-los conforme a tarefa.", "ENGENHARIA"),
    item("17.7.3.1", "EQUIPAMENTOS", nr("17.7.3.1"), "Mobilidade suficiente para ajustar a tela à iluminação, sem reflexos, e com ângulos corretos de visibilidade.", "ENGENHARIA"),
    item("17.7.3.2", "EQUIPAMENTOS", nr("17.7.3.2"), "Computador portátil de uso não eventual: há forma de adaptar teclado, mouse ou tela às medidas do trabalhador.", "ENGENHARIA"),
    item("17.7.4", "EQUIPAMENTOS", nr("17.7.4"), "Equipamentos e ferramentas manuais pesados têm dispositivo de sustentação, ou outra medida de prevenção.", "ENGENHARIA"),
    item("17.7.5", "EQUIPAMENTOS", nr("17.7.5"), "Ferramentas manuais fáceis de usar e sem arestas ou quinas vivas que comprimam a palma ou os dedos.", "ENGENHARIA"),
    item("17.7.6", "EQUIPAMENTOS", nr("17.7.6"), "Tipo, formato e textura da empunhadura apropriados à tarefa e ao uso de luvas.", "ENGENHARIA"),

    // ── 17.8 conforto ──────────────────────────────────────────────────────
    item("17.8.1", "CONFORTO", nr("17.8.1"), "Há iluminação natural ou artificial, geral ou suplementar, apropriada à natureza da atividade.", "ENGENHARIA"),
    item("17.8.2", "CONFORTO", nr("17.8.2"), "Iluminação projetada para evitar ofuscamento, reflexos incômodos, sombras e contrastes excessivos.", "ENGENHARIA"),
    item("17.8.3", "CONFORTO", nr("17.8.3"), "Ambientes internos atendem aos níveis mínimos de iluminamento da NHO 11 da Fundacentro (versão 2018). O nível medido, em lux, vai no relatório da medição.", "ENGENHARIA"),
    item("17.8.4.1", "CONFORTO", nr("17.8.4.1"), "Há medidas de controle do ruído para conforto acústico em ambientes que exigem atenção constante.", "ENGENHARIA", "atencao"),
    item("17.8.4.1.2", "CONFORTO", nr("17.8.4.1.2"), "Ruído de fundo de até 65 dB(A), nível equivalente em A, circuito Slow, quando não há norma técnica oficial específica para o ambiente.", "ENGENHARIA", "atencao", true),
    item("17.8.4.2", "CONFORTO", nr("17.8.4.2"), "Há controle de temperatura, velocidade do ar e umidade; em ambiente climatizado, temperatura do ar entre 18 e 25 °C.", "ENGENHARIA", "atencao", true),
    item("17.8.4.2.1", "CONFORTO", nr("17.8.4.2.1"), "Controle da ventilação para minimizar correntes de ar aplicadas diretamente sobre os trabalhadores.", "ENGENHARIA", "atencao"),

    // ── Anexo II: teleatendimento ──────────────────────────────────────────
    item("A2-6.3", "TELEATENDIMENTO", an("6.3"), "Tempo efetivo em teleatendimento de no máximo 6 horas por dia, incluídas as pausas.", "ADMINISTRATIVA", "tele", true),
    item("A2-6.3.1", "TELEATENDIMENTO", an("6.3.1"), "Mesmo com prorrogação legal, até 36 horas semanais de tempo efetivo em teleatendimento.", "ADMINISTRATIVA", "tele", true),
    item("A2-6.4.1", "TELEATENDIMENTO", an("6.4.1"), "Duas pausas de 10 minutos contínuos, fora do posto, após os primeiros e antes dos últimos 60 minutos de trabalho.", "ADMINISTRATIVA", "tele", true),
    item("A2-6.4.2", "TELEATENDIMENTO", an("6.4.2"), "Intervalo para repouso e alimentação de 20 minutos.", "ADMINISTRATIVA", "tele", true),
    item("A2-6.4.3", "TELEATENDIMENTO", an("6.4.3"), "Até 4 horas diárias de trabalho efetivo: uma pausa contínua de 10 minutos.", "ADMINISTRATIVA", "tele", true),
    item("A2-6.4.4", "TELEATENDIMENTO", an("6.4.4"), "As pausas são registradas em meio impresso ou eletrônico, acessível ao trabalhador (6.4.4.2) e à fiscalização (6.4.4.1).", "ADMINISTRATIVA", "tele"),
    item("A2-6.4.5", "TELEATENDIMENTO", an("6.4.5"), "Pausa garantida logo após atendimento com ameaça, abuso verbal, agressão ou especialmente desgastante.", "ADMINISTRATIVA", "tele"),
    item("A2-6.11", "TELEATENDIMENTO", an("6.11"), "A organização não exige a observância estrita de script e não imputa ao operador tempos ou interrupções que não dependem dele.", "ADMINISTRATIVA", "tele"),
    item("A2-7.1.2.1", "TELEATENDIMENTO", an("7.1.2.1"), "Treinamento inicial de 4 horas na admissão e periódico a cada 6 meses.", "ADMINISTRATIVA", "tele", true),
    item("A2-7.1.2.2", "TELEATENDIMENTO", an("7.1.2.2"), "Há distribuição de material didático com o conteúdo do treinamento.", "ADMINISTRATIVA", "tele"),
    item("A2-7.1.2.3", "TELEATENDIMENTO", an("7.1.2.3"), "O treinamento é feito durante a jornada de trabalho.", "ADMINISTRATIVA", "tele"),
];

export const ITEM_POR_CHAVE = new Map(ITENS_NR17.map((i) => [i.chave, i]));
