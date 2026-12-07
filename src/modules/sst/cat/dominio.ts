import {
    comoData,
    conferirEmpregador,
    conferirTamanho,
    conferirVinculo,
    diaUtilFiscal,
    documentoXml,
    filho,
    gerarIdEvento,
    juntar,
    NAMESPACE_S2210,
    noIdeEmpregador,
    noIdeEvento,
    noIdeVinculo,
    ORIGINAL,
    RETIFICACAO,
    ufValida,
    type Empregador,
    type Montagem,
    type No,
    type Pendencia,
    type Vinculo,
} from "../esocial/dominio";
import { diaBR } from "../epi/dominio";
import { existeNaTabela14, existeNaTabela15, naturezaDaLesao, parteDoCorpo, tipoDeLogradouro } from "./tabelas";

/**
 * CAT — Comunicação de Acidente de Trabalho, evento S-2210 do eSocial.
 *
 * Fonte das regras: leiaute S-1.3 (NT 08/2026), grupo evtCAT, e o Manual de
 * Orientação do eSocial (MOS), seção do S-2210. Cada regra abaixo cita o campo
 * do leiaute a que obedece; datas de corte (2022-01-26, 2022-07-20,
 * 2023-01-16, 2024-01-22) são as que o próprio leiaute traz.
 *
 * O que o sistema NÃO decide: se o fato é ou não acidente de trabalho, o
 * diagnóstico, a CID e o tempo de tratamento. Isso é do profissional que
 * assina o atestado; o sistema recebe, confere o formato e as combinações
 * que o leiaute proíbe, e só gera o evento quando não resta pendência.
 */

export * from "./rotulos";
import {
    CAT_INICIAL,
    CAT_OBITO,
    CAT_REABERTURA,
    CORTE_HORA_DO_ACIDENTE,
    CORTE_HORAS_ANTES,
    CORTE_TABELA_14,
    CORTE_ULTIMO_DIA,
    LOCAL_COM_CEP,
    LOCAL_COM_MUNICIPIO,
    LOCAL_DE_TERCEIROS,
    LOCAL_NO_EXTERIOR,
    ROTULO_LATERALIDADE,
    ROTULO_ORGAO_EMITENTE,
    ROTULO_TIPO_LOCAL,
    TIPO_ACIDENTE_DOENCA,
    TIPO_ACIDENTE_TIPICO,
    TIPO_ACIDENTE_TRAJETO,
} from "./rotulos";

// ───────────────────────────────────────────────────────────────────────────
// Dados de entrada
// ───────────────────────────────────────────────────────────────────────────

/** Os campos da CAT como o banco os guarda (nomes de sst_cats). */
export interface CatDados {
    tipoCat: number;
    tipoAcidente: number;
    dataAcidente: Date;
    horaAcidente: string | null;
    horasTrabalhadasAntes: string | null;
    obito: boolean;
    dataObito: Date | null;
    comunicouPolicia: boolean;
    situacaoGeradora: string | null;
    iniciativa: number;
    observacao: string | null;
    ultimoDiaTrabalhado: Date | null;
    houveAfastamento: boolean | null;

    tipoLocal: number | null;
    descricaoLocal: string | null;
    tipoLogradouro: string | null;
    logradouro: string | null;
    numeroLogradouro: string | null;
    complementoLocal: string | null;
    bairro: string | null;
    cep: string | null;
    codigoMunicipio: string | null;
    uf: string | null;
    pais: string | null;
    codigoPostal: string | null;
    localTipoInscricao: number | null;
    localInscricao: string | null;

    parteAtingida: string | null;
    lateralidade: number | null;
    agenteCausador: string | null;

    dataAtendimento: Date | null;
    horaAtendimento: string | null;
    internacao: boolean | null;
    duracaoTratamento: number | null;
    afastamento: boolean | null;
    naturezaLesao: string | null;
    complementoLesao: string | null;
    diagnosticoProvavel: string | null;
    cid: string | null;
    observacaoMedica: string | null;
    emitenteNome: string | null;
    emitenteOrgao: number | null;
    emitenteRegistro: string | null;
    emitenteUf: string | null;
}

