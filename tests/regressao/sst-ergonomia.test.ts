import assert from "node:assert/strict";
import test from "node:test";

import {
    acoesDaSituacao,
    agruparLinhas,
    ETAPAS_AET,
    exigenciaDaAet,
    formatarCodigo,
    guardarAte,
    ITENS_NR17,
    ITEM_POR_CHAVE,
    LIMITES,
    medicoesDaSituacao,
    medidasAdotadas,
    pendenciasDoDocumento,
    resultadoDoItem,
    resumirSituacao,
    riscoParaInventario,
    SITUACAO_VAZIA,
    verificarSituacao,
    type DadosDaSituacao,
    type DocumentoParaConferir,
} from "@/modules/sst/ergonomia/dominio";

const sit = (p: Partial<DadosDaSituacao> = {}): DadosDaSituacao => ({ ...SITUACAO_VAZIA, ...p });
const ctx = { numeroEmpregados: 50 };
const r = (chave: string, s: DadosDaSituacao, c = ctx, armazenado?: { resultado: "ATENDE" | "NAO_ATENDE" | "NAO_SE_APLICA" | "NAO_AVALIADO"; observacao?: string | null }) =>
    resultadoDoItem(ITEM_POR_CHAVE.get(chave)!, s, c, armazenado);

// ── catálogo ──────────────────────────────────────────────────────────────

test("catálogo: chaves únicas e todo requisito cita o item da NR-17", () => {
    const chaves = ITENS_NR17.map((i) => i.chave);
    assert.equal(new Set(chaves).size, chaves.length);
    for (const i of ITENS_NR17) {
        assert.match(i.norma, /^NR-17, (Anexo II, )?item \d/, i.chave);
        assert.ok(i.texto.length > 20, i.chave);
    }
});

test("catálogo: os requisitos numéricos da norma estão todos marcados como automáticos", () => {
    for (const chave of ["17.4.3.1", "17.5.2.1", "17.8.4.1.2", "17.8.4.2", "A2-6.3", "A2-6.3.1", "A2-6.4.1", "A2-6.4.2", "A2-6.4.3", "A2-7.1.2.1"]) {
        assert.equal(ITEM_POR_CHAVE.get(chave)?.automatico, true, chave);
    }
});

test("catálogo: os limites do código são os números do texto da norma", () => {
    assert.equal(LIMITES.alcanceHorizontalCm, 60);
    assert.equal(LIMITES.ruidoDbA, 65);
    assert.equal(LIMITES.temperaturaMinC, 18);
    assert.equal(LIMITES.temperaturaMaxC, 25);
    assert.equal(LIMITES.teleMinutosDia, 360);
    assert.equal(LIMITES.teleMinutosSemana, 2160);
    assert.equal(LIMITES.teleIntervaloMinutos, 20);
    assert.equal(LIMITES.teleTreinoInicialMin, 240);
    assert.equal(LIMITES.teleTreinoPeriodicoMeses, 6);
    assert.equal(LIMITES.empregadosDispensados, 10);
});

test("código do documento carrega o tipo", () => {
    assert.equal(formatarCodigo("AEP", 2026, 1), "AEP-2026-0001");
    assert.equal(formatarCodigo("AET", 2026, 12), "AET-2026-0012");
});

// ── 17.3.2 a 17.3.4: quando a AET é exigida ───────────────────────────────

test("AET: sem gatilho a norma não manda fazer — a AEP basta", () => {
    const e = exigenciaDaAet({ porte: "DEMAIS", grauRisco: 3, gatilhos: [] });
    assert.equal(e.situacao, "SEM_GATILHO");
    assert.match(e.motivo, /17\.3\.1/);
});

