import assert from "node:assert/strict";
import test from "node:test";

import {
    analisarHistorico,
    classificarOrelha,
    compararOrelha,
    demissionalAceito,
    doseCombinada,
    doseDoNivel,
    enquadrarGrupo,
    entraNoPca,
    formatarCodigo,
    FREQUENCIAS_AEREA,
    FREQUENCIAS_OSSEA,
    interpretarAudiometria,
    limiaresVazios,
    ordemDoNovoExame,
    pendenciasDoRegistro,
    proximaAudiometria,
    QUADRO_RUIDO_NR15,
    referenciaVigente,
    situacaoDaExposicao,
    situacaoDaPeriodicidade,
    tempoMaximoMinutos,
    validarLimiares,
    type Limiares,
    type LimiaresDaOrelha,
    type RegistroDaAudiometria,
} from "@/modules/sst/pca/dominio";

const dia = (s: string) => new Date(`${s}T12:00:00-03:00`);
const FREQ = [500, 1000, 2000, 3000, 4000, 6000, 8000];

/** audiograma de uma orelha: valores na ordem 500, 1k, 2k, 3k, 4k, 6k, 8k */
const orelha = (...v: number[]): LimiaresDaOrelha => Object.fromEntries(FREQ.map((f, i) => [String(f), v[i]]));
const NORMAL = orelha(10, 10, 10, 15, 15, 15, 10);
const ambas = (o: LimiaresDaOrelha): Limiares => ({ aerea: { OD: o, OE: o }, ossea: { OD: {}, OE: {} } });

// ── quadro da NR-15, Anexo 1 ──────────────────────────────────────────────

test("quadro do Anexo 1: reproduz os valores do texto da norma", () => {
    assert.equal(tempoMaximoMinutos(85), 8 * 60);
    assert.equal(tempoMaximoMinutos(90), 4 * 60);
    assert.equal(tempoMaximoMinutos(95), 2 * 60);
    assert.equal(tempoMaximoMinutos(100), 60);
    assert.equal(tempoMaximoMinutos(105), 30);
    assert.equal(tempoMaximoMinutos(110), 15);
    assert.equal(tempoMaximoMinutos(115), 7);
    assert.equal(tempoMaximoMinutos(89), 270); // 4 h 30 min
    assert.equal(tempoMaximoMinutos(93), 160); // 2 h 40 min
    assert.equal(tempoMaximoMinutos(94), 135); // 2 h 15 min
    assert.equal(tempoMaximoMinutos(96), 105); // 1 h 45 min
    assert.equal(tempoMaximoMinutos(98), 75); // 1 h 15 min
    assert.equal(QUADRO_RUIDO_NR15.length, 23);
});

test("quadro: a cada 5 dB o tempo cai à metade nos pontos redondos", () => {
    for (const [a, b] of [[85, 90], [90, 95], [95, 100], [100, 105], [105, 110]]) {
        assert.equal(tempoMaximoMinutos(a) / 2, tempoMaximoMinutos(b), `${a}→${b}`);
    }
});

test("item 4 do Anexo 1: nível intermediário usa o imediatamente mais elevado", () => {
    assert.equal(tempoMaximoMinutos(85.5), 420); // 86
    assert.equal(tempoMaximoMinutos(97), 75); // 98
    assert.equal(tempoMaximoMinutos(99.9), 60); // 100
    assert.equal(tempoMaximoMinutos(107), 20); // 108
});

test("item 5 do Anexo 1: acima de 115 dB(A) não há exposição permitida sem proteção", () => {
    assert.equal(tempoMaximoMinutos(115.1), 0);
    assert.equal(doseDoNivel(116), Infinity);
});

test("dose: 85 dB(A) por 8 h é o limite (dose 1,0)", () => {
    assert.equal(doseDoNivel(85), 1);
    assert.equal(doseDoNivel(90), 2);
    assert.equal(doseDoNivel(95), 4);
});

test("nível de ação é a metade da dose: 80 dB(A) para 8 h (NR-09, 9.6.1 c)", () => {
    assert.ok(Math.abs(doseDoNivel(80) - 0.5) < 1e-12);
    assert.ok(Math.abs(doseDoNivel(75) - 0.25) < 1e-12);
});

