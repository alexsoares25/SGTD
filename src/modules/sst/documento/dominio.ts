import type { HierarquiaControleSst, MotivoRevisaoSst, StatusAcaoSst, TipoRiscoSst } from "@prisma/client";

import { acaoAtrasada, classeDoRisco, PRIORIDADE_CLASSE } from "../dominio";

/**
 * O conteúdo escrito do PGR: as seções que a NR-01 exige do documento e que
 * não saem do inventário.
 *
 * Por que está aqui e não no JSX da página: é texto normativo, com citação
 * do item que o obriga, e muda quando a norma muda — não quando o layout
 * muda. Fica num módulo sem React para poder ser lido pelos testes, que é
 * o que garante que uma seção obrigatória não suma numa refatoração de
 * tela. O que é específico do cliente (metodologia, observações, plano de
 * emergência) continua vindo do banco; o que é da norma está aqui.
 *
 * Referências: NR-01 (Portaria MTP 423/2021, com as alterações da Portaria
 * MTE 1.419/2024), itens 1.4, 1.5.3, 1.5.4, 1.5.5, 1.5.6 e 1.5.7.
 */

export interface Secao {
    titulo: string;
    base: string;
    itens: string[];
}

/** 1.4.1 e 1.4.2: o que cabe a cada parte. É seção de todo PGR do mercado. */
export const RESPONSABILIDADES: Secao[] = [
    {
        titulo: "Da organização",
        base: "NR-01, item 1.4.1",
        itens: [
            "Evitar os riscos ocupacionais que possam ser originados no trabalho.",
            "Identificar os perigos e adotar medidas de prevenção para eliminar, reduzir ou controlar os riscos ocupacionais sempre que não for possível evitá-los.",
            "Elaborar ordens de serviço sobre segurança e saúde no trabalho, dando ciência aos trabalhadores.",
            "Informar aos trabalhadores os riscos ocupacionais existentes nos locais de trabalho, os meios para prevenir e limitar tais riscos e as medidas adotadas pela organização.",
            "Informar aos trabalhadores os resultados dos exames médicos e dos exames complementares, e os resultados das avaliações ambientais realizadas nos locais de trabalho.",
            "Permitir que representantes dos trabalhadores acompanhem a fiscalização dos preceitos legais e regulamentares sobre segurança e saúde no trabalho.",
            "Implementar medidas de prevenção segundo a ordem de prioridade da hierarquia de controle, documentando a inviabilidade técnica quando uma medida de nível superior não for adotada.",
            "Manter o inventário de riscos ocupacionais e o plano de ação atualizados e à disposição da inspeção do trabalho e dos trabalhadores.",
        ],
    },
    {
        titulo: "Dos gestores, supervisores e encarregados",
        base: "NR-01, item 1.4.1 (desdobramento na linha hierárquica)",
        itens: [
            "Fazer cumprir, na área sob sua responsabilidade, as medidas de prevenção previstas neste programa.",
            "Assegurar que o trabalhador só execute a tarefa depois de treinado, habilitado e autorizado quando a norma específica o exigir.",
            "Interromper a atividade diante de condição de risco grave e iminente e comunicar o fato ao SESMT ou à área responsável.",
            "Garantir o fornecimento, a guarda, a higienização e a substituição dos equipamentos de proteção, e exigir o seu uso.",
            "Participar da investigação de acidentes e de doenças relacionadas ao trabalho ocorridas na sua área.",
        ],
    },
    {
        titulo: "Dos trabalhadores",
        base: "NR-01, item 1.4.2",
        itens: [
            "Cumprir as disposições legais e regulamentares sobre segurança e saúde no trabalho, inclusive as ordens de serviço expedidas pela organização.",
            "Submeter-se aos exames médicos previstos no PCMSO.",
            "Colaborar com a organização na aplicação da norma regulamentadora.",
            "Usar o equipamento de proteção individual fornecido pela organização, guardá-lo e conservá-lo, e comunicar qualquer alteração que o torne impróprio para uso.",
            "Comunicar ao superior imediato as situações que considerar de risco para a sua segurança e saúde ou a de terceiros.",
        ],
    },
];

