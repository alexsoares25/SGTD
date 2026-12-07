import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
    AGENTES_CAUSADORES,
    NATUREZAS_DA_LESAO,
    PARTES_DO_CORPO,
    SITUACOES_GERADORAS,
    TIPOS_DE_LOGRADOURO,
} from "../../src/modules/sst/esocial/tabelasCat";
import { buscarNaTabela, existeNaTabela14, existeNaTabela15, naturezaDaLesao, parteDoCorpo } from "../../src/modules/sst/cat/tabelas";
import {
    cidValida,
    conferirCat,
    horaValida,
    horasAcumuladasValidas,
    montarS2210,
    normalizarCid,
    prazoDaCat,
    reciboDaCat,
    reciboValido,
    situacaoDaCat,
    type CatDados,
    type DadosS2210,
} from "../../src/modules/sst/cat/dominio";
import { diaBR } from "../../src/modules/sst/epi/dominio";

const d = (s: string) => new Date(`${s}T12:00:00-03:00`);
const HOJE = d("2026-12-07");
const RECIBO = "1.2.0000000000000123456";

/** CAT típica completa e válida: acidente em 2026-12-03 (quinta-feira). */
function catValida(sobre: Partial<CatDados> = {}): CatDados {
    return {
        tipoCat: 1,
        tipoAcidente: 1,
        dataAcidente: d("2026-12-03"),
        horaAcidente: "1430",
        horasTrabalhadasAntes: "0530",
        obito: false,
        dataObito: null,
        comunicouPolicia: false,
        situacaoGeradora: "200004300",
        iniciativa: 1,
        observacao: null,
        ultimoDiaTrabalhado: d("2026-12-03"),
        houveAfastamento: true,
        tipoLocal: 1,
        descricaoLocal: null,
        tipoLogradouro: "R",
        logradouro: "Rua das Flores",
        numeroLogradouro: "100",
        complementoLocal: null,
        bairro: "Centro",
        cep: "35900000",
        codigoMunicipio: "3131703",
        uf: "MG",
        pais: null,
        codigoPostal: null,
        localTipoInscricao: null,
        localInscricao: null,
        parteAtingida: "755070000",
        lateralidade: 2,
        agenteCausador: "302010200",
        dataAtendimento: d("2026-12-03"),
        horaAtendimento: "1530",
        internacao: false,
        duracaoTratamento: 15,
        afastamento: true,
        naturezaLesao: "702035000",
        complementoLesao: null,
        diagnosticoProvavel: "Fratura de falange",
        cid: "S62.6",
        observacaoMedica: null,
        emitenteNome: "Dra. Helena Prado",
        emitenteOrgao: 1,
        emitenteRegistro: "12345",
        emitenteUf: "MG",
        ...sobre,
    };
}

function dados(cat: CatDados = catValida(), sobre: Partial<DadosS2210> = {}): DadosS2210 {
    return {
        empregador: { tipoInscricao: 1, inscricao: "11222333000181", naturezaJuridica: "2062" },
        vinculo: { cpf: "52998224725", matricula: "0001984" },
        dataAdmissao: d("2020-03-01"),
        cat,
        origem: null,
        ambiente: 2,
        versaoProcesso: "SGDT 1.0",
        geradoEm: new Date("2026-12-04T13:00:00Z"),
        sequencial: 1,
        hoje: HOJE,
        ...sobre,
    };
}

const campos = (dd: DadosS2210) => conferirCat(dd).map((p) => p.campo);

describe("tabelas do S-2210 (leiaute S-1.3)", () => {
    it("têm o tamanho da fonte oficial", () => {
        assert.equal(PARTES_DO_CORPO.length, 45);
        assert.equal(AGENTES_CAUSADORES.length, 248);
        assert.equal(SITUACOES_GERADORAS.length, 60);
        assert.equal(NATUREZAS_DA_LESAO.length, 29);
        assert.equal(TIPOS_DE_LOGRADOURO.length, 173);
    });
    it("os códigos são únicos e têm 9 dígitos (menos a Tabela 20)", () => {
        for (const t of [PARTES_DO_CORPO, AGENTES_CAUSADORES, SITUACOES_GERADORAS, NATUREZAS_DA_LESAO]) {
            assert.equal(new Set(t.map((i) => i.codigo)).size, t.length);
            assert.ok(t.every((i) => /^\d{9}$/.test(i.codigo)));
        }
        assert.equal(new Set(TIPOS_DE_LOGRADOURO.map((i) => i.codigo)).size, TIPOS_DE_LOGRADOURO.length);
    });
    it("conferência de código", () => {
        assert.ok(existeNaTabela14("302010200"));
        assert.ok(!existeNaTabela14("200004300"), "situação geradora não é da Tabela 14");
        assert.ok(existeNaTabela15("200004300"));
        assert.equal(parteDoCorpo("755070000")?.descricao, "Dedo");
        assert.equal(naturezaDaLesao("702035000")?.descricao, "Fratura");
        assert.equal(parteDoCorpo("000000000"), null);
    });
    it("busca por trecho, sem acento, e por prefixo do código", () => {
        assert.ok(buscarNaTabela(PARTES_DO_CORPO, "cranio").some((i) => i.codigo === "753030000"));
        assert.ok(buscarNaTabela(NATUREZAS_DA_LESAO, "7020").length > 5);
        assert.deepEqual(buscarNaTabela(PARTES_DO_CORPO, "c"), []);
    });
});