test("'acima' do nível de ação é estritamente maior: 80,0 não entra, 80,1 entra", () => {
    assert.equal(situacaoDaExposicao(doseDoNivel(80)), "ABAIXO_DO_NIVEL_DE_ACAO");
    assert.equal(entraNoPca(80), false);
    assert.equal(entraNoPca(80.1), true);
    assert.equal(entraNoPca(84), true);
    assert.equal(situacaoDaExposicao(doseDoNivel(84)), "ACIMA_DO_NIVEL_DE_ACAO");
});

test("limite de tolerância: 85 dB(A) não passa dele; 85,1 passa (vira 86 pelo item 4)", () => {
    assert.equal(situacaoDaExposicao(doseDoNivel(85)), "ACIMA_DO_NIVEL_DE_ACAO");
    assert.equal(situacaoDaExposicao(doseDoNivel(85.1)), "ACIMA_DO_LIMITE");
    assert.equal(situacaoDaExposicao(doseDoNivel(92)), "ACIMA_DO_LIMITE");
});

test("item 6 do Anexo 1: soma C/T dos períodos; acima de 1 passa do limite", () => {
    // 4 h a 85 (T=8h → 0,5) + 2 h a 90 (T=4h → 0,5) = 1,0
    assert.equal(doseCombinada([{ nivel: 85, minutos: 240 }, { nivel: 90, minutos: 120 }]), 1);
    // 1 h a 100 (T=1h → 1) + 4 h a 85 (0,5) = 1,5
    assert.equal(doseCombinada([{ nivel: 100, minutos: 60 }, { nivel: 85, minutos: 240 }]), 1.5);
    assert.equal(doseCombinada([]), 0);
    assert.equal(doseCombinada([{ nivel: 120, minutos: 5 }]), Infinity);
    // período abaixo de 85 contribui pela regra de duplicação a cada 5 dB
    assert.ok(Math.abs(doseCombinada([{ nivel: 80, minutos: 480 }]) - 0.5) < 1e-12);
});

// ── classificação da orelha ───────────────────────────────────────────────

test("item 5.1: normal é ≤ 25 dB em todas as frequências, inclusive exatamente 25", () => {
    assert.equal(classificarOrelha(NORMAL).classe, "NORMAL");
    assert.equal(classificarOrelha(orelha(25, 25, 25, 25, 25, 25, 25)).classe, "NORMAL");
});

test("item 5.2: entalhe em 3, 4 ou 6 kHz acima de 25 e acima das outras frequências é sugestivo de PAINPSE", () => {
    assert.equal(classificarOrelha(orelha(10, 10, 15, 30, 45, 40, 20)).classe, "SUGESTIVO_PAINPSE");
    assert.equal(classificarOrelha(orelha(10, 10, 10, 10, 10, 35, 15)).classe, "SUGESTIVO_PAINPSE"); // só 6 kHz
    assert.equal(classificarOrelha(orelha(20, 20, 20, 26, 20, 20, 20)).classe, "SUGESTIVO_PAINPSE"); // 26 > 25
});

test("item 5.2: 25 dB exatos no grupo não é 'acima de 25'", () => {
    assert.equal(classificarOrelha(orelha(10, 10, 10, 25, 25, 25, 10)).classe, "NORMAL");
});

test("item 5.2.1: perda em frequência grave, sem entalhe, não é sugestiva de PAINPSE", () => {
    const x = classificarOrelha(orelha(40, 40, 35, 20, 20, 20, 20));
    assert.equal(x.classe, "ALTERADO_NAO_SUGESTIVO");
    assert.match(x.motivo, /5\.2\.1/);
});

test("item 5.2: perda que também compromete as outras frequências, mais que o entalhe, continua sugestiva só se o entalhe é o mais alto", () => {
    // 4 kHz 60 supera as outras (40 em 8 kHz): sugestivo, "estando estas comprometidas ou não"
    assert.equal(classificarOrelha(orelha(30, 30, 30, 50, 60, 55, 40)).classe, "SUGESTIVO_PAINPSE");
    // 8 kHz mais alta que o grupo: o padrão não é de entalhe
    assert.equal(classificarOrelha(orelha(20, 20, 20, 30, 30, 30, 60)).classe, "ALTERADO_NAO_SUGESTIVO");
});