test("AET: com gatilho e empresa fora da dispensa, é exigida", () => {
    for (const g of ["NECESSIDADE_APROFUNDAR", "INADEQUACAO_DAS_ACOES", "ACOMPANHAMENTO_DE_SAUDE", "ACIDENTE_OU_DOENCA"] as const) {
        assert.equal(exigenciaDaAet({ porte: "DEMAIS", grauRisco: 4, gatilhos: [g] }).situacao, "EXIGIDA", g);
    }
});

test("AET: ME e EPP de grau 1 e 2 são dispensadas nos gatilhos a e b (17.3.4)", () => {
    for (const porte of ["ME", "EPP"] as const) {
        for (const grau of [1, 2]) {
            const e = exigenciaDaAet({ porte, grauRisco: grau, gatilhos: ["NECESSIDADE_APROFUNDAR", "INADEQUACAO_DAS_ACOES"] });
            assert.equal(e.situacao, "DISPENSADA", `${porte} grau ${grau}`);
            assert.match(e.motivo, /17\.3\.4/);
        }
    }
});

test("AET: a dispensa de ME/EPP cai nos gatilhos c e d (17.3.4.1)", () => {
    for (const g of ["ACOMPANHAMENTO_DE_SAUDE", "ACIDENTE_OU_DOENCA"] as const) {
        const e = exigenciaDaAet({ porte: "EPP", grauRisco: 2, gatilhos: [g] });
        assert.equal(e.situacao, "EXIGIDA", g);
        assert.match(e.motivo, /17\.3\.4\.1/);
    }
    // um gatilho c junto com um a basta para exigir
    assert.equal(exigenciaDaAet({ porte: "ME", grauRisco: 1, gatilhos: ["NECESSIDADE_APROFUNDAR", "ACIDENTE_OU_DOENCA"] }).situacao, "EXIGIDA");
});

test("AET: ME/EPP de grau 3 ou 4 não tem dispensa", () => {
    assert.equal(exigenciaDaAet({ porte: "EPP", grauRisco: 3, gatilhos: ["INADEQUACAO_DAS_ACOES"] }).situacao, "EXIGIDA");
    assert.equal(exigenciaDaAet({ porte: "ME", grauRisco: 4, gatilhos: ["NECESSIDADE_APROFUNDAR"] }).situacao, "EXIGIDA");
});

test("AET: ME/EPP sem grau de risco informado não ganha a dispensa por suposição", () => {
    const e = exigenciaDaAet({ porte: "ME", grauRisco: null, gatilhos: ["NECESSIDADE_APROFUNDAR"] });
    assert.equal(e.situacao, "EXIGIDA");
    assert.match(e.motivo, /grau de risco/i);
});

test("AET: o MEI é dispensado, e a exceção do 17.3.4.1 não o alcança", () => {
    for (const g of ["NECESSIDADE_APROFUNDAR", "ACOMPANHAMENTO_DE_SAUDE", "ACIDENTE_OU_DOENCA"] as const) {
        assert.equal(exigenciaDaAet({ porte: "MEI", grauRisco: 2, gatilhos: [g] }).situacao, "DISPENSADA", g);
    }
});

test("AET: guardada por 20 anos (17.3.7)", () => {
    const g = guardarAte(new Date("2026-03-10T12:00:00-03:00"));
    assert.equal(g.getFullYear(), 2046);
    assert.equal(g.getMonth(), 2);
});

// ── 17.4.3.1: duas ou mais medidas ────────────────────────────────────────

test("17.4.3.1: nenhuma ou uma medida não atende; duas atendem", () => {
    assert.equal(r("17.4.3.1", sit()).resultado, "NAO_ATENDE");
    assert.equal(r("17.4.3.1", sit({ prevPausas: true })).resultado, "NAO_ATENDE");
    assert.equal(r("17.4.3.1", sit({ prevPausas: true, prevAlternancia: true })).resultado, "ATENDE");
    assert.equal(r("17.4.3.1", sit({ prevForma: true, prevOutras: true })).resultado, "ATENDE");
    assert.equal(medidasAdotadas(sit({ prevPausas: true, prevAlternancia: true, prevForma: true, prevOutras: true })), 4);
});