describe("formatos", () => {
    it("hora HHMM", () => {
        assert.ok(horaValida("0000") && horaValida("2359") && horaValida("1430"));
        assert.ok(!horaValida("2400") && !horaValida("1260") && !horaValida("930") && !horaValida(null));
    });
    it("horas trabalhadas aceitam até 99 horas, mas minutos até 59", () => {
        assert.ok(horasAcumuladasValidas("9959") && horasAcumuladasValidas("0000"));
        assert.ok(!horasAcumuladasValidas("1260"));
    });
    it("recibo do eSocial", () => {
        assert.ok(reciboValido(RECIBO));
        assert.ok(!reciboValido("1.2.123") && !reciboValido(null));
    });
    it("CID sem ponto e em maiúsculas", () => {
        assert.equal(normalizarCid("s62.6"), "S626");
        assert.ok(cidValida("S62.6") && cidValida("M54") && cidValida("m545"));
        assert.ok(!cidValida("62") && !cidValida("S6") && !cidValida("S62.66"));
    });
});

describe("prazoDaCat", () => {
    const pz = (c: Partial<CatDados>) => diaBR(prazoDaCat({ tipoCat: 1, dataAcidente: d("2026-12-03"), obito: false, dataObito: null, ...c })!);
    it("primeiro dia útil seguinte ao acidente", () => assert.equal(pz({}), "2026-12-04"));
    it("sexta-feira: vai para a segunda", () => assert.equal(pz({ dataAcidente: d("2026-12-04") }), "2026-12-07"));
    it("véspera de feriado: pula o feriado", () => {
        // 24/12/2026 é quinta; 25/12 é Natal (sexta) → segunda, 28/12
        assert.equal(pz({ dataAcidente: d("2026-12-24") }), "2026-12-28");
    });
    it("acidente em dia não útil: o seguinte é o próximo dia útil", () => assert.equal(pz({ dataAcidente: d("2026-12-05") }), "2026-12-07"));
    it("morte: de imediato, no dia do óbito", () => {
        assert.equal(pz({ obito: true, dataObito: d("2026-12-03") }), "2026-12-03");
        assert.equal(pz({ tipoCat: 3, obito: true, dataObito: d("2026-12-06") }), "2026-12-06");
    });
    it("reabertura não tem prazo fixado: não inventa", () => assert.equal(prazoDaCat({ tipoCat: 2, dataAcidente: d("2026-12-03"), obito: false, dataObito: null }), null));
});

describe("conferirCat — CAT completa", () => {
    it("não tem pendência", () => assert.deepEqual(conferirCat(dados()), []));
});

describe("conferirCat — identificação e datas", () => {
    it("acidente no futuro", () => assert.ok(campos(dados(catValida({ dataAcidente: d("2026-12-20") }))).includes("cat/dtAcid")));
    it("acidente antes da admissão", () => assert.ok(campos(dados(catValida({ dataAcidente: d("2020-02-01"), ultimoDiaTrabalhado: null }))).includes("cat/dtAcid")));
    it("CPF inválido e matrícula ausente do trabalhador", () => {
        const c = campos(dados(catValida(), { vinculo: { cpf: "111", matricula: null } }));
        assert.ok(c.includes("ideVinculo/cpfTrab") && c.includes("ideVinculo/matricula"));
    });
    it("retificação exige recibo válido", () => {
        assert.ok(campos(dados(catValida(), { indicadorRetificacao: 2, numeroRecibo: "x" })).includes("ideEvento/nrRecibo"));
        assert.deepEqual(conferirCat(dados(catValida(), { indicadorRetificacao: 2, numeroRecibo: RECIBO })), []);
    });
});

