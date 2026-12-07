import assert from "node:assert/strict";
import test from "node:test";

import {
    conclusaoAutomatica,
    enquadramentoDaFuncao,
    enquadramentoDoRisco,
    exigeArt,
    formatarCodigo,
    HABILITACOES,
    LIMITE_CONHECIDO,
    pendenciasDoLaudo,
    ROTULO_ENQUADRAMENTO,
    ROTULO_HABILITACAO,
    rotuloDoAgente,
    type RiscoDoLaudo,
} from "@/modules/sst/ltcat/dominio";

const dia = (s: string) => new Date(`${s}T12:00:00-03:00`);

const risco = (p: Partial<RiscoDoLaudo> = {}): RiscoDoLaudo => ({
    perigo: "Ruído contínuo de prensas",
    codigoAgenteNocivo: "02.01.001",
    descricaoAgenteNocivo: null,
    foraDoAnexoIv: false,
    exposicao: "HABITUAL_PERMANENTE",
    tipoAvaliacaoAgente: "QUANTITATIVO",
    intensidade: 92,
    limiteTolerancia: null,
    epiEficaz: null,
    epcEficaz: null,
    ...p,
});

test("o código do laudo segue o padrão do módulo", () => {
    assert.equal(formatarCodigo(2026, 7), "LTCAT-2026-0007");
});

test("só o engenheiro recolhe ART", () => {
    assert.equal(exigeArt("ENGENHEIRO_SEGURANCA"), true);
    assert.equal(exigeArt("MEDICO_TRABALHO"), false);
    assert.equal(exigeArt(null), false);
    assert.equal(HABILITACOES.length, Object.keys(ROTULO_HABILITACAO).length);
});

// ─── Enquadramento, risco a risco ──────────────────────────────────────────

test("risco fora do Anexo IV não enquadra, e o laudo diz por quê", () => {
    const e = enquadramentoDoRisco(risco({ foraDoAnexoIv: true, perigo: "Movimentos repetitivos" }));
    assert.equal(e.situacao, "NAO_ENQUADRA");
    assert.match(e.motivo, /Anexo IV do Decreto 3\.048\/1999/);
});

test("risco sem código da Tabela 24 fica em aberto, não em 'não enquadra'", () => {
    const e = enquadramentoDoRisco(risco({ codigoAgenteNocivo: null }));
    assert.equal(e.situacao, "DEPENDE_DE_AVALIACAO", "concluir 'não enquadra' escondendo a falta seria pior que ficar em aberto");
    assert.match(e.motivo, /Tabela 24/);
});

test("código de ausência de agente nocivo não enquadra", () => {
    const e = enquadramentoDoRisco(risco({ codigoAgenteNocivo: "09.01.001" }));
    assert.equal(e.situacao, "NAO_ENQUADRA");
    assert.match(e.motivo, /09\.01\.001/);
});

test("exposição eventual não enquadra, pelo art. 65 do decreto", () => {
    const e = enquadramentoDoRisco(risco({ exposicao: "OCASIONAL" }));
    assert.equal(e.situacao, "NAO_ENQUADRA");
    assert.match(e.motivo, /art\. 65/);
    assert.match(e.motivo, /não ocasional nem intermitente/);
});

test("ruído acima de 85 dB(A) enquadra, com o limite que o sistema conhece", () => {
    const e = enquadramentoDoRisco(risco({ intensidade: 92 }));
    assert.equal(e.situacao, "ENQUADRA");
    assert.equal(e.limiteAplicado?.valor, 85);
    assert.match(e.motivo, /92/);
    assert.match(e.motivo, /NR-15, Anexo 1/);
    assert.match(e.motivo, /19\/11\/2003/, "o limite mudou nessa data: a premissa fica escrita para o profissional conferir");
});

test("ruído no limite não enquadra: a comparação é 'acima de'", () => {
    assert.equal(enquadramentoDoRisco(risco({ intensidade: 85 })).situacao, "NAO_ENQUADRA");
    assert.equal(enquadramentoDoRisco(risco({ intensidade: 85.1 })).situacao, "ENQUADRA");
});

test("medição quantitativa sem intensidade fica em aberto", () => {
    const e = enquadramentoDoRisco(risco({ intensidade: null }));
    assert.equal(e.situacao, "DEPENDE_DE_AVALIACAO");
    assert.match(e.motivo, /intensidade/i);
});

test("quantitativo sem limite conhecido nem informado fica em aberto", () => {
    // sílica tem limite variável: é por isso que o eSocial pede limTol
    const e = enquadramentoDoRisco(risco({ codigoAgenteNocivo: "01.18.001", perigo: "Sílica livre", intensidade: 0.05, limiteTolerancia: null }));
    assert.equal(e.situacao, "DEPENDE_DE_AVALIACAO");
    assert.match(e.motivo, /limite de tolerância/i);
    assert.ok(!LIMITE_CONHECIDO["01.18.001"], "sílica não pode ter limite fixo no sistema");
    assert.ok(!LIMITE_CONHECIDO["02.01.014"], "calor varia com a taxa metabólica");
});

