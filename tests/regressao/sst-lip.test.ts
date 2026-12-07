import assert from "node:assert/strict";
import test from "node:test";

import {
    ANEXOS_NR15,
    ANEXOS_NR16,
    ATIVIDADES_DOS_ANEXOS,
    acharAnexoNr15,
    avaliarNeutralizacao,
    concluirFuncao,
    conclusaoAutomatica,
    enquadrarItem,
    formatarCodigo,
    grauDaAtividade,
    grauMaior,
    LIMITE_NR15,
    pendenciasDoLaudo,
    PERCENTUAL_DO_GRAU,
    sugerirAnexoNr15,
    sugerirAnexoNr16,
    type ItemAvaliado,
    type ItemDoLaudo,
} from "@/modules/sst/lip/dominio";

const dia = (s: string) => new Date(`${s}T12:00:00-03:00`);

// o risco como ele vem do inventário do PGR
const risco = (p: Record<string, unknown> = {}) =>
    ({
        tipo: "FISICO",
        perigo: "Ruído contínuo de prensas",
        fonteGeradora: null,
        exposicao: "HABITUAL_PERMANENTE",
        tipoAvaliacaoAgente: "QUANTITATIVO",
        intensidade: 92,
        limiteTolerancia: null,
        codigoAgenteNocivo: "02.01.001",
        foraDoAnexoIv: false,
        epiEficaz: null,
        epcEficaz: null,
        ...p,
    }) as Parameters<typeof enquadrarItem>[0];

const item = (p: Partial<ItemDoLaudo> = {}): ItemDoLaudo => ({
    anexoNr15: "1",
    atividadeAnexo: null,
    grau: "NAO_APURADO",
    neutralizado: false,
    anexoNr16: null,
    perigosa: false,
    ...p,
});

// EPI eficaz com os seis requisitos da NR-06 comprovados
const epiCompleto = {
    epiEficaz: true,
    epiMedidaProtecao: true,
    epiCondicoesFuncionamento: true,
    epiUsoIninterrupto: true,
    epiPrazoValidade: true,
    epiPeriodicidadeTroca: true,
    epiHigienizacao: true,
};

// ── códigos e tabelas da norma ───────────────────────────────────────────

test("o código do laudo segue o padrão do módulo", () => {
    assert.equal(formatarCodigo(2026, 3), "LIP-2026-0003");
});

test("os percentuais são os dos itens 15.2.1 a 15.2.3 da NR-15", () => {
    assert.equal(PERCENTUAL_DO_GRAU.MAXIMO, 40);
    assert.equal(PERCENTUAL_DO_GRAU.MEDIO, 20);
    assert.equal(PERCENTUAL_DO_GRAU.MINIMO, 10);
    assert.equal(PERCENTUAL_DO_GRAU.NAO_INSALUBRE, 0);
    assert.equal(PERCENTUAL_DO_GRAU.NAO_APURADO, null);
});

test("o Anexo 4 da NR-15 não é oferecido, porque foi revogado em 1990", () => {
    assert.equal(
        ANEXOS_NR15.find((a) => a.numero === "4"),
        undefined,
    );
});

test("os graus fixos vêm do quadro Graus de Insalubridade da NR-15", () => {
    const grau = (n: string) => acharAnexoNr15(n)?.grauFixo;
    assert.equal(grau("1"), "MEDIO"); // ruído contínuo: 20%
    assert.equal(grau("2"), "MEDIO"); // ruído de impacto: 20%
    assert.equal(grau("3"), "MEDIO"); // calor: 20%
    assert.equal(grau("5"), "MAXIMO"); // radiações ionizantes: 40%
    assert.equal(grau("6"), "MAXIMO"); // ar comprimido: 40%
    assert.equal(grau("12"), "MAXIMO"); // poeiras minerais: 40%
    // estes variam por substância ou atividade: a norma não fixa um grau só
    assert.equal(grau("11"), null);
    assert.equal(grau("13"), null);
    assert.equal(grau("14"), null);
});

test("o Anexo 14 só admite grau médio e máximo", () => {
    assert.deepEqual(acharAnexoNr15("14")?.grausPossiveis, ["MEDIO", "MAXIMO"]);
});

