import { test } from "node:test";
import assert from "node:assert/strict";
import type { TipoExameSst } from "@prisma/client";
import {
    compararPeriodos,
    CONTEUDO_ASO,
    contarParaRelatorio,
    dispensaDoDemissional,
    exigeExameDeRetorno,
    faltasDoAso,
    prazoDoDemissional,
    proximoExame,
    situacaoDoVencimento,
    type ExameContado,
} from "@/modules/sst/exames/dominio";

/** Prazos conferidos no texto oficial da NR-07 (2022), itens 7.5.8 a 7.5.19. */

const dia = (iso: string) => new Date(`${iso}T12:00:00-03:00`);
const ex = (p: Partial<ExameContado>): ExameContado => ({
    especie: "COMPLEMENTAR",
    natureza: "PERIODICO",
    exame: "Audiometria tonal",
    aptidao: null,
    interpretacao: null,
    agravoRelacionado: null,
    catEmitida: false,
    numeroCat: null,
    lotacao: "Produção",
    ...p,
});

// ─── Prazos ─────────────────────────────────────────────────────────────────

test("NR-07 7.5.11: o clínico demissional sai em até 10 dias do término", () => {
    assert.equal(prazoDoDemissional(dia("2026-12-06")).toISOString().slice(0, 10), "2026-12-16");
});

test("NR-07 7.5.9: a ausência que obriga exame de retorno é de 30 dias ou mais", () => {
    assert.equal(exigeExameDeRetorno(29), false);
    assert.equal(exigeExameDeRetorno(30), true, "igual a 30 já obriga");
    assert.equal(exigeExameDeRetorno(45), true);
});

test("NR-07 7.5.11: a dispensa do demissional é de 135 dias no grau 1-2 e de 90 no grau 3-4", () => {
    const termino = dia("2026-12-06");

    const grau2 = dispensaDoDemissional(2, dia("2026-08-01"), termino); // 127 dias
    assert.equal(grau2.dispensavel, true);
    assert.equal(grau2.limiteDias, 135);
    assert.equal(grau2.diasDesdeUltimo, 127);

    const grau3 = dispensaDoDemissional(3, dia("2026-08-01"), termino); // 127 dias
    assert.equal(grau3.dispensavel, false, "no grau 3 o limite cai para 90 dias");
    assert.equal(grau3.limiteDias, 90);

    // na fronteira: 135 dias exatos NÃO dispensa ("há menos de 135")
    assert.equal(dispensaDoDemissional(1, dia("2026-07-24"), termino).diasDesdeUltimo, 135);
    assert.equal(dispensaDoDemissional(1, dia("2026-07-24"), termino).dispensavel, false);
    assert.equal(dispensaDoDemissional(1, dia("2026-07-25"), termino).dispensavel, true, "134 dias dispensa");
});

test("dispensa do demissional: sem grau de risco ou sem clínico anterior, não se dispensa", () => {
    const termino = dia("2026-12-06");
    assert.equal(dispensaDoDemissional(null, dia("2026-12-01"), termino).dispensavel, false);
    assert.equal(dispensaDoDemissional(2, null, termino).dispensavel, false);
    // data incoerente não vira dispensa
    const futuro = dispensaDoDemissional(2, dia("2027-01-10"), termino);
    assert.equal(futuro.dispensavel, false);
    assert.match(futuro.motivo, /posterior/);
});

test("agenda: o próximo exame nasce da periodicidade do quadro, e a situação avisa antes", () => {
    assert.equal(proximoExame(dia("2026-01-15"), 12)?.getFullYear(), 2027);
    assert.equal(proximoExame(dia("2026-01-15"), 6)?.getMonth(), 6, "julho");
    assert.equal(proximoExame(null, 12), null);
    assert.equal(proximoExame(dia("2026-01-15"), null), null, "exame por evento não tem vencimento");

    const hoje = dia("2026-12-06");
    assert.equal(situacaoDoVencimento(dia("2026-11-01"), hoje), "vencido");
    assert.equal(situacaoDoVencimento(dia("2026-12-20"), hoje), "vence_logo");
    assert.equal(situacaoDoVencimento(dia("2027-06-01"), hoje), "em_dia");
    assert.equal(situacaoDoVencimento(null, hoje), "sem_data");
});

// ─── ASO ────────────────────────────────────────────────────────────────────

test("NR-07 7.5.19.1: o ASO tem sete alíneas, de 'a' a 'g'", () => {
    assert.deepEqual(CONTEUDO_ASO.map((c) => c.alinea), ["a", "b", "c", "d", "e", "f", "g"]);
    assert.ok(CONTEUDO_ASO.some((c) => /CPF/.test(c.texto)), "alínea 'b' pede o CPF");
    assert.ok(CONTEUDO_ASO.some((c) => /apto ou inapto/i.test(c.texto)), "alínea 'e'");
});

test("ASO: o documento aponta qual alínea não tem como ser impressa", () => {
    const completo = { organizacao: true, empregado: true, riscos: true, exames: true, aptidao: true, medicoPcmso: true, medicoExaminador: true };
    assert.deepEqual(faltasDoAso(completo), []);
    const semMedico = faltasDoAso({ ...completo, medicoExaminador: false, aptidao: false });
    assert.deepEqual(semMedico.map((f) => f.alinea), ["e", "g"]);
});

// ─── Contagens do 7.6.2 ─────────────────────────────────────────────────────

