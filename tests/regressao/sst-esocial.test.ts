import { test } from "node:test";
import assert from "node:assert/strict";

import {
    AMBIENTE_PRODUCAO_RESTRITA,
    CODIGO_TIPO_EXAME,
    codigoResultadoAso,
    comoDecimal,
    cpfValido,
    diaUtilFiscal,
    documentoXml,
    domingoDePascoa,
    gerarIdEvento,
    idDeEventoValido,
    montarS2220,
    LIMITE_DE_TEXTO,
    montarS2240,
    NAMESPACE_S2220,
    NAMESPACE_S2240,
    prazoDeEnvio,
    referenciaDoPrazoS2220,
    UNIDADES_DE_MEDIDA,
    type DadosS2220,
    type DadosS2240,
} from "@/modules/sst/esocial/dominio";
import { AGENTES_NOCIVOS, AUSENCIA_DE_AGENTE, agenteNocivoExiste, buscarAgentesNocivos } from "@/modules/sst/esocial/tabela24";
import { buscarProcedimentos, procedimento, procedimentoExiste, TOTAL_PROCEDIMENTOS } from "@/modules/sst/esocial/tabela27";

/**
 * Cada teste aqui cita o item do leiaute S-1.3 (NT 08/2026), do XSD
 * v_S_01_03_00 ou da MOS que o sustenta. Se o eSocial mudar a regra, é este
 * arquivo que tem de mudar primeiro.
 */

const dia = (iso: string) => new Date(`${iso}T12:00:00-03:00`);
/** CPFs válidos de teste (dígitos conferidos pelo próprio algoritmo). */
const CPF_TRAB = "52998224725";
const CPF_MEDICO = "11144477735";

// ─── Tabelas oficiais ───────────────────────────────────────────────────────

test("Tabela 27: os códigos citados nas validações do leiaute existem", () => {
    assert.equal(TOTAL_PROCEDIMENTOS, 1450);
    for (const c of ["0281", "0295", "1057", "1078", "0130", "0693", "9999", "0583", "1230"]) {
        assert.ok(procedimentoExiste(c), `faltou ${c}`);
    }
    assert.equal(procedimento("0281"), "Audiometria tonal ocupacional");
    assert.equal(procedimento("0295"), "Avaliação clínica ocupacional (anamnese e exame físico)");
    assert.equal(procedimento("0000"), null);
});

test("Tabela 27: busca por texto sem acento acha o código", () => {
    const achados = buscarProcedimentos("audiometria tonal ocupacional");
    assert.equal(achados[0]?.codigo, "0281");
    assert.equal(buscarProcedimentos("espirom").some((p) => p.codigo === "1057"), true);
    // código também é termo de busca
    assert.equal(buscarProcedimentos("0295")[0]?.codigo, "0295");
    assert.deepEqual(buscarProcedimentos("a"), []);
});

test("Tabela 24: os 92 códigos e os citados nas validações do S-2240", () => {
    assert.equal(AGENTES_NOCIVOS.length, 92);
    for (const c of ["01.18.001", "02.01.001", "02.01.014", "05.01.001", AUSENCIA_DE_AGENTE]) {
        assert.ok(agenteNocivoExiste(c), `faltou ${c}`);
    }
    assert.equal(agenteNocivoExiste("01.19.020"), false, "código inexistente na tabela oficial");
    assert.equal(buscarAgentesNocivos("ruído")[0]?.codigo, "02.01.001");
});

test("S-2240: as 30 unidades de medida do campo unMed", () => {
    assert.equal(Object.keys(UNIDADES_DE_MEDIDA).length, 30);
    assert.equal(UNIDADES_DE_MEDIDA[4], "decibel (A) (dB(A))");
    assert.equal(UNIDADES_DE_MEDIDA[10], "grau Celsius (ºC)");
});

// ─── Id do evento (MOD v1.16, item 8.3) ─────────────────────────────────────