describe("conferirCat — hora e horas trabalhadas", () => {
    it("acidente típico exige as duas", () => {
        const c = campos(dados(catValida({ horaAcidente: null, horasTrabalhadasAntes: null })));
        assert.ok(c.includes("cat/hrAcid") && c.includes("cat/hrsTrabAntesAcid"));
    });
    it("trajeto: hora obrigatória a partir de 26/01/2022; horas antes a partir de 20/07/2022", () => {
        const antes = campos(dados(catValida({ tipoAcidente: 3, dataAcidente: d("2022-03-01"), horaAcidente: null, horasTrabalhadasAntes: null, observacao: "Trajeto casa-trabalho, sem desvio", ultimoDiaTrabalhado: null, houveAfastamento: null, agenteCausador: "302010200" })));
        assert.ok(antes.includes("cat/hrAcid"));
        assert.ok(!antes.includes("cat/hrsTrabAntesAcid"), "antes de 20/07/2022 as horas não são obrigatórias");
        const muito = campos(dados(catValida({ tipoAcidente: 3, dataAcidente: d("2021-12-01"), horaAcidente: null, horasTrabalhadasAntes: null, observacao: "x", ultimoDiaTrabalhado: null, houveAfastamento: null })));
        assert.ok(!muito.includes("cat/hrAcid"));
    });
    it("doença não leva hora nem horas trabalhadas, nem no XML", () => {
        const m = montarS2210(dados(catValida({ tipoAcidente: 2, horaAcidente: "1000", horasTrabalhadasAntes: "0200", agenteCausador: "302010200" })));
        assert.ok(m.xml, JSON.stringify(m.pendencias));
        assert.ok(!m.xml!.includes("<hrAcid>") && !m.xml!.includes("<hrsTrabAntesAcid>"));
    });
    it("hora inválida", () => assert.ok(campos(dados(catValida({ horaAcidente: "2575" }))).includes("cat/hrAcid")));
    it("trajeto exige a descrição do deslocamento", () => {
        assert.ok(campos(dados(catValida({ tipoAcidente: 3, observacao: null }))).includes("cat/obsCAT"));
    });
});

describe("conferirCat — óbito, reabertura e último dia", () => {
    it("óbito exige data, não anterior ao acidente", () => {
        assert.ok(campos(dados(catValida({ obito: true, dataObito: null, duracaoTratamento: 0, afastamento: false }))).includes("cat/dtObito"));
        assert.ok(campos(dados(catValida({ obito: true, dataObito: d("2026-12-01"), duracaoTratamento: 0, afastamento: false }))).includes("cat/dtObito"));
    });
    it("óbito: tratamento 0 e sem afastamento", () => {
        const c = campos(dados(catValida({ obito: true, dataObito: d("2026-12-03") })));
        assert.ok(c.includes("atestado/durTrat") && c.includes("atestado/indAfast"));
        assert.deepEqual(conferirCat(dados(catValida({ obito: true, dataObito: d("2026-12-03"), duracaoTratamento: 0, afastamento: false }))), []);
    });
    it("comunicação de óbito (tpCat 3) exige indicar o óbito", () => {
        const c = campos(dados(catValida({ tipoCat: 3, obito: false }), { origem: { dataAcidente: d("2026-12-03"), ultimoDiaTrabalhado: d("2026-12-03"), recibo: RECIBO } }));
        assert.ok(c.includes("cat/indCatObito"));
    });
    it("reabertura não pode indicar óbito", () => {
        const c = campos(dados(catValida({ tipoCat: 2, obito: true, dataObito: d("2026-12-05"), duracaoTratamento: 0, afastamento: false, ultimoDiaTrabalhado: d("2026-12-05") }), { origem: { dataAcidente: d("2026-12-03"), ultimoDiaTrabalhado: d("2026-12-03"), recibo: RECIBO } }));
        assert.ok(c.includes("cat/indCatObito"));
    });
    it("reabertura sem CAT de origem, ou sem recibo, ou com data diferente", () => {
        const base = catValida({ tipoCat: 2, ultimoDiaTrabalhado: d("2026-12-05") });
        assert.ok(campos(dados(base)).includes("catOrigem"));
        assert.ok(campos(dados(base, { origem: { dataAcidente: d("2026-12-03"), ultimoDiaTrabalhado: d("2026-12-03"), recibo: null } })).includes("catOrigem/nrRecCatOrig"));
        assert.ok(campos(dados(base, { origem: { dataAcidente: d("2026-11-30"), ultimoDiaTrabalhado: d("2026-11-30"), recibo: RECIBO } })).includes("cat/dtAcid"));
    });
    it("reabertura: último dia trabalhado posterior ao da CAT de origem", () => {
        const origem = { dataAcidente: d("2026-12-03"), ultimoDiaTrabalhado: d("2026-12-03"), recibo: RECIBO };
        assert.ok(campos(dados(catValida({ tipoCat: 2 }), { origem })).includes("cat/ultDiaTrab"));
        assert.deepEqual(conferirCat(dados(catValida({ tipoCat: 2, ultimoDiaTrabalhado: d("2026-12-05") }), { origem })), []);
    });
    it("a partir de 16/01/2023: último dia trabalhado e afastamento obrigatórios", () => {
        const c = campos(dados(catValida({ ultimoDiaTrabalhado: null, houveAfastamento: null })));
        assert.ok(c.includes("cat/ultDiaTrab") && c.includes("cat/houveAfast"));
        const antigo = campos(dados(catValida({ dataAcidente: d("2022-11-10"), ultimoDiaTrabalhado: null, houveAfastamento: null, dataAtendimento: d("2022-11-10") })));
        assert.ok(!antigo.includes("cat/ultDiaTrab") && !antigo.includes("cat/houveAfast"));
    });
});

