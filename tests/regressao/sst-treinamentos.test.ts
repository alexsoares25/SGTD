import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
    conformidadeDeTreinamentos,
    dataBaseDaValidade,
    pendenciasDoCertificado,
    situacaoDoTreinamento,
    somarMeses,
    validarTreinamento,
    validoAte,
    type TreinamentoParaValidar,
} from "../../src/modules/sst/treinamentos/dominio";
import { diaBR } from "../../src/modules/sst/epi/dominio";

const d = (s: string) => new Date(`${s}T12:00:00-03:00`);
const HOJE = d("2026-12-07");

describe("somarMeses", () => {
    it("soma meses inteiros", () => assert.equal(diaBR(somarMeses(d("2026-03-15"), 24)), "2028-03-15"));
    it("não estoura o fim do mês: 31/01 + 1 mês = 28/02", () => assert.equal(diaBR(somarMeses(d("2026-01-31"), 1)), "2026-02-28"));
    it("ano bissexto: 31/01/2028 + 1 mês = 29/02/2028", () => assert.equal(diaBR(somarMeses(d("2028-01-31"), 1)), "2028-02-29"));
    it("vira o ano", () => assert.equal(diaBR(somarMeses(d("2026-11-30"), 3)), "2027-02-28"));
    it("12 meses", () => assert.equal(diaBR(somarMeses(d("2026-12-31"), 12)), "2027-12-31"));
});

describe("validade e aproveitamento (1.7.6.1.1 e 1.7.8.1)", () => {
    it("sem aproveitamento, conta da realização", () => assert.equal(diaBR(dataBaseDaValidade(d("2026-06-01"))), "2026-06-01"));
    it("com aproveitamento, conta da data mais antiga", () => assert.equal(diaBR(dataBaseDaValidade(d("2026-06-01"), d("2025-09-10"))), "2025-09-10"));
    it("aproveitamento posterior não adia a validade", () => assert.equal(diaBR(dataBaseDaValidade(d("2026-06-01"), d("2026-07-01"))), "2026-06-01"));
    it("validade = base + periodicidade", () => assert.equal(diaBR(validoAte(d("2026-06-01"), d("2025-09-10"), 24)!), "2027-09-10"));
    it("sem periodicidade não vence", () => {
        assert.equal(validoAte(d("2026-06-01"), null, null), null);
        assert.equal(validoAte(d("2026-06-01"), null, 0), null);
    });
});

describe("situação", () => {
    it("sem vencimento", () => assert.equal(situacaoDoTreinamento(null, HOJE), "SEM_PERIODICIDADE"));
    it("o próprio dia do vencimento ainda vale", () => assert.equal(situacaoDoTreinamento(d("2026-12-07"), HOJE), "VENCE_LOGO"));
    it("venceu ontem", () => assert.equal(situacaoDoTreinamento(d("2026-12-06"), HOJE), "VENCIDO"));
    it("em 30 dias é aviso; em 31 está em dia", () => {
        assert.equal(situacaoDoTreinamento(d("2027-01-06"), HOJE), "VENCE_LOGO");
        assert.equal(situacaoDoTreinamento(d("2027-01-07"), HOJE), "EM_DIA");
    });
});

const base: TreinamentoParaValidar = {
    titulo: "NR-35 — Trabalho em altura",
    tipo: "PERIODICO",
    motivoEventual: null,
    modalidade: "PRESENCIAL",
    dataRealizacao: d("2026-12-01"),
    cargaHoraria: 8,
    periodicidadeMeses: 24,
    aproveitamentoConteudo: null,
    aproveitamentoData: null,
    dataAdmissao: d("2020-01-10"),
};

describe("validarTreinamento", () => {
    it("registro correto não tem erro nem aviso", () => assert.deepEqual(validarTreinamento(base, HOJE), { erros: [], avisos: [] }));
    it("data futura é erro", () => assert.equal(validarTreinamento({ ...base, dataRealizacao: d("2026-12-08") }, HOJE).erros.length, 1));
    it("hoje não é futuro", () => assert.deepEqual(validarTreinamento({ ...base, dataRealizacao: HOJE }, HOJE).erros, []));
    it("título curto é erro", () => assert.equal(validarTreinamento({ ...base, titulo: "x" }, HOJE).erros.length, 1));
    it("carga horária inválida", () => {
        assert.equal(validarTreinamento({ ...base, cargaHoraria: 0 }, HOJE).erros.length, 1);
        assert.equal(validarTreinamento({ ...base, cargaHoraria: 7.5 }, HOJE).erros.length, 1);
        assert.deepEqual(validarTreinamento({ ...base, cargaHoraria: null }, HOJE).erros, []);
    });
    it("periodicidade fora de 1–120", () => {
        assert.equal(validarTreinamento({ ...base, periodicidadeMeses: 0 }, HOJE).erros.length, 1);
        assert.equal(validarTreinamento({ ...base, periodicidadeMeses: 121 }, HOJE).erros.length, 1);
    });
    it("eventual exige motivo (1.7.1.2.3)", () => {
        assert.equal(validarTreinamento({ ...base, tipo: "EVENTUAL" }, HOJE).erros.length, 1);
        assert.deepEqual(validarTreinamento({ ...base, tipo: "EVENTUAL", motivoEventual: "RETORNO_DE_AFASTAMENTO" }, HOJE).erros, []);
    });
    it("aproveitamento pede conteúdo e data juntos (1.7.6.1)", () => {
        assert.equal(validarTreinamento({ ...base, aproveitamentoData: d("2025-01-01") }, HOJE).erros.length, 1);
        assert.equal(validarTreinamento({ ...base, aproveitamentoConteudo: "NR-35 básico" }, HOJE).erros.length, 1);
        assert.deepEqual(validarTreinamento({ ...base, aproveitamentoConteudo: "NR-35 básico", aproveitamentoData: d("2025-01-01") }, HOJE).erros, []);
    });
    it("aproveitamento posterior ao novo treinamento é erro", () => {
        const r = validarTreinamento({ ...base, aproveitamentoConteudo: "x", aproveitamentoData: d("2026-12-05") }, HOJE);
        assert.equal(r.erros.length, 1);
    });
    it("inicial depois da admissão é só aviso", () => {
        const r = validarTreinamento({ ...base, tipo: "INICIAL", dataAdmissao: d("2026-11-01") }, HOJE);
        assert.deepEqual(r.erros, []);
        assert.equal(r.avisos.length, 1);
    });
    it("inicial no dia da admissão ou antes não avisa", () => {
        assert.deepEqual(validarTreinamento({ ...base, tipo: "INICIAL", dataAdmissao: d("2026-12-01") }, HOJE).avisos, []);
    });
    it("EAD e semipresencial avisam do Anexo II", () => {
        assert.equal(validarTreinamento({ ...base, modalidade: "A_DISTANCIA" }, HOJE).avisos.length, 1);
        assert.equal(validarTreinamento({ ...base, modalidade: "SEMIPRESENCIAL" }, HOJE).avisos.length, 1);
    });
});

