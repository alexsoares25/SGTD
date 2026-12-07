import { test } from "node:test";
import assert from "node:assert/strict";
import {
    acaoAtrasada,
    classeDaCelula,
    contagemPorClasse,
    EXEMPLOS_PERIGO,
    exigeAcao,
    formatarCodigo,
    HIERARQUIA,
    nivelDeRisco,
    proximoStatusAcao,
    riscosPorCelula,
    situacaoVigencia,
    TIPOS_RISCO,
    vigenciaPadrao,
} from "@/modules/sst/dominio";

const dia = (iso: string) => new Date(`${iso}T12:00:00-03:00`);

test("sst: nível é probabilidade × severidade, limitado à matriz 5×5", () => {
    assert.equal(nivelDeRisco(3, 4), 12);
    assert.equal(nivelDeRisco(5, 5), 25);
    assert.equal(nivelDeRisco(0, 9), 5, "valores fora de 1–5 são trazidos para a borda");
});

test("sst: classe pela matriz AIHA/Fundacentro, não pela faixa do produto (bug: 8 de 25 células abaixo)", () => {
    // matriz do PGR Transportes Borges REV-05 (CESST): linha = probabilidade, coluna = severidade
    const esperado: Record<number, string[]> = {
        5: ["TOLERAVEL", "MODERADO", "SUBSTANCIAL", "INTOLERAVEL", "INTOLERAVEL"],
        4: ["TOLERAVEL", "TOLERAVEL", "MODERADO", "SUBSTANCIAL", "INTOLERAVEL"],
        3: ["TRIVIAL", "TOLERAVEL", "MODERADO", "SUBSTANCIAL", "INTOLERAVEL"],
        2: ["TRIVIAL", "TOLERAVEL", "MODERADO", "MODERADO", "SUBSTANCIAL"],
        1: ["TRIVIAL", "TRIVIAL", "TOLERAVEL", "MODERADO", "MODERADO"],
    };
    for (const p of [1, 2, 3, 4, 5]) for (const s of [1, 2, 3, 4, 5]) assert.equal(classeDaCelula(p, s), esperado[p][s - 1], `P${p} × S${s}`);
    // o exemplo do próprio documento: mesmo produto 6, classes diferentes
    assert.equal(classeDaCelula(2, 3), "MODERADO");
    assert.equal(classeDaCelula(3, 2), "TOLERAVEL");
});

test("sst: moderado para cima exige ação no plano", () => {
    assert.equal(exigeAcao({ probabilidade: 3, severidade: 2 }), false, "tolerável");
    assert.equal(exigeAcao({ probabilidade: 2, severidade: 3 }), true, "moderado");
    assert.equal(exigeAcao({ probabilidade: 1, severidade: 5 }), true, "raro mas extremo é moderado");
});

test("sst: psicossocial está entre os tipos de risco (atualização da NR-01)", () => {
    assert.ok(TIPOS_RISCO.includes("PSICOSSOCIAL"));
    for (const t of TIPOS_RISCO) assert.ok(EXEMPLOS_PERIGO[t].length > 0, `${t} sem exemplos`);
});

test("sst: hierarquia de controle começa na eliminação e termina no EPI", () => {
    assert.equal(HIERARQUIA[0], "ELIMINACAO");
    assert.equal(HIERARQUIA.at(-1), "EPI");
});

test("sst: código PGR-ano-número e vigência de 2 anos", () => {
    assert.equal(formatarCodigo(2026, 7), "PGR-2026-0007");
    assert.equal(vigenciaPadrao(dia("2026-11-03")).toISOString().slice(0, 10), "2028-11-03");
});

test("sst: vigência vencida ou vencendo em até 60 dias", () => {
    const hoje = dia("2026-11-03");
    assert.equal(situacaoVigencia(dia("2026-10-01"), hoje), "vencido");
    assert.equal(situacaoVigencia(dia("2026-12-20"), hoje), "vence_logo");
    assert.equal(situacaoVigencia(dia("2027-06-01"), hoje), null);
    assert.equal(situacaoVigencia(null, hoje), null);
});

test("sst: ação atrasada só se pendente ou em andamento com prazo vencido", () => {
    const hoje = dia("2026-11-03");
    assert.equal(acaoAtrasada({ status: "PENDENTE", prazo: dia("2026-10-01") }, hoje), true);
    assert.equal(acaoAtrasada({ status: "CONCLUIDA", prazo: dia("2026-10-01") }, hoje), false);
    assert.equal(acaoAtrasada({ status: "PENDENTE", prazo: null }, hoje), false);
    assert.equal(proximoStatusAcao("PENDENTE"), "EM_ANDAMENTO");
    assert.equal(proximoStatusAcao("CONCLUIDA"), "PENDENTE");
});

test("sst: contagem por classe e por célula da matriz", () => {
    const riscos = [
        { probabilidade: 5, severidade: 5 },
        { probabilidade: 4, severidade: 4 },
        { probabilidade: 1, severidade: 2 },
        { probabilidade: 1, severidade: 2 },
    ];
    const c = contagemPorClasse(riscos);
    assert.deepEqual(c, { TRIVIAL: 2, TOLERAVEL: 0, MODERADO: 0, SUBSTANCIAL: 1, INTOLERAVEL: 1 }, "1×2 trivial, 4×4 substancial, 5×5 intolerável");
    assert.equal(riscosPorCelula(riscos).get("1-2"), 2);
});