test("MOD 8.3: o Id tem 36 posições, raiz do CNPJ e sequencial de 5", () => {
    const id = gerarIdEvento({
        tipoInscricao: 1,
        inscricao: "12.345.678/0001-95",
        geradoEm: new Date("2026-12-06T13:42:47Z"),
        sequencial: 1,
    });
    assert.equal(id.length, 36);
    assert.equal(id, "ID1" + "12345678000000" + "20261206134247" + "00001");
    assert.ok(idDeEventoValido(id));
});

test("MOD 8.3: naturezas 1015, 1040, 1074 e 1163 usam o CNPJ completo", () => {
    const comum = gerarIdEvento({ tipoInscricao: 1, inscricao: "12345678000195", geradoEm: new Date("2026-01-02T03:04:05Z"), sequencial: 7 });
    const orgao = gerarIdEvento({
        tipoInscricao: 1,
        inscricao: "12345678000195",
        naturezaJuridica: "1015",
        geradoEm: new Date("2026-01-02T03:04:05Z"),
        sequencial: 7,
    });
    assert.equal(comum.slice(3, 17), "12345678000000");
    assert.equal(orgao.slice(3, 17), "12345678000195");
    assert.ok(idDeEventoValido(orgao));
});

test("MOD 8.3: CPF do empregador vai completado com zeros à direita", () => {
    const id = gerarIdEvento({ tipoInscricao: 2, inscricao: CPF_TRAB, geradoEm: new Date("2026-12-06T00:00:00Z"), sequencial: 99999 });
    assert.equal(id.slice(3, 17), "52998224725000");
    assert.ok(idDeEventoValido(id));
});

// ─── Prazo de envio (MOS, "Prazo de envio" do S-2220 e do S-2240) ───────────

test("MOS: o prazo é o dia 15 do mês seguinte ao fato", () => {
    assert.equal(prazoDeEnvio(dia("2027-01-20")).toISOString().slice(0, 10), "2027-02-15");
    assert.equal(prazoDeEnvio(dia("2026-12-31")).toISOString().slice(0, 10), "2027-01-15");
});

test("MOS: dia 15 em dia não útil para fins fiscais é adiado", () => {
    // 15/11/2026 é domingo e 15/11 é feriado: o prazo vai para 16/11 (segunda)
    assert.equal(prazoDeEnvio(dia("2026-10-05")).toISOString().slice(0, 10), "2026-11-16");
    // 15/08/2026 é sábado: vai para segunda, 17/08
    assert.equal(prazoDeEnvio(dia("2026-07-10")).toISOString().slice(0, 10), "2026-08-17");
});

test("bug: o prazo aparecia um dia antes na tela (meia-noite UTC virava o dia anterior em Brasília)", () => {
    // a tela formata em America/Sao_Paulo; o prazo é data de calendário e
    // tem de mostrar o mesmo dia que o leiaute cobra
    const p = prazoDeEnvio(dia("2026-11-18"));
    assert.equal(p.toISOString().slice(0, 10), "2026-12-15");
    assert.equal(p.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }), "15/12/2026");
    assert.equal(
        prazoDeEnvio(dia("2026-10-05")).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }),
        "16/11/2026",
    );
});

test("Calendário: Páscoa, Carnaval e Corpus Christi entram nos dias não úteis", () => {
    assert.equal(domingoDePascoa(2026).toISOString().slice(0, 10), "2026-04-05");
    assert.equal(domingoDePascoa(2027).toISOString().slice(0, 10), "2027-03-28");
    assert.equal(diaUtilFiscal(new Date("2026-04-03T00:00:00Z")), false, "Sexta-feira da Paixão");
    assert.equal(diaUtilFiscal(new Date("2026-02-17T00:00:00Z")), false, "terça de Carnaval");
    assert.equal(diaUtilFiscal(new Date("2026-06-04T00:00:00Z")), false, "Corpus Christi");
    assert.equal(diaUtilFiscal(new Date("2026-11-20T00:00:00Z")), false, "Consciência Negra");
    assert.equal(diaUtilFiscal(new Date("2026-12-07T00:00:00Z")), true);
});