test("17.4.3.1: a falha lembra que pausas e alternância viram obrigatórias (17.4.3.1.1)", () => {
    assert.match(r("17.4.3.1", sit({ prevForma: true })).motivo ?? "", /17\.4\.3\.1\.1/);
});

test("17.4.3.1: o profissional pode declarar que não se aplica (sem exposição postural)", () => {
    const x = r("17.4.3.1", sit(), ctx, { resultado: "NAO_SE_APLICA", observacao: "trabalho administrativo sem sobrecarga" });
    assert.equal(x.resultado, "NAO_SE_APLICA");
    assert.equal(x.origem, "manual");
});

test("17.4.3.1: marcar 'atende' à mão não vence a contagem", () => {
    assert.equal(r("17.4.3.1", sit(), ctx, { resultado: "ATENDE" }).resultado, "NAO_ATENDE");
});

// ── 17.4.3.2: condições das pausas ────────────────────────────────────────

test("17.4.3.2: sem pausas instituídas o requisito não se aplica", () => {
    assert.equal(r("17.4.3.2-a", sit()).resultado, "NAO_SE_APLICA");
    assert.equal(r("17.4.3.2-b", sit()).resultado, "NAO_SE_APLICA");
});

test("17.4.3.2: com pausas, depende de informar cadência e local", () => {
    assert.equal(r("17.4.3.2-a", sit({ prevPausas: true })).resultado, "NAO_AVALIADO");
    assert.equal(r("17.4.3.2-a", sit({ prevPausas: true, pausasSemAumentoCadencia: true })).resultado, "ATENDE");
    assert.equal(r("17.4.3.2-a", sit({ prevPausas: true, pausasSemAumentoCadencia: false })).resultado, "NAO_ATENDE");
    assert.equal(r("17.4.3.2-b", sit({ prevPausas: true, pausasForaDoPosto: false })).resultado, "NAO_ATENDE");
    assert.equal(r("17.4.3.2-b", sit({ prevPausas: true, pausasForaDoPosto: true })).resultado, "ATENDE");
});

// ── 17.4.7.1 ──────────────────────────────────────────────────────────────

test("17.4.7: até 10 empregados está dispensado; 11 não", () => {
    assert.equal(r("17.4.7", sit(), { numeroEmpregados: 10 }).resultado, "NAO_SE_APLICA");
    assert.equal(r("17.4.7", sit(), { numeroEmpregados: 3 }).resultado, "NAO_SE_APLICA");
    assert.equal(r("17.4.7", sit(), { numeroEmpregados: 11 }).resultado, "NAO_AVALIADO");
    // sem o número de empregados, não se presume a dispensa
    assert.equal(r("17.4.7", sit(), { numeroEmpregados: null }).resultado, "NAO_AVALIADO");
});

// ── 17.5.2.1: 60 cm ───────────────────────────────────────────────────────

test("17.5.2.1: só vale onde há carga; 60 cm é o limite e 61 passa dele", () => {
    assert.equal(r("17.5.2.1", sit()).resultado, "NAO_SE_APLICA");
    assert.equal(r("17.5.2.1", sit({ manuseioCargas: true })).resultado, "NAO_AVALIADO");
    assert.equal(r("17.5.2.1", sit({ manuseioCargas: true, alcanceHorizontalCm: 60 })).resultado, "ATENDE");
    assert.equal(r("17.5.2.1", sit({ manuseioCargas: true, alcanceHorizontalCm: 45 })).resultado, "ATENDE");
    const acima = r("17.5.2.1", sit({ manuseioCargas: true, alcanceHorizontalCm: 61 }));
    assert.equal(acima.resultado, "NAO_ATENDE");
    assert.match(acima.motivo ?? "", /61 cm/);
});