/** A CAT de origem de uma reabertura ou de uma comunicação de óbito. */
export interface OrigemDaCat {
    dataAcidente: Date;
    ultimoDiaTrabalhado: Date | null;
    /** recibo do último S-2210 desta cadeia, aceito pelo eSocial; null se ainda não há */
    recibo: string | null;
}

export interface DadosS2210 {
    empregador: Empregador;
    vinculo: Vinculo;
    dataAdmissao: Date | null;
    cat: CatDados;
    origem: OrigemDaCat | null;
    ambiente: number;
    versaoProcesso: string;
    indicadorRetificacao?: number;
    numeroRecibo?: string | null;
    geradoEm: Date;
    sequencial: number;
    /** hoje, para as críticas de data no futuro */
    hoje?: Date;
}

// ───────────────────────────────────────────────────────────────────────────
// Funções puras de apoio
// ───────────────────────────────────────────────────────────────────────────

/** Dia do calendário de Brasília, "AAAA-MM-DD": as datas do módulo ficam ao meio-dia de Brasília. */
const dia = (d: Date) => diaBR(d);

/** HHMM de 0000 a 2359, com minutos até 59 (TS_hora). */
export const horaValida = (h: string | null | undefined) => !!h && /^([01]\d|2[0-3])[0-5]\d$/.test(h);

/** HHMM com horas de 00 a 99 e minutos até 59 (TS_hora_99), para as horas já trabalhadas. */
export const horasAcumuladasValidas = (h: string | null | undefined) => !!h && /^\d{2}[0-5]\d$/.test(h);

/** Número de recibo do eSocial (TS_nrRecibo): 1.x.19 dígitos, 23 posições. */
export const reciboValido = (r: string | null | undefined) => !!r && /^1\.\d\.\d{19}$/.test(r);

/** CID-10 sem ponto, em maiúsculas: "S61.0" vira "S610". */
export const normalizarCid = (c: string | null | undefined) => (c ?? "").replace(/[.\s]/g, "").toUpperCase();
export const cidValida = (c: string | null | undefined) => /^[A-Z]\d{2}\d?$/.test(normalizarCid(c));

const soDigitos = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "");

/**
 * Prazo de envio do S-2210 (MOS): até o primeiro dia útil seguinte ao da
 * ocorrência e, em caso de morte, de imediato. Para a comunicação de óbito
 * posterior à CAT inicial, o fato é o dia do óbito.
 *
 * A reabertura não tem prazo fixado no manual; devolve null em vez de inventar um.
 */
export function prazoDaCat(c: Pick<CatDados, "tipoCat" | "dataAcidente" | "obito" | "dataObito">): Date | null {
    if (c.tipoCat === CAT_REABERTURA) return null;
    if (c.obito || c.tipoCat === CAT_OBITO) {
        return meioDiaBrasilia(c.dataObito ?? c.dataAcidente);
    }
    const d = meioDiaBrasilia(c.dataAcidente);
    do d.setUTCDate(d.getUTCDate() + 1);
    while (!diaUtilFiscal(d));
    return d;
}

/** 15h UTC do dia do calendário (meio-dia de Brasília), como as demais datas do módulo. */
function meioDiaBrasilia(d: Date): Date {
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 15));
}

/** Situação de uma CAT para a tela, derivada dos eventos já gerados. */
export type SituacaoDaCat = "SEM_EVENTO" | "A_ASSINAR" | "TRANSMITIDA" | "ACEITA" | "REJEITADA";

export const ROTULO_SITUACAO_CAT: Record<SituacaoDaCat, string> = {
    SEM_EVENTO: "Evento ainda não gerado",
    A_ASSINAR: "Evento gerado, a assinar",
    TRANSMITIDA: "Transmitida",
    ACEITA: "Aceita pelo eSocial",
    REJEITADA: "Rejeitada",
};

/**
 * A situação é a do evento mais recente: uma retificação substitui o
 * original. O número da CAT só existe depois do aceite, é o recibo.
 */
export function situacaoDaCat(eventos: { status: "GERADO" | "ENVIADO" | "ACEITO" | "REJEITADO"; createdAt: Date }[]): SituacaoDaCat {
    const ultimo = [...eventos].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
    if (!ultimo) return "SEM_EVENTO";
    return ultimo.status === "GERADO"
        ? "A_ASSINAR"
        : ultimo.status === "ENVIADO"
          ? "TRANSMITIDA"
          : ultimo.status === "ACEITO"
            ? "ACEITA"
            : "REJEITADA";
}