test("MOS: no admissional o prazo conta da admissão, não do ASO", () => {
    const admissao = dia("2026-11-25");
    const aso = dia("2026-11-20");
    assert.equal(referenciaDoPrazoS2220("ADMISSIONAL", aso, admissao).getTime(), admissao.getTime());
    assert.equal(referenciaDoPrazoS2220("PERIODICO", aso, admissao).getTime(), aso.getTime());
});

// ─── Códigos do S-2220 ──────────────────────────────────────────────────────

test("S-2220: tpExameOcup segue os valores válidos do leiaute", () => {
    assert.deepEqual(CODIGO_TIPO_EXAME, {
        ADMISSIONAL: "0",
        PERIODICO: "1",
        RETORNO_AO_TRABALHO: "2",
        MUDANCA_DE_RISCO: "3",
        MONITORACAO_PONTUAL: "4",
        DEMISSIONAL: "9",
    });
});

test("S-2220: resAso só tem apto e inapto; apto com restrição vai como apto", () => {
    assert.equal(codigoResultadoAso("APTO"), "1");
    assert.equal(codigoResultadoAso("APTO_COM_RESTRICAO"), "1");
    assert.equal(codigoResultadoAso("INAPTO"), "2");
    assert.equal(codigoResultadoAso(null), null);
});

// ─── Montagem do S-2220 ─────────────────────────────────────────────────────

const base2220 = (): DadosS2220 => ({
    empregador: { tipoInscricao: 1, inscricao: "12345678000195" },
    vinculo: { cpf: CPF_TRAB, matricula: "0001" },
    natureza: "PERIODICO",
    dataAso: dia("2026-11-10"),
    dataAdmissao: dia("2024-03-01"),
    aptidao: "APTO",
    exames: [
        { nome: "Avaliação clínica ocupacional", dataRealizacao: dia("2026-11-10"), codigoProcedimento: "0295" },
        {
            nome: "Audiometria tonal",
            dataRealizacao: dia("2026-11-09"),
            codigoProcedimento: "0281",
            ordem: "SEQUENCIAL",
            resultado: "NORMAL",
            autorizaResultado: true,
        },
    ],
    medico: { nome: "Ana Lima", crm: "123456", uf: "mg" },
    coordenador: { cpf: CPF_MEDICO, nome: "Ana Lima", crm: "123456", uf: "MG" },
    ambiente: AMBIENTE_PRODUCAO_RESTRITA,
    versaoProcesso: "SGDT 1.0",
    geradoEm: new Date("2026-12-06T13:42:47Z"),
    sequencial: 1,
    hoje: dia("2026-12-06"),
});

test("S-2220: evento completo sai sem pendência e na ordem do XSD", () => {
    const m = montarS2220(base2220());
    assert.deepEqual(m.pendencias, []);
    assert.ok(m.xml);
    const xml = m.xml!;
    assert.ok(xml.includes(`xmlns="${NAMESPACE_S2220}"`));
    assert.ok(xml.includes(`<evtMonit Id="${m.idEvento}">`));
    const ordem = ["ideEvento", "ideEmpregador", "ideVinculo", "exMedOcup", "tpExameOcup", "aso", "dtAso", "resAso", "exame", "medico", "respMonit"];
    let onde = -1;
    for (const tag of ordem) {
        const i = xml.indexOf(`<${tag}`);
        assert.ok(i > onde, `${tag} fora de ordem`);
        onde = i;
    }
    assert.ok(xml.includes("<tpAmb>2</tpAmb>"));
    assert.ok(xml.includes("<procEmi>1</procEmi>"));
    assert.ok(xml.includes("<ufCRM>MG</ufCRM>"), "UF vai em maiúsculas");
    assert.ok(!xml.includes("<nrRecibo>"), "evento original não leva recibo");
    // prazo: ASO de 10/11/2026 → 15/12/2026 (terça, dia útil)
    assert.equal(m.prazoDeEnvio?.toISOString().slice(0, 10), "2026-12-15");
});