test("17.5.x: os demais requisitos de carga só valem com manuseio de carga", () => {
    for (const i of ITENS_NR17.filter((x) => x.grupo === "CARGAS")) {
        assert.equal(resultadoDoItem(i, sit(), ctx).resultado, "NAO_SE_APLICA", i.chave);
        assert.equal(resultadoDoItem(i, sit({ manuseioCargas: true }), ctx).resultado, "NAO_AVALIADO", i.chave);
    }
});

// ── 17.8.4: ruído e temperatura ───────────────────────────────────────────

test("17.8.4: conforto acústico e térmico só se cobram onde há atenção constante", () => {
    for (const chave of ["17.8.4.1", "17.8.4.1.2", "17.8.4.2", "17.8.4.2.1"]) {
        assert.equal(r(chave, sit({ ruidoDbA: 90 })).resultado, "NAO_SE_APLICA", chave);
    }
    // 17.8.1 a 17.8.3 valem para todo local interno
    assert.equal(r("17.8.1", sit()).resultado, "NAO_AVALIADO");
});

test("17.8.4.1.2: 65 dB(A) atende, 65,1 não", () => {
    const base = { exigeAtencaoConstante: true };
    assert.equal(r("17.8.4.1.2", sit({ ...base })).resultado, "NAO_AVALIADO");
    assert.equal(r("17.8.4.1.2", sit({ ...base, ruidoDbA: 65 })).resultado, "ATENDE");
    assert.equal(r("17.8.4.1.2", sit({ ...base, ruidoDbA: 58.5 })).resultado, "ATENDE");
    assert.equal(r("17.8.4.1.2", sit({ ...base, ruidoDbA: 65.1 })).resultado, "NAO_ATENDE");
});

test("17.8.4.1.2: com norma técnica oficial específica, o limite de 65 não decide (17.8.4.1.1)", () => {
    const x = r("17.8.4.1.2", sit({ exigeAtencaoConstante: true, ruidoDbA: 80, ruidoNormaEspecifica: true }));
    assert.equal(x.origem, "manual");
    assert.equal(x.resultado, "NAO_AVALIADO");
});

test("17.8.4.2: faixa de 18 a 25 °C em ambiente climatizado, extremos incluídos", () => {
    const base = { exigeAtencaoConstante: true, ambienteClimatizado: true };
    assert.equal(r("17.8.4.2", sit({ ...base })).resultado, "NAO_AVALIADO");
    assert.equal(r("17.8.4.2", sit({ ...base, temperaturaC: 18 })).resultado, "ATENDE");
    assert.equal(r("17.8.4.2", sit({ ...base, temperaturaC: 25 })).resultado, "ATENDE");
    assert.equal(r("17.8.4.2", sit({ ...base, temperaturaC: 17.9 })).resultado, "NAO_ATENDE");
    assert.equal(r("17.8.4.2", sit({ ...base, temperaturaC: 25.1 })).resultado, "NAO_ATENDE");
});

test("17.8.4.2: fora de ambiente climatizado a faixa não decide; vale o que o profissional marcou", () => {
    const x = r("17.8.4.2", sit({ exigeAtencaoConstante: true, temperaturaC: 31 }), ctx, { resultado: "NAO_ATENDE", observacao: "calor no verão" });
    assert.equal(x.resultado, "NAO_ATENDE");
    assert.equal(x.origem, "manual");
});

// ── Anexo II ──────────────────────────────────────────────────────────────

const tele = (p: Partial<DadosDaSituacao> = {}) => sit({ teleatendimento: true, ...p });

test("Anexo II: fora do teleatendimento nenhum requisito do anexo se aplica", () => {
    for (const i of ITENS_NR17.filter((x) => x.grupo === "TELEATENDIMENTO")) {
        assert.equal(resultadoDoItem(i, sit({ teleMinutosDia: 600 }), ctx).resultado, "NAO_SE_APLICA", i.chave);
    }
});

