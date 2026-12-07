import type { AptidaoSst, TipoExameSst } from "@prisma/client";

import { AUSENCIA_DE_AGENTE, EXIGE_PROCESSO_JUDICIAL, EXIGEM_DESCRICAO, EXIGEM_LIMITE_TOLERANCIA, agenteNocivoExiste } from "./tabela24";
import { procedimento, procedimentoExiste } from "./tabela27";

/**
 * Eventos de SST do eSocial: S-2220 (Monitoramento da Saúde) e S-2240
 * (Condições Ambientais do Trabalho — Agentes Nocivos).
 *
 * FONTES, todas oficiais e baixadas, não escritas de memória:
 *
 * - Leiaute S-1.3, NT 08/2026:
 *   gov.br/esocial/pt-br/documentacao-tecnica/leiautes-esocial-versao-s-1-3-nt-08-2026
 *   (campos, ocorrências, valores válidos e validações de cada campo)
 * - Esquemas XSD v_S_01_03_00, pacote de 01/12/2026, arquivos evtMonit.xsd,
 *   evtExpRisco.xsd e tipos.xsd (ordem dos elementos, namespace, tipos)
 * - MOS S-1.3 consolidada até a NO S-1.3 13/2026 (regras de negócio: prazo,
 *   sigilo médico do {indResult}, limite de tolerância, EPC/EPI)
 * - Manual de Orientação do Desenvolvedor v1.16, item 8.3 (formação do {Id})
 *
 * Este arquivo não fala com o banco e não assina nada. Ele monta a árvore do
 * evento, lista o que falta campo por campo e serializa o XML **sem
 * assinatura**: a assinatura exige certificado digital ICP-Brasil do
 * empregador (A1 ou A3) e é feita fora daqui. O XSD declara ds:Signature
 * como obrigatório, portanto o arquivo gerado é o evento pronto para
 * assinar, e a tela diz isso com essas palavras.
 */

// ───────────────────────────────────────────────────────────────────────────
// Ambiente, processo de emissão e versão
// ───────────────────────────────────────────────────────────────────────────

export const AMBIENTE_PRODUCAO = 1;
export const AMBIENTE_PRODUCAO_RESTRITA = 2;

export const ROTULO_AMBIENTE: Record<number, string> = {
    1: "Produção",
    2: "Produção restrita (homologação)",
};

/** procEmi = 1: aplicativo do empregador. É o nosso caso. */
export const PROCESSO_EMISSAO_EMPREGADOR = 1;

export const VERSAO_LEIAUTE = "S_01_03_00";
export const NAMESPACE_S2210 = `http://www.esocial.gov.br/schema/evt/evtCAT/v_${VERSAO_LEIAUTE}`;
export const NAMESPACE_S2220 = `http://www.esocial.gov.br/schema/evt/evtMonit/v_${VERSAO_LEIAUTE}`;
export const NAMESPACE_S2240 = `http://www.esocial.gov.br/schema/evt/evtExpRisco/v_${VERSAO_LEIAUTE}`;

/** indRetif: 1 original, 2 retificação. */
export const ORIGINAL = 1;
export const RETIFICACAO = 2;

// ───────────────────────────────────────────────────────────────────────────
// Identificação do evento (MOD v1.16, item 8.3)
// ───────────────────────────────────────────────────────────────────────────

/**
 * Naturezas jurídicas que informam o CNPJ completo no {Id}; as demais usam a
 * raiz de 8 posições (MOD, observação do item 8.3).
 */
export const NATUREZAS_COM_CNPJ_COMPLETO = ["1015", "1040", "1074", "1163"];

/** `ID\d{1}[A-Z0-9]{12}\d{21}`, 36 posições (tipos.xsd, TS_Id). */
export const PADRAO_ID_EVENTO = /^ID\d[A-Z0-9]{12}\d{21}$/;

const doisDigitos = (n: number) => String(n).padStart(2, "0");

/** YYYYMMDDhhmmss em UTC. */
function marcaDeTempo(d: Date): string {
    return (
        String(d.getUTCFullYear()) +
        doisDigitos(d.getUTCMonth() + 1) +
        doisDigitos(d.getUTCDate()) +
        doisDigitos(d.getUTCHours()) +
        doisDigitos(d.getUTCMinutes()) +
        doisDigitos(d.getUTCSeconds())
    );
}

export interface SementeDoId {
    /** 1 = CNPJ, 2 = CPF */
    tipoInscricao: number;
    inscricao: string;
    naturezaJuridica?: string | null;
    geradoEm: Date;
    /** 1 a 99999, livre para o empregador; só precisa não repetir */
    sequencial: number;
}

/**
 * {Id} do evento: "ID" + tipo de inscrição + inscrição completada com zeros
 * à direita até 14 posições + data e hora de geração + sequencial de 5.
 */
export function gerarIdEvento(s: SementeDoId): string {
    const limpa = (s.inscricao ?? "").replace(/\D/g, "");
    const base =
        s.tipoInscricao === 1 && !NATUREZAS_COM_CNPJ_COMPLETO.includes(s.naturezaJuridica ?? "") ? limpa.slice(0, 8) : limpa;
    const inscricao = base.padEnd(14, "0").slice(0, 14);
    const sequencial = String(Math.abs(s.sequencial) % 100000).padStart(5, "0");
    return `ID${s.tipoInscricao}${inscricao}${marcaDeTempo(s.geradoEm)}${sequencial}`;
}

export const idDeEventoValido = (id: string) => id.length === 36 && PADRAO_ID_EVENTO.test(id);

// ───────────────────────────────────────────────────────────────────────────
// Prazo de envio
// ───────────────────────────────────────────────────────────────────────────

const DIA = 86_400_000;

/**
 * Domingo de Páscoa pelo algoritmo de Meeus/Butcher (calendário gregoriano).
 * Dele saem Carnaval, Sexta-feira Santa e Corpus Christi.
 */
export function domingoDePascoa(ano: number): Date {
    const a = ano % 19;
    const b = Math.floor(ano / 100);
    const c = ano % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31);
    const dia = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(Date.UTC(ano, mes - 1, dia));
}

/**
 * Feriados nacionais e os dias que o calendário bancário trata como não
 * úteis para fins fiscais (Carnaval e Corpus Christi não são feriados por
 * lei federal, mas são dias sem expediente bancário, e é o que a MOS chama
 * de "dia não útil para fins fiscais").
 *
 * LIMITE CONHECIDO: feriados estaduais e municipais não entram aqui. Para o
 * prazo do eSocial, que é federal, isso basta; a tela não deve prometer
 * mais do que isso.
 */