test("MOS 1.6: indResult só vai com autorização do trabalhador (sigilo médico)", () => {
    const d = base2220();
    d.exames[1] = { ...d.exames[1], autorizaResultado: false };
    const xml = montarS2220(d).xml!;
    assert.ok(!xml.includes("<indResult>"), "sem autorização o resultado não é informado");

    const comAutorizacao = montarS2220(base2220()).xml!;
    assert.ok(comAutorizacao.includes("<indResult>1</indResult>"));
});

test("S-2220: audiometria 0281 sem ordem do exame é pendência", () => {
    const d = base2220();
    d.exames[1] = { ...d.exames[1], ordem: null };
    const m = montarS2220(d);
    assert.equal(m.xml, null);
    assert.ok(m.pendencias.some((p) => p.campo === "aso/exame[2]/ordExame"));
});

test("S-2220: obsProc é obrigatório nos códigos que o leiaute lista", () => {
    const d = base2220();
    d.exames = [{ nome: "Outro exame", dataRealizacao: dia("2026-11-10"), codigoProcedimento: "9999" }];
    const m = montarS2220(d);
    assert.ok(m.pendencias.some((p) => p.campo === "aso/exame[1]/obsProc"));

    d.exames = [{ nome: "Outro exame", dataRealizacao: dia("2026-11-10"), codigoProcedimento: "9999", observacaoProcedimento: "Teste ergométrico" }];
    assert.deepEqual(montarS2220(d).pendencias, []);
});

test("MOS 1.10: o código 9999 só pode aparecer uma vez no evento", () => {
    const d = base2220();
    d.exames = [
        { nome: "Outro A", dataRealizacao: dia("2026-11-10"), codigoProcedimento: "9999", observacaoProcedimento: "A" },
        { nome: "Outro B", dataRealizacao: dia("2026-11-10"), codigoProcedimento: "9999", observacaoProcedimento: "B" },
    ];
    const m = montarS2220(d);
    assert.ok(m.pendencias.some((p) => p.mensagem.includes("só pode aparecer uma vez")));
});

test("S-2220: exame sem código da Tabela 27, ou com código inexistente, é pendência", () => {
    const d = base2220();
    d.exames[0] = { ...d.exames[0], codigoProcedimento: null };
    assert.ok(montarS2220(d).pendencias.some((p) => p.campo === "aso/exame[1]/procRealizado"));

    const e = base2220();
    e.exames[0] = { ...e.exames[0], codigoProcedimento: "0000" };
    assert.ok(montarS2220(e).pendencias.some((p) => p.mensagem.includes("não existe na Tabela 27")));
});

test("S-2220: dtExm posterior ao dtAso é pendência", () => {
    const d = base2220();
    d.exames[1] = { ...d.exames[1], dataRealizacao: dia("2026-11-11") };
    assert.ok(montarS2220(d).pendencias.some((p) => p.campo === "aso/exame[2]/dtExm"));
});

test("S-2220: ASO no futuro, ou anterior à admissão fora do admissional, é pendência", () => {
    const futuro = base2220();
    futuro.dataAso = dia("2026-12-07");
    assert.ok(montarS2220(futuro).pendencias.some((p) => p.mensagem.includes("futuro")));

    const antes = base2220();
    antes.dataAso = dia("2024-02-01");
    assert.ok(montarS2220(antes).pendencias.some((p) => p.mensagem.includes("anterior à admissão")));

    const admissional = base2220();
    admissional.natureza = "ADMISSIONAL";
    admissional.dataAso = dia("2024-02-01");
    admissional.exames = admissional.exames.map((e) => ({ ...e, dataRealizacao: dia("2024-02-01") }));
    assert.deepEqual(montarS2220(admissional).pendencias, [], "o admissional pode anteceder a admissão");
});

test("MOS 1.8: sem ASO emitido não há S-2220", () => {
    const d = base2220();
    d.dataAso = null;
    const m = montarS2220(d);
    assert.equal(m.xml, null);
    assert.ok(m.pendencias.some((p) => p.campo === "aso/dtAso" && p.mensagem.includes("1.8")));
});