describe("certificado (1.7.1.1 e 1.7.3)", () => {
    const completo = {
        conteudoProgramatico: "Normas, análise de risco, EPI",
        cargaHoraria: 8,
        local: "Sala de treinamento",
        instrutorNome: "Carlos Dias",
        instrutorQualificacao: "Técnico de segurança, MTE 1234",
        responsavelTecnicoNome: "Eng. Marta Lopes",
        assinadoPeloTrabalhador: true,
        assinadoPeloResponsavel: true,
        entregueAoTrabalhador: true,
        copiaArquivada: true,
    };
    it("completo não tem pendência", () => assert.deepEqual(pendenciasDoCertificado(completo), []));
    it("vazio lista as dez", () =>
        assert.equal(
            pendenciasDoCertificado({
                conteudoProgramatico: null,
                cargaHoraria: null,
                local: "  ",
                instrutorNome: null,
                instrutorQualificacao: null,
                responsavelTecnicoNome: null,
                assinadoPeloTrabalhador: false,
                assinadoPeloResponsavel: false,
                entregueAoTrabalhador: false,
                copiaArquivada: false,
            }).length,
            10,
        ));
    it("aponta só o que falta", () => {
        const p = pendenciasDoCertificado({ ...completo, copiaArquivada: false });
        assert.equal(p.length, 1);
        assert.match(p[0], /1\.7\.3/);
    });
});

describe("conformidade com o programa do PGR", () => {
    const exigidos = [
        { id: "t35", titulo: "NR-35", norma: "NR-35" },
        { id: "t10", titulo: "NR-10", norma: "NR-10" },
    ];
    it("sem registro", () => assert.equal(conformidadeDeTreinamentos(exigidos, [], HOJE)[0].estado, "SEM_REGISTRO"));
    it("vale o registro mais recente do item", () => {
        const l = conformidadeDeTreinamentos(
            exigidos,
            [
                { id: "velho", treinamentoId: "t35", dataRealizacao: d("2022-01-10"), aproveitamentoData: null, periodicidadeMeses: 24 },
                { id: "novo", treinamentoId: "t35", dataRealizacao: d("2026-06-10"), aproveitamentoData: null, periodicidadeMeses: 24 },
            ],
            HOJE,
        );
        assert.equal(l[0].estado, "EM_DIA");
        assert.equal(l[0].registroId, "novo");
        assert.equal(l[1].estado, "SEM_REGISTRO");
    });
    it("vencido", () => {
        const l = conformidadeDeTreinamentos(exigidos, [{ id: "a", treinamentoId: "t35", dataRealizacao: d("2024-01-10"), aproveitamentoData: null, periodicidadeMeses: 24 }], HOJE);
        assert.equal(l[0].estado, "VENCIDO");
    });
    it("aproveitamento antecipa o vencimento", () => {
        const l = conformidadeDeTreinamentos(exigidos, [{ id: "a", treinamentoId: "t35", dataRealizacao: d("2026-06-10"), aproveitamentoData: d("2024-06-10"), periodicidadeMeses: 24 }], HOJE);
        assert.equal(l[0].estado, "VENCIDO");
    });
    it("sem periodicidade nunca vence", () => {
        const l = conformidadeDeTreinamentos(exigidos, [{ id: "a", treinamentoId: "t10", dataRealizacao: d("2015-01-10"), aproveitamentoData: null, periodicidadeMeses: null }], HOJE);
        assert.equal(l[1].estado, "EM_DIA");
    });
    it("registro avulso (sem vínculo) não cumpre item do programa", () => {
        const l = conformidadeDeTreinamentos(exigidos, [{ id: "a", treinamentoId: null, dataRealizacao: d("2026-06-10"), aproveitamentoData: null, periodicidadeMeses: 24 }], HOJE);
        assert.equal(l[0].estado, "SEM_REGISTRO");
    });
});