// ── evolução: referência normal (5.3) ─────────────────────────────────────

test("item 5.3 'a': média de 3, 4 e 6 kHz piorando 10 dB desencadeia", () => {
    const ref = orelha(10, 10, 10, 10, 10, 10, 10);
    const seq = orelha(10, 10, 10, 20, 20, 20, 10); // +10 em cada: média +10
    const c = compararOrelha(ref, seq);
    assert.equal(c.evolucao, "DESENCADEAMENTO");
    assert.match(c.criterios[0], /“a” do item 5\.3/);
});

test("item 5.3 'a': média piorando 9,9 dB não desencadeia", () => {
    const ref = orelha(10, 10, 10, 10, 10, 10, 10);
    const seq = orelha(10, 10, 10, 20, 20, 19, 10); // média +9,67
    assert.equal(compararOrelha(ref, seq).evolucao, "SEM_ALTERACAO_SIGNIFICATIVA");
});

test("item 5.3 'b': uma frequência do grupo piorando 15 dB desencadeia; 14 não", () => {
    const ref = orelha(10, 10, 10, 10, 10, 10, 10);
    assert.equal(compararOrelha(ref, orelha(10, 10, 10, 10, 25, 10, 10)).evolucao, "DESENCADEAMENTO");
    assert.equal(compararOrelha(ref, orelha(10, 10, 10, 10, 24, 10, 10)).evolucao, "SEM_ALTERACAO_SIGNIFICATIVA");
});

test("item 5.3: piora fora do grupo agudo não desencadeia (500 Hz piorou 30 dB)", () => {
    const ref = orelha(10, 10, 10, 10, 10, 10, 10);
    assert.equal(compararOrelha(ref, orelha(40, 10, 10, 10, 10, 10, 10)).evolucao, "SEM_ALTERACAO_SIGNIFICATIVA");
});

test("melhora nunca aciona critério (diferença é sequencial menos referência)", () => {
    const ref = orelha(10, 10, 10, 20, 20, 20, 10);
    assert.equal(compararOrelha(ref, orelha(10, 10, 10, 5, 5, 5, 10)).evolucao, "SEM_ALTERACAO_SIGNIFICATIVA");
});

// ── evolução: referência com PAINPSE (5.4) ────────────────────────────────

const REF_PAINPSE = orelha(10, 10, 15, 30, 45, 40, 20);

test("item 5.4 'a': média de 500/1.000/2.000 Hz piorando 10 dB agrava", () => {
    const seq = orelha(20, 20, 25, 30, 45, 40, 20); // +10 nos graves
    const c = compararOrelha(REF_PAINPSE, seq);
    assert.equal(c.evolucao, "AGRAVAMENTO");
    assert.match(c.criterios.join(" "), /500, 1\.000 e 2\.000 Hz/);
});

test("item 5.4 'a': média de 3/4/6 kHz piorando 10 dB agrava", () => {
    assert.equal(compararOrelha(REF_PAINPSE, orelha(10, 10, 15, 40, 55, 50, 20)).evolucao, "AGRAVAMENTO");
});

test("item 5.4 'b': frequência isolada piorando 15 dB agrava, em qualquer frequência — inclusive 8 kHz", () => {
    assert.equal(compararOrelha(REF_PAINPSE, orelha(10, 10, 15, 30, 45, 40, 35)).evolucao, "AGRAVAMENTO");
    assert.equal(compararOrelha(REF_PAINPSE, orelha(10, 10, 15, 30, 45, 40, 34)).evolucao, "SEM_ALTERACAO_SIGNIFICATIVA");
});

test("item 5.4: variação pequena é estável", () => {
    assert.equal(compararOrelha(REF_PAINPSE, orelha(10, 15, 15, 35, 50, 40, 20)).evolucao, "SEM_ALTERACAO_SIGNIFICATIVA");
});

test("item 10: referência alterada fora do padrão PAINPSE — o sistema não conclui", () => {
    const c = compararOrelha(orelha(40, 40, 35, 20, 20, 20, 20), orelha(60, 60, 55, 20, 20, 20, 20));
    assert.equal(c.evolucao, "REFERENCIA_NAO_PAINPSE");
    assert.match(c.criterios[0], /item 10/);
});