/** Vocabulário do programa. O auditor cobra que o documento defina o que usa. */
export const TERMOS_E_DEFINICOES: { termo: string; definicao: string }[] = [
    { termo: "Perigo", definicao: "Fonte com o potencial de causar lesão ou agravo à saúde (NR-01, item 1.2.1)." },
    { termo: "Risco ocupacional", definicao: "Combinação da probabilidade de ocorrer lesão ou agravo à saúde e da severidade dessa lesão ou agravo." },
    { termo: "Evento perigoso", definicao: "Ocorrência que pode causar lesão ou agravo à saúde, tenha ela acontecido ou não." },
    { termo: "GHE — grupo homogêneo de exposição", definicao: "Conjunto de trabalhadores que experimentam exposição semelhante, de modo que o resultado da avaliação de qualquer um represente a exposição de todos. Também chamado GES (grupo de exposição similar)." },
    { termo: "Inventário de riscos ocupacionais", definicao: "Documento que consolida a identificação dos perigos e a avaliação dos riscos (NR-01, item 1.5.7.3)." },
    { termo: "Plano de ação", definicao: "Documento que indica as medidas de prevenção a implementar, com prazo, responsável e forma de aferição (NR-01, item 1.5.5.2)." },
    { termo: "Medida de prevenção", definicao: "Ação adotada para eliminar o perigo, reduzir o risco ou controlar a exposição, segundo a hierarquia da NR-01, item 1.4.1 'g'." },
    { termo: "Nível de risco", definicao: "Produto da probabilidade pela severidade, usado para classificar e priorizar o tratamento." },
    { termo: "Risco grave e iminente", definicao: "Situação que possa causar acidente ou doença com lesão grave, ainda que não haja exposição imediata." },
    { termo: "Agente nocivo", definicao: "Agente do Anexo IV do Decreto 3.048/1999, cuja exposição é informada ao eSocial no evento S-2240 com o código da Tabela 24." },
];

/** 1.5.7: guarda e acesso. O prazo de 20 anos é cobrado em fiscalização. */
export const REGISTRO_DE_DADOS: Secao = {
    titulo: "Registro, manutenção e divulgação dos dados",
    base: "NR-01, itens 1.5.7.1 a 1.5.7.4",
    itens: [
        "Os documentos que compõem o PGR ficam arquivados por no mínimo 20 anos, ou pelo prazo estabelecido em norma específica.",
        "O inventário de riscos ocupacionais e o plano de ação ficam disponíveis aos trabalhadores, aos seus representantes e à inspeção do trabalho.",
        "Os dados são mantidos de forma a permitir o rastreamento das alterações, com registro das datas e dos responsáveis por cada revisão.",
        "As informações sobre os riscos e as medidas de prevenção são divulgadas aos trabalhadores em linguagem compreensível, por ordem de serviço e nos treinamentos.",
    ],
};

/** 1.5.4.4.2 e 1.5.4.4.5: quando o programa tem de ser revisto. */
export const AVALIACAO_PERIODICA: Secao = {
    titulo: "Avaliação periódica e revisão do programa",
    base: "NR-01, itens 1.5.4.4.2, 1.5.4.4.5 e 1.5.7.3.2",
    itens: [
        "O inventário de riscos é revisto a cada dois anos, ou a cada três anos quando a organização adota norma de sistema de gestão de SST certificada.",
        "A revisão é antecipada quando houver alteração nos processos, nos ambientes, nos métodos de trabalho ou na organização do trabalho que implique mudança na exposição.",
        "A revisão é antecipada após acidente ou doença relacionada ao trabalho, e quando a análise do plano de ação mostrar que as medidas adotadas não foram eficazes.",
        "A análise global do programa é feita ao menos uma vez por ano, avaliando o cumprimento do plano de ação e a necessidade de novas medidas.",
    ],
};

/**
 * Programas e normas que a presença de certos perigos no inventário torna
 * obrigatórios. Serve para o documento dizer, com base no que foi
 * levantado, o que mais a organização tem de manter — é a seção
 * "programas específicos" dos PGRs do mercado, só que derivada do
 * inventário e não copiada de um modelo.
 *
 * A busca é por palavra no texto do perigo e da fonte geradora, em
 * minúsculas e sem acento: o inventário é escrito por gente, e "espaço
 * confinado" aparece como "espaco confinado", "Espaço Confinado" e
 * "entrada em espaço confinado".
 */
export interface ProgramaAplicavel {
    norma: string;
    titulo: string;
    exigencia: string;
    /** termos que disparam a inclusão (já sem acento, em minúsculas) */
    termos: string[];
    /** tipos de risco que, sozinhos, já disparam */
    tipos?: TipoRiscoSst[];
}

