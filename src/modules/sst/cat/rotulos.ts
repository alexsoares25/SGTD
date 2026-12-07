/**
 * Códigos e rótulos do S-2210. Arquivo sem dependências para poder ir ao
 * navegador sem arrastar as tabelas oficiais (o formulário só precisa dos
 * rótulos).
 */

// ───────────────────────────────────────────────────────────────────────────

export const TIPO_ACIDENTE_TIPICO = 1;
export const TIPO_ACIDENTE_DOENCA = 2;
export const TIPO_ACIDENTE_TRAJETO = 3;

export const ROTULO_TIPO_ACIDENTE: Record<number, string> = {
    1: "Acidente típico",
    2: "Doença profissional ou do trabalho",
    3: "Acidente de trajeto",
};

export const CAT_INICIAL = 1;
export const CAT_REABERTURA = 2;
export const CAT_OBITO = 3;

export const ROTULO_TIPO_CAT: Record<number, string> = {
    1: "Inicial",
    2: "Reabertura",
    3: "Comunicação de óbito",
};

export const ROTULO_INICIATIVA: Record<number, string> = {
    1: "Empregador",
    2: "Ordem judicial",
    3: "Determinação de órgão fiscalizador",
};

export const ROTULO_TIPO_LOCAL: Record<number, string> = {
    1: "Estabelecimento do empregador no Brasil",
    2: "Estabelecimento do empregador no exterior",
    3: "Estabelecimento de terceiros onde o empregador presta serviços",
    4: "Via pública",
    5: "Área rural",
    6: "Embarcação",
    9: "Outros",
};

/** Tipos de local em que o leiaute exige CEP, município e UF. */
export const LOCAL_COM_CEP = [1, 3, 5];
export const LOCAL_COM_MUNICIPIO = [1, 3, 4, 5];
export const LOCAL_NO_EXTERIOR = 2;
export const LOCAL_DE_TERCEIROS = 3;

export const ROTULO_LATERALIDADE: Record<number, string> = {
    0: "Não aplicável",
    1: "Esquerda",
    2: "Direita",
    3: "Ambas",
};

export const ROTULO_ORGAO_EMITENTE: Record<number, string> = {
    1: "CRM",
    2: "CRO",
    3: "RMS (Ministério da Saúde)",
};

export const ROTULO_INSCRICAO_DO_LOCAL: Record<number, string> = {
    1: "CNPJ",
    3: "CAEPF",
    4: "CNO",
};

/** Datas de corte do leiaute (campos hrAcid, hrsTrabAntesAcid, ultDiaTrab/houveAfast e Tabela 14). */
export const CORTE_HORA_DO_ACIDENTE = "2022-01-26";
export const CORTE_HORAS_ANTES = "2022-07-20";
export const CORTE_ULTIMO_DIA = "2023-01-16";
export const CORTE_TABELA_14 = "2024-01-22";