export function feriadosNacionais(ano: number): string[] {
    const pascoa = domingoDePascoa(ano);
    const desloca = (dias: number) => {
        const d = new Date(pascoa.getTime() + dias * DIA);
        return `${d.getUTCFullYear()}-${doisDigitos(d.getUTCMonth() + 1)}-${doisDigitos(d.getUTCDate())}`;
    };
    return [
        `${ano}-01-01`, // Confraternização Universal
        desloca(-48), // segunda de Carnaval
        desloca(-47), // terça de Carnaval
        desloca(-2), // Sexta-feira da Paixão
        `${ano}-04-21`, // Tiradentes
        `${ano}-05-01`, // Dia do Trabalho
        desloca(60), // Corpus Christi
        `${ano}-09-07`, // Independência
        `${ano}-10-12`, // Nossa Senhora Aparecida
        `${ano}-11-02`, // Finados
        `${ano}-11-15`, // Proclamação da República
        `${ano}-11-20`, // Consciência Negra (Lei 14.759/2023)
        `${ano}-12-25`, // Natal
    ];
}

const comoIso = (d: Date) => `${d.getUTCFullYear()}-${doisDigitos(d.getUTCMonth() + 1)}-${doisDigitos(d.getUTCDate())}`;

export function diaUtilFiscal(d: Date): boolean {
    const semana = d.getUTCDay();
    if (semana === 0 || semana === 6) return false;
    return !feriadosNacionais(d.getUTCFullYear()).includes(comoIso(d));
}

/**
 * Prazo dos eventos de SST: dia 15 do mês seguinte ao do fato, adiado para o
 * primeiro dia útil quando cair em dia não útil para fins fiscais.
 *
 * S-2220: o fato é a emissão do ASO, salvo no admissional (tpExameOcup = 0),
 * em que é a admissão. S-2240: o início da condição.
 */
export function prazoDeEnvio(referencia: Date): Date {
    // meio-dia de Brasília (15h UTC), como toda data de calendário do
    // sistema: à meia-noite UTC o prazo aparecia um dia antes na tela, que
    // formata em America/Sao_Paulo. O dia da semana e o feriado continuam
    // sendo lidos em UTC, e às 15h UTC é o mesmo dia do calendário.
    const d = new Date(Date.UTC(referencia.getUTCFullYear(), referencia.getUTCMonth() + 1, 15, 15));
    while (!diaUtilFiscal(d)) d.setUTCDate(d.getUTCDate() + 1);
    return d;
}

/**
 * Data que conta para o prazo do S-2220: a admissão no admissional, a
 * emissão do ASO nos demais (MOS, "Prazo de envio" do S-2220).
 */
export function referenciaDoPrazoS2220(natureza: TipoExameSst, dataAso: Date, dataAdmissao: Date | null): Date {
    if (natureza === "ADMISSIONAL" && dataAdmissao) return dataAdmissao;
    return dataAso;
}

// ───────────────────────────────────────────────────────────────────────────
// Códigos do S-2220
// ───────────────────────────────────────────────────────────────────────────

/** tpExameOcup. A ordem é a do leiaute, e não a do enum do Prisma. */
export const CODIGO_TIPO_EXAME: Record<TipoExameSst, string> = {
    ADMISSIONAL: "0",
    PERIODICO: "1",
    RETORNO_AO_TRABALHO: "2",
    MUDANCA_DE_RISCO: "3",
    MONITORACAO_PONTUAL: "4",
    DEMISSIONAL: "9",
};

/**
 * resAso: o eSocial só tem apto (1) e inapto (2). "Apto com restrição" é
 * prática do dia a dia, não campo do leiaute: vai como apto, e a restrição
 * fica no ASO em papel. Dizer isso aqui evita que alguém leia o XML e
 * pense que a restrição se perdeu por bug.
 */
export function codigoResultadoAso(aptidao: AptidaoSst | null): string | null {
    if (!aptidao) return null;
    return aptidao === "INAPTO" ? "2" : "1";
}

export type ResultadoEsocial = "NORMAL" | "ALTERADO" | "ESTAVEL" | "AGRAVAMENTO";

export const CODIGO_INDICADOR_RESULTADO: Record<ResultadoEsocial, string> = {
    NORMAL: "1",
    ALTERADO: "2",
    ESTAVEL: "3",
    AGRAVAMENTO: "4",
};

export const ROTULO_INDICADOR_RESULTADO: Record<ResultadoEsocial, string> = {
    NORMAL: "Normal",
    ALTERADO: "Alterado",
    ESTAVEL: "Estável (segunda avaliação)",
    AGRAVAMENTO: "Agravamento (segunda avaliação)",
};

export type OrdemExame = "INICIAL" | "SEQUENCIAL";
export const CODIGO_ORDEM_EXAME: Record<OrdemExame, string> = { INICIAL: "1", SEQUENCIAL: "2" };

/** Audiometria tonal ocupacional: o único código que obriga {ordExame}. */
export const PROCEDIMENTO_AUDIOMETRIA = "0281";

/** "Outros procedimentos diagnósticos": só pode aparecer uma vez (MOS 1.10). */
export const PROCEDIMENTO_OUTROS = "9999";

/** Códigos em que {obsProc} é obrigatório (validação do campo no leiaute). */
export const EXIGEM_OBSERVACAO = [
    "0583",
    "0998",
    "0999",
    "1128",
    "1230",
    "1992",
    "1993",
    "1994",
    "1995",
    "1996",
    "1997",
    "1998",
    "1999",
    "9999",
];

// ───────────────────────────────────────────────────────────────────────────
// XML
// ───────────────────────────────────────────────────────────────────────────

export interface No {
    nome: string;
    atributos?: Record<string, string>;
    texto?: string;
    filhos?: No[];
}

const escapar = (t: string) =>
    t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** Serializa a árvore. Filho sem valor já foi omitido na montagem. */
export function paraXml(no: No, nivel = 0): string {
    const recuo = "    ".repeat(nivel);
    const atributos = Object.entries(no.atributos ?? {})
        .map(([k, v]) => ` ${k}="${escapar(v)}"`)
        .join("");
    if (no.filhos?.length) {
        const dentro = no.filhos.map((f) => paraXml(f, nivel + 1)).join("\n");
        return `${recuo}<${no.nome}${atributos}>\n${dentro}\n${recuo}</${no.nome}>`;
    }
    if (no.texto !== undefined) return `${recuo}<${no.nome}${atributos}>${escapar(no.texto)}</${no.nome}>`;
    return `${recuo}<${no.nome}${atributos} />`;
}