test("o único limite que o sistema afirma sozinho é o do ruído", () => {
    assert.deepEqual(Object.keys(LIMITE_NR15), ["1"]);
    assert.equal(LIMITE_NR15["1"].valor, 85);
});

test("a NR-16 tem os seis anexos e o das radiações ionizantes", () => {
    assert.deepEqual(
        ANEXOS_NR16.map((a) => a.codigo),
        ["I", "II", "III", "IV", "V", "VI", "RADIACOES"],
    );
});

test("as atividades dos Anexos 13 e 14 foram extraídas do texto da norma", () => {
    const a13 = ATIVIDADES_DOS_ANEXOS.filter((a) => a.anexo === "13");
    const a14 = ATIVIDADES_DOS_ANEXOS.filter((a) => a.anexo === "14");
    assert.ok(a13.length > 100, `esperava a lista inteira do Anexo 13, veio ${a13.length}`);
    assert.ok(a14.length >= 12);
    // o Anexo 14 não tem grau mínimo: o quadro da norma só prevê 20% e 40%
    assert.deepEqual([...new Set(a14.map((a) => a.grau))].sort(), ["MAXIMO", "MEDIO"]);
    // o PDF repete trechos na quebra de página; a lista não pode sair com a
    // mesma atividade duas vezes, senão o seletor do laudo vem duplicado
    const textos = ATIVIDADES_DOS_ANEXOS.map((a) => a.texto);
    assert.equal(new Set(textos).size, textos.length, "há atividade repetida na lista");
    // grupos que a norma traz no Anexo 13
    for (const g of ["ARSÊNICO", "CHUMBO", "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", "OPERAÇÕES DIVERSAS"]) {
        assert.ok(
            a13.some((a) => a.grupo === g),
            `faltou o grupo ${g}`,
        );
    }
});

test("o grau vem da atividade apontada no anexo", () => {
    const contatoComEsgoto = ATIVIDADES_DOS_ANEXOS.find((a) => a.anexo === "14" && a.texto.includes("esgotos"));
    assert.ok(contatoComEsgoto);
    assert.equal(contatoComEsgoto.grau, "MAXIMO");
    assert.equal(grauDaAtividade(contatoComEsgoto.texto), "MAXIMO");
});

// ── item 15.3: só o grau mais elevado ────────────────────────────────────

test("entre dois fatores vale o de grau mais elevado (item 15.3)", () => {
    assert.equal(grauMaior("MINIMO", "MAXIMO"), "MAXIMO");
    assert.equal(grauMaior("MEDIO", "MINIMO"), "MEDIO");
    assert.equal(grauMaior("NAO_INSALUBRE", "MINIMO"), "MINIMO");
});

// ── sugestão de anexo a partir do inventário ─────────────────────────────

test("o sistema sugere o anexo pelo que está escrito no inventário", () => {
    assert.equal(sugerirAnexoNr15(risco({ perigo: "Ruído contínuo de prensas" })), "1");
    assert.equal(sugerirAnexoNr15(risco({ perigo: "Calor em frente ao forno" })), "3");
    assert.equal(sugerirAnexoNr15(risco({ perigo: "Poeira de sílica no jateamento" })), "12");
    assert.equal(sugerirAnexoNr15(risco({ perigo: "Exposição a benzeno" })), "13-A");
    assert.equal(sugerirAnexoNr15(risco({ tipo: "BIOLOGICO", perigo: "Contato com pacientes" })), "14");
    assert.equal(sugerirAnexoNr15(risco({ tipo: "QUIMICO", perigo: "Névoa de tinta", tipoAvaliacaoAgente: "QUALITATIVO" })), "13");
    assert.equal(sugerirAnexoNr15(risco({ tipo: "QUIMICO", perigo: "Tolueno", tipoAvaliacaoAgente: "QUANTITATIVO" })), "11");
});

test("risco ergonômico, de acidente e psicossocial não tem anexo na NR-15", () => {
    assert.equal(sugerirAnexoNr15(risco({ tipo: "ERGONOMICO", perigo: "Movimentos repetitivos" })), undefined);
    assert.equal(sugerirAnexoNr15(risco({ tipo: "ACIDENTE", perigo: "Queda de mesmo nível" })), undefined);
    assert.equal(sugerirAnexoNr15(risco({ tipo: "PSICOSSOCIAL", perigo: "Sobrecarga de trabalho" })), undefined);
});