export const PROGRAMAS: ProgramaAplicavel[] = [
    {
        norma: "NR-06",
        titulo: "Equipamento de proteção individual",
        exigencia: "Ficha de entrega de EPI por trabalhador, com CA, data e assinatura; treinamento de uso, guarda e higienização; substituição quando danificado ou vencido.",
        termos: [],
        tipos: [],
    },
    {
        norma: "NR-07",
        titulo: "PCMSO — Programa de Controle Médico de Saúde Ocupacional",
        exigencia: "Programa elaborado por médico, com exames por GHE, ASO a cada exame clínico e relatório analítico anual.",
        termos: [],
        tipos: [],
    },
    {
        norma: "NR-09",
        titulo: "Avaliação e controle das exposições a agentes físicos, químicos e biológicos",
        exigencia: "Avaliação quantitativa quando o reconhecimento qualitativo não bastar; comparação com os limites de exposição; monitoramento periódico.",
        termos: [],
        tipos: ["FISICO", "QUIMICO", "BIOLOGICO"],
    },
    {
        norma: "NR-10",
        titulo: "Segurança em instalações e serviços em eletricidade",
        exigencia: "Prontuário das instalações elétricas, treinamento básico de 40 h (e complementar SEP quando aplicável), autorização formal do trabalhador e procedimentos de desenergização.",
        termos: ["eletric", "energia eletrica", "choque", "alta tensao", "baixa tensao", "painel eletrico"],
    },
    {
        norma: "NR-11",
        titulo: "Transporte, movimentação, armazenagem e manuseio de materiais",
        exigencia: "Operador de equipamento de movimentação habilitado e identificado por crachá; sinalização das áreas de circulação.",
        termos: ["empilhadeira", "ponte rolante", "talha", "guindaste", "movimentacao de carga", "icamento"],
    },
    {
        norma: "NR-12",
        titulo: "Segurança no trabalho em máquinas e equipamentos",
        exigencia: "Apreciação de risco por máquina, proteções fixas e móveis intertravadas, dispositivo de parada de emergência e procedimento de bloqueio para manutenção.",
        termos: ["maquina", "prensa", "torno", "esmeril", "serra", "injetora", "equipamento movel", "parte movel"],
    },
    {
        norma: "NR-15",
        titulo: "Atividades e operações insalubres",
        exigencia: "Laudo de insalubridade quando a exposição superar o limite de tolerância do anexo correspondente, com caracterização por perícia.",
        termos: ["ruido", "calor", "silica", "benzeno", "poeira", "radiacao", "umidade", "frio", "vibracao"],
    },
    {
        norma: "NR-16",
        titulo: "Atividades e operações perigosas",
        exigencia: "Laudo de periculosidade para inflamáveis, explosivos, energia elétrica, radiações ionizantes, motocicleta e exposição a roubos.",
        termos: ["inflamavel", "explosiv", "combustivel", "motocicleta", "radiacao ionizante", "vigilancia patrimonial"],
    },
    {
        norma: "NR-17",
        titulo: "Ergonomia",
        exigencia: "Avaliação ergonômica preliminar e, quando esta indicar, análise ergonômica do trabalho (AET) com plano de ação.",
        termos: [],
        tipos: ["ERGONOMICO"],
    },
    {
        norma: "NR-18",
        titulo: "Segurança e saúde no trabalho na indústria da construção",
        exigencia: "Programa de Gerenciamento de Riscos da obra, com projeto das proteções coletivas e cronograma de implantação por etapa.",
        termos: ["obra", "canteiro", "andaime", "escavacao", "alvenaria", "concretagem", "construcao"],
    },
    {
        norma: "NR-20",
        titulo: "Inflamáveis e combustíveis",
        exigencia: "Classificação da instalação, prontuário, plano de resposta a emergências e capacitação específica por classe.",
        termos: ["inflamavel", "combustivel", "glp", "diesel", "gasolina", "solvente", "tanque"],
    },
    {
        norma: "NR-33",
        titulo: "Segurança e saúde nos trabalhos em espaços confinados",
        exigencia: "Identificação e sinalização dos espaços, permissão de entrada e trabalho (PET), supervisor de entrada, vigia e monitoramento contínuo da atmosfera.",
        termos: ["espaco confinado", "tanque", "silo", "galeria", "poco", "caixa de inspecao", "atmosfera"],
    },
    {
        norma: "NR-35",
        titulo: "Trabalho em altura",
        exigencia: "Análise de risco e permissão de trabalho, sistema de proteção contra quedas, capacitação de 8 h com reciclagem bienal e aptidão no ASO.",
        termos: ["altura", "queda de nivel", "andaime", "telhado", "escada", "plataforma elevatoria", "cobertura"],
    },
    {
        norma: "NR-22",
        titulo: "Segurança e saúde ocupacional na mineração",
        exigencia: "PGR da mina com os itens do 22.3.7, plano de emergência, e programas de proteção respiratória e auditiva específicos.",
        termos: ["mina", "mineracao", "lavra", "desmonte", "britagem", "subsolo", "barragem"],
    },
];

const semAcento = (s: string) =>
    s
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();

interface RiscoDoGatilho {
    tipo: TipoRiscoSst;
    perigo: string;
    fonteGeradora?: string | null;
}

