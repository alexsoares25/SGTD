import assert from "node:assert/strict";
import test from "node:test";

import {
    CATEGORIAS,
    conformidadeDoTrabalhador,
    diaBR,
    estadoDoCa,
    normalizarCa,
    pendenciasDaEntrega,
    proximaTroca,
    situacaoDaTroca,
    situacaoDoCa,
    validarEntrega,
    type EntregaDoTrabalhador,
    type EntregaParaValidar,
} from "@/modules/sst/epi/dominio";

const dia = (s: string) => new Date(`${s}T12:00:00-03:00`);
const HOJE = dia("2026-12-07");

// ── CA ───────────────────────────────────────────────────────────────────

test("CA: formas de escrever o mesmo número viram um só", () => {
    for (const v of ["12345", " 12345 ", "CA 12345", "ca12345", "C.A. 12.345", "CA-12345", "012345"]) assert.equal(normalizarCa(v), "12345", v);
});

test("CA: o que não é número de CA é recusado", () => {
    for (const v of ["", "  ", "abc", "12 ab", "123456789", "CA", null, undefined]) assert.equal(normalizarCa(v as string), null, String(v));
});

test("situação do CA: vale até o fim do dia da validade", () => {
    assert.equal(situacaoDoCa(null, HOJE), "NAO_INFORMADO");
    assert.equal(situacaoDoCa(dia("2026-12-06"), HOJE), "VENCIDO");
    // no último dia ainda vale, mesmo à noite
    assert.equal(situacaoDoCa(dia("2026-12-07"), new Date("2026-12-07T23:30:00-03:00")), "VENCE_EM_BREVE");
    assert.equal(situacaoDoCa(dia("2027-02-05"), HOJE), "VENCE_EM_BREVE"); // 60 dias
    assert.equal(situacaoDoCa(dia("2027-02-06"), HOJE), "VALIDO"); // 61 dias
});

test("o dia é o de Brasília, não o do UTC", () => {
    // 22h em Brasília já é o dia seguinte em UTC
    assert.equal(diaBR(new Date("2026-12-07T22:00:00-03:00")), "2026-12-07");
});

// ── troca ────────────────────────────────────────────────────────────────

test("troca: sem periodicidade cadastrada a norma não manda inventar prazo", () => {
    assert.equal(proximaTroca(dia("2026-01-01"), null), null);
    assert.equal(proximaTroca(dia("2026-01-01"), 0), null);
    assert.equal(situacaoDaTroca(dia("2020-01-01"), null, HOJE), "SEM_PERIODICIDADE");
});

test("troca: em dia, perto de vencer e vencida", () => {
    assert.equal(situacaoDaTroca(dia("2026-12-01"), 180, HOJE), "EM_DIA");
    assert.equal(diaBR(proximaTroca(dia("2026-12-01"), 30)!), "2026-12-31");
    assert.equal(situacaoDaTroca(dia("2026-11-20"), 30, HOJE), "VENCE_LOGO"); // vence 20/12, em 13 dias
    assert.equal(situacaoDaTroca(dia("2026-10-01"), 30, HOJE), "VENCIDA");
});

test("troca: o próprio dia do vencimento ainda não está vencido", () => {
    assert.equal(situacaoDaTroca(dia("2026-11-07"), 30, HOJE), "VENCE_LOGO");
    assert.equal(situacaoDaTroca(dia("2026-11-06"), 30, HOJE), "VENCIDA");
});

// ── validação de entrega ─────────────────────────────────────────────────

const base = (o: Partial<EntregaParaValidar> = {}): EntregaParaValidar => ({
    dataEntrega: dia("2026-12-01"),
    quantidade: 1,
    validadeProduto: dia("2028-01-01"),
    devolvidoEm: null,
    confirmadoEm: dia("2026-12-01"),
    formaConfirmacao: "ASSINATURA_NA_FICHA",
    dataAdmissao: dia("2024-02-01"),
    caValidade: dia("2030-01-01"),
    ...o,
});

test("entrega regular não tem erro nem aviso", () => {
    assert.deepEqual(validarEntrega(base(), HOJE), { erros: [], avisos: [] });
});

test("entrega: data no futuro e anterior à admissão são recusadas", () => {
    assert.equal(validarEntrega(base({ dataEntrega: dia("2026-12-08") }), HOJE).erros.length > 0, true);
    assert.match(validarEntrega(base({ dataEntrega: dia("2024-01-31") }), HOJE).erros.join(" "), /anterior à admissão/);
});

test("entrega: quantidade tem de ser inteiro positivo", () => {
    for (const q of [0, -1, 1.5, 10_001]) assert.equal(validarEntrega(base({ quantidade: q }), HOJE).erros.length > 0, true, String(q));
});

test("entrega: produto vencido é barrado pelo 6.9.2.1.1", () => {
    const r = validarEntrega(base({ validadeProduto: dia("2026-11-30") }), HOJE);
    assert.match(r.erros.join(" "), /6\.9\.2\.1\.1/);
});

test("entrega: CA vencido NÃO barra; avisa e cita a leitura da norma", () => {
    const r = validarEntrega(base({ caValidade: dia("2026-06-01") }), HOJE);
    assert.deepEqual(r.erros, []);
    assert.match(r.avisos.join(" "), /6\.9\.2\.1/);
});

test("entrega: CA vencido sem validade do produto pede a validade", () => {
    const r = validarEntrega(base({ caValidade: dia("2026-06-01"), validadeProduto: null }), HOJE);
    assert.deepEqual(r.erros, []);
    assert.match(r.avisos.join(" "), /não há validade do produto/);
});

test("entrega: o CA que venceu depois da entrega não gera aviso", () => {
    assert.deepEqual(validarEntrega(base({ dataEntrega: dia("2026-05-01"), caValidade: dia("2026-06-01") }), HOJE).avisos, []);
});