test("MOS 1.7: respMonit vai sempre que houver médico coordenador do PCMSO", () => {
    const sem = base2220();
    sem.coordenador = null;
    const m = montarS2220(sem);
    assert.deepEqual(m.pendencias, []);
    assert.ok(!m.xml!.includes("<respMonit>"), "sem PCMSO obrigatório o grupo não é preenchido");

    const parcial = base2220();
    parcial.coordenador = { cpf: null, nome: "Ana Lima", crm: null, uf: "MG" };
    assert.ok(montarS2220(parcial).pendencias.some((p) => p.campo === "exMedOcup/respMonit/nrCRM"));
});

test("S-2220: CPF inválido do trabalhador e matrícula ausente são pendências", () => {
    const d = base2220();
    d.vinculo = { cpf: "11111111111", matricula: null };
    const m = montarS2220(d);
    assert.ok(m.pendencias.some((p) => p.campo === "ideVinculo/cpfTrab"));
    assert.ok(m.pendencias.some((p) => p.campo === "ideVinculo/matricula"));
});

test("S-2220: retificação leva o número do recibo", () => {
    const d = base2220();
    d.indicadorRetificacao = 2;
    d.numeroRecibo = "1.2.0000000000000123456";
    const xml = montarS2220(d).xml!;
    assert.ok(xml.includes("<indRetif>2</indRetif>"));
    assert.ok(xml.includes("<nrRecibo>1.2.0000000000000123456</nrRecibo>"));
});

// ─── Montagem do S-2240 ─────────────────────────────────────────────────────

const base2240 = (): DadosS2240 => ({
    empregador: { tipoInscricao: 1, inscricao: "12345678000195" },
    vinculo: { cpf: CPF_TRAB, matricula: "0001" },
    inicioDaCondicao: dia("2026-01-05"),
    ambiente: { local: 1, setor: "Produção", tipoInscricao: 1, inscricao: "12345678000195" },
    descricaoAtividades: "Operar prensa excêntrica e abastecer a linha de montagem.",
    agentes: [
        {
            nome: "Ruído contínuo",
            codigo: "02.01.001",
            tipoAvaliacao: "QUANTITATIVO",
            intensidade: 88.5,
            unidadeMedida: 4,
            tecnicaMedicao: "NHO-01 da Fundacentro",
            protecao: {
                epc: "NAO_IMPLEMENTA",
                epi: "IMPLEMENTA",
                epiEficaz: true,
                certificados: ["CA 12345"],
                complemento: {
                    medidaProtecao: true,
                    condicoesFuncionamento: true,
                    usoIninterrupto: true,
                    prazoValidade: true,
                    periodicidadeTroca: true,
                    higienizacao: true,
                },
            },
        },
    ],
    responsaveis: [{ cpf: CPF_MEDICO, orgaoClasse: 4, numeroOrgao: "MG-123456", ufOrgao: "MG" }],
    dataAdmissao: dia("2024-03-01"),
    ambienteEsocial: AMBIENTE_PRODUCAO_RESTRITA,
    versaoProcesso: "SGDT 1.0",
    geradoEm: new Date("2026-12-06T13:42:47Z"),
    sequencial: 2,
    hoje: dia("2026-12-06"),
});