export const documentoXml = (raiz: No) => `<?xml version="1.0" encoding="UTF-8"?>\n${paraXml(raiz)}\n`;

/** Data no formato xs:date, sem fuso: o evento usa a data do calendário. */
export const comoData = (d: Date) => comoIso(d);

/** xs:decimal com ponto decimal e no máximo 4 casas (MOS 3.4 do S-2240). */
export function comoDecimal(v: number): string {
    const arredondado = Math.round(v * 10_000) / 10_000;
    return String(arredondado);
}

export const filho = (nome: string, texto: string | null | undefined): No | null =>
    texto === null || texto === undefined || texto === "" ? null : { nome, texto };

export const juntar = (...nos: (No | null)[]): No[] => nos.filter((n): n is No => n !== null);

// ───────────────────────────────────────────────────────────────────────────
// Pendências
// ───────────────────────────────────────────────────────────────────────────

export interface Pendencia {
    /** campo do leiaute, ex.: "aso/exame/procRealizado" */
    campo: string;
    mensagem: string;
}

export interface Montagem {
    pendencias: Pendencia[];
    /** null quando há pendência: evento incompleto não é gerado */
    xml: string | null;
    idEvento: string | null;
    prazoDeEnvio: Date | null;
}

const UFS = [
    "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
    "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
];

export const ufValida = (uf: string | null | undefined) => !!uf && UFS.includes(uf.toUpperCase());

/** Dígitos verificadores do CPF. O leiaute exige CPF válido, não 11 dígitos. */
export function cpfValido(cpf: string | null | undefined): boolean {
    const d = (cpf ?? "").replace(/\D/g, "");
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    for (const tamanho of [9, 10]) {
        let soma = 0;
        for (let i = 0; i < tamanho; i++) soma += Number(d[i]) * (tamanho + 1 - i);
        const resto = (soma * 10) % 11;
        const esperado = resto === 10 ? 0 : resto;
        if (esperado !== Number(d[tamanho])) return false;
    }
    return true;
}

// ───────────────────────────────────────────────────────────────────────────
// S-2220 — Monitoramento da Saúde do Trabalhador
// ───────────────────────────────────────────────────────────────────────────

export interface Empregador {
    /** 1 = CNPJ, 2 = CPF */
    tipoInscricao: number;
    inscricao: string;
    naturezaJuridica?: string | null;
}

export interface Vinculo {
    cpf: string;
    matricula?: string | null;
    /** só para TSVE sem matrícula no S-2300 */
    codigoCategoria?: number | null;
}

export interface ExameDoAso {
    /** nome do exame, só para a mensagem de pendência */
    nome: string;
    dataRealizacao: Date;
    codigoProcedimento: string | null;
    observacaoProcedimento?: string | null;
    ordem?: OrdemExame | null;
    resultado?: ResultadoEsocial | null;
    /**
     * Autorização do trabalhador para informar o resultado. Sem ela o
     * {indResult} não vai: é sigilo médico (MOS 1.6 do S-2220).
     */
    autorizaResultado?: boolean;
}

export interface Medico {
    nome: string | null;
    crm: string | null;
    uf: string | null;
}

export interface Coordenador extends Medico {
    cpf: string | null;
}

export interface DadosS2220 {
    empregador: Empregador;
    vinculo: Vinculo;
    natureza: TipoExameSst;
    dataAso: Date | null;
    dataAdmissao: Date | null;
    aptidao: AptidaoSst | null;
    exames: ExameDoAso[];
    medico: Medico;
    /** null quando a organização não tem PCMSO obrigatório (MOS 1.7) */
    coordenador: Coordenador | null;
    ambiente: number;
    versaoProcesso: string;
    indicadorRetificacao?: number;
    numeroRecibo?: string | null;
    geradoEm: Date;
    sequencial: number;
    /** data de hoje, para a crítica de dtAso no futuro */
    hoje?: Date;
}

/**
 * Comprimento máximo de cada campo de texto livre dos dois eventos, lido dos
 * XSDs oficiais (v_S_01_03_00): evtMonit.xsd e evtExpRisco.xsd. Passar do
 * limite faz o eSocial rejeitar o arquivo inteiro, e o erro só apareceria no
 * envio — por isso o evento não é montado com texto maior que isto.
 */
export const LIMITE_DE_TEXTO: Record<string, number> = {
    // S-2210
    dscLocal: 255,
    dscLograd: 100,
    nrLograd: 10,
    complemento: 30,
    bairro: 90,
    obsCAT: 999,
    dscCompLesao: 200,
    diagProvavel: 100,
    observacao: 255,
    nmEmit: 70,
    // S-2220
    obsProc: 999,
    nmMed: 70,
    nrCRM: 10,
    nmResp: 70,
    // S-2240
    dscSetor: 100,
    dscAtivDes: 999,
    dscAgNoc: 100,
    tecMedicao: 40,
    docAval: 255,
    dscOC: 20,
    nrOC: 14,
    obsCompl: 999,
};

/**
 * Confere o tamanho de um texto contra o limite do leiaute e devolve a
 * pendência no mesmo formato dos demais: caminho do campo e o que fazer.
 */
export function conferirTamanho(p: Pendencia[], onde: string, campo: string, valor: string | null | undefined): void {
    const limite = LIMITE_DE_TEXTO[campo];
    if (!limite || !valor) return;
    const texto = valor.trim();
    if (texto.length <= limite) return;
    p.push({
        campo: `${onde}${campo}`,
        mensagem: `O campo ${campo} aceita no máximo ${limite} caracteres no leiaute, e tem ${texto.length}. Encurte o texto.`,
    });
}