/**
 * Recibo que vale como "número da CAT": o do evento aceito mais recente. Só
 * evento ACEITO conta; um recibo de evento ainda "transmitido" pode ser
 * rejeitado depois.
 */
export function reciboDaCat(eventos: { status: string; reciboRetorno: string | null; createdAt: Date }[]): string | null {
    const aceitos = eventos.filter((e) => e.status === "ACEITO" && e.reciboRetorno).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return aceitos[0]?.reciboRetorno ?? null;
}

// ───────────────────────────────────────────────────────────────────────────
// Conferência
// ───────────────────────────────────────────────────────────────────────────

export function conferirCat(d: DadosS2210): Pendencia[] {
    const p: Pendencia[] = [];
    const c = d.cat;
    const hoje = d.hoje ?? new Date();
    const falta = (campo: string, mensagem: string) => p.push({ campo, mensagem });

    conferirEmpregador(d.empregador, p);
    conferirVinculo(d.vinculo, p);

    if (d.indicadorRetificacao === RETIFICACAO && !reciboValido(d.numeroRecibo)) {
        falta("ideEvento/nrRecibo", "A retificação precisa do número do recibo do arquivo original (23 posições, formato 1.x.xxxxxxxxxxxxxxxxxxx).");
    }

    // ── tipo e data do acidente ──
    if (![1, 2, 3].includes(c.tipoAcidente)) {
        falta("cat/tpAcid", "Informe o tipo de acidente: típico, doença profissional ou do trabalho, ou trajeto.");
    }
    if (![1, 2, 3].includes(c.tipoCat)) {
        falta("cat/tpCat", "Informe o tipo de CAT: inicial, reabertura ou comunicação de óbito.");
    }
    const data = dia(c.dataAcidente);
    if (data > dia(hoje)) {
        falta("cat/dtAcid", "A data do acidente está no futuro; o leiaute exige data igual ou anterior à de hoje.");
    }
    if (d.dataAdmissao && data < dia(d.dataAdmissao)) {
        falta("cat/dtAcid", "A data do acidente é anterior à admissão do trabalhador.");
    }

    // ── hora do acidente e horas trabalhadas antes ──
    const trajeto = c.tipoAcidente === TIPO_ACIDENTE_TRAJETO;
    const doenca = c.tipoAcidente === TIPO_ACIDENTE_DOENCA;
    const tipico = c.tipoAcidente === TIPO_ACIDENTE_TIPICO;
    const exigeHora = tipico || (trajeto && data >= CORTE_HORA_DO_ACIDENTE);
    const exigeHorasAntes = tipico || (trajeto && data >= CORTE_HORAS_ANTES);
    if (!doenca) {
        if (exigeHora && !c.horaAcidente) falta("cat/hrAcid", "Informe a hora do acidente (HHMM). É obrigatória no acidente típico e no de trajeto.");
        if (c.horaAcidente && !horaValida(c.horaAcidente)) falta("cat/hrAcid", "A hora do acidente tem de estar entre 0000 e 2359, com minutos até 59.");
        if (exigeHorasAntes && !c.horasTrabalhadasAntes) {
            falta("cat/hrsTrabAntesAcid", "Informe as horas trabalhadas antes do acidente (HHMM); 0000 se a jornada ainda não tinha começado.");
        }
        if (c.horasTrabalhadasAntes && !horasAcumuladasValidas(c.horasTrabalhadasAntes)) {
            falta("cat/hrsTrabAntesAcid", "As horas trabalhadas antes do acidente têm de estar no formato HHMM, com minutos até 59.");
        }
    }

    // ── óbito ──
    if (c.tipoCat === CAT_OBITO && !c.obito) {
        falta("cat/indCatObito", "A comunicação de óbito (tpCat = 3) exige indicar o óbito.");
    }
    if (c.tipoCat === CAT_REABERTURA && c.obito) {
        falta("cat/indCatObito", "A reabertura (tpCat = 2) não pode indicar óbito. Se o trabalhador faleceu, a CAT é a de comunicação de óbito.");
    }
    if (c.obito) {
        if (!c.dataObito) {
            falta("cat/dtObito", "Informe a data do óbito.");
        } else {
            if (dia(c.dataObito) < data) falta("cat/dtObito", "A data do óbito não pode ser anterior à do acidente.");
            if (dia(c.dataObito) > dia(hoje)) falta("cat/dtObito", "A data do óbito está no futuro.");
        }
    }

    // ── situação geradora, iniciativa, observação ──
    if (!c.situacaoGeradora) {
        falta("cat/codSitGeradora", "Informe a situação geradora do acidente ou da doença (Tabela 15 do eSocial).");
    } else if (!existeNaTabela15(c.situacaoGeradora)) {
        falta("cat/codSitGeradora", `O código ${c.situacaoGeradora} não existe na Tabela 15 do eSocial.`);
    }
    if (![1, 2, 3].includes(c.iniciativa)) {
        falta("cat/iniciatCAT", "Informe a iniciativa da CAT: empregador, ordem judicial ou órgão fiscalizador.");
    }
    if (trajeto && !c.observacao?.trim()) {
        falta("cat/obsCAT", "No acidente de trajeto, descreva o deslocamento e diga se o percurso foi alterado ou interrompido por motivo alheio ao trabalho (MOS, item 5.1).");
    }
    conferirTamanho(p, "cat/", "obsCAT", c.observacao);

    // ── último dia trabalhado e afastamento (acidentes a partir de 2023-01-16) ──
    if (data >= CORTE_ULTIMO_DIA) {
        if (!c.ultimoDiaTrabalhado) {
            falta("cat/ultDiaTrab", "Informe o último dia trabalhado. É obrigatório para acidentes a partir de 16/01/2023.");
        } else {
            const u = dia(c.ultimoDiaTrabalhado);
            if (u > dia(hoje)) falta("cat/ultDiaTrab", "O último dia trabalhado está no futuro.");
            if (d.dataAdmissao && u < dia(d.dataAdmissao)) falta("cat/ultDiaTrab", "O último dia trabalhado é anterior à admissão.");
            if (c.tipoCat !== CAT_INICIAL && d.origem?.ultimoDiaTrabalhado && u <= dia(d.origem.ultimoDiaTrabalhado)) {
                falta("cat/ultDiaTrab", "Na reabertura, o último dia trabalhado tem de ser posterior ao da CAT de origem.");
            }
        }
        if (c.houveAfastamento === null) falta("cat/houveAfast", "Diga se houve afastamento. É obrigatório para acidentes a partir de 16/01/2023.");
    }

    // ── CAT de origem (reabertura e óbito) ──
    if (c.tipoCat !== CAT_INICIAL) {
        if (!d.origem) {
            falta(
                "catOrigem",
                "Reabertura e comunicação de óbito partem de uma CAT de origem. Registre a CAT inicial aqui (MOS, item 13.1) e escolha-a como origem.",
            );
        } else {
            if (!reciboValido(d.origem.recibo)) {
                falta(
                    "catOrigem/nrRecCatOrig",
                    "A CAT de origem ainda não tem recibo aceito pelo eSocial. Marque o evento dela como aceito, com o número do recibo, antes de gerar este.",
                );
            }
            if (dia(d.origem.dataAcidente) !== data) {
                falta("cat/dtAcid", "Na reabertura e no óbito, a data do acidente é a mesma da CAT de origem.");
            }
        }
    }

    // ── local do acidente ──
    const tl = c.tipoLocal;
    if (tl === null || !ROTULO_TIPO_LOCAL[tl]) {
        falta("localAcidente/tpLocal", "Informe o tipo de local do acidente.");
    } else {
        if (!c.logradouro?.trim()) falta("localAcidente/dscLograd", "Informe o logradouro do local do acidente.");
        if (!c.numeroLogradouro?.trim()) falta("localAcidente/nrLograd", 'Informe o número do local do acidente ("S/N" se não houver).');
        if (c.tipoLogradouro && !tipoDeLogradouro(c.tipoLogradouro)) {
            falta("localAcidente/tpLograd", `O tipo de logradouro ${c.tipoLogradouro} não existe na Tabela 20 do eSocial.`);
        }
        if (tl === LOCAL_NO_EXTERIOR) {
            if (!c.pais || !/^\d{3}$/.test(c.pais)) falta("localAcidente/pais", "Informe o código do país (3 dígitos, Tabela 06) do local no exterior.");
            if (!c.codigoPostal || c.codigoPostal.trim().length < 4 || c.codigoPostal.trim().length > 12) {
                falta("localAcidente/codPostal", "Informe o código postal do local no exterior (4 a 12 caracteres).");
            }
        } else {
            if (LOCAL_COM_CEP.includes(tl) && !/^\d{8}$/.test(soDigitos(c.cep))) {
                falta("localAcidente/cep", "Informe o CEP do local, com 8 dígitos.");
            }
            if (LOCAL_COM_MUNICIPIO.includes(tl) && !/^\d{7}$/.test(soDigitos(c.codigoMunicipio))) {
                falta("localAcidente/codMunic", "Informe o código IBGE do município (7 dígitos).");
            }
            if (LOCAL_COM_MUNICIPIO.includes(tl) && !ufValida(c.uf)) {
                falta("localAcidente/uf", "Informe a UF do local do acidente.");
            }
        }
        if (c.localTipoInscricao || c.localInscricao || tl === LOCAL_DE_TERCEIROS) {
            const n = soDigitos(c.localInscricao).length;
            if (!c.localTipoInscricao || ![1, 3, 4].includes(c.localTipoInscricao)) {
                falta("localAcidente/ideLocalAcid/tpInsc", "Diga se a inscrição do local é CNPJ, CAEPF ou CNO.");
            } else if (c.localTipoInscricao === 1 && n !== 14) {
                falta("localAcidente/ideLocalAcid/nrInsc", "O CNPJ do local tem 14 dígitos.");
            } else if (c.localTipoInscricao !== 1 && n !== 12) {
                falta("localAcidente/ideLocalAcid/nrInsc", "O CAEPF e o CNO têm 12 dígitos.");
            }
        }
    }
    conferirTamanho(p, "localAcidente/", "dscLocal", c.descricaoLocal);
    conferirTamanho(p, "localAcidente/", "dscLograd", c.logradouro);
    conferirTamanho(p, "localAcidente/", "nrLograd", c.numeroLogradouro);
    conferirTamanho(p, "localAcidente/", "complemento", c.complementoLocal);
    conferirTamanho(p, "localAcidente/", "bairro", c.bairro);

    // ── parte atingida e agente causador ──
    if (!c.parteAtingida) falta("parteAtingida/codParteAting", "Informe a parte do corpo atingida (Tabela 13 do eSocial).");
    else if (!parteDoCorpo(c.parteAtingida)) falta("parteAtingida/codParteAting", `O código ${c.parteAtingida} não existe na Tabela 13 do eSocial.`);
    if (c.lateralidade === null || !ROTULO_LATERALIDADE[c.lateralidade]) {
        falta("parteAtingida/lateralidade", "Informe a lateralidade; use \"não aplicável\" quando a parte atingida é única, como a cabeça.");
    }

    if (!c.agenteCausador) {
        falta("agenteCausador/codAgntCausador", "Informe o agente causador (Tabela 14 do eSocial).");
    } else if (data >= CORTE_TABELA_14 && !doenca) {
        if (!existeNaTabela14(c.agenteCausador)) {
            falta(
                "agenteCausador/codAgntCausador",
                `Para acidente a partir de 22/01/2024 o agente causador tem de estar na Tabela 14; ${c.agenteCausador} não está.`,
            );
        }
    } else if (!existeNaTabela14(c.agenteCausador) && !existeNaTabela15(c.agenteCausador)) {
        falta("agenteCausador/codAgntCausador", `O código ${c.agenteCausador} não existe nas Tabelas 14 e 15 do eSocial.`);
    }

    // ── atestado médico ──
    if (!c.dataAtendimento) {
        falta("atestado/dtAtendimento", "Informe a data do atendimento médico.");
    } else {
        const a = dia(c.dataAtendimento);
        if (a < data) falta("atestado/dtAtendimento", "O atendimento não pode ser anterior ao acidente.");
        if (a > dia(hoje)) falta("atestado/dtAtendimento", "A data do atendimento está no futuro.");
    }
    if (!horaValida(c.horaAtendimento)) falta("atestado/hrAtendimento", "Informe a hora do atendimento (HHMM, de 0000 a 2359).");
    if (c.internacao === null) falta("atestado/indInternacao", "Diga se houve internação.");
    if (c.duracaoTratamento === null || c.duracaoTratamento < 0 || c.duracaoTratamento > 9999 || !Number.isInteger(c.duracaoTratamento)) {
        falta("atestado/durTrat", "Informe a duração estimada do tratamento em dias (0 a 9999).");
    } else if (c.obito && c.duracaoTratamento !== 0) {
        falta("atestado/durTrat", "Em caso de óbito, a duração do tratamento é 0.");
    }
    if (c.afastamento === null) falta("atestado/indAfast", "Diga se o atestado indica afastamento.");
    else if (c.obito && c.afastamento) falta("atestado/indAfast", "Em caso de óbito não se informa afastamento.");

    if (!c.naturezaLesao) falta("atestado/dscLesao", "Informe a natureza da lesão (Tabela 17 do eSocial).");
    else if (!naturezaDaLesao(c.naturezaLesao)) falta("atestado/dscLesao", `O código ${c.naturezaLesao} não existe na Tabela 17 do eSocial.`);
    if (!c.cid) falta("atestado/codCID", "A CID é obrigatória na CAT (MOS, item 8.1).");
    else if (!cidValida(c.cid)) falta("atestado/codCID", "A CID tem de ter 3 ou 4 caracteres, como S61 ou S610 (sem o ponto).");
    conferirTamanho(p, "atestado/", "dscCompLesao", c.complementoLesao);
    conferirTamanho(p, "atestado/", "diagProvavel", c.diagnosticoProvavel);
    conferirTamanho(p, "atestado/", "observacao", c.observacaoMedica);

    const emitente = "atestado/emitente/";
    if (!c.emitenteNome || c.emitenteNome.trim().length < 2) falta(`${emitente}nmEmit`, "Informe o nome do médico ou dentista que emitiu o atestado.");
    conferirTamanho(p, emitente, "nmEmit", c.emitenteNome);
    if (!c.emitenteOrgao || !ROTULO_ORGAO_EMITENTE[c.emitenteOrgao]) falta(`${emitente}ideOC`, "Informe o órgão de classe do emitente: CRM, CRO ou RMS.");
    if (!c.emitenteRegistro?.trim()) falta(`${emitente}nrOC`, "Informe o número de inscrição do emitente no órgão de classe.");
    else if (c.emitenteRegistro.trim().length > 14) falta(`${emitente}nrOC`, "O número do órgão de classe aceita no máximo 14 caracteres.");
    if ((c.emitenteOrgao === 1 || c.emitenteOrgao === 2) && !ufValida(c.emitenteUf)) {
        falta(`${emitente}ufOC`, "Informe a UF do conselho (CRM ou CRO) do emitente.");
    }

    return p;
}

