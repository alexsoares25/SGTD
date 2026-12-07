import assert from "node:assert/strict";
import test from "node:test";

import {
    analiseGlobal,
    AVALIACAO_PERIODICA,
    CAPACITACAO,
    distribuicaoPorHierarquia,
    EMERGENCIA,
    episPorFuncao,
    linhasDoHistorico,
    MOTIVOS_REVISAO,
    periodicidadeDoTreinamento,
    programasAplicaveis,
    PROGRAMAS,
    quadroDeTreinamentos,
    REGISTRO_DE_DADOS,
    RESPONSABILIDADES,
    ROTULO_MOTIVO_REVISAO,
    tecnicasDeMedicao,
    TERMOS_E_DEFINICOES,
    TREINAMENTOS_DA_NORMA,
    treinamentosFaltantes,
    treinamentosSugeridos,
} from "@/modules/sst/documento/dominio";

const dia = (s: string) => new Date(`${s}T12:00:00-03:00`);

// ─── Conteúdo normativo que o documento não pode perder ────────────────────

test("NR-01 1.4: o documento traz as responsabilidades das três partes", () => {
    assert.equal(RESPONSABILIDADES.length, 3);
    const titulos = RESPONSABILIDADES.map((s) => s.titulo);
    assert.ok(titulos.some((t) => /organiza/i.test(t)));
    assert.ok(titulos.some((t) => /gestor/i.test(t)));
    assert.ok(titulos.some((t) => /trabalhador/i.test(t)));
    for (const s of RESPONSABILIDADES) {
        assert.ok(s.base.includes("NR-01"), `${s.titulo} cita a base legal`);
        assert.ok(s.itens.length >= 5, `${s.titulo} tem conteúdo`);
    }
    // 1.4.1 "g": a hierarquia de controle é obrigação da organização
    const org = RESPONSABILIDADES[0].itens.join(" ");
    assert.match(org, /hierarquia de controle/i);
    assert.match(org, /inviabilidade técnica/i);
});

test("NR-01 1.5.7: a guarda de 20 anos está escrita no documento", () => {
    assert.match(REGISTRO_DE_DADOS.itens.join(" "), /20 anos/);
    assert.match(REGISTRO_DE_DADOS.itens.join(" "), /inspeção do trabalho/i);
});

test("NR-01 1.5.4.4: os prazos de revisão do inventário estão escritos", () => {
    const t = AVALIACAO_PERIODICA.itens.join(" ");
    assert.match(t, /dois anos/);
    assert.match(t, /três anos/, "o prazo maior vale para quem tem sistema de gestão certificado");
    assert.match(t, /acidente|doença/i);
});

test("os termos usados no programa estão definidos, GHE inclusive", () => {
    const termos = TERMOS_E_DEFINICOES.map((t) => t.termo.toLowerCase());
    for (const esperado of ["perigo", "risco ocupacional", "plano de ação"]) {
        assert.ok(termos.some((t) => t.includes(esperado)), `falta definir ${esperado}`);
    }
    assert.ok(TERMOS_E_DEFINICOES.some((t) => /GHE/.test(t.termo) && /GES/.test(t.definicao)), "GHE define também o sinônimo GES");
});

// ─── Programas específicos derivados do inventário ─────────────────────────

test("o PGR só cita a norma que algum perigo do inventário puxa", () => {
    const r = programasAplicaveis([
        { tipo: "ACIDENTE", perigo: "Trabalho em altura na estrutura metálica", fonteGeradora: null },
        { tipo: "FISICO", perigo: "Ruído contínuo de prensas", fonteGeradora: "Prensa excêntrica" },
    ]);
    const normas = r.map((x) => x.programa.norma);
    assert.ok(normas.includes("NR-35"), "altura puxa a NR-35");
    assert.ok(normas.includes("NR-12"), "prensa puxa a NR-12");
    assert.ok(normas.includes("NR-15"), "ruído puxa a NR-15");
    assert.ok(normas.includes("NR-09"), "risco físico puxa a NR-09");
    assert.ok(!normas.includes("NR-33"), "sem espaço confinado no inventário, não entra a NR-33");
    assert.ok(!normas.includes("NR-22"), "sem mineração, não entra a NR-22");

    // cada norma citada vem com o perigo que a justificou
    const altura = r.find((x) => x.programa.norma === "NR-35")!;
    assert.match(altura.motivo, /Trabalho em altura/);
});