/**
 * Primeiro risco do inventário que dispara um gatilho: por palavra no texto
 * do perigo ou da fonte geradora, ou pelo tipo do risco. O termo vence o
 * tipo porque dá um motivo mais específico no documento.
 */
function acharGatilho(riscos: RiscoDoGatilho[], termos: string[], tipos?: TipoRiscoSst[]): RiscoDoGatilho | undefined {
    const porTermo = riscos.find((r) => {
        const texto = semAcento(`${r.perigo} ${r.fonteGeradora ?? ""}`);
        return termos.some((t) => texto.includes(t));
    });
    return porTermo ?? riscos.find((r) => tipos?.includes(r.tipo));
}

/**
 * Normas que o inventário deste PGR torna aplicáveis, com o motivo: o
 * perigo que as puxou. Sem motivo não entra — um PGR que lista toda NR
 * existente não ajuda ninguém.
 */
export function programasAplicaveis(riscos: RiscoDoGatilho[]): { programa: ProgramaAplicavel; motivo: string }[] {
    const saida: { programa: ProgramaAplicavel; motivo: string }[] = [];
    for (const programa of PROGRAMAS) {
        // NR-06 e NR-07 valem sempre que há risco; as demais, por gatilho
        if (programa.termos.length === 0 && (programa.tipos?.length ?? 0) === 0) {
            if (riscos.length) saida.push({ programa, motivo: "Aplicável a toda organização com risco ocupacional inventariado." });
            continue;
        }
        const achado = acharGatilho(riscos, programa.termos, programa.tipos);
        if (achado) saida.push({ programa, motivo: `Inventário registra "${achado.perigo}".` });
    }
    return saida;
}

/**
 * Quadro de EPI por função, como os PGRs do mercado trazem: uma linha por
 * GHE e a lista do que é de uso obrigatório ali, sem repetir o mesmo EPI
 * que aparece em vários riscos do grupo.
 */
export function episPorFuncao(
    ghes: { setor: string; cargo: string; riscos: { episIndicados?: string | null; epis?: { certificadoAprovacao: string; descricao?: string | null }[] }[] }[],
): { setor: string; cargo: string; epis: string[]; cas: string[] }[] {
    return ghes.map((g) => {
        const epis = new Set<string>();
        const cas = new Set<string>();
        for (const r of g.riscos) {
            for (const parte of (r.episIndicados ?? "").split(/[;,\n]/)) {
                const limpo = parte.trim();
                if (limpo) epis.add(limpo);
            }
            for (const e of r.epis ?? []) {
                cas.add(e.descricao?.trim() ? `${e.descricao.trim()} (CA ${e.certificadoAprovacao})` : `CA ${e.certificadoAprovacao}`);
            }
        }
        return { setor: g.setor, cargo: g.cargo, epis: [...epis].sort(), cas: [...cas].sort() };
    });
}

/** Normas de medição citadas no inventário — a seção "técnicas e aparelhagem". */
export function tecnicasDeMedicao(riscos: { tecnicaMedicao?: string | null }[]): string[] {
    const t = new Set<string>();
    for (const r of riscos) if (r.tecnicaMedicao?.trim()) t.add(r.tecnicaMedicao.trim());
    return [...t].sort();
}

export interface AnaliseGlobal {
    total: number;
    concluidas: number;
    emAndamento: number;
    pendentes: number;
    canceladas: number;
    atrasadas: number;
    /** percentual de conclusão sobre as ações que não foram canceladas */
    percentual: number;
    riscosQueExigemAcao: number;
    riscosSemAcao: number;
    conclusao: string;
}

/**
 * Análise global do plano de ação (NR-01, item 1.5.4.4.5): o documento tem
 * de dizer se o que foi planejado saiu do papel, e não só listar as ações.
 * A conclusão é escrita a partir dos números, não digitada — é aí que o
 * documento de modelo costuma mentir.
 */