test("a periculosidade é sugerida pelos anexos da NR-16", () => {
    assert.equal(sugerirAnexoNr16(risco({ perigo: "Abastecimento com inflamáveis", fonteGeradora: "tanque de combustível" })), "II");
    assert.equal(sugerirAnexoNr16(risco({ perigo: "Trabalho em rede elétrica energizada" })), "IV");
    assert.equal(sugerirAnexoNr16(risco({ perigo: "Entrega em motocicleta" })), "V");
    assert.equal(sugerirAnexoNr16(risco({ perigo: "Detonação de explosivos" })), "I");
    assert.equal(sugerirAnexoNr16(risco({ perigo: "Ruído contínuo de prensas" })), undefined);
});

// ── neutralização: Súmulas 80 e 289 do TST ───────────────────────────────

test("sem proteção eficaz registrada não há neutralização", () => {
    const n = avaliarNeutralizacao(risco());
    assert.equal(n.neutraliza, false);
    assert.match(n.motivo, /comprovadamente eficaz/);
});

test("EPI eficaz sem os requisitos da NR-06 não neutraliza (Súmula 289)", () => {
    const n = avaliarNeutralizacao(risco({ epiEficaz: true, epiMedidaProtecao: true }));
    assert.equal(n.neutraliza, false);
    assert.ok(n.faltam.length >= 5, "deveria listar o que falta comprovar");
    assert.match(n.motivo, /Súmula 289/);
});

test("EPI eficaz com os seis requisitos neutraliza (item 15.4.1 e Súmula 80)", () => {
    const n = avaliarNeutralizacao(risco(epiCompleto));
    assert.equal(n.neutraliza, true);
    assert.deepEqual(n.faltam, []);
    assert.match(n.motivo, /Súmula 80/);
});

test("EPC eficaz neutraliza pela alínea a do item 15.4.1", () => {
    const n = avaliarNeutralizacao(risco({ epcEficaz: true }));
    assert.equal(n.neutraliza, true);
    assert.match(n.motivo, /coletiva/);
});

test("no LIP o EPI eficaz afasta o adicional também no ruído", () => {
    // é aqui que o LIP diverge do LTCAT de propósito: lá o Tema 555 ressalva
    // o ruído, aqui a Súmula 80 do TST não ressalva nada
    const e = enquadrarItem(risco(epiCompleto), item({ anexoNr15: "1" }));
    assert.equal(e.insalubridade.situacao, "NAO_INSALUBRE");
});

// ── enquadramento, ramo a ramo ───────────────────────────────────────────

test("sem anexo apontado o item fica pendente", () => {
    const e = enquadrarItem(risco({ tipo: "ERGONOMICO" }), item({ anexoNr15: null }));
    assert.equal(e.insalubridade.situacao, "PENDENTE");
});

test("o Anexo 4 revogado não caracteriza insalubridade", () => {
    const e = enquadrarItem(risco(), item({ anexoNr15: "4" }));
    assert.equal(e.insalubridade.situacao, "NAO_INSALUBRE");
    assert.match(e.insalubridade.motivo, /revogado/);
});

test("medição dentro do limite não é insalubre", () => {
    const e = enquadrarItem(risco({ intensidade: 85 }), item({ anexoNr15: "1" }));
    assert.equal(e.insalubridade.situacao, "NAO_INSALUBRE");
});

test("85,1 dB(A) já ultrapassa o limite do Anexo 1", () => {
    const e = enquadrarItem(risco({ intensidade: 85.1 }), item({ anexoNr15: "1" }));
    assert.equal(e.insalubridade.situacao, "INSALUBRE");
    assert.equal(e.insalubridade.grau, "MEDIO");
});

test("quantitativo sem intensidade fica pendente", () => {
    const e = enquadrarItem(risco({ intensidade: null }), item({ anexoNr15: "1" }));
    assert.equal(e.insalubridade.situacao, "PENDENTE");
    assert.match(e.insalubridade.motivo, /intensidade/);
});