test("S-2240: evento completo sai sem pendência e na ordem do XSD", () => {
    const m = montarS2240(base2240());
    assert.deepEqual(m.pendencias, []);
    const xml = m.xml!;
    assert.ok(xml.includes(`xmlns="${NAMESPACE_S2240}"`));
    assert.ok(xml.includes(`<evtExpRisco Id="${m.idEvento}">`));
    const ordem = ["infoExpRisco", "dtIniCondicao", "infoAmb", "localAmb", "dscSetor", "infoAtiv", "agNoc", "codAgNoc", "tpAval", "intConc", "unMed", "tecMedicao", "epcEpi", "utilizEPC", "utilizEPI", "epi", "epiCompl", "respReg"];
    let onde = -1;
    for (const tag of ordem) {
        const i = xml.indexOf(`<${tag}`);
        assert.ok(i > onde, `${tag} fora de ordem`);
        onde = i;
    }
    assert.ok(xml.includes("<intConc>88.5</intConc>"));
    assert.ok(xml.includes("<unMed>4</unMed>"));
    assert.ok(xml.includes("<eficEpi>S</eficEpi>"));
    assert.ok(!xml.includes("<eficEpc>"), "EPC não implementado não leva eficácia");
    assert.ok(!xml.includes("<limTol>"), "ruído não tem limite de tolerância variável");
    assert.equal(m.prazoDeEnvio?.toISOString().slice(0, 10), "2026-02-18", "15/02/2026 é domingo e 16 e 17 são Carnaval");
});

test("MOS 1.5: com 09.01.001 não há grupo epcEpi, nem tpAval, nem outro agente", () => {
    const d = base2240();
    d.agentes = [{ nome: "Sem exposição", codigo: AUSENCIA_DE_AGENTE }];
    d.responsaveis = [{ cpf: CPF_MEDICO, orgaoClasse: null, numeroOrgao: null, ufOrgao: null }];
    const m = montarS2240(d);
    assert.deepEqual(m.pendencias, []);
    assert.ok(!m.xml!.includes("<epcEpi>"));
    assert.ok(!m.xml!.includes("<tpAval>"));
    assert.ok(!m.xml!.includes("<ideOC>"), "sem agente nocivo o órgão de classe não é exigido");

    const junto = base2240();
    junto.agentes = [...junto.agentes, { nome: "Sem exposição", codigo: AUSENCIA_DE_AGENTE }];
    assert.ok(montarS2240(junto).pendencias.some((p) => p.mensagem.includes("não pode conviver")));
});

test("XSD: texto acima do limite do leiaute não vira XML (bug: tecMedicao de 53 caracteres passava)", () => {
    // os limites saem dos XSDs oficiais v_S_01_03_00; estourar qualquer um
    // faz o eSocial rejeitar o arquivo inteiro no envio
    const d = base2240();
    d.agentes = [
        {
            ...d.agentes[0],
            tipoAvaliacao: "QUANTITATIVO",
            intensidade: 92,
            unidadeMedida: 17,
            tecnicaMedicao: "NHO-01 da Fundacentro, dosimetria de jornada completa", // 53
        },
    ];
    const m = montarS2240(d);
    assert.equal(m.xml, null, "com pendência não sai XML");
    const falha = m.pendencias.find((x) => x.campo === "agNoc[1]/tecMedicao");
    assert.ok(falha, "a pendência aponta o campo pelo caminho do leiaute");
    assert.match(falha!.mensagem, /no máximo 40 caracteres.*tem 53/);

    // dentro do limite, o evento sai
    d.agentes[0] = { ...d.agentes[0], tecnicaMedicao: "NHO-01 da Fundacentro (dosimetria)" };
    assert.deepEqual(montarS2240(d).pendencias, []);

    // mesma regra no S-2220: nmMed tem 70
    const a = base2220();
    a.medico = { ...a.medico, nome: "D".repeat(71) };
    assert.ok(montarS2220(a).pendencias.some((x) => x.campo === "aso/medico/nmMed"));
});

test("XSD: a tabela de limites cobre os campos de texto livre dos dois eventos", () => {
    for (const [campo, limite] of Object.entries({
        obsProc: 999,
        nmMed: 70,
        nrCRM: 10,
        nmResp: 70,
        dscSetor: 100,
        dscAtivDes: 999,
        dscAgNoc: 100,
        tecMedicao: 40,
        docAval: 255,
        dscOC: 20,
        nrOC: 14,
        obsCompl: 999,
    })) {
        assert.equal(LIMITE_DE_TEXTO[campo], limite, `limite de ${campo}`);
    }
});