describe("conferirCat — local do acidente", () => {
    it("estabelecimento exige CEP, município e UF", () => {
        const c = campos(dados(catValida({ cep: null, codigoMunicipio: null, uf: null })));
        assert.ok(c.includes("localAcidente/cep") && c.includes("localAcidente/codMunic") && c.includes("localAcidente/uf"));
    });
    it("via pública exige município e UF, não CEP", () => {
        const c = campos(dados(catValida({ tipoLocal: 4, cep: null })));
        assert.ok(!c.includes("localAcidente/cep"));
        assert.ok(campos(dados(catValida({ tipoLocal: 4, codigoMunicipio: null }))).includes("localAcidente/codMunic"));
    });
    it("exterior exige país e código postal, e o XML não leva CEP, município nem UF", () => {
        assert.ok(campos(dados(catValida({ tipoLocal: 2, pais: null, codigoPostal: null }))).includes("localAcidente/pais"));
        const m = montarS2210(dados(catValida({ tipoLocal: 2, pais: "105", codigoPostal: "1000-001" })));
        assert.ok(m.xml, JSON.stringify(m.pendencias));
        assert.ok(m.xml!.includes("<pais>105</pais>") && !m.xml!.includes("<cep>") && !m.xml!.includes("<codMunic>") && !m.xml!.includes("<uf>"));
    });
    it("terceiros exige a inscrição do contratante, com o tamanho do tipo", () => {
        assert.ok(campos(dados(catValida({ tipoLocal: 3 }))).includes("localAcidente/ideLocalAcid/tpInsc"));
        assert.ok(campos(dados(catValida({ tipoLocal: 3, localTipoInscricao: 1, localInscricao: "123" }))).includes("localAcidente/ideLocalAcid/nrInsc"));
        assert.deepEqual(conferirCat(dados(catValida({ tipoLocal: 3, localTipoInscricao: 1, localInscricao: "11222333000181" }))), []);
        assert.ok(campos(dados(catValida({ tipoLocal: 3, localTipoInscricao: 4, localInscricao: "11222333000181" }))).includes("localAcidente/ideLocalAcid/nrInsc"));
    });
    it("tipo de logradouro fora da Tabela 20", () => assert.ok(campos(dados(catValida({ tipoLogradouro: "ZZZZ" }))).includes("localAcidente/tpLograd")));
    it("logradouro e número obrigatórios; texto acima do limite do leiaute", () => {
        const c = campos(dados(catValida({ logradouro: null, numeroLogradouro: null })));
        assert.ok(c.includes("localAcidente/dscLograd") && c.includes("localAcidente/nrLograd"));
        assert.ok(campos(dados(catValida({ complementoLocal: "x".repeat(31) }))).includes("localAcidente/complemento"));
    });
});

