/**
 * Tabela 24 do eSocial — Agentes Nocivos e Atividades (Aposentadoria Especial).
 *
 * É o domínio do campo {codAgNoc} do grupo [agNoc] do evento S-2240
 * (leiaute S-1.3, NT 08/2026). O inventário de riscos do PGR fala a língua
 * da NR-01 ("Ruído contínuo", "Sílica"); o eSocial só aceita estes códigos,
 * então o risco precisa carregar o seu.
 *
 * FONTE: tabelas do leiaute S-1.3 (NT 08/2026), publicadas em
 * https://www.gov.br/esocial/pt-br/documentacao-tecnica/leiautes-esocial-versao-s-1-3-nt-08-2026/tabelas.html
 * Extraída da página oficial em 06/12/2026, com 92 códigos.
 *
 * ATENÇÃO (MOS, item 6.1 do S-2240): a tabela não lista produtos por nome
 * comercial. O produto tem de ser decomposto nas substâncias da sua
 * composição e cada uma enquadrada aqui.
 */

export interface AgenteNocivo {
    /** "01.01.001" */
    codigo: string;
    agente: string;
    /** cabeçalho da tabela oficial, ex.: "ARSÊNIO E SEUS COMPOSTOS" */
    subgrupo: string;
}

/** Primeiro par do código: o grupo do Anexo IV do Decreto 3.048/1999. */
export const GRUPO_AGENTE: Record<string, string> = {
    "01": "Químicos",
    "02": "Físicos",
    "03": "Biológicos",
    "04": "Associação de agentes",
    "05": "Decisão administrativa ou judicial",
    "09": "Ausência de agente nocivo",
};