// ───────────────────────────────────────────────────────────────────────────
// Montagem do evento
// ───────────────────────────────────────────────────────────────────────────

const sn = (v: boolean) => (v ? "S" : "N");
const texto = (v: string | null | undefined) => v?.trim() || null;

export function montarS2210(d: DadosS2210): Montagem {
    const pendencias = conferirCat(d);
    const c = d.cat;
    const prazo = prazoDaCat(c);
    if (pendencias.length > 0) return { pendencias, xml: null, idEvento: null, prazoDeEnvio: prazo };

    const idEvento = gerarIdEvento({
        tipoInscricao: d.empregador.tipoInscricao,
        inscricao: d.empregador.inscricao,
        naturezaJuridica: d.empregador.naturezaJuridica,
        geradoEm: d.geradoEm,
        sequencial: d.sequencial,
    });

    const doenca = c.tipoAcidente === TIPO_ACIDENTE_DOENCA;
    const tl = c.tipoLocal as number;
    const exterior = tl === LOCAL_NO_EXTERIOR;
    const cep = soDigitos(c.cep);
    const municipio = soDigitos(c.codigoMunicipio);
    const inscricaoDoLocal = c.localTipoInscricao
        ? { nome: "ideLocalAcid", filhos: juntar(filho("tpInsc", String(c.localTipoInscricao)), filho("nrInsc", soDigitos(c.localInscricao))) }
        : null;

    const cat: No = {
        nome: "cat",
        filhos: juntar(
            filho("dtAcid", comoData(c.dataAcidente)),
            filho("tpAcid", String(c.tipoAcidente)),
            // doença ocupacional não leva hora nem horas trabalhadas (MOS 4.2)
            filho("hrAcid", doenca ? null : texto(c.horaAcidente)),
            filho("hrsTrabAntesAcid", doenca ? null : texto(c.horasTrabalhadasAntes)),
            filho("tpCat", String(c.tipoCat)),
            filho("indCatObito", sn(c.obito)),
            filho("dtObito", c.obito && c.dataObito ? comoData(c.dataObito) : null),
            filho("indComunPolicia", sn(c.comunicouPolicia)),
            filho("codSitGeradora", c.situacaoGeradora),
            filho("iniciatCAT", String(c.iniciativa)),
            filho("obsCAT", texto(c.observacao)),
            filho("ultDiaTrab", c.ultimoDiaTrabalhado ? comoData(c.ultimoDiaTrabalhado) : null),
            filho("houveAfast", c.houveAfastamento === null ? null : sn(c.houveAfastamento)),
            {
                nome: "localAcidente",
                filhos: juntar(
                    filho("tpLocal", String(tl)),
                    filho("dscLocal", texto(c.descricaoLocal)),
                    filho("tpLograd", texto(c.tipoLogradouro)),
                    filho("dscLograd", texto(c.logradouro)),
                    filho("nrLograd", texto(c.numeroLogradouro)),
                    filho("complemento", texto(c.complementoLocal)),
                    filho("bairro", texto(c.bairro)),
                    // no exterior o leiaute não aceita CEP, município nem UF
                    filho("cep", !exterior && cep.length === 8 ? cep : null),
                    filho("codMunic", !exterior && municipio.length === 7 ? municipio : null),
                    filho("uf", !exterior && c.uf ? c.uf.toUpperCase() : null),
                    filho("pais", exterior ? c.pais : null),
                    filho("codPostal", exterior ? texto(c.codigoPostal) : null),
                    inscricaoDoLocal,
                ),
            },
            {
                nome: "parteAtingida",
                filhos: juntar(filho("codParteAting", c.parteAtingida), filho("lateralidade", String(c.lateralidade))),
            },
            { nome: "agenteCausador", filhos: juntar(filho("codAgntCausador", c.agenteCausador)) },
            {
                nome: "atestado",
                filhos: juntar(
                    filho("dtAtendimento", c.dataAtendimento ? comoData(c.dataAtendimento) : null),
                    filho("hrAtendimento", c.horaAtendimento),
                    filho("indInternacao", c.internacao === null ? null : sn(c.internacao)),
                    filho("durTrat", c.duracaoTratamento === null ? null : String(c.duracaoTratamento)),
                    filho("indAfast", c.afastamento === null ? null : sn(c.afastamento)),
                    filho("dscLesao", c.naturezaLesao),
                    filho("dscCompLesao", texto(c.complementoLesao)),
                    filho("diagProvavel", texto(c.diagnosticoProvavel)),
                    filho("codCID", normalizarCid(c.cid)),
                    filho("observacao", texto(c.observacaoMedica)),
                    {
                        nome: "emitente",
                        filhos: juntar(
                            filho("nmEmit", texto(c.emitenteNome)),
                            filho("ideOC", String(c.emitenteOrgao)),
                            filho("nrOC", texto(c.emitenteRegistro)),
                            filho("ufOC", c.emitenteOrgao === 1 || c.emitenteOrgao === 2 ? c.emitenteUf?.toUpperCase() : null),
                        ),
                    },
                ),
            },
            c.tipoCat !== CAT_INICIAL && d.origem?.recibo
                ? { nome: "catOrigem", filhos: juntar(filho("nrRecCatOrig", d.origem.recibo)) }
                : null,
        ),
    };

    const evento: No = {
        nome: "eSocial",
        atributos: { xmlns: NAMESPACE_S2210 },
        filhos: [
            {
                nome: "evtCAT",
                atributos: { Id: idEvento },
                filhos: [
                    noIdeEvento(d.indicadorRetificacao ?? ORIGINAL, d.numeroRecibo, d.ambiente, d.versaoProcesso),
                    noIdeEmpregador(d.empregador),
                    noIdeVinculo(d.vinculo),
                    cat,
                ],
            },
        ],
    };

    return { pendencias: [], xml: documentoXml(evento), idEvento, prazoDeEnvio: prazo };
}