export function analiseGlobal(
    acoes: { status: StatusAcaoSst; prazo: Date | null; riscoId?: string | null }[],
    riscos: { id: string; probabilidade: number; severidade: number }[],
    agora = new Date(),
): AnaliseGlobal {
    const total = acoes.length;
    const concluidas = acoes.filter((a) => a.status === "CONCLUIDA").length;
    const emAndamento = acoes.filter((a) => a.status === "EM_ANDAMENTO").length;
    const pendentes = acoes.filter((a) => a.status === "PENDENTE").length;
    const canceladas = acoes.filter((a) => a.status === "CANCELADA").length;
    const atrasadas = acoes.filter((a) => acaoAtrasada(a, agora)).length;
    const validas = total - canceladas;
    const percentual = validas > 0 ? Math.round((concluidas / validas) * 100) : 0;

    const exigem = riscos.filter((r) => PRIORIDADE_CLASSE[classeDoRisco(r)] <= 3);
    const comAcao = new Set(acoes.map((a) => a.riscoId).filter(Boolean));
    const riscosSemAcao = exigem.filter((r) => !comAcao.has(r.id)).length;

    const partes: string[] = [];
    if (validas === 0) {
        partes.push("Não há ação em aberto no plano deste programa.");
    } else {
        partes.push(`Das ${validas} ações do plano, ${concluidas} foram concluídas (${percentual}%), ${emAndamento} estão em andamento e ${pendentes} não foram iniciadas.`);
    }
    if (atrasadas > 0) {
        partes.push(`${atrasadas} ${atrasadas === 1 ? "ação está" : "ações estão"} com o prazo vencido, o que exige repactuação de prazo e registro do motivo do atraso.`);
    }
    if (riscosSemAcao > 0) {
        partes.push(`${riscosSemAcao} ${riscosSemAcao === 1 ? "risco de nível moderado ou superior ainda não tem" : "riscos de nível moderado ou superior ainda não têm"} medida de prevenção no plano de ação.`);
    }
    if (atrasadas === 0 && riscosSemAcao === 0 && validas > 0) {
        partes.push(
            percentual === 100
                ? "Todas as medidas planejadas foram implementadas; a eficácia deve ser verificada na próxima avaliação."
                : "Não há ação vencida nem risco relevante descoberto no período avaliado.",
        );
    }

    return { total, concluidas, emAndamento, pendentes, canceladas, atrasadas, percentual, riscosQueExigemAcao: exigem.length, riscosSemAcao, conclusao: partes.join(" ") };
}

/**
 * Quantas ações cada medida da hierarquia recebeu. A NR-01 manda priorizar
 * eliminação sobre EPI (1.4.1 "g"), e o quadro mostra se o plano fez isso
 * ou se empurrou tudo para o EPI.
 */
export function distribuicaoPorHierarquia(acoes: { hierarquia: HierarquiaControleSst }[]): Record<HierarquiaControleSst, number> {
    const base = { ELIMINACAO: 0, SUBSTITUICAO: 0, ENGENHARIA: 0, ADMINISTRATIVA: 0, EPI: 0 } as Record<HierarquiaControleSst, number>;
    for (const a of acoes) base[a.hierarquia] += 1;
    return base;
}

// ─── Preparação para emergências (NR-01, item 1.5.6) ───────────────────────

/**
 * 1.5.6.1 e 1.5.6.2: o PGR tem de trazer os procedimentos de resposta aos
 * cenários de emergência. O texto específico da planta vem do banco
 * (planoEmergencia e recursosEmergencia); o que a norma exige está aqui.
 */
export const EMERGENCIA: Secao = {
    titulo: "Preparação para emergências",
    base: "NR-01, itens 1.5.6.1 e 1.5.6.2",
    itens: [
        "A organização estabelece, implementa e mantém procedimentos de resposta aos cenários de emergência, de acordo com os riscos, as características e as circunstâncias das atividades.",
        "Os procedimentos preveem os meios e os recursos necessários para os primeiros socorros, para o encaminhamento de acidentados e para o abandono do local.",
        "Os procedimentos preveem as medidas necessárias para os cenários de emergência de grande magnitude, quando aplicável.",
        "Os cenários, os recursos e os contatos de acionamento são divulgados aos trabalhadores e verificados em exercício simulado.",
    ],
};

// ─── Capacitação e treinamento (NR-01, item 1.7) ───────────────────────────

/** 1.7: o que vale para todo treinamento, qualquer que seja a norma. */
export const CAPACITACAO: Secao = {
    titulo: "Capacitação e treinamento",
    base: "NR-01, itens 1.7.1 a 1.7.4",
    itens: [
        "O treinamento inicial ocorre antes de o trabalhador iniciar suas funções, ou no prazo que a norma específica fixar.",
        "O treinamento periódico ocorre na periodicidade estabelecida na norma específica ou, quando ela não estabelecer, no prazo determinado pela organização.",
        "O treinamento eventual ocorre quando houver mudança nos procedimentos, nas condições ou nas operações de trabalho que altere os riscos ocupacionais, na ocorrência de acidente grave ou fatal que indique a necessidade, e após retorno de afastamento por período superior a 180 dias.",
        "Ao término de cada treinamento é emitido certificado com o nome e a assinatura do trabalhador, o conteúdo programático, a carga horária, a data, o local, o nome e a qualificação dos instrutores e a assinatura do responsável técnico.",
        "O certificado é disponibilizado ao trabalhador, uma cópia é arquivada na organização e a capacitação é consignada nos documentos funcionais do empregado.",
        "O tempo despendido nos treinamentos previstos nas normas regulamentadoras é considerado como de trabalho efetivo.",
    ],
};