test("anexo por limite sem limite conhecido pede o limite", () => {
    // sílica: o limite depende do teor de quartzo, o sistema não arbitra
    const e = enquadrarItem(risco({ perigo: "Poeira de sílica", intensidade: 0.09, limiteTolerancia: null }), item({ anexoNr15: "12" }));
    assert.equal(e.insalubridade.situacao, "PENDENTE");
    assert.match(e.insalubridade.motivo, /limite de tolerância/);
});

test("com o limite informado, acima dele é insalubre no grau do anexo", () => {
    const e = enquadrarItem(risco({ perigo: "Poeira de sílica", intensidade: 0.12, limiteTolerancia: 0.08 }), item({ anexoNr15: "12" }));
    assert.equal(e.insalubridade.situacao, "INSALUBRE");
    assert.equal(e.insalubridade.grau, "MAXIMO"); // Anexo 12: 40%
});

test("Anexo 13 sem atividade apontada fica pendente", () => {
    const r = risco({ tipo: "QUIMICO", perigo: "Chumbo", tipoAvaliacaoAgente: "QUALITATIVO", intensidade: null });
    const e = enquadrarItem(r, item({ anexoNr15: "13" }));
    assert.equal(e.insalubridade.situacao, "PENDENTE");
    assert.match(e.insalubridade.motivo, /atividade/);
});

test("Anexo 13 com atividade apontada herda o grau da atividade", () => {
    const atividade = ATIVIDADES_DOS_ANEXOS.find((a) => a.anexo === "13" && a.grupo === "CHUMBO" && a.grau === "MAXIMO");
    assert.ok(atividade);
    const r = risco({ tipo: "QUIMICO", perigo: "Chumbo", tipoAvaliacaoAgente: "QUALITATIVO", intensidade: null });
    const e = enquadrarItem(r, item({ anexoNr15: "13", atividadeAnexo: atividade.texto }));
    assert.equal(e.insalubridade.situacao, "INSALUBRE");
    assert.equal(e.insalubridade.grau, "MAXIMO");
});

test("o profissional pode declarar o item não insalubre", () => {
    const e = enquadrarItem(risco(), item({ anexoNr15: "1", grau: "NAO_INSALUBRE" }));
    assert.equal(e.insalubridade.situacao, "NAO_INSALUBRE");
});

test("neutralização marcada no laudo afasta o adicional", () => {
    const e = enquadrarItem(risco(), item({ anexoNr15: "1", neutralizado: true }));
    assert.equal(e.insalubridade.situacao, "NAO_INSALUBRE");
    assert.match(e.insalubridade.motivo, /15\.4/);
});

// ── periculosidade: Súmula 364 do TST ────────────────────────────────────

test("exposição ocasional não gera adicional de periculosidade", () => {
    const r = risco({ perigo: "Abastecimento com inflamáveis", exposicao: "OCASIONAL" });
    const e = enquadrarItem(r, item({ anexoNr15: null, anexoNr16: "II", perigosa: true }));
    assert.equal(e.periculosidade.perigosa, false);
    assert.match(e.periculosidade.motivo, /Súmula 364/);
});

test("exposição habitual intermitente gera o adicional integral", () => {
    const r = risco({ perigo: "Abastecimento com inflamáveis", exposicao: "HABITUAL_INTERMITENTE" });
    const e = enquadrarItem(r, item({ anexoNr15: null, anexoNr16: "II", perigosa: true }));
    assert.equal(e.periculosidade.perigosa, true);
    assert.match(e.periculosidade.motivo, /sem proporcionalidade/);
    assert.match(e.periculosidade.motivo, /30%/);
});

test("sem anexo da NR-16 não há periculosidade", () => {
    const e = enquadrarItem(risco(), item({ anexoNr15: "1", perigosa: true, anexoNr16: null }));
    assert.equal(e.periculosidade.perigosa, false);
});

// ── conclusão por função ─────────────────────────────────────────────────

const avaliado = (perigo: string, r: Record<string, unknown>, i: Partial<ItemDoLaudo>): ItemAvaliado => ({
    riscoId: perigo,
    perigo,
    enquadramento: enquadrarItem(risco({ perigo, ...r }), item(i)),
});