describe("conferirCat — códigos das tabelas", () => {
    it("situação geradora: obrigatória e existente", () => {
        assert.ok(campos(dados(catValida({ situacaoGeradora: null }))).includes("cat/codSitGeradora"));
        assert.ok(campos(dados(catValida({ situacaoGeradora: "123456789" }))).includes("cat/codSitGeradora"));
    });
    it("parte atingida e lateralidade", () => {
        const c = campos(dados(catValida({ parteAtingida: "999999999", lateralidade: null })));
        assert.ok(c.includes("parteAtingida/codParteAting") && c.includes("parteAtingida/lateralidade"));
    });
    it("agente causador: a partir de 22/01/2024 só a Tabela 14", () => {
        assert.ok(campos(dados(catValida({ agenteCausador: "200004300" }))).includes("agenteCausador/codAgntCausador"));
        assert.deepEqual(conferirCat(dados(catValida({ agenteCausador: "200004300", dataAcidente: d("2023-05-10"), dataAtendimento: d("2023-05-10"), ultimoDiaTrabalhado: d("2023-05-10") }))), []);
    });
    it("agente causador: em doença vale a Tabela 14 ou a 15", () => {
        assert.deepEqual(conferirCat(dados(catValida({ tipoAcidente: 2, agenteCausador: "200004300" }))), []);
    });
});

describe("conferirCat — atestado médico", () => {
    it("tudo obrigatório", () => {
        const c = campos(
            dados(catValida({ dataAtendimento: null, horaAtendimento: null, internacao: null, duracaoTratamento: null, afastamento: null, naturezaLesao: null, cid: null, emitenteNome: null, emitenteOrgao: null, emitenteRegistro: null })),
        );
        for (const k of ["atestado/dtAtendimento", "atestado/hrAtendimento", "atestado/indInternacao", "atestado/durTrat", "atestado/indAfast", "atestado/dscLesao", "atestado/codCID"]) {
            assert.ok(c.includes(k), k);
        }
        assert.ok(c.some((x) => x.endsWith("nmEmit")) && c.some((x) => x.endsWith("ideOC")) && c.some((x) => x.endsWith("nrOC")));
    });
    it("atendimento não pode ser anterior ao acidente nem futuro", () => {
        assert.ok(campos(dados(catValida({ dataAtendimento: d("2026-12-01") }))).includes("atestado/dtAtendimento"));
        assert.ok(campos(dados(catValida({ dataAtendimento: d("2026-12-20") }))).includes("atestado/dtAtendimento"));
    });
    it("CID inválida", () => assert.ok(campos(dados(catValida({ cid: "ABC" }))).includes("atestado/codCID")));
    it("UF do conselho exigida para CRM e CRO, dispensada para RMS", () => {
        assert.ok(campos(dados(catValida({ emitenteUf: null }))).some((x) => x.endsWith("ufOC")));
        assert.ok(!campos(dados(catValida({ emitenteOrgao: 3, emitenteUf: null }))).some((x) => x.endsWith("ufOC")));
    });
});