export function montarS2220(d: DadosS2220): Montagem {
    const p: Pendencia[] = [];
    const hoje = d.hoje ?? new Date();

    conferirEmpregador(d.empregador, p);
    conferirVinculo(d.vinculo, p);

    if (!d.dataAso) {
        p.push({ campo: "aso/dtAso", mensagem: "O ASO não foi emitido. O S-2220 só existe quando há ASO (MOS, item 1.8 do S-2220)." });
    } else {
        if (d.dataAso.getTime() > hoje.getTime()) {
            p.push({ campo: "aso/dtAso", mensagem: "A data do ASO está no futuro; o leiaute exige data igual ou anterior à de hoje." });
        }
        if (d.natureza !== "ADMISSIONAL" && d.dataAdmissao && d.dataAso.getTime() < d.dataAdmissao.getTime()) {
            p.push({
                campo: "aso/dtAso",
                mensagem: "ASO anterior à admissão. Só o admissional (tpExameOcup = 0) pode ser anterior à data de admissão.",
            });
        }
    }

    if (d.natureza === "ADMISSIONAL" && !d.dataAdmissao) {
        p.push({
            campo: "ideVinculo",
            mensagem: "Sem data de admissão no cadastro do trabalhador não há como apurar o prazo de envio do ASO admissional.",
        });
    }

    if (!d.aptidao) {
        p.push({ campo: "aso/resAso", mensagem: "Falta a conclusão do exame clínico (apto ou inapto), que é o resultado do ASO." });
    }

    if (d.exames.length === 0) {
        p.push({ campo: "aso/exame", mensagem: "O grupo [exame] tem ocorrência de 1 a 99: o evento precisa de pelo menos um exame." });
    }
    if (d.exames.length > 99) {
        p.push({ campo: "aso/exame", mensagem: `O grupo [exame] aceita no máximo 99 ocorrências, e há ${d.exames.length}.` });
    }

    let vezesOutros = 0;
    d.exames.forEach((e, i) => {
        const onde = `aso/exame[${i + 1}]`;
        const codigo = e.codigoProcedimento;
        if (!codigo) {
            p.push({
                campo: `${onde}/procRealizado`,
                mensagem: `"${e.nome}" está sem código da Tabela 27. Sem ele o exame não pode ser informado.`,
            });
        } else if (!procedimentoExiste(codigo)) {
            p.push({
                campo: `${onde}/procRealizado`,
                mensagem: `O código ${codigo} de "${e.nome}" não existe na Tabela 27 do leiaute S-1.3.`,
            });
        } else {
            if (codigo === PROCEDIMENTO_OUTROS) vezesOutros += 1;
            conferirTamanho(p, `${onde}/`, "obsProc", e.observacaoProcedimento);
            if (EXIGEM_OBSERVACAO.includes(codigo) && !e.observacaoProcedimento?.trim()) {
                p.push({
                    campo: `${onde}/obsProc`,
                    mensagem: `O código ${codigo} (${procedimento(codigo)}) exige observação sobre o procedimento.`,
                });
            }
            if (codigo === PROCEDIMENTO_AUDIOMETRIA && !e.ordem) {
                p.push({
                    campo: `${onde}/ordExame`,
                    mensagem: "A audiometria tonal ocupacional (0281) exige dizer se é exame inicial ou sequencial.",
                });
            }
        }
        if (d.dataAso && e.dataRealizacao.getTime() > d.dataAso.getTime()) {
            p.push({
                campo: `${onde}/dtExm`,
                mensagem: `"${e.nome}" foi feito depois da emissão do ASO; o leiaute exige data igual ou anterior à do ASO.`,
            });
        }
    });
    if (vezesOutros > 1) {
        p.push({
            campo: "aso/exame/procRealizado",
            mensagem: `O código 9999 só pode aparecer uma vez por evento (MOS, item 1.10 do S-2220), e aparece ${vezesOutros}. Descreva os demais em obsProc.`,
        });
    }

    if (!d.medico.nome?.trim()) {
        p.push({ campo: "aso/medico/nmMed", mensagem: "Falta o nome do médico que emitiu o ASO." });
    }
    if (!d.medico.crm?.trim()) {
        p.push({
            campo: "aso/medico/nrCRM",
            mensagem: "Falta o CRM do médico emitente. O leiaute só dispensa quando o endereço do trabalhador é no exterior.",
        });
    }
    if (!ufValida(d.medico.uf)) {
        p.push({ campo: "aso/medico/ufCRM", mensagem: "Falta a UF do CRM do médico emitente, ou ela não é uma sigla válida." });
    }
    conferirTamanho(p, "aso/medico/", "nmMed", d.medico.nome);
    conferirTamanho(p, "aso/medico/", "nrCRM", d.medico.crm);

    if (d.coordenador) {
        if (!d.coordenador.nome?.trim()) {
            p.push({ campo: "exMedOcup/respMonit/nmResp", mensagem: "Falta o nome do médico coordenador do PCMSO." });
        }
        if (!d.coordenador.crm?.trim()) {
            p.push({ campo: "exMedOcup/respMonit/nrCRM", mensagem: "Falta o CRM do médico coordenador do PCMSO (campo obrigatório no grupo)." });
        }
        if (!ufValida(d.coordenador.uf)) {
            p.push({ campo: "exMedOcup/respMonit/ufCRM", mensagem: "Falta a UF do CRM do médico coordenador do PCMSO." });
        }
        if (d.coordenador.cpf && !cpfValido(d.coordenador.cpf)) {
            p.push({ campo: "exMedOcup/respMonit/cpfResp", mensagem: "O CPF do médico coordenador não é válido." });
        }
        conferirTamanho(p, "exMedOcup/respMonit/", "nmResp", d.coordenador.nome);
        conferirTamanho(p, "exMedOcup/respMonit/", "nrCRM", d.coordenador.crm);
    }

    const referencia = d.dataAso ? referenciaDoPrazoS2220(d.natureza, d.dataAso, d.dataAdmissao) : null;
    const prazo = referencia ? prazoDeEnvio(referencia) : null;

    if (p.length > 0 || !d.dataAso) return { pendencias: p, xml: null, idEvento: null, prazoDeEnvio: prazo };

    const idEvento = gerarIdEvento({
        tipoInscricao: d.empregador.tipoInscricao,
        inscricao: d.empregador.inscricao,
        naturezaJuridica: d.empregador.naturezaJuridica,
        geradoEm: d.geradoEm,
        sequencial: d.sequencial,
    });

    const evento: No = {
        nome: "eSocial",
        atributos: { xmlns: NAMESPACE_S2220 },
        filhos: [
            {
                nome: "evtMonit",
                atributos: { Id: idEvento },
                filhos: [
                    noIdeEvento(d.indicadorRetificacao ?? ORIGINAL, d.numeroRecibo, d.ambiente, d.versaoProcesso),
                    noIdeEmpregador(d.empregador),
                    noIdeVinculo(d.vinculo),
                    {
                        nome: "exMedOcup",
                        filhos: juntar(
                            filho("tpExameOcup", CODIGO_TIPO_EXAME[d.natureza]),
                            {
                                nome: "aso",
                                filhos: juntar(
                                    filho("dtAso", comoData(d.dataAso)),
                                    filho("resAso", codigoResultadoAso(d.aptidao)),
                                    ...d.exames.map((e) => ({
                                        nome: "exame",
                                        filhos: juntar(
                                            filho("dtExm", comoData(e.dataRealizacao)),
                                            filho("procRealizado", e.codigoProcedimento),
                                            filho("obsProc", e.observacaoProcedimento?.trim() || null),
                                            filho("ordExame", e.ordem ? CODIGO_ORDEM_EXAME[e.ordem] : null),
                                            // sigilo médico: só com autorização (MOS 1.6)
                                            filho("indResult", e.autorizaResultado && e.resultado ? CODIGO_INDICADOR_RESULTADO[e.resultado] : null),
                                        ),
                                    })),
                                    {
                                        nome: "medico",
                                        filhos: juntar(
                                            filho("nmMed", d.medico.nome),
                                            filho("nrCRM", d.medico.crm),
                                            filho("ufCRM", d.medico.uf?.toUpperCase()),
                                        ),
                                    },
                                ),
                            },
                            d.coordenador
                                ? {
                                      nome: "respMonit",
                                      filhos: juntar(
                                          filho("cpfResp", d.coordenador.cpf?.replace(/\D/g, "") || null),
                                          filho("nmResp", d.coordenador.nome),
                                          filho("nrCRM", d.coordenador.crm),
                                          filho("ufCRM", d.coordenador.uf?.toUpperCase()),
                                      ),
                                  }
                                : null,
                        ),
                    },
                ],
            },
        ],
    };

    return { pendencias: [], xml: documentoXml(evento), idEvento, prazoDeEnvio: prazo };
}