test("limite informado no laudo vence o que o sistema conhece", () => {
    const abaixo = enquadramentoDoRisco(risco({ codigoAgenteNocivo: "01.18.001", intensidade: 0.02, limiteTolerancia: 0.05 }));
    assert.equal(abaixo.situacao, "NAO_ENQUADRA");
    const acima = enquadramentoDoRisco(risco({ codigoAgenteNocivo: "01.18.001", intensidade: 0.09, limiteTolerancia: 0.05 }));
    assert.equal(acima.situacao, "ENQUADRA");
});

test("agente qualitativo enquadra pela presença, com o nome da Tabela 24", () => {
    const e = enquadramentoDoRisco(
        risco({ codigoAgenteNocivo: "03.01.001", perigo: "Contato com material biológico", tipoAvaliacaoAgente: "QUALITATIVO", intensidade: null }),
    );
    assert.equal(e.situacao, "ENQUADRA");
    assert.match(e.motivo, /qualitativa/i);
    assert.match(e.motivo, /03\.01\.001/);
});

// ─── Tema 555: EPI eficaz ──────────────────────────────────────────────────

test("EPI comprovadamente eficaz afasta o enquadramento — menos no ruído", () => {
    const quimico = enquadramentoDoRisco(
        risco({ codigoAgenteNocivo: "01.03.001", perigo: "Benzeno", tipoAvaliacaoAgente: "QUALITATIVO", intensidade: null, epiEficaz: true }),
    );
    assert.equal(quimico.situacao, "NAO_ENQUADRA");
    assert.match(quimico.motivo, /Tema 555/);

    const ruido = enquadramentoDoRisco(risco({ intensidade: 92, epiEficaz: true }));
    assert.equal(ruido.situacao, "ENQUADRA", "no ruído o EPI não descaracteriza o tempo especial");
    assert.match(ruido.motivo, /ruído/);
    assert.match(ruido.motivo, /Tema 555/);
});

test("EPC eficaz também afasta, e EPI não eficaz não afasta", () => {
    const comEpc = enquadramentoDoRisco(
        risco({ codigoAgenteNocivo: "01.03.001", tipoAvaliacaoAgente: "QUALITATIVO", intensidade: null, epcEficaz: true }),
    );
    assert.equal(comEpc.situacao, "NAO_ENQUADRA");

    const semEficacia = enquadramentoDoRisco(
        risco({ codigoAgenteNocivo: "01.03.001", tipoAvaliacaoAgente: "QUALITATIVO", intensidade: null, epiEficaz: false }),
    );
    assert.equal(semEficacia.situacao, "ENQUADRA");
    assert.match(semEficacia.motivo, /não neutraliza/);
});

// ─── Função e conclusão ────────────────────────────────────────────────────

test("basta um agente enquadrar para a função enquadrar", () => {
    const f = enquadramentoDaFuncao([
        risco({ perigo: "Poeira", codigoAgenteNocivo: "01.18.001", intensidade: null, tipoAvaliacaoAgente: "QUANTITATIVO" }),
        risco({ perigo: "Ruído", intensidade: 92 }),
    ]);
    assert.equal(f.situacao, "ENQUADRA");
    assert.deepEqual(f.agentes, ["02.01.001 — Ruído"]);
    assert.deepEqual(f.pendentes, ["Poeira"], "a pendência continua visível mesmo com a função enquadrada");
});

test("sem agente que enquadre, mas com dado faltando, a função fica em aberto", () => {
    const f = enquadramentoDaFuncao([risco({ codigoAgenteNocivo: null, perigo: "Agente a classificar" })]);
    assert.equal(f.situacao, "DEPENDE_DE_AVALIACAO");
});

test("função só 'não enquadra' quando nada ficou em aberto", () => {
    const f = enquadramentoDaFuncao([risco({ foraDoAnexoIv: true }), risco({ intensidade: 80 })]);
    assert.equal(f.situacao, "NAO_ENQUADRA");
    assert.deepEqual(f.pendentes, []);
});

test("o rótulo do agente usa a descrição quando o código é genérico", () => {
    assert.equal(rotuloDoAgente(risco({ codigoAgenteNocivo: "01.03.001", descricaoAgenteNocivo: "Tolueno" })), "01.03.001 — Tolueno");
    assert.equal(rotuloDoAgente(risco({ codigoAgenteNocivo: null, perigo: "Agente sem código" })), "Agente sem código");
});