test("o gatilho ignora acento e caixa (o inventário é escrito por gente)", () => {
    const comAcento = programasAplicaveis([{ tipo: "QUIMICO", perigo: "Entrada em Espaço Confinado", fonteGeradora: null }]);
    const sem = programasAplicaveis([{ tipo: "QUIMICO", perigo: "entrada em espaco confinado", fonteGeradora: null }]);
    assert.ok(comAcento.some((x) => x.programa.norma === "NR-33"));
    assert.ok(sem.some((x) => x.programa.norma === "NR-33"));
});

test("sem risco nenhum no inventário, nem a NR-06 é citada", () => {
    assert.deepEqual(programasAplicaveis([]), []);
});

test("toda norma do catálogo traz o que ela exige, não só o nome", () => {
    for (const p of PROGRAMAS) {
        assert.ok(/^NR-\d{2}$/.test(p.norma), `norma mal escrita: ${p.norma}`);
        assert.ok(p.exigencia.length > 40, `${p.norma} sem descrição da exigência`);
    }
});

// ─── Quadro de EPI por função ──────────────────────────────────────────────

test("o quadro de EPI junta o grupo e não repete o mesmo EPI", () => {
    const q = episPorFuncao([
        {
            setor: "Produção",
            cargo: "Operador de prensa",
            riscos: [
                { episIndicados: "Protetor auricular; Luva de raspa", epis: [{ certificadoAprovacao: "12345", descricao: "Protetor tipo concha" }] },
                { episIndicados: "Luva de raspa, Óculos de segurança", epis: [] },
            ],
        },
    ]);
    assert.equal(q.length, 1);
    assert.deepEqual(q[0].epis, ["Luva de raspa", "Protetor auricular", "Óculos de segurança"]);
    assert.deepEqual(q[0].cas, ["Protetor tipo concha (CA 12345)"]);
});

test("técnicas de medição saem do inventário, sem repetir", () => {
    assert.deepEqual(
        tecnicasDeMedicao([
            { tecnicaMedicao: "NHO-01 da Fundacentro" },
            { tecnicaMedicao: "NHO-01 da Fundacentro" },
            { tecnicaMedicao: "NIOSH 7500" },
            { tecnicaMedicao: null },
        ]),
        ["NHO-01 da Fundacentro", "NIOSH 7500"],
    );
});

// ─── Análise global (NR-01, 1.5.4.4.5) ─────────────────────────────────────

const agora = dia("2026-12-06");

test("a análise global conta o plano e escreve a conclusão a partir dos números", () => {
    const riscos = [
        { id: "r1", probabilidade: 4, severidade: 4 }, // substancial, exige ação
        { id: "r2", probabilidade: 1, severidade: 1 }, // trivial, não exige
    ];
    const a = analiseGlobal(
        [
            { status: "CONCLUIDA", prazo: dia("2026-10-01"), riscoId: "r1" },
            { status: "EM_ANDAMENTO", prazo: dia("2027-01-10"), riscoId: "r1" },
            { status: "PENDENTE", prazo: dia("2026-11-01"), riscoId: null },
            { status: "CANCELADA", prazo: dia("2026-01-01"), riscoId: null },
        ],
        riscos,
        agora,
    );
    assert.equal(a.total, 4);
    assert.equal(a.concluidas, 1);
    assert.equal(a.canceladas, 1);
    assert.equal(a.percentual, 33, "a cancelada sai da conta");
    assert.equal(a.atrasadas, 1, "a pendente de 01/11 está vencida");
    assert.equal(a.riscosQueExigemAcao, 1);
    assert.equal(a.riscosSemAcao, 0);
    assert.match(a.conclusao, /Das 3 ações/);
    assert.match(a.conclusao, /prazo vencido/);
});

test("a análise global acusa risco relevante sem nenhuma ação", () => {
    const a = analiseGlobal([], [{ id: "r1", probabilidade: 5, severidade: 5 }], agora);
    assert.equal(a.riscosSemAcao, 1);
    assert.match(a.conclusao, /ainda não tem medida de prevenção/);
});

test("plano todo cumprido e sem risco descoberto: a conclusão diz isso", () => {
    const a = analiseGlobal(
        [{ status: "CONCLUIDA", prazo: dia("2026-01-01"), riscoId: "r1" }],
        [{ id: "r1", probabilidade: 4, severidade: 4 }],
        agora,
    );
    assert.equal(a.percentual, 100);
    assert.match(a.conclusao, /Todas as medidas planejadas foram implementadas/);
});

test("sem ação nenhuma e sem risco relevante, não se inventa percentual", () => {
    const a = analiseGlobal([], [{ id: "r1", probabilidade: 1, severidade: 2 }], agora);
    assert.equal(a.percentual, 0);
    assert.match(a.conclusao, /Não há ação em aberto/);
});