// ── interpretação do exame ────────────────────────────────────────────────

test("exame de referência normal: interpretação normal, sem comparação, não vira caso", () => {
    const i = interpretarAudiometria(ambas(NORMAL), null);
    assert.equal(i.interpretacao, "NORMAL");
    assert.equal(i.resultadoEsocial, "NORMAL");
    assert.equal(i.viraReferencia, false);
    assert.equal(i.casoParaRelatorio, false);
    assert.equal(i.orelhas.OD.comparacao, null);
});

test("exame de referência alterado: alterado e caso para o relatório (item 9 'b')", () => {
    const i = interpretarAudiometria(ambas(REF_PAINPSE), null);
    assert.equal(i.interpretacao, "ALTERADO");
    assert.equal(i.resultadoEsocial, "ALTERADO");
    assert.equal(i.casoParaRelatorio, true);
});

test("sequencial que desencadeia vira a nova referência (item 5.5.1)", () => {
    const ref = ambas(orelha(10, 10, 10, 10, 10, 10, 10));
    const seq = ambas(orelha(10, 10, 10, 30, 30, 30, 10));
    const i = interpretarAudiometria(seq, ref);
    assert.equal(i.viraReferencia, true);
    assert.equal(i.interpretacao, "ALTERADO");
    assert.equal(i.resultadoEsocial, "ALTERADO"); // referência era normal: não há 'agravamento' nem 'estável'
    assert.equal(i.casoParaRelatorio, true);
});

test("indResult: estável e agravamento só existem sobre referência já alterada", () => {
    const ref = ambas(REF_PAINPSE);
    const estavel = interpretarAudiometria(ambas(orelha(10, 15, 15, 35, 50, 40, 20)), ref);
    assert.equal(estavel.resultadoEsocial, "ESTAVEL");
    assert.equal(estavel.viraReferencia, false);
    const agravou = interpretarAudiometria(ambas(orelha(10, 10, 15, 30, 45, 40, 40)), ref);
    assert.equal(agravou.resultadoEsocial, "AGRAVAMENTO");
    assert.equal(agravou.viraReferencia, true);
});

test("sequencial normal sobre referência normal: normal, sem caso", () => {
    const i = interpretarAudiometria(ambas(NORMAL), ambas(NORMAL));
    assert.equal(i.resultadoEsocial, "NORMAL");
    assert.equal(i.interpretacao, "NORMAL");
    assert.equal(i.viraReferencia, false);
});

test("as orelhas evoluem independentes: agrava só a esquerda", () => {
    const ref: Limiares = { aerea: { OD: REF_PAINPSE, OE: REF_PAINPSE }, ossea: { OD: {}, OE: {} } };
    const atual: Limiares = { aerea: { OD: REF_PAINPSE, OE: orelha(10, 10, 15, 30, 45, 40, 40) }, ossea: { OD: {}, OE: {} } };
    const i = interpretarAudiometria(atual, ref);
    assert.equal(i.orelhas.OD.comparacao?.evolucao, "SEM_ALTERACAO_SIGNIFICATIVA");
    assert.equal(i.orelhas.OE.comparacao?.evolucao, "AGRAVAMENTO");
    assert.equal(i.resultadoEsocial, "AGRAVAMENTO");
});

// ── qual é a referência vigente ───────────────────────────────────────────

const ex = (id: string, d: string, l: LimiaresDaOrelha) => ({ id, dataExame: dia(d), limiares: ambas(l) });

test("sem exame prévio não há referência: o próximo é o de referência (4.3.1 'a')", () => {
    assert.equal(referenciaVigente([]), null);
    assert.equal(ordemDoNovoExame(false), "INICIAL");
    assert.equal(ordemDoNovoExame(true), "SEQUENCIAL");
});

test("a referência continua a mesma enquanto os sequenciais não mostram evolução (5.5)", () => {
    const h = [ex("a", "2024-01-10", NORMAL), ex("b", "2025-01-10", orelha(10, 10, 10, 20, 15, 15, 10)), ex("c", "2026-01-10", NORMAL)];
    assert.equal(referenciaVigente(h)?.id, "a");
});