test("a conclusão é escrita dos números, e nomeia as funções", () => {
    const c = conclusaoAutomatica([
        { setor: "Produção", cargo: "Operador", enquadramento: { situacao: "ENQUADRA", agentes: ["02.01.001 — Ruído"], pendentes: [] } },
        { setor: "Escritório", cargo: "Auxiliar", enquadramento: { situacao: "NAO_ENQUADRA", agentes: [], pendentes: [] } },
        { setor: "Manutenção", cargo: "Mecânico", enquadramento: { situacao: "DEPENDE_DE_AVALIACAO", agentes: [], pendentes: ["Sílica"] } },
    ]);
    assert.match(c, /Produção \/ Operador/);
    assert.match(c, /Manutenção \/ Mecânico/);
    assert.ok(!c.includes("Escritório / Auxiliar"), "função que não enquadra não é nomeada como se enquadrasse");
    assert.match(c, /revisto sempre que houver alteração/);
});

test("sem função nenhuma, a conclusão não afirma nada", () => {
    assert.match(conclusaoAutomatica([]), /Nenhuma função/);
});

test("nenhuma função enquadrando, a conclusão diz isso e não fica vazia", () => {
    const c = conclusaoAutomatica([{ setor: "Escritório", cargo: "Auxiliar", enquadramento: { situacao: "NAO_ENQUADRA", agentes: [], pendentes: [] } }]);
    assert.match(c, /Nenhuma das 1 função/);
});

// ─── Pendências que barram a emissão ───────────────────────────────────────

const laudoCompleto = {
    responsavelNome: "Eng. Marina Alves",
    habilitacao: "ENGENHEIRO_SEGURANCA" as const,
    registroConselho: "CREA-MG 182340",
    numeroArt: "MG20260012345",
    levantamentoInicio: dia("2026-11-03"),
    levantamentoFim: dia("2026-11-07"),
    metodologia: "Visita técnica, entrevistas e dosimetria.",
    equipamentos: "Dosímetro série 0001, calibrado em 10/01/2026.",
    conclusao: "Conclusão do profissional.",
};

test("laudo completo não tem pendência", () => {
    assert.deepEqual(pendenciasDoLaudo(laudoCompleto, [risco()]), []);
});

test("o laudo cobra quem assina, a habilitação e o registro", () => {
    const p = pendenciasDoLaudo({ ...laudoCompleto, responsavelNome: null, habilitacao: null, registroConselho: null }, [risco()]);
    const campos = p.map((x) => x.campo);
    assert.ok(campos.includes("responsavelId"));
    assert.ok(campos.includes("habilitacao"));
    assert.ok(campos.includes("registroConselho"));
    assert.match(p.find((x) => x.campo === "habilitacao")!.mensagem, /art\. 58, § 1º/);
});

test("ART só é cobrada do engenheiro", () => {
    const eng = pendenciasDoLaudo({ ...laudoCompleto, numeroArt: null }, [risco()]);
    assert.ok(eng.some((x) => x.campo === "numeroArt"));
    const medico = pendenciasDoLaudo({ ...laudoCompleto, habilitacao: "MEDICO_TRABALHO", numeroArt: null }, [risco()]);
    assert.ok(!medico.some((x) => x.campo === "numeroArt"));
});

test("o período do levantamento é cobrado, e a inversão das datas é acusada", () => {
    const sem = pendenciasDoLaudo({ ...laudoCompleto, levantamentoInicio: null, levantamentoFim: null }, [risco()]);
    assert.ok(sem.some((x) => x.campo === "levantamentoInicio"));
    const invertido = pendenciasDoLaudo({ ...laudoCompleto, levantamentoFim: dia("2026-11-01") }, [risco()]);
    assert.ok(invertido.some((x) => x.campo === "levantamentoFim"));
});

test("a aparelhagem só é cobrada quando há avaliação quantitativa", () => {
    const comMedicao = pendenciasDoLaudo({ ...laudoCompleto, equipamentos: null }, [risco()]);
    assert.ok(comMedicao.some((x) => x.campo === "equipamentos"));
    const soQualitativo = pendenciasDoLaudo({ ...laudoCompleto, equipamentos: null }, [risco({ tipoAvaliacaoAgente: "QUALITATIVO", intensidade: null })]);
    assert.ok(!soQualitativo.some((x) => x.campo === "equipamentos"));
});

test("risco sem código e sem marca de fora do Anexo IV é cobrado no laudo", () => {
    const p = pendenciasDoLaudo(laudoCompleto, [risco({ codigoAgenteNocivo: null })]);
    assert.ok(p.some((x) => x.campo === "inventario"));
    const marcado = pendenciasDoLaudo(laudoCompleto, [risco({ codigoAgenteNocivo: null, foraDoAnexoIv: true })]);
    assert.ok(!marcado.some((x) => x.campo === "inventario"));
});

test("toda situação de enquadramento tem rótulo", () => {
    for (const s of ["ENQUADRA", "NAO_ENQUADRA", "DEPENDE_DE_AVALIACAO"] as const) {
        assert.ok(ROTULO_ENQUADRAMENTO[s]?.length > 3);
    }
});