test("a distribuição por hierarquia mostra se o plano empurrou tudo para o EPI", () => {
    const d = distribuicaoPorHierarquia([
        { hierarquia: "EPI" },
        { hierarquia: "EPI" },
        { hierarquia: "ENGENHARIA" },
    ]);
    assert.deepEqual(d, { ELIMINACAO: 0, SUBSTITUICAO: 0, ENGENHARIA: 1, ADMINISTRATIVA: 0, EPI: 2 });
});

// ─── Preparação para emergências e capacitação ─────────────────────────────

test("NR-01 1.5.6: a seção de emergência cobre primeiros socorros e abandono", () => {
    const t = EMERGENCIA.itens.join(" ");
    assert.match(t, /primeiros socorros/i);
    assert.match(t, /abandono/i);
    assert.match(t, /grande magnitude/i);
    assert.ok(EMERGENCIA.base.includes("1.5.6"));
});

test("NR-01 1.7: a seção de capacitação traz inicial, periódico e eventual", () => {
    const t = CAPACITACAO.itens.join(" ");
    assert.match(t, /inicial/i);
    assert.match(t, /periódico/i);
    assert.match(t, /180 dias/, "o treinamento eventual depois de afastamento longo é o que mais se esquece");
    assert.match(t, /certificado/i);
    assert.match(t, /trabalho efetivo/i);
});

// ─── Matriz de treinamentos ────────────────────────────────────────────────

test("o treinamento só entra se algum perigo do inventário o puxar", () => {
    const r = treinamentosSugeridos([
        { tipo: "ACIDENTE", perigo: "Trabalho em altura na estrutura metálica", fonteGeradora: null },
    ]);
    const normas = r.map((x) => x.treinamento.norma);
    assert.ok(normas.includes("NR-35"));
    assert.ok(normas.includes("NR-01"), "riscos ocupacionais da função e emergência valem sempre");
    assert.ok(!normas.includes("NR-33"), "sem espaço confinado, não entra o treinamento da NR-33");
    assert.ok(!normas.includes("NR-10"), "sem eletricidade, não entra o da NR-10");

    const altura = r.find((x) => x.treinamento.norma === "NR-35")!;
    assert.match(altura.motivo, /Trabalho em altura/);
});

test("a carga horária é a da norma onde a norma fixa, e nula onde não fixa", () => {
    const porTitulo = (t: string) => TREINAMENTOS_DA_NORMA.find((x) => x.titulo.includes(t))!;

    const altura = porTitulo("Trabalho em altura");
    assert.equal(altura.cargaHorariaInicial, 8, "NR-35, item 35.4.2.1");
    assert.equal(altura.cargaHorariaReciclagem, 8, "NR-35, item 35.4.2.2");
    assert.equal(altura.reciclagemMeses, 24);

    const eletric = porTitulo("curso básico");
    assert.equal(eletric.cargaHorariaInicial, 40, "NR-10, Quadro I do item 10.9.2");
    assert.equal(eletric.cargaHorariaReciclagem, 16, "NR-10, item 10.9.10");
    assert.equal(eletric.reciclagemMeses, 24);

    const confinado = porTitulo("trabalhador autorizado e vigia");
    assert.equal(confinado.cargaHorariaInicial, 16, "NR-33, item 33.3.5.4");
    assert.equal(confinado.cargaHorariaReciclagem, 8, "NR-33, item 33.3.5.3");
    assert.equal(confinado.reciclagemMeses, 12);

    // onde a norma não fixa, o campo é nulo: inventar hora num quadro
    // assinado é o erro que o modelo comprado propaga
    const maquina = porTitulo("Operação segura de máquinas");
    assert.equal(maquina.cargaHorariaInicial, null);
    assert.equal(maquina.cargaHorariaReciclagem, null);

    for (const t of TREINAMENTOS_DA_NORMA) {
        assert.ok(/^NR-\d{2}$/.test(t.norma), `norma mal escrita: ${t.norma}`);
        assert.ok(t.base.includes(t.norma), `${t.titulo} cita a norma na base legal`);
        if (t.cargaHorariaReciclagem !== null) assert.ok(t.reciclagemMeses, `${t.titulo} tem carga de reciclagem sem prazo`);
    }
});

test("o que falta na matriz é o que a norma exige e não está cadastrado", () => {
    const riscos = [{ tipo: "FISICO" as const, perigo: "Ruído de prensa", fonteGeradora: "Prensa" }];
    const todos = treinamentosSugeridos(riscos);
    const faltam = treinamentosFaltantes(riscos, [{ titulo: "Operação segura de máquinas e equipamentos", norma: "NR-12" }]);
    assert.equal(faltam.length, todos.length - 1);
    assert.ok(!faltam.some((f) => f.treinamento.norma === "NR-12"));
});