test("S-2240: código genérico exige dscAgNoc", () => {
    const d = base2240();
    d.agentes = [
        {
            nome: "Chumbo",
            codigo: "01.08.001",
            tipoAvaliacao: "QUALITATIVO",
            protecao: { epc: "NAO_SE_APLICA", epi: "NAO_SE_APLICA", certificados: [] },
        },
    ];
    assert.ok(montarS2240(d).pendencias.some((p) => p.campo === "agNoc[1]/dscAgNoc"));

    d.agentes[0] = { ...d.agentes[0], descricao: "Óxido de chumbo II" };
    assert.deepEqual(montarS2240(d).pendencias, []);
});

test("MOS 7.1: limTol só para sílica livre e calor, e só na avaliação quantitativa", () => {
    const d = base2240();
    d.agentes = [
        {
            nome: "Sílica livre",
            codigo: "01.18.001",
            descricao: "Sílica livre cristalina (quartzo)",
            tipoAvaliacao: "QUANTITATIVO",
            intensidade: 0.08,
            unidadeMedida: 8,
            tecnicaMedicao: "NHO-08 da Fundacentro",
            protecao: { epc: "IMPLEMENTA", epcEficaz: false, epi: "IMPLEMENTA", epiEficaz: true, certificados: ["CA 999"], complemento: { medidaProtecao: true, condicoesFuncionamento: true, usoIninterrupto: true, prazoValidade: true, periodicidadeTroca: true, higienizacao: true } },
        },
    ];
    assert.ok(montarS2240(d).pendencias.some((p) => p.campo === "agNoc[1]/limTol"), "sílica exige o limite");

    d.agentes[0] = { ...d.agentes[0], limiteTolerancia: 0.05 };
    const m = montarS2240(d);
    assert.deepEqual(m.pendencias, []);
    assert.ok(m.xml!.includes("<limTol>0.05</limTol>"));
    assert.ok(m.xml!.includes("<eficEpc>N</eficEpc>"));

    const ruido = base2240();
    ruido.agentes[0] = { ...ruido.agentes[0], limiteTolerancia: 85 };
    assert.ok(montarS2240(ruido).pendencias.some((p) => p.campo === "agNoc[1]/limTol"), "ruído não aceita limTol");
});

test("S-2240: avaliação quantitativa exige intensidade, unidade e técnica", () => {
    const d = base2240();
    d.agentes[0] = { ...d.agentes[0], intensidade: null, unidadeMedida: null, tecnicaMedicao: null };
    const campos = montarS2240(d).pendencias.map((p) => p.campo);
    assert.deepEqual(campos, ["agNoc[1]/intConc", "agNoc[1]/unMed", "agNoc[1]/tecMedicao"]);
});

test("S-2240: na avaliação qualitativa não vão intensidade nem limite", () => {
    const d = base2240();
    d.agentes[0] = { ...d.agentes[0], tipoAvaliacao: "QUALITATIVO" };
    const m = montarS2240(d);
    assert.ok(m.pendencias.some((p) => p.campo === "agNoc[1]/intConc"));

    d.agentes[0] = { ...d.agentes[0], intensidade: null, unidadeMedida: null, tecnicaMedicao: null };
    const limpo = montarS2240(d);
    assert.deepEqual(limpo.pendencias, []);
    assert.ok(!limpo.xml!.includes("<intConc>"));
    assert.ok(!limpo.xml!.includes("<tecMedicao>"));
    assert.ok(limpo.xml!.includes("<tpAval>2</tpAval>"));
});

test("S-2240: 05.01.001 exige o número do processo, e só ele o aceita", () => {
    const d = base2240();
    d.agentes = [
        {
            nome: "Agente por decisão judicial",
            codigo: "05.01.001",
            descricao: "Agente incluído por decisão judicial",
            tipoAvaliacao: "QUALITATIVO",
            protecao: { epc: "NAO_SE_APLICA", epi: "NAO_SE_APLICA", certificados: [] },
        },
    ];
    assert.ok(montarS2240(d).pendencias.some((p) => p.campo === "agNoc[1]/nrProcJud"));

    d.agentes[0] = { ...d.agentes[0], processoJudicial: "0001234-56.2024.5.03.0001" };
    const m = montarS2240(d);
    assert.deepEqual(m.pendencias, []);
    assert.ok(m.xml!.includes("<nrProcJud>00012345620245030001</nrProcJud>"));

    const indevido = base2240();
    indevido.agentes[0] = { ...indevido.agentes[0], processoJudicial: "0001234-56.2024.5.03.0001" };
    assert.ok(montarS2240(indevido).pendencias.some((p) => p.campo === "agNoc[1]/nrProcJud"));
});