export const AGENTES_NOCIVOS: AgenteNocivo[] = [
    { codigo: "01.01.001", agente: "Arsênio e seus compostos", subgrupo: "ARSÊNIO E SEUS COMPOSTOS" },
    { codigo: "01.02.001", agente: "Asbestos (ou amianto)", subgrupo: "ASBESTOS" },
    { codigo: "01.03.001", agente: "Benzeno e seus compostos tóxicos (exceto os abaixo especificados, que constam expressamente no Anexo IV do Decreto 3.048/1999)", subgrupo: "BENZENO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.03.002", agente: "Estireno (vinilbenzeno)", subgrupo: "BENZENO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.04.001", agente: "Berílio e seus compostos tóxicos", subgrupo: "BERÍLIO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.05.001", agente: "Bromo e seus compostos tóxicos", subgrupo: "BROMO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.06.001", agente: "Cádmio e seus compostos tóxicos", subgrupo: "CÁDMIO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.07.001", agente: "Carvão mineral e seus derivados", subgrupo: "CARVÃO MINERAL E SEUS DERIVADOS" },
    { codigo: "01.08.001", agente: "Chumbo e seus compostos tóxicos", subgrupo: "CHUMBO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.09.001", agente: "Cloro e seus compostos tóxicos (exceto os abaixo especificados, que constam expressamente no Anexo IV do Decreto 3.048/1999)", subgrupo: "CLORO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.09.002", agente: "Metileno-ortocloroanilina, MOCA® (4,4'-metileno-bis-(2-cloroanilina), MBOCA®)", subgrupo: "CLORO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.09.003", agente: "Bis (cloro metil) éter, clorometileter, (éter bis (clorometílico) ou éter metílico de clorometila), bisclorometil", subgrupo: "CLORO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.09.004", agente: "Biscloroetileter (éter dicloroetílico)", subgrupo: "CLORO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.09.005", agente: "Clorambucil (cloroambucil)", subgrupo: "CLORO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.09.006", agente: "Cloropreno", subgrupo: "CLORO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.10.001", agente: "Cromo e seus compostos tóxicos", subgrupo: "CROMO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.11.001", agente: "Dissulfeto de carbono", subgrupo: "DISSULFETO DE CARBONO" },
    { codigo: "01.12.001", agente: "Fósforo e seus compostos tóxicos", subgrupo: "FÓSFORO E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.13.001", agente: "Iodo", subgrupo: "IODO" },
    { codigo: "01.14.001", agente: "Manganês e seus compostos", subgrupo: "MANGANÊS E SEUS COMPOSTOS" },
    { codigo: "01.15.001", agente: "Mercúrio e seus compostos", subgrupo: "MERCÚRIO E SEUS COMPOSTOS" },
    { codigo: "01.16.001", agente: "Níquel e seus compostos tóxicos", subgrupo: "NÍQUEL E SEUS COMPOSTOS TÓXICOS" },
    { codigo: "01.17.001", agente: "Petróleo, xisto betuminoso, gás natural e seus derivados", subgrupo: "PETRÓLEO, XISTO BETUMINOSO, GÁS NATURAL E SEUS DERIVADOS" },
    { codigo: "01.18.001", agente: "Sílica livre", subgrupo: "SÍLICA LIVRE" },
    { codigo: "01.19.001", agente: "Butadieno-estireno", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.002", agente: "Acrilonitrila", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.003", agente: "1-3-butadieno", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.004", agente: "Mercaptanos (tióis)", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.005", agente: "n-hexano", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.006", agente: "Diisocianato de tolueno (TDI)", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.007", agente: "Aminas aromáticas", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.008", agente: "Aminobifenila (4-aminodifenil)", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.009", agente: "Auramina", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.010", agente: "Azatioprina", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.011", agente: "1-4-butanodiol", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.012", agente: "Dimetanosulfonato (MIRELAN)", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.013", agente: "Ciclofosfamida", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.014", agente: "Dietiletil-bestrol", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.015", agente: "Acronitrila", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.016", agente: "Nitronaftilamina", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.017", agente: "4-dimetil-aminoazobenzeno", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.018", agente: "Benzopireno", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.019", agente: "Beta-pbiscloromeropiolactona (beta-propiolactona)", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.021", agente: "Dianizidina", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.022", agente: "Dietilsulfato", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.023", agente: "Dimetilsulfato", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.024", agente: "Etilenoamina", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.025", agente: "Etilenotiureia", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.026", agente: "Fenacetina", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.027", agente: "Iodeto de metila", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.028", agente: "Etilnitrosureia", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.029", agente: "Nitrosamina", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.030", agente: "Ortotoluidina", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.031", agente: "Oximetalona (oxime-talona)", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.032", agente: "Procarbazina", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.033", agente: "Propanosultona", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.034", agente: "Óxido de etileno", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.035", agente: "Estilbenzeno (etilbenzeno)", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.036", agente: "Creosoto", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.038", agente: "Benzidina", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.039", agente: "Betanaftilamina", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.040", agente: "1-cloro-2,4-nitrodifenil", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "01.19.041", agente: "3-poxipro-pano", subgrupo: "OUTRAS SUBSTÂNCIAS QUÍMICAS" },
    { codigo: "02.01.001", agente: "Ruído", subgrupo: "RUÍDO" },
    { codigo: "02.01.002", agente: "Vibrações localizadas (mão-braço)", subgrupo: "VIBRAÇÕES" },
    { codigo: "02.01.003", agente: "Vibração de corpo inteiro (aceleração resultante de exposição normalizada - aren)", subgrupo: "VIBRAÇÕES" },
    { codigo: "02.01.004", agente: "Vibração de corpo inteiro (Valor da Dose de Vibração Resultante - VDVR)", subgrupo: "VIBRAÇÕES" },
    { codigo: "02.01.005", agente: "Trabalhos com perfuratrizes e marteletes pneumáticos", subgrupo: "VIBRAÇÕES" },
    { codigo: "02.01.006", agente: "Radiações ionizantes", subgrupo: "RADIAÇÕES IONIZANTES" },
    { codigo: "02.01.007", agente: "Extração e beneficiamento de minerais radioativos", subgrupo: "RADIAÇÕES IONIZANTES" },
    { codigo: "02.01.008", agente: "Atividades em minerações com exposição ao radônio", subgrupo: "RADIAÇÕES IONIZANTES" },
    { codigo: "02.01.009", agente: "Realização de manutenção e supervisão em unidades de extração, tratamento e beneficiamento de minerais radioativos com exposição às radiações ionizantes", subgrupo: "RADIAÇÕES IONIZANTES" },
    { codigo: "02.01.010", agente: "Operações com reatores nucleares ou com fontes radioativas", subgrupo: "RADIAÇÕES IONIZANTES" },
    { codigo: "02.01.011", agente: "Trabalhos realizados com exposição aos raios Alfa, Beta, Gama e X, aos nêutrons e às substâncias radioativas para fins industriais, terapêuticos e diagnósticos", subgrupo: "RADIAÇÕES IONIZANTES" },
    { codigo: "02.01.012", agente: "Fabricação e manipulação de produtos radioativos", subgrupo: "RADIAÇÕES IONIZANTES" },
    { codigo: "02.01.013", agente: "Pesquisas e estudos com radiações ionizantes em laboratórios", subgrupo: "RADIAÇÕES IONIZANTES" },
    { codigo: "02.01.014", agente: "Trabalhos com exposição ao calor nos termos da NR-15, da Portaria 3.214/1978", subgrupo: "TEMPERATURAS ANORMAIS" },
    { codigo: "02.01.015", agente: "Pressão atmosférica anormal", subgrupo: "PRESSÃO ATMOSFÉRICA ANORMAL" },
    { codigo: "02.01.016", agente: "Trabalhos em caixões ou câmaras hiperbáricas", subgrupo: "PRESSÃO ATMOSFÉRICA ANORMAL" },
    { codigo: "02.01.017", agente: "Trabalhos em tubulões ou túneis sob ar comprimido", subgrupo: "PRESSÃO ATMOSFÉRICA ANORMAL" },
    { codigo: "02.01.018", agente: "Operações de mergulho com o uso de escafandros ou outros equipamentos", subgrupo: "PRESSÃO ATMOSFÉRICA ANORMAL" },
    { codigo: "03.01.001", agente: "Trabalhos em estabelecimentos de saúde com contato com pacientes portadores de doenças infectocontagiosas ou com manuseio de materiais contaminados", subgrupo: "BIOLÓGICOS" },
    { codigo: "03.01.002", agente: "Trabalhos com animais infectados para tratamento ou para o preparo de soro, vacinas e outros produtos", subgrupo: "BIOLÓGICOS" },
    { codigo: "03.01.003", agente: "Trabalhos em laboratórios de autópsia, de anatomia e anátomo-histologia", subgrupo: "BIOLÓGICOS" },
    { codigo: "03.01.004", agente: "Trabalho de exumação de corpos e manipulação de resíduos de animais deteriorados", subgrupo: "BIOLÓGICOS" },
    { codigo: "03.01.005", agente: "Trabalhos em galerias, fossas e tranques de esgoto", subgrupo: "BIOLÓGICOS" },
    { codigo: "03.01.006", agente: "Esvaziamento de biodigestores", subgrupo: "BIOLÓGICOS" },
    { codigo: "03.01.007", agente: "Coleta e industrialização do lixo", subgrupo: "BIOLÓGICOS" },
    { codigo: "04.01.001", agente: "Mineração subterrânea cujas atividades sejam exercidas afastadas das frentes de produção", subgrupo: "ASSOCIAÇÃO DE AGENTES NOCIVOS FÍSICOS, QUÍMICOS E BIOLÓGICOS" },
    { codigo: "04.01.002", agente: "Trabalhos em atividades permanentes no subsolo de minerações subterrâneas em frente de produção", subgrupo: "ASSOCIAÇÃO DE AGENTES NOCIVOS FÍSICOS, QUÍMICOS E BIOLÓGICOS" },
    { codigo: "05.01.001", agente: "Agentes nocivos não constantes no Anexo IV do Decreto 3.048/1999 e incluídos por força de decisão judicial ou administrativa", subgrupo: "OUTROS AGENTES NOCIVOS" },
    { codigo: "09.01.001", agente: "Ausência de agente nocivo ou de atividades previstas no Anexo IV do Decreto 3.048/1999", subgrupo: "AUSÊNCIA DE AGENTES NOCIVOS OU ATIVIDADES ESPECIAIS" },
];

/** Código de "não há exposição". Informado sozinho, nunca junto de outro. */
export const AUSENCIA_DE_AGENTE = "09.01.001";

/**
 * Códigos genéricos ("e seus compostos") em que o leiaute obriga descrever o
 * agente em {dscAgNoc}: sem isso não se sabe se o composto é o tóxico.
 * Lista literal da validação do campo dscAgNoc do S-2240.
 */
export const EXIGEM_DESCRICAO = [
    "01.01.001", "01.02.001", "01.03.001", "01.04.001", "01.05.001", "01.06.001",
    "01.07.001", "01.08.001", "01.09.001", "01.10.001", "01.12.001", "01.13.001",
    "01.14.001", "01.15.001", "01.16.001", "01.17.001", "01.18.001", "05.01.001",
];

/**
 * Só estes dois aceitam {limTol}, e só na avaliação quantitativa: têm limite
 * de tolerância variável, e o INSS precisa do limite aplicado ao segurado
 * (MOS, item 7.1 do S-2240).
 */
export const EXIGEM_LIMITE_TOLERANCIA = ["01.18.001", "02.01.014"];

/** Agente incluído por decisão administrativa ou judicial: pede o processo. */
export const EXIGE_PROCESSO_JUDICIAL = "05.01.001";

const porCodigo = new Map(AGENTES_NOCIVOS.map((a) => [a.codigo, a]));

export const agenteNocivo = (codigo: string) => porCodigo.get(codigo) ?? null;
export const agenteNocivoExiste = (codigo: string) => porCodigo.has(codigo);

export function buscarAgentesNocivos(termo: string, limite = 20): AgenteNocivo[] {
    const alvo = semAcento(termo);
    if (alvo.length < 2) return [];
    const achados = AGENTES_NOCIVOS.filter(
        (a) => a.codigo.startsWith(termo.trim()) || semAcento(a.agente).includes(alvo) || semAcento(a.subgrupo).includes(alvo),
    );
    return achados.slice(0, limite);
}

const semAcento = (t: string) =>
    t
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
