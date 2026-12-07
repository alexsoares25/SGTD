import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { diaBR } from "../../src/modules/sst/epi/dominio";
import { proximaVerificacao, situacaoDoEpc, validarEpc, validarVerificacao, type EpcParaAvaliar } from "../../src/modules/sst/epc/dominio";
import { conclusaoDaInspecao, descricaoDaAcao, resumoDaInspecao, validarInspecao, validarItem } from "../../src/modules/sst/inspecoes/dominio";

const d = (s: string) => new Date(`${s}T12:00:00-03:00`);
const HOJE = d("2026-12-07");

describe("proximaVerificacao", () => {
    it("sem periodicidade não há próxima", () => assert.equal(proximaVerificacao([], d("2026-01-01"), null), null));
    it("sem verificação, conta da implantação", () => assert.equal(diaBR(proximaVerificacao([], d("2026-11-01"), 30)!), "2026-12-01"));
    it("com verificação, conta da última", () =>
        assert.equal(diaBR(proximaVerificacao([{ data: d("2026-06-01") }, { data: d("2026-11-20") }], d("2026-01-01"), 30)!), "2026-12-20"));
    it("sem implantação nem verificação não há base", () => assert.equal(proximaVerificacao([], null, 30), null));
});

const base: EpcParaAvaliar = { periodicidadeVerificacaoDias: 90, implantadoEm: d("2026-01-10"), trabalhadoresInformados: true, verificacoes: [] };

describe("situacaoDoEpc", () => {
    it("sem periodicidade: acompanhamento não planejado, com pendência", () => {
        const s = situacaoDoEpc({ ...base, periodicidadeVerificacaoDias: null }, HOJE);
        assert.equal(s.acompanhamento, "NAO_PLANEJADO");
        assert.ok(s.pendencias.some((p) => /1\.5\.5\.3\.2/.test(p)));
    });
    it("implantado há mais que a periodicidade e nunca verificado: atrasado", () => assert.equal(situacaoDoEpc(base, HOJE).acompanhamento, "ATRASADO"));
    it("verificado recentemente: em dia", () => {
        const s = situacaoDoEpc({ ...base, verificacoes: [{ data: d("2026-11-20"), tipo: "INSPECAO", resultado: "CONFORME" }] }, HOJE);
        assert.equal(s.acompanhamento, "EM_DIA");
        assert.equal(s.aguardaCorrecao, false);
    });
    it("vence em até 15 dias: avisa", () => {
        const s = situacaoDoEpc({ ...base, verificacoes: [{ data: d("2026-09-20"), tipo: "INSPECAO", resultado: "CONFORME" }] }, HOJE);
        assert.equal(s.acompanhamento, "VENCE_LOGO");
    });
    it("o próprio dia do vencimento ainda vale", () => {
        const s = situacaoDoEpc({ ...base, verificacoes: [{ data: d("2026-09-08"), tipo: "INSPECAO", resultado: "CONFORME" }] }, HOJE);
        assert.equal(s.acompanhamento, "VENCE_LOGO");
    });
    it("venceu ontem: atrasado", () => {
        const s = situacaoDoEpc({ ...base, verificacoes: [{ data: d("2026-09-07"), tipo: "INSPECAO", resultado: "CONFORME" }] }, HOJE);
        assert.equal(s.acompanhamento, "ATRASADO");
    });
    it("última verificação não conforme aguarda correção", () => {
        const s = situacaoDoEpc({ ...base, verificacoes: [{ data: d("2026-11-20"), tipo: "INSPECAO", resultado: "NAO_CONFORME" }] }, HOJE);
        assert.equal(s.aguardaCorrecao, true);
        assert.ok(s.pendencias.some((p) => /1\.5\.5\.3\.2\.1/.test(p)));
    });
    it("verificação posterior conforme resolve a não conformidade", () => {
        const s = situacaoDoEpc(
            {
                ...base,
                verificacoes: [
                    { data: d("2026-11-10"), tipo: "INSPECAO", resultado: "NAO_CONFORME" },
                    { data: d("2026-11-25"), tipo: "MANUTENCAO_CORRETIVA", resultado: "CONFORME" },
                ],
            },
            HOJE,
        );
        assert.equal(s.aguardaCorrecao, false);
    });
    it("no mesmo dia vale a verificação registrada por último", () => {
        const nc = { data: d("2026-11-20"), tipo: "INSPECAO" as const, resultado: "NAO_CONFORME" as const, criadaEm: new Date("2026-11-20T13:00:00Z") };
        const ok = { data: d("2026-11-20"), tipo: "MANUTENCAO_CORRETIVA" as const, resultado: "CONFORME" as const, criadaEm: new Date("2026-11-20T18:00:00Z") };
        assert.equal(situacaoDoEpc({ ...base, verificacoes: [nc, ok] }, HOJE).aguardaCorrecao, false);
        assert.equal(situacaoDoEpc({ ...base, verificacoes: [ok, nc] }, HOJE).aguardaCorrecao, false);
        // e a ordem inversa de registro dá o resultado inverso
        const ncDepois = { ...nc, criadaEm: new Date("2026-11-20T19:00:00Z") };
        assert.equal(situacaoDoEpc({ ...base, verificacoes: [ok, ncDepois] }, HOJE).aguardaCorrecao, true);
    });
    it("trabalhadores não informados é pendência (1.5.5.1.3)", () => {
        assert.ok(situacaoDoEpc({ ...base, trabalhadoresInformados: false }, HOJE).pendencias.some((p) => /1\.5\.5\.1\.3/.test(p)));
    });
    it("medida completa e em dia não tem pendência", () => {
        const s = situacaoDoEpc({ ...base, verificacoes: [{ data: d("2026-11-20"), tipo: "INSPECAO", resultado: "CONFORME" }] }, HOJE);
        assert.deepEqual(s.pendencias, []);
    });
    it("a ordem das verificações não importa", () => {
        const a = { data: d("2026-11-10"), tipo: "INSPECAO" as const, resultado: "NAO_CONFORME" as const };
        const b = { data: d("2026-11-25"), tipo: "INSPECAO" as const, resultado: "CONFORME" as const };
        assert.equal(situacaoDoEpc({ ...base, verificacoes: [a, b] }, HOJE).aguardaCorrecao, situacaoDoEpc({ ...base, verificacoes: [b, a] }, HOJE).aguardaCorrecao);
    });
});