// ───────────────────────────────────────────────────────────────────────────
// S-2240 — Condições Ambientais do Trabalho (Agentes Nocivos)
// ───────────────────────────────────────────────────────────────────────────

export type TipoAvaliacaoAgente = "QUANTITATIVO" | "QUALITATIVO";
export const CODIGO_TIPO_AVALIACAO: Record<TipoAvaliacaoAgente, string> = { QUANTITATIVO: "1", QUALITATIVO: "2" };

export type UsoDeProtecao = "NAO_SE_APLICA" | "NAO_IMPLEMENTA" | "IMPLEMENTA";
export const CODIGO_USO_PROTECAO: Record<UsoDeProtecao, string> = {
    NAO_SE_APLICA: "0",
    NAO_IMPLEMENTA: "1",
    IMPLEMENTA: "2",
};
export const ROTULO_USO_EPC: Record<UsoDeProtecao, string> = {
    NAO_SE_APLICA: "Não se aplica",
    NAO_IMPLEMENTA: "Não implementa",
    IMPLEMENTA: "Implementa",
};
export const ROTULO_USO_EPI: Record<UsoDeProtecao, string> = {
    NAO_SE_APLICA: "Não se aplica",
    NAO_IMPLEMENTA: "Não utilizado",
    IMPLEMENTA: "Utilizado",
};

/** unMed do campo {unMed}: as 30 unidades do leiaute, na ordem do código. */
export const UNIDADES_DE_MEDIDA: Record<number, string> = {
    1: "dose diária de ruído",
    2: "decibel linear (dB (linear))",
    3: "decibel (C) (dB(C))",
    4: "decibel (A) (dB(A))",
    5: "metro por segundo ao quadrado (m/s2)",
    6: "metro por segundo elevado a 1,75 (m/s1,75)",
    7: "parte de vapor ou gás por milhão de partes de ar contaminado (ppm)",
    8: "miligrama por metro cúbico de ar (mg/m3)",
    9: "fibra por centímetro cúbico (f/cm3)",
    10: "grau Celsius (ºC)",
    11: "metro por segundo (m/s)",
    12: "porcentual",
    13: "lux (lx)",
    14: "unidade formadora de colônias por metro cúbico (ufc/m3)",
    15: "dose diária",
    16: "dose mensal",
    17: "dose trimestral",
    18: "dose anual",
    19: "watt por metro quadrado (W/m2)",
    20: "ampère por metro (A/m)",
    21: "militesla (mT)",
    22: "microtesla (μT)",
    23: "miliampère (mA)",
    24: "quilovolt por metro (kV/m)",
    25: "volt por metro (V/m)",
    26: "joule por metro quadrado (J/m2)",
    27: "milijoule por centímetro quadrado (mJ/cm2)",
    28: "milisievert (mSv)",
    29: "milhão de partículas por decímetro cúbico (mppdc)",
    30: "umidade relativa do ar (UR (%))",
};

/** ideOC do grupo [respReg]. */
export const ORGAOS_DE_CLASSE: Record<number, string> = {
    1: "Conselho Regional de Medicina - CRM",
    4: "Conselho Regional de Engenharia e Agronomia - CREA",
    9: "Outros",
};

export const LOCAL_PROPRIO = 1;
export const LOCAL_TERCEIROS = 2;

export interface AgenteDoEvento {
    /** nome do risco no inventário, só para a mensagem de pendência */
    nome: string;
    codigo: string | null;
    descricao?: string | null;
    tipoAvaliacao?: TipoAvaliacaoAgente | null;
    intensidade?: number | null;
    limiteTolerancia?: number | null;
    unidadeMedida?: number | null;
    tecnicaMedicao?: string | null;
    processoJudicial?: string | null;
    protecao?: {
        epc: UsoDeProtecao;
        epcEficaz?: boolean | null;
        epi: UsoDeProtecao;
        epiEficaz?: boolean | null;
        /** CA ou documento de avaliação de cada EPI */
        certificados: string[];
        complemento?: {
            medidaProtecao: boolean;
            condicoesFuncionamento: boolean;
            usoIninterrupto: boolean;
            prazoValidade: boolean;
            periodicidadeTroca: boolean;
            higienizacao: boolean;
        } | null;
    } | null;
}

export interface Ambiente {
    local: number;
    setor: string | null;
    /** 1 CNPJ, 3 CAEPF, 4 CNO */
    tipoInscricao: number | null;
    inscricao: string | null;
}

export interface ResponsavelRegistros {
    cpf: string | null;
    orgaoClasse: number | null;
    descricaoOrgao?: string | null;
    numeroOrgao?: string | null;
    ufOrgao?: string | null;
}

export interface DadosS2240 {
    empregador: Empregador;
    vinculo: Vinculo;
    inicioDaCondicao: Date | null;
    fimDaCondicao?: Date | null;
    ambiente: Ambiente;
    descricaoAtividades: string | null;
    agentes: AgenteDoEvento[];
    responsaveis: ResponsavelRegistros[];
    observacoes?: string | null;
    dataAdmissao?: Date | null;
    ambienteEsocial: number;
    versaoProcesso: string;
    indicadorRetificacao?: number;
    numeroRecibo?: string | null;
    geradoEm: Date;
    sequencial: number;
    hoje?: Date;
}