test("a função recebe só o grau mais elevado, e diz qual agente o sustenta", () => {
    const itens = [
        avaliado("Ruído contínuo", { intensidade: 92 }, { anexoNr15: "1" }),
        avaliado("Poeira de sílica", { intensidade: 0.12, limiteTolerancia: 0.08 }, { anexoNr15: "12" }),
    ];
    const c = concluirFuncao(itens);
    assert.equal(c.grau, "MAXIMO");
    assert.equal(c.percentual, 40);
    assert.deepEqual(c.porInsalubridade, ["Poeira de sílica"]); // só o que sustenta o grau
});

test("função sem agente insalubre fica em 0%", () => {
    const c = concluirFuncao([avaliado("Ruído contínuo", { intensidade: 80 }, { anexoNr15: "1" })]);
    assert.equal(c.grau, "NAO_INSALUBRE");
    assert.equal(c.percentual, 0);
    assert.equal(c.haOpcao, false);
});

test("quem tem os dois adicionais escolhe um (item 16.2.1)", () => {
    const itens = [
        avaliado("Ruído contínuo", { intensidade: 92 }, { anexoNr15: "1" }),
        avaliado("Inflamáveis", { exposicao: "HABITUAL_PERMANENTE" }, { anexoNr15: null, anexoNr16: "II", perigosa: true }),
    ];
    const c = concluirFuncao(itens);
    assert.equal(c.haOpcao, true);
    assert.equal(c.perigosa, true);
    assert.deepEqual(c.porPericulosidade, ["Inflamáveis"]);
});

test("agente pendente aparece na função mesmo quando ela já é insalubre", () => {
    const itens = [
        avaliado("Ruído contínuo", { intensidade: 92 }, { anexoNr15: "1" }),
        avaliado("Névoa de tinta", { tipo: "QUIMICO", tipoAvaliacaoAgente: "QUALITATIVO", intensidade: null }, { anexoNr15: "13" }),
    ];
    const c = concluirFuncao(itens);
    assert.equal(c.percentual, 20);
    assert.deepEqual(c.pendentes, ["Névoa de tinta"]);
});

// ── conclusão proposta ───────────────────────────────────────────────────

const funcao = (setor: string, cargo: string, itens: ItemAvaliado[]) => ({ setor, cargo, conclusao: concluirFuncao(itens) });

test("a conclusão proposta separa insalubridade de periculosidade", () => {
    const f = [
        funcao("Produção", "Prensista", [avaliado("Ruído contínuo", { intensidade: 92 }, { anexoNr15: "1" })]),
        funcao("Logística", "Motoboy", [
            avaliado("Entrega em motocicleta", { exposicao: "HABITUAL_PERMANENTE" }, { anexoNr15: null, anexoNr16: "V", perigosa: true }),
        ]),
    ];
    const t = conclusaoAutomatica(f, { insalubridade: true, periculosidade: true });
    assert.match(t, /Produção \/ Prensista/);
    assert.match(t, /grau médio \(20%\)/);
    assert.match(t, /Logística \/ Motoboy/);
    assert.match(t, /30%/);
});

test("a conclusão só fala da parte que o laudo apura", () => {
    const f = [funcao("Produção", "Prensista", [avaliado("Ruído contínuo", { intensidade: 92 }, { anexoNr15: "1" })])];
    const t = conclusaoAutomatica(f, { insalubridade: true, periculosidade: false });
    assert.doesNotMatch(t, /NR-16/);
});

test("sem função periciada a conclusão diz isso", () => {
    assert.match(conclusaoAutomatica([], { insalubridade: true, periculosidade: true }), /Nenhuma função/);
});

// ── pendências do laudo ──────────────────────────────────────────────────

const laudoCompleto = {
    responsavelId: "u1",
    habilitacao: "ENGENHEIRO_SEGURANCA",
    registroConselho: "CREA-MG 1",
    numeroArt: "123",
    levantamentoInicio: dia("2026-11-03"),
    levantamentoFim: dia("2026-11-07"),
    metodologia: "visita técnica",
    equipamentos: "dosímetro",
    conclusao: "insalubre",
    apuraInsalubridade: true,
    apuraPericulosidade: true,
};
const umItem = [avaliado("Ruído contínuo", { intensidade: 92 }, { anexoNr15: "1" })];

test("laudo completo não tem pendência", () => {
    assert.deepEqual(pendenciasDoLaudo(laudoCompleto, umItem, true), []);
});