test("o sequencial que desencadeia passa a ser a referência dos seguintes (5.5.1)", () => {
    const h = [ex("a", "2024-01-10", NORMAL), ex("b", "2025-01-10", orelha(10, 10, 10, 35, 35, 35, 10)), ex("c", "2026-01-10", orelha(10, 10, 10, 40, 40, 40, 10))];
    assert.equal(referenciaVigente(h)?.id, "b");
    // para o exame de 2025 a referência ainda era a de 2024
    assert.equal(referenciaVigente(h, dia("2025-01-10"))?.id, "a");
});

test("referência vigente ignora a ordem em que os exames chegam", () => {
    const h = [ex("c", "2026-01-10", NORMAL), ex("a", "2024-01-10", NORMAL)];
    assert.equal(referenciaVigente(h)?.id, "a");
});

// ── periodicidade ─────────────────────────────────────────────────────────

test("item 4.1: audiometria anual, contada do último exame", () => {
    assert.equal(proximaAudiometria(dia("2025-03-10")).getFullYear(), 2026);
    const agora = dia("2026-12-07");
    assert.equal(situacaoDaPeriodicidade(null, agora), "SEM_EXAME");
    assert.equal(situacaoDaPeriodicidade(dia("2026-06-01"), agora), "EM_DIA");
    assert.equal(situacaoDaPeriodicidade(dia("2025-12-20"), agora), "VENCE_LOGO");
    assert.equal(situacaoDaPeriodicidade(dia("2025-12-06"), agora), "VENCIDA");
});

test("item 4.1.1: na demissão vale exame de até 120 dias antes", () => {
    const demissao = dia("2026-12-01");
    assert.equal(demissionalAceito(dia("2026-08-03"), demissao), true); // 120 dias
    assert.equal(demissionalAceito(dia("2026-08-02"), demissao), false); // 121 dias
    assert.equal(demissionalAceito(dia("2026-12-02"), demissao), false); // depois da demissão
});

// ── limiares: validação ───────────────────────────────────────────────────

const bruto = (aerea = NORMAL) => ({ aerea: { OD: aerea, OE: aerea }, ossea: { OD: {}, OE: {} } });

test("limiares: aceita via aérea completa; via óssea é opcional", () => {
    const r = validarLimiares(bruto());
    assert.ok(r.ok);
});

test("limiares: item 3.6 — falta de frequência da via aérea é recusada, com a frequência no erro", () => {
    const parcial = { ...NORMAL };
    delete parcial["6000"];
    const r = validarLimiares(bruto(parcial));
    assert.ok(!r.ok);
    if (!r.ok) {
        assert.equal(r.erros.length, 2); // as duas orelhas
        assert.match(r.erros[0], /6000 Hz/);
    }
});

test("limiares: recusa valor fora de faixa, decimal e texto", () => {
    for (const ruim of [130, -20, 12.5, "abc"]) {
        const r = validarLimiares(bruto({ ...NORMAL, "4000": ruim as never }));
        assert.ok(!r.ok, String(ruim));
    }
    assert.ok(validarLimiares(bruto({ ...NORMAL, "4000": -10 })).ok);
    assert.ok(validarLimiares(bruto({ ...NORMAL, "4000": 120 })).ok);
    // texto numérico de formulário é aceito
    assert.ok(validarLimiares(bruto({ ...NORMAL, "4000": "15" as never })).ok);
});

test("limiares: via óssea só nas frequências do item 3.6.1 e até 90 dB", () => {
    const comOssea = { aerea: { OD: NORMAL, OE: NORMAL }, ossea: { OD: { "4000": 95 }, OE: {} } };
    assert.ok(!validarLimiares(comOssea).ok);
    const valida = validarLimiares({ aerea: { OD: NORMAL, OE: NORMAL }, ossea: { OD: { "4000": 30, "6000": 99 }, OE: {} } });
    assert.ok(valida.ok);
    if (valida.ok) assert.equal(valida.limiares.ossea.OD["6000"], undefined); // 6 kHz não é frequência da via óssea
    assert.deepEqual([...FREQUENCIAS_OSSEA], [500, 1000, 2000, 3000, 4000]);
    assert.deepEqual([...FREQUENCIAS_AEREA], FREQ);
});