/**
 * Catálogo de treinamentos que a presença de certos perigos no inventário
 * torna exigíveis, com a carga horária e a reciclagem que a norma fixa.
 *
 * Só entra número onde a norma fixa número: NR-10 (Quadro I do item 10.9.2
 * e item 10.9.10), NR-33 (itens 33.3.5.4 e 33.3.5.3) e NR-35 (itens
 * 35.4.2.1 e 35.4.2.2). Onde a norma deixa a carga para a organização ou
 * para a classe da instalação, o campo fica nulo e o documento escreve
 * isso — inventar "16 h" num quadro assinado é o tipo de erro que o
 * modelo de PGR comprado propaga.
 */
export interface TreinamentoDaNorma {
    norma: string;
    titulo: string;
    base: string;
    cargaHorariaInicial: number | null;
    cargaHorariaReciclagem: number | null;
    /** de quantos em quantos meses recicla; nulo = a norma não fixa */
    reciclagemMeses: number | null;
    observacoes: string | null;
    termos: string[];
    tipos?: TipoRiscoSst[];
}

export const TREINAMENTOS_DA_NORMA: TreinamentoDaNorma[] = [
    {
        norma: "NR-01",
        titulo: "Riscos ocupacionais da função e medidas de prevenção",
        base: "NR-01, item 1.7.1",
        cargaHorariaInicial: null,
        cargaHorariaReciclagem: null,
        reciclagemMeses: null,
        observacoes: "Conteúdo da ordem de serviço do posto de trabalho; carga horária definida pela organização.",
        termos: [],
        tipos: [],
    },
    {
        norma: "NR-01",
        titulo: "Primeiros socorros, abandono de área e resposta a emergências",
        base: "NR-01, item 1.5.6.2 “a”",
        cargaHorariaInicial: null,
        cargaHorariaReciclagem: null,
        reciclagemMeses: 12,
        observacoes: "Alcança a equipe de resposta e os trabalhadores com atribuição no abandono; verificado em exercício simulado.",
        termos: [],
        tipos: [],
    },
    {
        norma: "NR-06",
        titulo: "Uso, guarda, higienização e conservação dos EPI",
        base: "NR-06, item 6.6.1 “d”",
        cargaHorariaInicial: null,
        cargaHorariaReciclagem: null,
        reciclagemMeses: null,
        observacoes: "Repetido sempre que o EPI for substituído por modelo diferente.",
        termos: [],
        tipos: [],
    },
    {
        norma: "NR-10",
        titulo: "Segurança em instalações e serviços em eletricidade — curso básico",
        base: "NR-10, Quadro I do item 10.9.2 e item 10.9.10",
        cargaHorariaInicial: 40,
        cargaHorariaReciclagem: 16,
        reciclagemMeses: 24,
        observacoes: "Complementar do SEP (40 h) quando houver serviço no Sistema Elétrico de Potência ou proximidade dele.",
        termos: ["eletric", "energia eletrica", "choque", "alta tensao", "baixa tensao", "painel eletrico"],
    },
    {
        norma: "NR-11",
        titulo: "Operação de equipamento de movimentação de materiais",
        base: "NR-11",
        cargaHorariaInicial: null,
        cargaHorariaReciclagem: null,
        reciclagemMeses: null,
        observacoes: "Operador habilitado, treinado e identificado por crachá; carga horária definida pela organização.",
        termos: ["empilhadeira", "ponte rolante", "talha", "guindaste", "movimentacao de carga", "icamento"],
    },
    {
        norma: "NR-12",
        titulo: "Operação segura de máquinas e equipamentos",
        base: "NR-12",
        cargaHorariaInicial: null,
        cargaHorariaReciclagem: null,
        reciclagemMeses: null,
        observacoes: "Conteúdo e carga horária por máquina, conforme a apreciação de risco; refeito a cada modificação relevante.",
        termos: ["maquina", "prensa", "torno", "esmeril", "serra", "injetora", "equipamento movel", "parte movel"],
    },
    {
        norma: "NR-18",
        titulo: "Treinamento admissional e periódico na indústria da construção",
        base: "NR-18",
        cargaHorariaInicial: null,
        cargaHorariaReciclagem: null,
        reciclagemMeses: null,
        observacoes: "Conteúdo por etapa da obra e por atividade exercida no canteiro.",
        termos: ["obra", "canteiro", "andaime", "escavacao", "alvenaria", "concretagem", "construcao"],
    },
    {
        norma: "NR-20",
        titulo: "Segurança com inflamáveis e combustíveis",
        base: "NR-20",
        cargaHorariaInicial: null,
        cargaHorariaReciclagem: null,
        reciclagemMeses: null,
        observacoes: "Nível e carga horária conforme a classe da instalação (integração, básico, intermediário ou avançado).",
        termos: ["inflamavel", "combustivel", "glp", "diesel", "gasolina", "solvente", "tanque"],
    },
    {
        norma: "NR-22",
        titulo: "Treinamento admissional, periódico e eventual na mineração",
        base: "NR-22",
        cargaHorariaInicial: null,
        cargaHorariaReciclagem: null,
        reciclagemMeses: null,
        observacoes: "Conteúdo definido no PGR da mina, por função e por frente de trabalho.",
        termos: ["mina", "mineracao", "lavra", "desmonte", "britagem", "subsolo", "barragem"],
    },
    {
        norma: "NR-33",
        titulo: "Espaço confinado — trabalhador autorizado e vigia",
        base: "NR-33, itens 33.3.5.4 e 33.3.5.3",
        cargaHorariaInicial: 16,
        cargaHorariaReciclagem: 8,
        reciclagemMeses: 12,
        observacoes: "Realizado dentro do horário de trabalho.",
        termos: ["espaco confinado", "silo", "galeria", "poco", "caixa de inspecao"],
    },
    {
        norma: "NR-33",
        titulo: "Espaço confinado — supervisor de entrada",
        base: "NR-33, itens 33.3.5.5 e 33.3.5.3",
        cargaHorariaInicial: null,
        cargaHorariaReciclagem: 8,
        reciclagemMeses: 12,
        observacoes: "Conteúdo do item 33.3.5.4 acrescido dos temas do item 33.3.5.5; a norma não fixa carga horária inicial própria.",
        termos: ["espaco confinado", "silo", "galeria", "poco", "caixa de inspecao"],
    },
    {
        norma: "NR-35",
        titulo: "Trabalho em altura",
        base: "NR-35, itens 35.4.2.1 e 35.4.2.2",
        cargaHorariaInicial: 8,
        cargaHorariaReciclagem: 8,
        reciclagemMeses: 24,
        observacoes: "Teórico e prático; a aptidão para trabalho em altura é consignada no ASO (item 35.4.4.1).",
        termos: ["altura", "queda de nivel", "andaime", "telhado", "escada", "plataforma elevatoria", "cobertura"],
    },
];