export function montarS2240(d: DadosS2240): Montagem {
    const p: Pendencia[] = [];
    const hoje = d.hoje ?? new Date();

    conferirEmpregador(d.empregador, p);
    conferirVinculo(d.vinculo, p);

    if (!d.inicioDaCondicao) {
        p.push({ campo: "infoExpRisco/dtIniCondicao", mensagem: "Falta a data de início da condição descrita." });
    } else {
        if (d.dataAdmissao && d.inicioDaCondicao.getTime() < d.dataAdmissao.getTime()) {
            p.push({
                campo: "infoExpRisco/dtIniCondicao",
                mensagem: "O início da condição é anterior à admissão; o leiaute exige data igual ou posterior à admissão do vínculo.",
            });
        }
        if (d.inicioDaCondicao.getTime() > hoje.getTime() + 30 * DIA) {
            p.push({
                campo: "infoExpRisco/dtIniCondicao",
                mensagem: "O início da condição não pode estar mais de 30 dias à frente da data atual.",
            });
        }
    }
    if (d.fimDaCondicao && d.inicioDaCondicao && d.fimDaCondicao.getTime() < d.inicioDaCondicao.getTime()) {
        p.push({ campo: "infoExpRisco/dtFimCondicao", mensagem: "O fim da condição é anterior ao início." });
    }

    if (!d.ambiente.setor?.trim()) {
        p.push({ campo: "infoAmb/dscSetor", mensagem: "Falta o setor do trabalhador (nome do lugar administrativo, não a descrição detalhada)." });
    }
    if (!d.ambiente.tipoInscricao || !d.ambiente.inscricao?.replace(/\D/g, "")) {
        p.push({
            campo: "infoAmb/nrInsc",
            mensagem: "Falta a inscrição do estabelecimento onde fica o ambiente (CNPJ, CAEPF ou CNO). Cadastre-a no PGR do estabelecimento.",
        });
    } else {
        const digitos = d.ambiente.inscricao.replace(/\D/g, "").length;
        if (digitos !== 12 && digitos !== 14) {
            p.push({
                campo: "infoAmb/nrInsc",
                mensagem: `A inscrição do estabelecimento tem ${digitos} dígitos; o leiaute aceita 12 (CAEPF/CNO) ou 14 (CNPJ).`,
            });
        }
    }

    conferirTamanho(p, "infoAmb/", "dscSetor", d.ambiente.setor);
    conferirTamanho(p, "infoAtiv/", "dscAtivDes", d.descricaoAtividades);
    conferirTamanho(p, "obs/", "obsCompl", d.observacoes);

    if (!d.descricaoAtividades?.trim()) {
        p.push({
            campo: "infoAtiv/dscAtivDes",
            mensagem: "Falta a descrição das atividades do trabalhador. Preencha as atividades do GHE no PGR, com verbos no infinitivo.",
        });
    }

    if (d.agentes.length === 0) {
        p.push({
            campo: "agNoc",
            mensagem: `O grupo [agNoc] é obrigatório. Sem exposição a agente do Anexo IV, informe o código ${AUSENCIA_DE_AGENTE}.`,
        });
    }
    const temAusencia = d.agentes.some((a) => a.codigo === AUSENCIA_DE_AGENTE);
    if (temAusencia && d.agentes.length > 1) {
        p.push({
            campo: "agNoc/codAgNoc",
            mensagem: `O código ${AUSENCIA_DE_AGENTE} (ausência de agente nocivo) não pode conviver com nenhum outro agente no mesmo evento.`,
        });
    }

    d.agentes.forEach((a, i) => {
        const onde = `agNoc[${i + 1}]`;
        if (!a.codigo) {
            p.push({
                campo: `${onde}/codAgNoc`,
                mensagem: `O risco "${a.nome}" está sem código da Tabela 24. Classifique-o no inventário do PGR.`,
            });
            return;
        }
        if (!agenteNocivoExiste(a.codigo)) {
            p.push({ campo: `${onde}/codAgNoc`, mensagem: `O código ${a.codigo} não existe na Tabela 24.` });
            return;
        }
        const ausencia = a.codigo === AUSENCIA_DE_AGENTE;

        if (EXIGEM_DESCRICAO.includes(a.codigo) && !a.descricao?.trim()) {
            p.push({
                campo: `${onde}/dscAgNoc`,
                mensagem: `O código ${a.codigo} é genérico ("e seus compostos"): o leiaute exige descrever o agente.`,
            });
        }
        if (!ausencia && !a.tipoAvaliacao) {
            p.push({
                campo: `${onde}/tpAval`,
                mensagem: `Falta dizer se a avaliação de "${a.nome}" é quantitativa ou qualitativa.`,
            });
        }
        if (ausencia && a.tipoAvaliacao) {
            p.push({ campo: `${onde}/tpAval`, mensagem: `O tipo de avaliação não é informado junto do código ${AUSENCIA_DE_AGENTE}.` });
        }
        conferirTamanho(p, `${onde}/`, "dscAgNoc", a.descricao);
        conferirTamanho(p, `${onde}/`, "tecMedicao", a.tecnicaMedicao);
        a.protecao?.certificados?.forEach((ca, j) => conferirTamanho(p, `${onde}/epcEpi/epi[${j + 1}]/`, "docAval", ca));

        if (a.tipoAvaliacao === "QUANTITATIVO") {
            if (a.intensidade === null || a.intensidade === undefined) {
                p.push({ campo: `${onde}/intConc`, mensagem: `Avaliação quantitativa de "${a.nome}" sem a intensidade medida.` });
            }
            if (!a.unidadeMedida || !UNIDADES_DE_MEDIDA[a.unidadeMedida]) {
                p.push({ campo: `${onde}/unMed`, mensagem: `Avaliação quantitativa de "${a.nome}" sem unidade de medida válida.` });
            }
            if (!a.tecnicaMedicao?.trim()) {
                p.push({
                    campo: `${onde}/tecMedicao`,
                    mensagem: `Falta a técnica de medição de "${a.nome}". A MOS (item 3.3) pede a norma cuja metodologia foi usada, não o nome do aparelho.`,
                });
            }
            if (EXIGEM_LIMITE_TOLERANCIA.includes(a.codigo) && (a.limiteTolerancia === null || a.limiteTolerancia === undefined)) {
                p.push({
                    campo: `${onde}/limTol`,
                    mensagem: `O código ${a.codigo} tem limite de tolerância variável: o leiaute exige informá-lo na avaliação quantitativa.`,
                });
            }
        } else {
            if (a.intensidade !== null && a.intensidade !== undefined) {
                p.push({ campo: `${onde}/intConc`, mensagem: `A intensidade só é informada na avaliação quantitativa ("${a.nome}").` });
            }
            if (a.limiteTolerancia !== null && a.limiteTolerancia !== undefined) {
                p.push({ campo: `${onde}/limTol`, mensagem: `O limite de tolerância só é informado na avaliação quantitativa ("${a.nome}").` });
            }
        }
        if (a.limiteTolerancia !== null && a.limiteTolerancia !== undefined && !EXIGEM_LIMITE_TOLERANCIA.includes(a.codigo)) {
            p.push({
                campo: `${onde}/limTol`,
                mensagem: `O limite de tolerância só pode ser informado para ${EXIGEM_LIMITE_TOLERANCIA.join(" e ")} (MOS, item 7.1 do S-2240).`,
            });
        }
        if (a.codigo === EXIGE_PROCESSO_JUDICIAL && !a.processoJudicial?.trim()) {
            p.push({
                campo: `${onde}/nrProcJud`,
                mensagem: `O código ${EXIGE_PROCESSO_JUDICIAL} é agente incluído por decisão administrativa ou judicial: informe o número do processo.`,
            });
        }
        if (a.codigo !== EXIGE_PROCESSO_JUDICIAL && a.processoJudicial?.trim()) {
            p.push({ campo: `${onde}/nrProcJud`, mensagem: `O número do processo só é informado para o código ${EXIGE_PROCESSO_JUDICIAL}.` });
        }
        if (ausencia && a.protecao) {
            p.push({
                campo: `${onde}/epcEpi`,
                mensagem: `Com o código ${AUSENCIA_DE_AGENTE} o grupo [epcEpi] não é preenchido (MOS, item 1.5 do S-2240).`,
            });
        }
        if (!ausencia && !a.protecao) {
            p.push({
                campo: `${onde}/epcEpi`,
                mensagem: `Falta informar EPC e EPI de "${a.nome}". O eSocial quer saber se há proteção e se ela neutraliza o risco.`,
            });
        }
        if (a.protecao) {
            if (a.protecao.epc === "IMPLEMENTA" && (a.protecao.epcEficaz === null || a.protecao.epcEficaz === undefined)) {
                p.push({ campo: `${onde}/epcEpi/eficEpc`, mensagem: `EPC implementado em "${a.nome}": falta dizer se é eficaz.` });
            }
            if (a.protecao.epi === "IMPLEMENTA") {
                if (a.protecao.epiEficaz === null || a.protecao.epiEficaz === undefined) {
                    p.push({ campo: `${onde}/epcEpi/eficEpi`, mensagem: `EPI utilizado em "${a.nome}": falta dizer se é eficaz.` });
                }
                if (a.protecao.certificados.length === 0) {
                    p.push({
                        campo: `${onde}/epcEpi/epi/docAval`,
                        mensagem: `EPI utilizado em "${a.nome}" sem CA ou documento de avaliação.`,
                    });
                }
                if (!a.protecao.complemento) {
                    p.push({
                        campo: `${onde}/epcEpi/epiCompl`,
                        mensagem: `EPI utilizado em "${a.nome}": falta responder aos requisitos da NR-06 e da NR-09 (grupo [epiCompl]).`,
                    });
                }
            }
            if (a.protecao.certificados.length > 50) {
                p.push({ campo: `${onde}/epcEpi/epi`, mensagem: "O grupo [epi] aceita no máximo 50 ocorrências." });
            }
        }
    });

    if (d.responsaveis.length === 0) {
        p.push({
            campo: "respReg",
            mensagem: "Falta o responsável pelos registros ambientais: quem elaborou o LTCAT ou o documento que o substitui (MOS, item 11.1).",
        });
    }
    const exigeOrgao = d.agentes.some((a) => a.codigo && a.codigo !== AUSENCIA_DE_AGENTE);
    d.responsaveis.forEach((r, i) => {
        const onde = `respReg[${i + 1}]`;
        if (!cpfValido(r.cpf)) {
            p.push({ campo: `${onde}/cpfResp`, mensagem: "O CPF do responsável pelos registros ambientais está ausente ou inválido." });
        }
        if (exigeOrgao) {
            if (!r.orgaoClasse || !ORGAOS_DE_CLASSE[r.orgaoClasse]) {
                p.push({ campo: `${onde}/ideOC`, mensagem: "Com agente nocivo informado, o órgão de classe do responsável é obrigatório." });
            }
            if (!r.numeroOrgao?.trim()) {
                p.push({ campo: `${onde}/nrOC`, mensagem: "Com agente nocivo informado, o número de inscrição no órgão de classe é obrigatório." });
            }
            if (!ufValida(r.ufOrgao)) {
                p.push({ campo: `${onde}/ufOC`, mensagem: "Com agente nocivo informado, a UF do órgão de classe é obrigatória." });
            }
        }
        if (r.orgaoClasse === 9 && !r.descricaoOrgao?.trim()) {
            p.push({ campo: `${onde}/dscOC`, mensagem: "Órgão de classe \"Outros\": informe a sigla do órgão." });
        }
        conferirTamanho(p, `${onde}/`, "dscOC", r.descricaoOrgao);
        conferirTamanho(p, `${onde}/`, "nrOC", r.numeroOrgao);
    });

    const prazo = d.inicioDaCondicao ? prazoDeEnvio(d.inicioDaCondicao) : null;
    if (p.length > 0 || !d.inicioDaCondicao) return { pendencias: p, xml: null, idEvento: null, prazoDeEnvio: prazo };

    const idEvento = gerarIdEvento({
        tipoInscricao: d.empregador.tipoInscricao,
        inscricao: d.empregador.inscricao,
        naturezaJuridica: d.empregador.naturezaJuridica,
        geradoEm: d.geradoEm,
        sequencial: d.sequencial,
    });

    const evento: No = {
        nome: "eSocial",
        atributos: { xmlns: NAMESPACE_S2240 },
        filhos: [
            {
                nome: "evtExpRisco",
                atributos: { Id: idEvento },
                filhos: [
                    noIdeEvento(d.indicadorRetificacao ?? ORIGINAL, d.numeroRecibo, d.ambienteEsocial, d.versaoProcesso),
                    noIdeEmpregador(d.empregador),
                    noIdeVinculo(d.vinculo),
                    {
                        nome: "infoExpRisco",
                        filhos: juntar(
                            filho("dtIniCondicao", comoData(d.inicioDaCondicao)),
                            filho("dtFimCondicao", d.fimDaCondicao ? comoData(d.fimDaCondicao) : null),
                            {
                                nome: "infoAmb",
                                filhos: juntar(
                                    filho("localAmb", String(d.ambiente.local)),
                                    filho("dscSetor", d.ambiente.setor),
                                    filho("tpInsc", String(d.ambiente.tipoInscricao)),
                                    filho("nrInsc", d.ambiente.inscricao?.replace(/\D/g, "")),
                                ),
                            },
                            { nome: "infoAtiv", filhos: juntar(filho("dscAtivDes", d.descricaoAtividades)) },
                            ...d.agentes.map((a) => noAgente(a)),
                            ...d.responsaveis.map((r) => ({
                                nome: "respReg",
                                filhos: juntar(
                                    filho("cpfResp", r.cpf?.replace(/\D/g, "")),
                                    filho("ideOC", r.orgaoClasse ? String(r.orgaoClasse) : null),
                                    filho("dscOC", r.descricaoOrgao),
                                    filho("nrOC", r.numeroOrgao),
                                    filho("ufOC", r.ufOrgao?.toUpperCase()),
                                ),
                            })),
                            d.observacoes?.trim() ? { nome: "obs", filhos: juntar(filho("obsCompl", d.observacoes.trim())) } : null,
                        ),
                    },
                ],
            },
        ],
    };

    return { pendencias: [], xml: documentoXml(evento), idEvento, prazoDeEnvio: prazo };
}