test("a periodicidade da reciclagem sai em palavra, não em meses crus", () => {
    assert.equal(periodicidadeDoTreinamento(12), "Anual");
    assert.equal(periodicidadeDoTreinamento(24), "Bienal");
    assert.equal(periodicidadeDoTreinamento(36), "Trienal");
    assert.equal(periodicidadeDoTreinamento(6), "A cada 6 meses");
    assert.equal(periodicidadeDoTreinamento(null), "Sem reciclagem periódica");
    assert.equal(periodicidadeDoTreinamento(0), "Sem reciclagem periódica");
});

test("o quadro põe o que vale para todos antes do que é de uma função", () => {
    const q = quadroDeTreinamentos([
        { id: "c", titulo: "Trabalho em altura", norma: "NR-35", cargaHorariaInicial: 8, cargaHorariaReciclagem: 8, reciclagemMeses: 24, obrigatorio: true, observacoes: null, ghe: { setor: "Manutenção", cargo: "Mecânico" } },
        { id: "a", titulo: "Riscos da função", norma: "NR-01", cargaHorariaInicial: null, cargaHorariaReciclagem: null, reciclagemMeses: null, obrigatorio: true, observacoes: null, ghe: null },
        { id: "b", titulo: "Espaço confinado", norma: "NR-33", cargaHorariaInicial: 16, cargaHorariaReciclagem: 8, reciclagemMeses: 12, obrigatorio: true, observacoes: null, ghe: { setor: "Manutenção", cargo: "Mecânico" } },
    ]);
    assert.deepEqual(q.map((l) => l.id), ["a", "b", "c"]);
    assert.equal(q[0].publico, "Todos os trabalhadores");
    assert.equal(q[1].publico, "Manutenção / Mecânico");
    assert.equal(q[0].periodicidade, "Sem reciclagem periódica");
    assert.equal(q[2].periodicidade, "Bienal");
});

// ─── Histórico de revisões ─────────────────────────────────────────────────

const comoUsuario = { nome: "Ana Técnica" };

test("sem registro gravado, o histórico deduz a linha da revisão em vigor", () => {
    const l = linhasDoHistorico({ revisao: 0, dataElaboracao: dia("2026-03-10"), responsavel: comoUsuario }, []);
    assert.equal(l.length, 1);
    assert.equal(l[0].numero, 0);
    assert.equal(l[0].motivo, "EMISSAO_INICIAL");
    assert.equal(l[0].deduzida, true);
    assert.equal(l[0].responsavel, "Ana Técnica");
    assert.match(l[0].descricao, /Emissão inicial/);
});

test("revisão em vigor sem descrição gravada não é omitida do documento", () => {
    const l = linhasDoHistorico(
        { revisao: 2, dataElaboracao: dia("2026-11-01"), responsavel: null },
        [{ numero: 1, data: dia("2024-10-01"), descricao: "Incluído o GHE de solda.", motivo: "MUDANCA_DE_PROCESSO", responsavelNome: "Dr. Silva", responsavel: null }],
    );
    assert.deepEqual(l.map((x) => x.numero), [2, 1], "da mais recente para a mais antiga");
    assert.equal(l[0].deduzida, true);
    assert.equal(l[0].motivo, "PERIODICA");
    assert.match(l[0].descricao, /não descritas/);
    assert.equal(l[1].deduzida, false);
    assert.equal(l[1].responsavel, "Dr. Silva");
});

test("com a revisão em vigor descrita, nada é deduzido", () => {
    const l = linhasDoHistorico(
        { revisao: 1, dataElaboracao: dia("2026-11-01"), responsavel: comoUsuario },
        [
            { numero: 1, data: dia("2026-11-01"), descricao: "Revisão bienal.", motivo: "PERIODICA", responsavelNome: null, responsavel: comoUsuario },
            { numero: 0, data: dia("2024-11-01"), descricao: "Emissão inicial.", motivo: "EMISSAO_INICIAL", responsavelNome: null, responsavel: comoUsuario },
        ],
    );
    assert.equal(l.length, 2);
    assert.ok(l.every((x) => !x.deduzida));
    assert.equal(l[0].responsavel, "Ana Técnica", "o usuário vinculado vence o nome digitado");
});

test("todo motivo de revisão tem rótulo em português", () => {
    assert.equal(MOTIVOS_REVISAO.length, Object.keys(ROTULO_MOTIVO_REVISAO).length);
    for (const m of MOTIVOS_REVISAO) assert.ok(ROTULO_MOTIVO_REVISAO[m]?.length > 3, `motivo sem rótulo: ${m}`);
});