describe("validarEpc", () => {
    const ok = { descricao: "Enclausuramento da prensa P-12", implantadoEm: d("2026-01-10"), periodicidadeVerificacaoDias: 90, trabalhadoresInformadosEm: null };
    it("válido", () => assert.deepEqual(validarEpc(ok, HOJE), []));
    it("implantação futura", () => assert.equal(validarEpc({ ...ok, implantadoEm: d("2026-12-08") }, HOJE).length, 1));
    it("periodicidade fora da faixa", () => {
        assert.equal(validarEpc({ ...ok, periodicidadeVerificacaoDias: 0 }, HOJE).length, 1);
        assert.equal(validarEpc({ ...ok, periodicidadeVerificacaoDias: 3651 }, HOJE).length, 1);
        assert.deepEqual(validarEpc({ ...ok, periodicidadeVerificacaoDias: null }, HOJE), []);
    });
    it("descrição curta", () => assert.equal(validarEpc({ ...ok, descricao: "x" }, HOJE).length, 1));
});

describe("validarVerificacao", () => {
    const ok = { data: d("2026-12-01"), tipo: "INSPECAO" as const, resultado: "CONFORME" as const, descricao: null, implantadoEm: d("2026-01-10") };
    it("válida", () => assert.deepEqual(validarVerificacao(ok, HOJE), []));
    it("futura", () => assert.equal(validarVerificacao({ ...ok, data: d("2026-12-08") }, HOJE).length, 1));
    it("anterior à implantação", () => assert.equal(validarVerificacao({ ...ok, data: d("2026-01-09") }, HOJE).length, 1));
    it("não conforme exige descrição", () => {
        assert.equal(validarVerificacao({ ...ok, resultado: "NAO_CONFORME" }, HOJE).length, 1);
        assert.deepEqual(validarVerificacao({ ...ok, resultado: "NAO_CONFORME", descricao: "Grade solta" }, HOJE), []);
    });
    it("não aplicável não vale para EPC", () => assert.equal(validarVerificacao({ ...ok, resultado: "NAO_APLICAVEL" }, HOJE).length, 1));
});

describe("inspeção", () => {
    const itens = [
        { resultado: "CONFORME" as const, acaoId: null },
        { resultado: "NAO_CONFORME" as const, acaoId: null },
        { resultado: "NAO_CONFORME" as const, acaoId: "a1" },
        { resultado: "NAO_APLICAVEL" as const, acaoId: null },
    ];
    it("resumo", () => assert.deepEqual(resumoDaInspecao(itens), { total: 4, conformes: 1, naoConformes: 2, naoAplicaveis: 1, semAcao: 1, avaliados: 3 }));
    it("conclusão", () => {
        assert.equal(conclusaoDaInspecao([]), "SEM_ITENS");
        assert.equal(conclusaoDaInspecao([{ resultado: "CONFORME", acaoId: null }, { resultado: "NAO_APLICAVEL", acaoId: null }]), "CONFORME");
        assert.equal(conclusaoDaInspecao(itens), "COM_NAO_CONFORMIDADE");
    });
    it("validarInspecao", () => {
        assert.deepEqual(validarInspecao({ titulo: "Inspeção da prensa", dataInspecao: HOJE }, HOJE), []);
        assert.equal(validarInspecao({ titulo: "ab", dataInspecao: HOJE }, HOJE).length, 1);
        assert.equal(validarInspecao({ titulo: "Inspeção", dataInspecao: d("2026-12-08") }, HOJE).length, 1);
    });
    it("validarItem: não conforme exige observação", () => {
        assert.deepEqual(validarItem({ descricao: "Proteção da correia", resultado: "CONFORME", observacao: null }), []);
        assert.equal(validarItem({ descricao: "Proteção da correia", resultado: "NAO_CONFORME", observacao: " " }).length, 1);
        assert.equal(validarItem({ descricao: "ab", resultado: "CONFORME", observacao: null }).length, 1);
    });
    it("descrição da ação cita inspeção, data e item", () => {
        const t = descricaoDaAcao({ titulo: "Inspeção da prensa", dataInspecao: d("2026-12-01") }, { descricao: "Proteção da correia", observacao: "Grade solta" });
        assert.match(t, /Inspeção da prensa/);
        assert.match(t, /01\/12\/2026/);
        assert.match(t, /Proteção da correia — Grade solta/);
    });
});