test("entrega: confirmação precisa de data e de forma, juntas", () => {
    assert.match(validarEntrega(base({ formaConfirmacao: null }), HOJE).erros.join(" "), /como o recebimento foi confirmado/);
    assert.match(validarEntrega(base({ confirmadoEm: null }), HOJE).erros.join(" "), /data da confirmação/);
    assert.equal(validarEntrega(base({ confirmadoEm: null, formaConfirmacao: null }), HOJE).erros.length, 0);
});

test("entrega: devolução e confirmação não podem ser anteriores à entrega", () => {
    assert.match(validarEntrega(base({ devolvidoEm: dia("2026-11-30") }), HOJE).erros.join(" "), /devolução/);
    assert.match(validarEntrega(base({ confirmadoEm: dia("2026-11-30") }), HOJE).erros.join(" "), /confirmação/);
});

// ── pendências de entrega gravada ────────────────────────────────────────

const gravada = (o = {}) => ({
    informacoesRepassadas: true,
    treinamentoRealizado: true,
    confirmadoEm: dia("2026-12-01") as Date | null,
    devolvidoEm: null,
    validadeProduto: dia("2028-01-01") as Date | null,
    dataEntrega: dia("2026-12-01"),
    caValidadeNaEntrega: dia("2030-01-01") as Date | null,
    ...o,
});

test("pendências: ficha completa não tem nenhuma", () => {
    assert.deepEqual(pendenciasDaEntrega(gravada(), { descartavel: false, exigeTreinamento: true }), []);
});

test("pendências: cada falta cita o item da norma", () => {
    const p = pendenciasDaEntrega(gravada({ informacoesRepassadas: false, treinamentoRealizado: false, confirmadoEm: null }), { descartavel: false, exigeTreinamento: true });
    assert.equal(p.length, 3);
    assert.match(p.join(" "), /6\.7\.2\)/);
    assert.match(p.join(" "), /6\.7\.2\.1/);
    assert.match(p.join(" "), /6\.5\.1 “d”/);
});

test("pendências: descartável não exige confirmação (6.5.1.2); treinamento só se o EPI exige", () => {
    const p = pendenciasDaEntrega(gravada({ confirmadoEm: null, treinamentoRealizado: false }), { descartavel: true, exigeTreinamento: false });
    assert.deepEqual(p, []);
});

test("pendências: CA vencido na entrega sem validade do produto", () => {
    const p = pendenciasDaEntrega(gravada({ caValidadeNaEntrega: dia("2026-06-01"), validadeProduto: null }), { descartavel: false, exigeTreinamento: false });
    assert.match(p.join(" "), /6\.9\.2\.1\.1/);
});

// ── estado do EPI exigido pelo inventário ────────────────────────────────

const ent = (o: Partial<EntregaDoTrabalhador> = {}): EntregaDoTrabalhador => ({
    id: "e1",
    epiId: "x",
    caNaEntrega: "12345",
    dataEntrega: dia("2026-11-01"),
    devolvidoEm: null,
    validadeProduto: null,
    periodicidadeTrocaDias: 180,
    ...o,
});

test("estado: sem entrega do CA exigido", () => {
    assert.equal(estadoDoCa("12345", [], HOJE).estado, "SEM_ENTREGA");
    assert.equal(estadoDoCa("12345", [ent({ caNaEntrega: "99999" })], HOJE).estado, "SEM_ENTREGA");
});

test("estado: o CA do inventário casa com o da entrega mesmo escrito diferente", () => {
    assert.equal(estadoDoCa("CA 12.345", [ent()], HOJE).estado, "OK");
});

test("estado: entrega devolvida não conta", () => {
    assert.equal(estadoDoCa("12345", [ent({ devolvidoEm: dia("2026-11-20") })], HOJE).estado, "SEM_ENTREGA");
});

test("estado: vale a entrega mais recente do CA", () => {
    const velha = ent({ id: "velha", dataEntrega: dia("2025-01-01") });
    const nova = ent({ id: "nova", dataEntrega: dia("2026-11-01") });
    const r = estadoDoCa("12345", [velha, nova], HOJE);
    assert.equal(r.estado, "OK");
    assert.equal(r.entregaId, "nova");
});

test("estado: troca vencida e produto vencido; o produto pesa mais", () => {
    assert.equal(estadoDoCa("12345", [ent({ dataEntrega: dia("2026-01-01") })], HOJE).estado, "TROCA_VENCIDA");
    assert.equal(estadoDoCa("12345", [ent({ validadeProduto: dia("2026-12-01") })], HOJE).estado, "PRODUTO_VENCIDO");
    assert.equal(estadoDoCa("12345", [ent({ dataEntrega: dia("2026-01-01"), validadeProduto: dia("2026-12-01") })], HOJE).estado, "PRODUTO_VENCIDO");
});

test("estado: sem periodicidade cadastrada, a entrega não vence por tempo", () => {
    assert.equal(estadoDoCa("12345", [ent({ dataEntrega: dia("2020-01-01"), periodicidadeTrocaDias: null })], HOJE).estado, "OK");
});

test("conformidade: o mesmo CA em dois riscos aparece uma vez", () => {
    const l = conformidadeDoTrabalhador(
        [{ ca: "12345", descricao: "Protetor auricular" }, { ca: "CA 12345", descricao: "repetido" }, { ca: "777", descricao: "Luva" }],
        [ent()],
        HOJE,
    );
    assert.deepEqual(l.map((x) => [x.ca, x.estado]), [["12345", "OK"], ["777", "SEM_ENTREGA"]]);
});

test("categorias do Anexo I: de A a I, nove", () => {
    assert.equal(CATEGORIAS.length, 9);
});