test("Anexo II, 6.3: até 6 horas por dia, contadas as pausas", () => {
    assert.equal(r("A2-6.3", tele()).resultado, "NAO_AVALIADO");
    assert.equal(r("A2-6.3", tele({ teleMinutosDia: 360 })).resultado, "ATENDE");
    assert.equal(r("A2-6.3", tele({ teleMinutosDia: 361 })).resultado, "NAO_ATENDE");
});

test("Anexo II, 6.3.1: 36 horas semanais", () => {
    assert.equal(r("A2-6.3.1", tele({ teleMinutosSemana: 2160 })).resultado, "ATENDE");
    assert.equal(r("A2-6.3.1", tele({ teleMinutosSemana: 2161 })).resultado, "NAO_ATENDE");
});

test("Anexo II, 6.4.1: acima de 4 horas, duas pausas de 10 minutos contínuos", () => {
    assert.equal(r("A2-6.4.1", tele({ teleMinutosDia: 360 })).resultado, "NAO_AVALIADO");
    assert.equal(r("A2-6.4.1", tele({ teleMinutosDia: 360, telePausas: 2, telePausaMinutos: 10 })).resultado, "ATENDE");
    assert.equal(r("A2-6.4.1", tele({ teleMinutosDia: 360, telePausas: 1, telePausaMinutos: 10 })).resultado, "NAO_ATENDE");
    assert.equal(r("A2-6.4.1", tele({ teleMinutosDia: 360, telePausas: 2, telePausaMinutos: 5 })).resultado, "NAO_ATENDE");
    // a conformidade vem com o lembrete do que o número não prova: a posição das pausas
    assert.match(r("A2-6.4.1", tele({ teleMinutosDia: 360, telePausas: 2, telePausaMinutos: 10 })).motivo ?? "", /60 minutos/);
});

test("Anexo II, 6.4.1 e 6.4.3: até 4 horas vale uma pausa; acima, duas — nunca as duas cobranças juntas", () => {
    const ate4 = tele({ teleMinutosDia: 240, telePausas: 1, telePausaMinutos: 10 });
    assert.equal(r("A2-6.4.1", ate4).resultado, "NAO_SE_APLICA");
    assert.equal(r("A2-6.4.3", ate4).resultado, "ATENDE");
    assert.equal(r("A2-6.4.3", tele({ teleMinutosDia: 240, telePausas: 0, telePausaMinutos: 0 })).resultado, "NAO_ATENDE");
    const acima = tele({ teleMinutosDia: 241, telePausas: 2, telePausaMinutos: 10 });
    assert.equal(r("A2-6.4.3", acima).resultado, "NAO_SE_APLICA");
    assert.equal(r("A2-6.4.1", acima).resultado, "ATENDE");
});

test("Anexo II, 6.4.2: intervalo de 20 minutos", () => {
    assert.equal(r("A2-6.4.2", tele({ teleIntervaloMinutos: 20 })).resultado, "ATENDE");
    assert.equal(r("A2-6.4.2", tele({ teleIntervaloMinutos: 19 })).resultado, "NAO_ATENDE");
    assert.equal(r("A2-6.4.2", tele()).resultado, "NAO_AVALIADO");
});

test("Anexo II, 7.1.2.1: treinamento inicial de 4 horas e periódico a cada 6 meses", () => {
    assert.equal(r("A2-7.1.2.1", tele({ teleTreinoInicialMin: 240, teleTreinoPeriodicoMeses: 6 })).resultado, "ATENDE");
    assert.equal(r("A2-7.1.2.1", tele({ teleTreinoInicialMin: 120, teleTreinoPeriodicoMeses: 6 })).resultado, "NAO_ATENDE");
    assert.equal(r("A2-7.1.2.1", tele({ teleTreinoInicialMin: 240, teleTreinoPeriodicoMeses: 12 })).resultado, "NAO_ATENDE");
    const dois = r("A2-7.1.2.1", tele({ teleTreinoInicialMin: 60, teleTreinoPeriodicoMeses: 12 }));
    assert.match(dois.motivo ?? "", /inicial/i);
    assert.match(dois.motivo ?? "", /periódico/i);
    assert.equal(r("A2-7.1.2.1", tele({ teleTreinoInicialMin: 240 })).resultado, "NAO_AVALIADO");
});