/**
 * Treinamentos que o inventário deste PGR torna exigíveis, com o perigo que
 * os puxou. Mesma regra dos programas: sem motivo não entra.
 */
export function treinamentosSugeridos(riscos: RiscoDoGatilho[]): { treinamento: TreinamentoDaNorma; motivo: string }[] {
    const saida: { treinamento: TreinamentoDaNorma; motivo: string }[] = [];
    for (const treinamento of TREINAMENTOS_DA_NORMA) {
        if (treinamento.termos.length === 0 && (treinamento.tipos?.length ?? 0) === 0) {
            if (riscos.length) saida.push({ treinamento, motivo: "Exigível em toda organização com risco ocupacional inventariado." });
            continue;
        }
        const achado = acharGatilho(riscos, treinamento.termos, treinamento.tipos);
        if (achado) saida.push({ treinamento, motivo: `Inventário registra "${achado.perigo}".` });
    }
    return saida;
}

/**
 * Normas com treinamento exigido pelo inventário que ainda não têm nenhuma
 * linha na matriz de treinamentos do programa. É o que a tela cobra do
 * técnico antes de emitir o documento.
 */
export function treinamentosFaltantes(
    riscos: RiscoDoGatilho[],
    cadastrados: { titulo: string; norma?: string | null }[],
): { treinamento: TreinamentoDaNorma; motivo: string }[] {
    const temos = new Set(cadastrados.map((t) => `${(t.norma ?? "").trim()}|${t.titulo.trim().toLowerCase()}`));
    return treinamentosSugeridos(riscos).filter((s) => !temos.has(`${s.treinamento.norma}|${s.treinamento.titulo.toLowerCase()}`));
}

/** "Bienal", "Anual", "A cada 6 meses", "Sem reciclagem periódica". */
export function periodicidadeDoTreinamento(meses: number | null | undefined): string {
    if (!meses) return "Sem reciclagem periódica";
    if (meses === 12) return "Anual";
    if (meses === 24) return "Bienal";
    if (meses === 36) return "Trienal";
    return `A cada ${meses} meses`;
}

export interface LinhaDoQuadroDeTreinamento {
    id: string;
    /** quem faz: "Todos os trabalhadores" ou "Setor / cargo" */
    publico: string;
    titulo: string;
    norma: string | null;
    cargaHorariaInicial: number | null;
    cargaHorariaReciclagem: number | null;
    reciclagemMeses: number | null;
    periodicidade: string;
    obrigatorio: boolean;
    observacoes: string | null;
}