test("NR-07 7.6.2 'a' e 'b': clínicos e complementares são contados em separado", () => {
    const c = contarParaRelatorio([
        ex({ especie: "CLINICO", natureza: "ADMISSIONAL", exame: "Avaliação clínica", aptidao: "APTO" }),
        ex({ especie: "CLINICO", natureza: "PERIODICO", exame: "Avaliação clínica", aptidao: "APTO" }),
        ex({ especie: "CLINICO", natureza: "PERIODICO", exame: "Avaliação clínica", aptidao: "INAPTO" }),
        ex({ exame: "Audiometria tonal", interpretacao: "NORMAL" }),
        ex({ exame: "Audiometria tonal", interpretacao: "ALTERADO" }),
        ex({ exame: "Espirometria", interpretacao: "NORMAL" }),
    ]);
    assert.equal(c.clinicos.total, 3);
    assert.deepEqual(c.clinicos.porNatureza, [
        { natureza: "PERIODICO" as TipoExameSst, quantidade: 2 },
        { natureza: "ADMISSIONAL" as TipoExameSst, quantidade: 1 },
    ]);
    assert.equal(c.complementares.total, 3);
    assert.deepEqual(c.complementares.porTipo, [
        { exame: "Audiometria tonal", quantidade: 2 },
        { exame: "Espirometria", quantidade: 1 },
    ]);
    assert.equal(c.inaptos, 1);
});

test("NR-07 7.6.2 'c': só o complementar alterado entra na estatística de anormais, e vai por lotação", () => {
    const c = contarParaRelatorio([
        ex({ exame: "Audiometria tonal", interpretacao: "ALTERADO", lotacao: "Produção" }),
        ex({ exame: "Audiometria tonal", interpretacao: "ALTERADO", lotacao: "Produção" }),
        ex({ exame: "Espirometria", interpretacao: "ALTERADO", lotacao: "Manutenção" }),
        ex({ exame: "Espirometria", interpretacao: "INCONCLUSIVO", lotacao: "Manutenção" }),
        ex({ especie: "CLINICO", exame: "Avaliação clínica", aptidao: "INAPTO", lotacao: "Produção" }),
    ]);
    assert.equal(c.anormais.total, 3, "inconclusivo não é alterado, e clínico não é complementar");
    assert.deepEqual(c.anormais.porTipo, [
        { exame: "Audiometria tonal", quantidade: 2 },
        { exame: "Espirometria", quantidade: 1 },
    ]);
    assert.deepEqual(c.anormais.porLotacao, [
        { lotacao: "Produção", quantidade: 2 },
        { lotacao: "Manutenção", quantidade: 1 },
    ]);
});

test("NR-07 7.6.2 'd' e 'e': agravos e CAT saem do registro, não do olho do médico", () => {
    const c = contarParaRelatorio([
        ex({ agravoRelacionado: "PAIR", lotacao: "Produção", catEmitida: true, numeroCat: "2026.0001" }),
        ex({ agravoRelacionado: "PAIR", lotacao: "Produção" }),
        ex({ agravoRelacionado: "LER/DORT", lotacao: "Expedição", catEmitida: true, numeroCat: "2026.0002" }),
        ex({}),
    ]);
    assert.equal(c.agravos.total, 3);
    assert.deepEqual(c.agravos.porAgravo, [
        { agravo: "PAIR", quantidade: 2 },
        { agravo: "LER/DORT", quantidade: 1 },
    ]);
    assert.equal(c.cats.total, 2);
    assert.deepEqual(c.cats.numeros, ["2026.0001", "2026.0002"]);
});

test("NR-07 7.6.2 'f': a comparação com o período anterior é calculada, não escrita à mão", () => {
    const antes = contarParaRelatorio([
        ex({ especie: "CLINICO", exame: "Avaliação clínica", aptidao: "APTO" }),
        ex({ especie: "CLINICO", exame: "Avaliação clínica", aptidao: "APTO" }),
        ex({ exame: "Audiometria tonal", interpretacao: "ALTERADO" }),
    ]);
    const agora = contarParaRelatorio([
        ex({ especie: "CLINICO", exame: "Avaliação clínica", aptidao: "APTO" }),
        ex({ especie: "CLINICO", exame: "Avaliação clínica", aptidao: "APTO" }),
        ex({ especie: "CLINICO", exame: "Avaliação clínica", aptidao: "APTO" }),
        ex({ exame: "Audiometria tonal", interpretacao: "NORMAL" }),
    ]);
    const linhas = compararPeriodos(agora, antes);
    const clin = linhas.find((l) => l.rotulo === "Exames clínicos");
    assert.deepEqual([clin?.agora, clin?.antes, clin?.variacao, clin?.percentual], [3, 2, 1, 50]);
    const alt = linhas.find((l) => l.rotulo === "Resultados alterados");
    assert.deepEqual([alt?.agora, alt?.antes, alt?.variacao, alt?.percentual], [0, 1, -1, -100]);

    // primeiro relatório: não há com o que comparar, e isso não vira zero
    const primeiro = compararPeriodos(agora, null);
    assert.equal(primeiro[0].antes, null);
    assert.equal(primeiro[0].variacao, null);
    assert.equal(primeiro[0].percentual, null);
});

test("contagem vazia não quebra e não inventa número", () => {
    const c = contarParaRelatorio([]);
    assert.equal(c.clinicos.total, 0);
    assert.deepEqual(c.complementares.porTipo, []);
    assert.deepEqual(c.cats.numeros, []);
});