test("engenheiro sem ART é pendência; médico não precisa de ART", () => {
    assert.ok(pendenciasDoLaudo({ ...laudoCompleto, numeroArt: null }, umItem, true).some((p) => p.includes("ART")));
    assert.ok(
        !pendenciasDoLaudo({ ...laudoCompleto, habilitacao: "MEDICO_TRABALHO", numeroArt: null }, umItem, true).some((p) => p.includes("ART")),
    );
});

test("a aparelhagem só é cobrada quando há medição (item 15.6)", () => {
    assert.ok(pendenciasDoLaudo({ ...laudoCompleto, equipamentos: null }, umItem, true).some((p) => p.includes("aparelhagem")));
    assert.ok(!pendenciasDoLaudo({ ...laudoCompleto, equipamentos: null }, umItem, false).some((p) => p.includes("aparelhagem")));
});

test("a técnica é sempre cobrada, com medição ou sem", () => {
    assert.ok(pendenciasDoLaudo({ ...laudoCompleto, metodologia: null }, umItem, false).some((p) => p.includes("15.6")));
});

test("período invertido é pendência", () => {
    const p = pendenciasDoLaudo({ ...laudoCompleto, levantamentoFim: dia("2026-11-01") }, umItem, true);
    assert.ok(p.some((x) => x.includes("anterior ao início")));
});

test("laudo sem item periciado e sem conclusão acusa as duas faltas", () => {
    const p = pendenciasDoLaudo({ ...laudoCompleto, conclusao: null }, [], true);
    assert.ok(p.some((x) => x.includes("Nenhum risco")));
    assert.ok(p.some((x) => x.includes("conclusão")));
});

test("agente pendente vira pendência do laudo", () => {
    const pendente = [avaliado("Névoa de tinta", { tipo: "QUIMICO", tipoAvaliacaoAgente: "QUALITATIVO", intensidade: null }, { anexoNr15: "13" })];
    assert.ok(pendenciasDoLaudo(laudoCompleto, pendente, false).some((p) => p.includes("Névoa de tinta")));
});

test("risco sem anexo, marcado não insalubre, sai da perícia com o motivo certo", () => {
    // é o caminho dos ergonômicos, de acidente e psicossociais: a NR-15 não
    // tem anexo para eles, e virar pendência seria cobrar decisão que a norma
    // já deu
    const e = enquadrarItem(risco({ tipo: "ERGONOMICO", perigo: "Movimentos repetitivos" }), item({ anexoNr15: null, grau: "NAO_INSALUBRE" }));
    assert.equal(e.insalubridade.situacao, "NAO_INSALUBRE");
    assert.match(e.insalubridade.motivo, /gerenciado pelo PGR/);
});

test("não insalubre com anexo apontado cita o anexo", () => {
    const e = enquadrarItem(risco({ intensidade: null }), item({ anexoNr15: "1", grau: "NAO_INSALUBRE" }));
    assert.equal(e.insalubridade.situacao, "NAO_INSALUBRE");
    assert.match(e.insalubridade.motivo, /Anexo 1/);
});

test("o fundamento só fala em limite de tolerância quando houve comparação", () => {
    const atividade = ATIVIDADES_DOS_ANEXOS.find((a) => a.anexo === "13" && a.grupo === "SILICATOS");
    assert.ok(atividade);
    // medição existe no inventário, mas o Anexo 13 caracteriza por atividade:
    // afirmar "acima do limite" seria afirmar comparação que não houve
    const e = enquadrarItem(
        risco({ tipo: "QUIMICO", perigo: "Poeira de sílica", tipoAvaliacaoAgente: "QUANTITATIVO", intensidade: 0.09, limiteTolerancia: null }),
        item({ anexoNr15: "13", atividadeAnexo: atividade.texto }),
    );
    assert.equal(e.insalubridade.situacao, "INSALUBRE");
    assert.doesNotMatch(e.insalubridade.motivo, /acima do limite/);
});

test("quando houve comparação, o fundamento traz a medição e o limite", () => {
    const e = enquadrarItem(risco({ intensidade: 92.5 }), item({ anexoNr15: "1" }));
    assert.match(e.insalubridade.motivo, /92\.5.*acima do limite de tolerância \(85\)/);
});