/**
 * Matriz de treinamentos do documento: uma linha por treinamento, com o
 * público a que se aplica. O que não tem GHE vale para o estabelecimento
 * todo e vem primeiro, como nos PGRs do mercado.
 */
export function quadroDeTreinamentos(
    treinamentos: {
        id: string;
        titulo: string;
        norma: string | null;
        cargaHorariaInicial: number | null;
        cargaHorariaReciclagem: number | null;
        reciclagemMeses: number | null;
        obrigatorio: boolean;
        observacoes: string | null;
        ghe?: { setor: string; cargo: string } | null;
    }[],
): LinhaDoQuadroDeTreinamento[] {
    return treinamentos
        .map((t) => ({
            id: t.id,
            publico: t.ghe ? `${t.ghe.setor} / ${t.ghe.cargo}` : "Todos os trabalhadores",
            titulo: t.titulo,
            norma: t.norma,
            cargaHorariaInicial: t.cargaHorariaInicial,
            cargaHorariaReciclagem: t.cargaHorariaReciclagem,
            reciclagemMeses: t.reciclagemMeses,
            periodicidade: periodicidadeDoTreinamento(t.reciclagemMeses),
            obrigatorio: t.obrigatorio,
            observacoes: t.observacoes,
        }))
        .sort((a, b) => {
            const geralA = a.publico === "Todos os trabalhadores" ? 0 : 1;
            const geralB = b.publico === "Todos os trabalhadores" ? 0 : 1;
            if (geralA !== geralB) return geralA - geralB;
            if (a.publico !== b.publico) return a.publico.localeCompare(b.publico, "pt-BR");
            if ((a.norma ?? "") !== (b.norma ?? "")) return (a.norma ?? "").localeCompare(b.norma ?? "", "pt-BR");
            return a.titulo.localeCompare(b.titulo, "pt-BR");
        });
}

// ─── Histórico de revisões ─────────────────────────────────────────────────

export const ROTULO_MOTIVO_REVISAO: Record<MotivoRevisaoSst, string> = {
    EMISSAO_INICIAL: "Emissão inicial",
    PERIODICA: "Revisão periódica",
    MUDANCA_DE_PROCESSO: "Mudança de processo, ambiente ou método de trabalho",
    ACIDENTE_OU_DOENCA: "Acidente ou doença relacionada ao trabalho",
    INEFICACIA_DE_MEDIDA: "Medida adotada não se mostrou eficaz",
    EXIGENCIA_LEGAL: "Exigência legal ou da fiscalização",
    AUDITORIA: "Auditoria ou recomendação de cliente",
};

export const MOTIVOS_REVISAO = Object.keys(ROTULO_MOTIVO_REVISAO) as MotivoRevisaoSst[];

export interface LinhaDoHistorico {
    numero: number;
    data: Date | null;
    descricao: string;
    motivo: MotivoRevisaoSst;
    responsavel: string | null;
    /** linha deduzida do próprio programa, por não haver registro gravado */
    deduzida: boolean;
}

/**
 * Histórico de revisões para o documento, da mais recente para a mais
 * antiga. Quando a revisão em vigor não tem registro gravado — o caso de
 * todo programa criado antes de existir o histórico —, a linha é deduzida
 * do próprio PGR, para o documento nunca sair com a tabela vazia ou
 * omitindo a revisão que ele mesmo carrega no cabeçalho.
 */
export function linhasDoHistorico(
    pgr: { revisao: number; dataElaboracao: Date | null; responsavel?: { nome: string } | null },
    revisoes: { numero: number; data: Date; descricao: string; motivo: MotivoRevisaoSst; responsavelNome: string | null; responsavel?: { nome: string } | null }[],
): LinhaDoHistorico[] {
    const linhas: LinhaDoHistorico[] = revisoes.map((r) => ({
        numero: r.numero,
        data: r.data,
        descricao: r.descricao,
        motivo: r.motivo,
        responsavel: r.responsavel?.nome ?? r.responsavelNome ?? null,
        deduzida: false,
    }));
    if (!linhas.some((l) => l.numero === pgr.revisao)) {
        linhas.push({
            numero: pgr.revisao,
            data: pgr.dataElaboracao,
            motivo: pgr.revisao === 0 ? "EMISSAO_INICIAL" : "PERIODICA",
            descricao:
                pgr.revisao === 0
                    ? "Emissão inicial do programa: inventário de riscos e plano de ação desta revisão."
                    : "Revisão do inventário de riscos e do plano de ação. Alterações não descritas no histórico.",
            responsavel: pgr.responsavel?.nome ?? null,
            deduzida: true,
        });
    }
    return linhas.sort((a, b) => b.numero - a.numero);
}