// ── requisitos manuais ────────────────────────────────────────────────────

test("requisito manual: nasce não avaliado e guarda o que o profissional marcou", () => {
    assert.equal(r("17.6.6-a", sit()).resultado, "NAO_AVALIADO");
    assert.equal(r("17.6.6-a", sit(), ctx, { resultado: "NAO_ATENDE", observacao: "cadeira sem regulagem de altura" }).resultado, "NAO_ATENDE");
    assert.equal(r("17.6.6-a", sit(), ctx, { resultado: "ATENDE" }).origem, "manual");
});

// ── resumo, ações e inventário ────────────────────────────────────────────

test("resumo: conta por resultado e separa o que se aplica", () => {
    const linhas = verificarSituacao(sit({ prevPausas: true, prevAlternancia: true }), ctx, [{ item: "17.6.6-a", resultado: "NAO_ATENDE", observacao: null }]);
    const x = resumirSituacao(linhas);
    assert.equal(x.atende + x.naoAtende + x.naoAvaliado + x.naoSeAplica, ITENS_NR17.length);
    assert.equal(x.aplicaveis, x.atende + x.naoAtende + x.naoAvaliado);
    assert.ok(x.naoAtende >= 1);
    assert.ok(x.naoSeAplica > 0, "carga, conforto e teleatendimento não se aplicam a esta situação");
});

test("ações: cada requisito não atendido vira uma ação com a norma citada (17.3.6)", () => {
    const linhas = verificarSituacao(sit({ manuseioCargas: true, alcanceHorizontalCm: 80 }), ctx, [
        { item: "17.6.6-a", resultado: "NAO_ATENDE", observacao: null },
        { item: "17.6.6-b", resultado: "ATENDE", observacao: null },
    ]);
    const acoes = acoesDaSituacao(linhas, "Expedição");
    const chaves = acoes.map((a) => a.chave);
    assert.ok(chaves.includes("17.6.6-a"));
    assert.ok(chaves.includes("17.5.2.1"));
    assert.ok(!chaves.includes("17.6.6-b"));
    const a = acoes.find((x) => x.chave === "17.6.6-a")!;
    assert.match(a.descricao, /item 17\.6\.6, alínea "a"/);
    assert.match(a.descricao, /^Expedição/);
    assert.equal(a.hierarquia, "ENGENHARIA");
    assert.equal(acoes.find((x) => x.chave === "17.5.2.1")!.hierarquia, "ENGENHARIA");
});

test("ações: pausa e treinamento são administrativos", () => {
    const linhas = verificarSituacao(tele({ teleMinutosDia: 480 }), ctx, []);
    const acoes = acoesDaSituacao(linhas, "Central");
    assert.equal(acoes.find((a) => a.chave === "A2-6.3")?.hierarquia, "ADMINISTRATIVA");
});

test("inventário: recusa situação sem probabilidade e severidade, em vez de inventar nível", () => {
    const dados = { ...sit(), nome: "Posto de digitação", descricao: null, probabilidade: null, severidade: null, diagnostico: null, medidasDescricao: null };
    const x = riscoParaInventario(dados, []);
    assert.ok("erro" in x);
});