function noAgente(a: AgenteDoEvento): No {
    const quantitativo = a.tipoAvaliacao === "QUANTITATIVO";
    return {
        nome: "agNoc",
        filhos: juntar(
            filho("codAgNoc", a.codigo),
            filho("dscAgNoc", a.descricao?.trim() || null),
            filho("tpAval", a.tipoAvaliacao ? CODIGO_TIPO_AVALIACAO[a.tipoAvaliacao] : null),
            filho("intConc", quantitativo && a.intensidade !== null && a.intensidade !== undefined ? comoDecimal(a.intensidade) : null),
            filho(
                "limTol",
                quantitativo && a.limiteTolerancia !== null && a.limiteTolerancia !== undefined ? comoDecimal(a.limiteTolerancia) : null,
            ),
            filho("unMed", quantitativo && a.unidadeMedida ? String(a.unidadeMedida) : null),
            filho("tecMedicao", quantitativo ? a.tecnicaMedicao?.trim() || null : null),
            filho("nrProcJud", a.processoJudicial?.replace(/\D/g, "") || null),
            a.protecao
                ? {
                      nome: "epcEpi",
                      filhos: juntar(
                          filho("utilizEPC", CODIGO_USO_PROTECAO[a.protecao.epc]),
                          filho(
                              "eficEpc",
                              a.protecao.epc === "IMPLEMENTA" && a.protecao.epcEficaz !== null && a.protecao.epcEficaz !== undefined
                                  ? a.protecao.epcEficaz
                                      ? "S"
                                      : "N"
                                  : null,
                          ),
                          filho("utilizEPI", CODIGO_USO_PROTECAO[a.protecao.epi]),
                          filho(
                              "eficEpi",
                              a.protecao.epi === "IMPLEMENTA" && a.protecao.epiEficaz !== null && a.protecao.epiEficaz !== undefined
                                  ? a.protecao.epiEficaz
                                      ? "S"
                                      : "N"
                                  : null,
                          ),
                          ...a.protecao.certificados.map((ca) => ({ nome: "epi", filhos: juntar(filho("docAval", ca)) })),
                          a.protecao.complemento
                              ? {
                                    nome: "epiCompl",
                                    filhos: juntar(
                                        filho("medProtecao", a.protecao.complemento.medidaProtecao ? "S" : "N"),
                                        filho("condFuncto", a.protecao.complemento.condicoesFuncionamento ? "S" : "N"),
                                        filho("usoInint", a.protecao.complemento.usoIninterrupto ? "S" : "N"),
                                        filho("przValid", a.protecao.complemento.prazoValidade ? "S" : "N"),
                                        filho("periodicTroca", a.protecao.complemento.periodicidadeTroca ? "S" : "N"),
                                        filho("higienizacao", a.protecao.complemento.higienizacao ? "S" : "N"),
                                    ),
                                }
                              : null,
                      ),
                  }
                : null,
        ),
    };
}