test("S-2240: EPI utilizado exige eficácia, CA e o grupo epiCompl", () => {
    const d = base2240();
    d.agentes[0] = {
        ...d.agentes[0],
        protecao: { epc: "NAO_IMPLEMENTA", epi: "IMPLEMENTA", epiEficaz: null, certificados: [], complemento: null },
    };
    const campos = montarS2240(d).pendencias.map((p) => p.campo);
    assert.deepEqual(campos, ["agNoc[1]/epcEpi/eficEpi", "agNoc[1]/epcEpi/epi/docAval", "agNoc[1]/epcEpi/epiCompl"]);
});

test("S-2240: inscrição do ambiente aceita 12 ou 14 dígitos", () => {
    const d = base2240();
    d.ambiente = { ...d.ambiente, inscricao: "123456789" };
    assert.ok(montarS2240(d).pendencias.some((p) => p.campo === "infoAmb/nrInsc"));

    d.ambiente = { ...d.ambiente, tipoInscricao: 4, inscricao: "123456789012" };
    assert.deepEqual(montarS2240(d).pendencias, []);
});

test("S-2240: início da condição antes da admissão é pendência", () => {
    const d = base2240();
    d.inicioDaCondicao = dia("2024-02-01");
    assert.ok(montarS2240(d).pendencias.some((p) => p.campo === "infoExpRisco/dtIniCondicao"));
});

test("MOS 11.1: sem responsável pelos registros ambientais o evento não sai", () => {
    const d = base2240();
    d.responsaveis = [];
    const m = montarS2240(d);
    assert.equal(m.xml, null);
    assert.ok(m.pendencias.some((p) => p.campo === "respReg"));
});

test("S-2240: órgão de classe \"Outros\" exige a sigla", () => {
    const d = base2240();
    d.responsaveis = [{ cpf: CPF_MEDICO, orgaoClasse: 9, numeroOrgao: "123", ufOrgao: "MG" }];
    assert.ok(montarS2240(d).pendencias.some((p) => p.campo === "respReg[1]/dscOC"));
});

test("S-2240: observações complementares entram em obs/obsCompl", () => {
    const d = base2240();
    d.observacoes = "Medição de 2026 em anexo ao LTCAT.";
    const xml = montarS2240(d).xml!;
    assert.ok(xml.includes("<obs>"));
    assert.ok(xml.includes("<obsCompl>Medição de 2026 em anexo ao LTCAT.</obsCompl>"));
});

// ─── XML e tipos ────────────────────────────────────────────────────────────

test("XML: caracteres especiais são escapados", () => {
    const xml = documentoXml({ nome: "a", filhos: [{ nome: "b", texto: 'Fund & Cia <"x">' }] });
    assert.ok(xml.includes("<b>Fund &amp; Cia &lt;&quot;x&quot;&gt;</b>"));
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
});

test("MOS 3.4: intConc usa ponto decimal e no máximo 4 casas", () => {
    assert.equal(comoDecimal(88.5), "88.5");
    assert.equal(comoDecimal(0.123456), "0.1235");
    assert.equal(comoDecimal(85), "85");
});

test("CPF: o leiaute exige CPF válido, não onze dígitos", () => {
    assert.equal(cpfValido(CPF_TRAB), true);
    assert.equal(cpfValido("529.982.247-25"), true);
    assert.equal(cpfValido("52998224726"), false);
    assert.equal(cpfValido("00000000000"), false);
    assert.equal(cpfValido(null), false);
});