test("limiares vazios têm as duas vias e as duas orelhas", () => {
    const v = limiaresVazios();
    assert.deepEqual(Object.keys(v.aerea), ["OD", "OE"]);
    assert.deepEqual(Object.keys(v.ossea), ["OD", "OE"]);
});

// ── registro mínimo ───────────────────────────────────────────────────────

const registroOk = (p: Partial<RegistroDaAudiometria> = {}): RegistroDaAudiometria => ({
    dataExame: dia("2026-11-10"),
    repousoHoras: 14,
    cabinaConforme: true,
    audiometroFabricante: "Interacoustics",
    audiometroModelo: "AD629",
    afericaoAcusticaEm: dia("2026-03-01"),
    profissionalNome: "Dra. Paula Reis",
    profissionalRegistro: "CRFa-3 11223",
    limiares: ambas(NORMAL),
    justificativaSemViaOssea: null,
    ...p,
});

test("registro completo não tem pendência", () => {
    assert.deepEqual(pendenciasDoRegistro(registroOk()), []);
});

test("item 3.4: 14 horas de repouso é o mínimo; 13 não basta; sem informar também pende", () => {
    assert.equal(pendenciasDoRegistro(registroOk({ repousoHoras: 13 })).length, 1);
    assert.match(pendenciasDoRegistro(registroOk({ repousoHoras: 13 }))[0], /item 3\.4/);
    assert.match(pendenciasDoRegistro(registroOk({ repousoHoras: null }))[0], /repouso/i);
});

test("itens 3.1 e 3.2.1.1: fora da cabina conforme, o registro aponta a verificação exigida", () => {
    assert.match(pendenciasDoRegistro(registroOk({ cabinaConforme: false }))[0], /3\.2\.1\.1/);
    assert.match(pendenciasDoRegistro(registroOk({ cabinaConforme: null }))[0], /ISO 8253-1/);
});

test("item 3.2 'I': aferição acústica com mais de um ano na data do exame pende", () => {
    assert.match(pendenciasDoRegistro(registroOk({ afericaoAcusticaEm: dia("2025-10-01") }))[0], /3\.2/);
    assert.deepEqual(pendenciasDoRegistro(registroOk({ afericaoAcusticaEm: dia("2025-11-10") })), []);
    assert.match(pendenciasDoRegistro(registroOk({ afericaoAcusticaEm: null }))[0], /aferição/);
});

test("item 3.5 'd' e 'f': fabricante, modelo e profissional com registro", () => {
    assert.equal(pendenciasDoRegistro(registroOk({ audiometroFabricante: " " })).length, 1);
    assert.equal(pendenciasDoRegistro(registroOk({ profissionalRegistro: null })).length, 1);
});

test("item 3.6.1: via aérea alterada pede via óssea ou a justificativa do profissional", () => {
    const alterado = ambas(orelha(10, 10, 15, 30, 45, 40, 20));
    assert.match(pendenciasDoRegistro(registroOk({ limiares: alterado }))[0], /3\.6\.1/);
    assert.deepEqual(pendenciasDoRegistro(registroOk({ limiares: alterado, justificativaSemViaOssea: "paciente com otite externa" })), []);
    const completo: Limiares = {
        aerea: alterado.aerea,
        ossea: { OD: orelha(10, 10, 15, 30, 40, 0, 0), OE: orelha(10, 10, 15, 30, 40, 0, 0) },
    };
    assert.deepEqual(pendenciasDoRegistro(registroOk({ limiares: completo })), []);
});

test("exame normal não exige via óssea", () => {
    assert.deepEqual(pendenciasDoRegistro(registroOk()), []);
});

test("código do PCA", () => {
    assert.equal(formatarCodigo(2026, 3), "PCA-2026-0003");
});

// ── histórico do trabalhador (item 5.5) ──────────────────────────────────

const PAINPSE = orelha(10, 10, 10, 20, 45, 25, 15);

test("histórico: o primeiro exame é a referência e os seguintes são sequenciais", () => {
    const h = analisarHistorico([
        { id: "b", dataExame: dia("2026-03-01"), limiares: ambas(NORMAL) },
        { id: "a", dataExame: dia("2025-03-01"), limiares: ambas(NORMAL) },
    ]);
    assert.deepEqual(h.map((x) => x.id), ["a", "b"], "ordena por data");
    assert.equal(h[0].ordem, "INICIAL");
    assert.equal(h[0].referenciaId, null);
    assert.equal(h[1].ordem, "SEQUENCIAL");
    assert.equal(h[1].referenciaId, "a");
    assert.equal(h[1].interpretacao.resultadoEsocial, "NORMAL");
});