describe("montarS2210", () => {
    it("sem pendência gera o XML com prazo e Id de 36 posições", () => {
        const m = montarS2210(dados());
        assert.ok(m.xml);
        assert.equal(m.idEvento?.length, 36);
        assert.equal(diaBR(m.prazoDeEnvio!), "2026-12-04");
    });
    it("com pendência não gera XML, mas devolve o prazo", () => {
        const m = montarS2210(dados(catValida({ cid: null })));
        assert.equal(m.xml, null);
        assert.equal(m.idEvento, null);
        assert.ok(m.pendencias.length > 0);
        assert.ok(m.prazoDeEnvio);
    });
    it("elementos na ordem do XSD evtCAT", () => {
        const xml = montarS2210(dados(catValida({ comunicouPolicia: true, complementoLocal: "Galpão 2", descricaoLocal: "Pátio", complementoLesao: "Falange distal", observacaoMedica: "Sem sequela" }))).xml!;
        const ordem = [
            "<evtCAT", "<ideEvento>", "<ideEmpregador>", "<ideVinculo>", "<cat>", "<dtAcid>", "<tpAcid>", "<hrAcid>", "<hrsTrabAntesAcid>", "<tpCat>", "<indCatObito>",
            "<indComunPolicia>", "<codSitGeradora>", "<iniciatCAT>", "<ultDiaTrab>", "<houveAfast>", "<localAcidente>", "<tpLocal>", "<dscLocal>", "<tpLograd>", "<dscLograd>",
            "<nrLograd>", "<complemento>", "<bairro>", "<cep>", "<codMunic>", "<uf>", "<parteAtingida>", "<codParteAting>", "<lateralidade>", "<agenteCausador>",
            "<codAgntCausador>", "<atestado>", "<dtAtendimento>", "<hrAtendimento>", "<indInternacao>", "<durTrat>", "<indAfast>", "<dscLesao>", "<dscCompLesao>",
            "<diagProvavel>", "<codCID>", "<observacao>", "<emitente>", "<nmEmit>", "<ideOC>", "<nrOC>", "<ufOC>",
        ];
        let pos = -1;
        for (const tag of ordem) {
            const i = xml.indexOf(tag, pos + 1);
            assert.ok(i > pos, `${tag} fora de ordem ou ausente`);
            pos = i;
        }
        assert.ok(xml.includes('xmlns="http://www.esocial.gov.br/schema/evt/evtCAT/v_S_01_03_00"'));
        assert.ok(xml.includes("<codCID>S626</codCID>"), "CID sai sem o ponto");
        assert.ok(xml.includes("<indComunPolicia>S</indComunPolicia>"));
        assert.ok(!xml.includes("<dtObito>"), "sem óbito, sem data de óbito");
        assert.ok(!xml.includes("<catOrigem>"));
    });
    it("lateralidade 0 (não aplicável) não é descartada como vazia", () => {
        const xml = montarS2210(dados(catValida({ lateralidade: 0, parteAtingida: "753030000" }))).xml!;
        assert.ok(xml.includes("<lateralidade>0</lateralidade>"));
    });
    it("óbito: indCatObito S e dtObito; durTrat 0", () => {
        const xml = montarS2210(dados(catValida({ obito: true, dataObito: d("2026-12-03"), duracaoTratamento: 0, afastamento: false }))).xml!;
        assert.ok(xml.includes("<indCatObito>S</indCatObito>") && xml.includes("<dtObito>2026-12-03</dtObito>") && xml.includes("<durTrat>0</durTrat>"));
    });
    it("reabertura leva o recibo da CAT de origem em catOrigem, depois do atestado", () => {
        const origem = { dataAcidente: d("2026-12-03"), ultimoDiaTrabalhado: d("2026-12-03"), recibo: RECIBO };
        const xml = montarS2210(dados(catValida({ tipoCat: 2, ultimoDiaTrabalhado: d("2026-12-05") }), { origem })).xml!;
        assert.ok(xml.includes(`<nrRecCatOrig>${RECIBO}</nrRecCatOrig>`));
        assert.ok(xml.indexOf("<catOrigem>") > xml.indexOf("</atestado>"));
        assert.ok(xml.includes("<tpCat>2</tpCat>") && xml.includes("<indCatObito>N</indCatObito>"));
    });
    it("retificação leva indRetif 2 e o recibo do original", () => {
        const xml = montarS2210(dados(catValida(), { indicadorRetificacao: 2, numeroRecibo: RECIBO })).xml!;
        assert.ok(xml.includes("<indRetif>2</indRetif>") && xml.includes(`<nrRecibo>${RECIBO}</nrRecibo>`));
    });
    it("caracteres especiais do texto são escapados", () => {
        const xml = montarS2210(dados(catValida({ diagnosticoProvavel: 'Corte "profundo" & <grave>' }))).xml!;
        assert.ok(xml.includes("Corte &quot;profundo&quot; &amp; &lt;grave&gt;"));
    });
});

describe("situação e número da CAT", () => {
    const ev = (status: "GERADO" | "ENVIADO" | "ACEITO" | "REJEITADO", t: string, recibo: string | null = null) => ({ status, createdAt: new Date(t), reciboRetorno: recibo });
    it("sem evento, nada foi gerado", () => assert.equal(situacaoDaCat([]), "SEM_EVENTO"));
    it("vale o evento mais recente", () => {
        assert.equal(situacaoDaCat([ev("REJEITADO", "2026-12-04"), ev("GERADO", "2026-12-05")]), "A_ASSINAR");
        assert.equal(situacaoDaCat([ev("ACEITO", "2026-12-04", RECIBO), ev("ENVIADO", "2026-12-06")]), "TRANSMITIDA");
    });
    it("o número da CAT é o recibo do evento aceito mais recente", () => {
        assert.equal(reciboDaCat([ev("ENVIADO", "2026-12-04", "1.1.0000000000000000001")]), null, "transmitido ainda não é número da CAT");
        assert.equal(reciboDaCat([ev("ACEITO", "2026-12-04", "1.1.0000000000000000001"), ev("ACEITO", "2026-12-06", RECIBO)]), RECIBO);
    });
});