test("inventário: leva o risco ergonômico, fora do Anexo IV, com as medições e os requisitos falhos", () => {
    const dados = {
        ...sit({ manuseioCargas: true, alcanceHorizontalCm: 75, exigeAtencaoConstante: true, ruidoDbA: 72 }),
        nome: "Paletização",
        descricao: "Empilhamento manual de caixas",
        probabilidade: 4,
        severidade: 3,
        diagnostico: "Alcance acima do limite",
        medidasDescricao: "Rodízio a cada 2 horas",
    };
    const x = riscoParaInventario(dados, verificarSituacao(dados, ctx, []));
    assert.ok(!("erro" in x));
    if ("erro" in x) return;
    assert.equal(x.tipo, "ERGONOMICO");
    assert.equal(x.foraDoAnexoIv, true);
    assert.equal(x.perigo, "Ergonomia — Paletização");
    assert.equal(x.probabilidade, 4);
    assert.match(x.avaliacaoQuantitativa ?? "", /75 cm/);
    assert.match(x.avaliacaoQuantitativa ?? "", /72 dB\(A\)/);
    assert.match(x.avaliacaoQuantitativa ?? "", /17\.5\.2\.1/);
    assert.equal(x.medidasExistentes, "Rodízio a cada 2 horas");
});

test("medições: só imprime o que foi medido", () => {
    assert.equal(medicoesDaSituacao(sit()), null);
    assert.match(medicoesDaSituacao(sit({ temperaturaC: 22, ambienteClimatizado: true })) ?? "", /22 °C.*18–25/);
    assert.doesNotMatch(medicoesDaSituacao(sit({ temperaturaC: 22 })) ?? "", /18–25/);
});

test("agrupamento: segue a ordem da norma e omite grupo vazio", () => {
    const g = agruparLinhas(verificarSituacao(sit(), ctx, []));
    assert.equal(g[0].grupo, "ORGANIZACAO");
    assert.ok(g.every((x) => x.linhas.length > 0));
});

// ── pendências ───────────────────────────────────────────────────────────

const resumoOk = { atende: 5, naoAtende: 0, naoAvaliado: 0, naoSeAplica: 3, aplicaveis: 5 };
const etapasCheias = Object.fromEntries(ETAPAS_AET.map((e) => [e.campo, "texto"])) as DocumentoParaConferir["etapas"];
const etapasVazias = Object.fromEntries(ETAPAS_AET.map((e) => [e.campo, null])) as DocumentoParaConferir["etapas"];

const aep = (p: Partial<DocumentoParaConferir> = {}): DocumentoParaConferir => ({
    tipo: "AEP",
    porte: "DEMAIS",
    grauRisco: 3,
    pgrId: "pgr1",
    elaboradoPor: "Fulana de Tal",
    abordagens: ["QUALITATIVA"],
    gatilhos: [],
    trabalhadoresOuvidos: true,
    ouvidosDescricao: "Entrevistas com 8 operadores",
    etapas: etapasVazias,
    restituicaoEm: null,
    situacoes: [{ nome: "Digitação", resumo: resumoOk, probabilidade: 2, severidade: 2, levadaAoInventario: true, diagnostico: null }],
    ...p,
});

test("pendências: AEP completa não tem nenhuma", () => {
    assert.deepEqual(pendenciasDoDocumento(aep()), []);
});

test("pendências: AEP não cobra as etapas da AET", () => {
    assert.ok(!pendenciasDoDocumento(aep()).some((p) => /Etapa da AET/.test(p.texto)));
});

test("pendências: sem situação, sem autor, sem abordagem e sem oitiva são obrigatórias", () => {
    const p = pendenciasDoDocumento(aep({ situacoes: [], elaboradoPor: " ", abordagens: [], trabalhadoresOuvidos: false }));
    const obrig = p.filter((x) => x.gravidade === "obrigatoria").map((x) => x.texto);
    assert.equal(obrig.length, 4);
    assert.ok(obrig.some((t) => /17\.3\.8/.test(t)));
    assert.ok(obrig.some((t) => /17\.3\.1\.1/.test(t)));
    assert.ok(obrig.some((t) => /17\.3\.1\)/.test(t)));
});