// ───────────────────────────────────────────────────────────────────────────
// Pedaços comuns aos dois eventos
// ───────────────────────────────────────────────────────────────────────────

export function noIdeEvento(indRetif: number, recibo: string | null | undefined, ambiente: number, versao: string): No {
    return {
        nome: "ideEvento",
        filhos: juntar(
            filho("indRetif", String(indRetif)),
            filho("nrRecibo", indRetif === RETIFICACAO ? recibo : null),
            filho("tpAmb", String(ambiente)),
            filho("procEmi", String(PROCESSO_EMISSAO_EMPREGADOR)),
            filho("verProc", versao),
        ),
    };
}

export const noIdeEmpregador = (e: Empregador): No => ({
    nome: "ideEmpregador",
    filhos: juntar(filho("tpInsc", String(e.tipoInscricao)), filho("nrInsc", e.inscricao.replace(/\D/g, ""))),
});

export const noIdeVinculo = (v: Vinculo): No => ({
    nome: "ideVinculo",
    filhos: juntar(
        filho("cpfTrab", v.cpf.replace(/\D/g, "")),
        filho("matricula", v.matricula?.trim() || null),
        filho("codCateg", !v.matricula?.trim() && v.codigoCategoria ? String(v.codigoCategoria) : null),
    ),
});

export function conferirEmpregador(e: Empregador, p: Pendencia[]) {
    const digitos = (e.inscricao ?? "").replace(/\D/g, "").length;
    if (e.tipoInscricao !== 1 && e.tipoInscricao !== 2) {
        p.push({ campo: "ideEmpregador/tpInsc", mensagem: "O tipo de inscrição do empregador tem de ser 1 (CNPJ) ou 2 (CPF)." });
    }
    if (digitos !== 8 && digitos !== 11 && digitos !== 14) {
        p.push({
            campo: "ideEmpregador/nrInsc",
            mensagem: "Falta o CNPJ (ou CPF) do cliente no cadastro: o leiaute aceita 8, 11 ou 14 dígitos.",
        });
    }
}

export function conferirVinculo(v: Vinculo, p: Pendencia[]) {
    if (!cpfValido(v.cpf)) {
        p.push({ campo: "ideVinculo/cpfTrab", mensagem: "O CPF do trabalhador está ausente ou inválido." });
    }
    if (!v.matricula?.trim() && !v.codigoCategoria) {
        p.push({
            campo: "ideVinculo/matricula",
            mensagem: "Falta a matrícula do trabalhador. Ela tem de ser a mesma informada no S-2200 ou S-2300.",
        });
    }
}