test("histórico: o exame que mostra desencadeamento vira a nova referência (5.5.1)", () => {
    const h = analisarHistorico([
        { id: "a", dataExame: dia("2024-03-01"), limiares: ambas(NORMAL) },
        { id: "b", dataExame: dia("2025-03-01"), limiares: ambas(PAINPSE) },
        { id: "c", dataExame: dia("2026-03-01"), limiares: ambas(PAINPSE) },
    ]);
    assert.equal(classificarOrelha(PAINPSE).classe, "SUGESTIVO_PAINPSE");
    assert.equal(h[1].interpretacao.viraReferencia, true);
    assert.equal(h[1].interpretacao.casoParaRelatorio, true);
    // o terceiro é comparado com o segundo, e não mais com o primeiro
    assert.equal(h[2].referenciaId, "b");
    assert.equal(h[2].interpretacao.viraReferencia, false);
    assert.equal(h[2].interpretacao.resultadoEsocial, "ESTAVEL");
});

test("histórico: lançar um exame antigo depois não deixa conclusão velha no meio", () => {
    const ordem = ["a", "b"].map((id) => ({ id, dataExame: dia(id === "a" ? "2024-01-10" : "2026-01-10"), limiares: ambas(NORMAL) }));
    const sem = analisarHistorico(ordem);
    assert.equal(sem[1].referenciaId, "a");
    const com = analisarHistorico([...ordem, { id: "z", dataExame: dia("2023-01-10"), limiares: ambas(NORMAL) }]);
    assert.equal(com[0].id, "z");
    assert.equal(com[0].ordem, "INICIAL");
    assert.equal(com[1].ordem, "SEQUENCIAL", "o que era a referência passa a sequencial");
    assert.equal(com[1].referenciaId, "z");
});

test("histórico vazio devolve lista vazia", () => {
    assert.deepEqual(analisarHistorico([]), []);
});

// ── quem entra no programa ───────────────────────────────────────────────

const RUIDO = "02.01.001";

test("grupo sem ruído no inventário não entra", () => {
    assert.deepEqual(enquadrarGrupo([{ codigoAgenteNocivo: "01.01.001", intensidade: 95 }], RUIDO), { tipo: "SEM_RUIDO" });
    assert.deepEqual(enquadrarGrupo([], RUIDO), { tipo: "SEM_RUIDO" });
});

test("grupo com ruído e sem nível vira pendência, e não 'abaixo'", () => {
    assert.deepEqual(enquadrarGrupo([{ codigoAgenteNocivo: RUIDO, intensidade: null }], RUIDO), { tipo: "RUIDO_SEM_NIVEL" });
});

test("grupo: 80 dB(A) fica abaixo; 85 dB(A) é limite e já passa do nível de ação", () => {
    assert.equal(enquadrarGrupo([{ codigoAgenteNocivo: RUIDO, intensidade: 80 }], RUIDO).tipo, "ABAIXO");
    const g = enquadrarGrupo([{ codigoAgenteNocivo: RUIDO, intensidade: 85 }], RUIDO);
    assert.equal(g.tipo, "ENTRA");
    if (g.tipo === "ENTRA") assert.equal(g.situacao, "ACIMA_DO_NIVEL_DE_ACAO");
});

test("grupo: vale o pior nível entre os riscos e ignora risco de outro agente", () => {
    const g = enquadrarGrupo(
        [
            { codigoAgenteNocivo: RUIDO, intensidade: 82 },
            { codigoAgenteNocivo: RUIDO, intensidade: 92 },
            { codigoAgenteNocivo: "01.01.001", intensidade: 120 },
        ],
        RUIDO,
    );
    assert.equal(g.tipo, "ENTRA");
    if (g.tipo === "ENTRA") {
        assert.equal(g.nivel, 92);
        assert.equal(g.situacao, "ACIMA_DO_LIMITE");
    }
});