test("pendências: trabalhadores ouvidos sem descrição é só recomendação", () => {
    const p = pendenciasDoDocumento(aep({ ouvidosDescricao: null }));
    assert.equal(p.length, 1);
    assert.equal(p[0].gravidade, "recomendada");
});

test("pendências: requisito não avaliado é obrigatório; falta de PGR é recomendação", () => {
    const sem = pendenciasDoDocumento(
        aep({ pgrId: null, situacoes: [{ nome: "Caixa", resumo: { ...resumoOk, naoAvaliado: 4 }, probabilidade: 2, severidade: 2, levadaAoInventario: false, diagnostico: null }] }),
    );
    assert.ok(sem.some((p) => p.gravidade === "obrigatoria" && /Caixa: 4 requisito/.test(p.texto)));
    assert.ok(sem.some((p) => p.gravidade === "recomendada" && /17\.3\.5/.test(p.texto)));
});

test("pendências: situação com requisito falho e sem inventário/diagnóstico é recomendação", () => {
    const p = pendenciasDoDocumento(
        aep({ situacoes: [{ nome: "Doca", resumo: { ...resumoOk, naoAtende: 2 }, probabilidade: 3, severidade: 3, levadaAoInventario: false, diagnostico: null }] }),
    );
    assert.ok(p.some((x) => /Doca.*inventário/.test(x.texto)));
    assert.ok(p.some((x) => /Doca.*diagnóstico/.test(x.texto)));
    assert.ok(p.every((x) => x.gravidade === "recomendada"));
});

test("pendências: AET exige as seis etapas do 17.3.3", () => {
    const p = pendenciasDoDocumento(aep({ tipo: "AET", gatilhos: ["INADEQUACAO_DAS_ACOES"], etapas: etapasVazias }));
    assert.equal(p.filter((x) => /Etapa da AET/.test(x.texto)).length, 6);
    assert.ok(p.filter((x) => /Etapa da AET/.test(x.texto)).every((x) => x.gravidade === "obrigatoria"));
    const completa = pendenciasDoDocumento(aep({ tipo: "AET", gatilhos: ["INADEQUACAO_DAS_ACOES"], etapas: etapasCheias, restituicaoEm: new Date() }));
    assert.deepEqual(completa, []);
});

test("pendências: AET sem gatilho recomenda registrar o motivo; restituição pede data", () => {
    const p = pendenciasDoDocumento(aep({ tipo: "AET", etapas: etapasCheias }));
    assert.ok(p.some((x) => /gatilho/.test(x.texto) && x.gravidade === "recomendada"));
    assert.ok(p.some((x) => /restituição/i.test(x.texto)));
});

test("AET: as seis etapas seguem a ordem a–f da norma", () => {
    assert.deepEqual(
        ETAPAS_AET.map((e) => e.alinea),
        ["a", "b", "c", "d", "e", "f"],
    );
    assert.ok(ETAPAS_AET.every((e) => e.norma.startsWith("17.3.3")));
});

test("requisito numérico: 'não se aplica' declarado vale, e o resultado diz que a medição decidiria", () => {
    const s = sit({ manuseioCargas: true, alcanceHorizontalCm: 80 });
    const calculado = r("17.5.2.1", s);
    assert.equal(calculado.porMedicao, true);
    const declarado = r("17.5.2.1", s, ctx, { resultado: "NAO_SE_APLICA", observacao: "carga em plataforma elevatória" });
    assert.equal(declarado.resultado, "NAO_SE_APLICA");
    assert.equal(declarado.origem, "manual");
    assert.equal(declarado.porMedicao, true);
});

test("requisito numérico sem medição aplicável (ambiente não climatizado) é manual, não por medição", () => {
    const x = r("17.8.4.2", sit({ exigeAtencaoConstante: true }), ctx, { resultado: "ATENDE" });
    assert.equal(x.resultado, "ATENDE");
    assert.notEqual(x.porMedicao, true);
});
