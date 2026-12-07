import { test } from "node:test";
import assert from "node:assert/strict";
import type { TipoRiscoSst } from "@prisma/client";
import {
    agravosPossiveis,
    ATIVIDADES_CRITICAS,
    atividadesCriticasDoInventario,
    CODIGO_ESOCIAL_EXAME,
    CONTEUDO_RELATORIO_ANUAL,
    EXAMES_OBRIGATORIOS_NR07,
    exameClinico,
    formatarCodigo,
    gradeDeExames,
    periodicidadeEmTexto,
    proximoRelatorioAnual,
    relatorioSimplificado,
    riscoPedeExameEspecifico,
    situacaoVigencia,
    sugerirExames,
    type RiscoParaSugestao,
    TIPOS_EXAME,
    vigenciaPadrao,
} from "@/modules/sst/pcmso/dominio";
import { procedimentoExiste } from "@/modules/sst/esocial/tabela27";
import { cpfValido, digitosDoCpf, formatarCpf, idadeEm, situacaoEfetiva } from "@/modules/sst/trabalhadores/dominio";

/**
 * Conferido contra a NR-07 atualizada 2022 (texto oficial do Ministério do
 * Trabalho, Portaria SEPRT 6.734/2020 alterada pela Portaria MTP 567/2022).
 * Cada teste cita o item. A primeira versão deste módulo foi escrita de
 * memória e errou anexo, periodicidade e naturezas — por isso os testes
 * travam a citação junto com o número.
 */

const dia = (iso: string) => new Date(`${iso}T12:00:00-03:00`);
const risco = (
    id: string,
    tipo: TipoRiscoSst,
    perigo: string,
    gheId = "g1",
    avaliacaoQuantitativa: string | null = null,
): RiscoParaSugestao => ({ id, tipo, perigo, gheId, avaliacaoQuantitativa });

const achar = (lista: ReturnType<typeof sugerirExames>, re: RegExp) => lista.find((s) => re.test(s.exame));

// ─── Trabalhador ────────────────────────────────────────────────────────────

test("trabalhador: CPF guardado só com dígito, mostrado com pontuação", () => {
    assert.equal(digitosDoCpf("529.982.247-25"), "52998224725");
    assert.equal(formatarCpf("52998224725"), "529.982.247-25");
    assert.equal(formatarCpf("123"), "123", "comprimento errado sai como veio");
});

test("trabalhador: dígito verificador do CPF — evento do eSocial recusado é o custo de não conferir aqui", () => {
    assert.equal(cpfValido("529.982.247-25"), true);
    assert.equal(cpfValido("52998224724"), false, "último dígito trocado");
    assert.equal(cpfValido("111.111.111-11"), false, "repetido passa na conta, não é CPF de ninguém");
    assert.equal(cpfValido("5299822472"), false, "10 dígitos");
});

test("trabalhador: idade em anos completos e situação coerente com a demissão", () => {
    assert.equal(idadeEm(dia("1990-06-15"), dia("2026-06-14")), 35);
    assert.equal(idadeEm(dia("1990-06-15"), dia("2026-06-15")), 36);
    assert.equal(idadeEm(null), null);
    assert.equal(situacaoEfetiva({ situacao: "ATIVO", dataDemissao: dia("2026-01-10") }), "DEMITIDO");
    assert.equal(situacaoEfetiva({ situacao: "AFASTADO", dataDemissao: null }), "AFASTADO");
});

// ─── Naturezas de exame: NR-07 × eSocial ────────────────────────────────────

test("NR-07 7.5.6: são cinco os exames obrigatórios — monitoração pontual não é um deles", () => {
    assert.deepEqual(EXAMES_OBRIGATORIOS_NR07, [
        "ADMISSIONAL",
        "PERIODICO",
        "RETORNO_AO_TRABALHO",
        "MUDANCA_DE_RISCO",
        "DEMISSIONAL",
    ]);
    assert.equal(EXAMES_OBRIGATORIOS_NR07.includes("MONITORACAO_PONTUAL" as never), false);
    assert.equal(EXAMES_OBRIGATORIOS_NR07.length, 5);
});

test("eSocial S-2220: tpExameOcup 0, 1, 2, 3, 4 e 9 — a monitoração pontual existe aqui, não na NR-07", () => {
    assert.deepEqual(CODIGO_ESOCIAL_EXAME, {
        ADMISSIONAL: "0",
        PERIODICO: "1",
        RETORNO_AO_TRABALHO: "2",
        MUDANCA_DE_RISCO: "3",
        MONITORACAO_PONTUAL: "4",
        DEMISSIONAL: "9",
    });
    // todo tipo do enum tem código, e nenhum código se repete
    assert.equal(TIPOS_EXAME.length, 6);
    for (const t of TIPOS_EXAME) assert.match(CODIGO_ESOCIAL_EXAME[t], /^[0-9]$/, t);
    assert.equal(new Set(Object.values(CODIGO_ESOCIAL_EXAME)).size, 6);
});

// ─── Vigência e relatório anual ─────────────────────────────────────────────

test("pcmso: código sequencial e vigência de 1 ano (controle do escritório, não exigência da norma)", () => {
    assert.equal(formatarCodigo(2026, 7), "PCMSO-2026-0007");
    assert.equal(vigenciaPadrao(dia("2026-03-10")).getFullYear(), 2027);
    assert.equal(situacaoVigencia(dia("2020-01-01"), dia("2026-12-06")), "vencido");
    assert.equal(situacaoVigencia(dia("2027-01-10"), dia("2026-12-06")), "vence_logo");
    assert.equal(situacaoVigencia(dia("2027-06-01"), dia("2026-12-06")), null);
    assert.equal(situacaoVigencia(null), null);
});

test("NR-07 7.6.2: o relatório é anual a partir da data do ÚLTIMO relatório, não da elaboração", () => {
    const ultimo = proximoRelatorioAnual(dia("2026-04-20"), dia("2025-01-01"));
    assert.equal(ultimo?.getFullYear(), 2027);
    assert.equal(ultimo?.getMonth(), 3, "abril: conta do último relatório");
    // nunca emitiu: conta da elaboração
    const primeiro = proximoRelatorioAnual(null, dia("2026-01-15"));
    assert.equal(primeiro?.getFullYear(), 2027);
    assert.equal(primeiro?.getMonth(), 0);
    assert.equal(proximoRelatorioAnual(null, null), null);
});

test("NR-07 7.6.2: o relatório tem seis alíneas, de 'a' a 'f'", () => {
    assert.deepEqual(CONTEUDO_RELATORIO_ANUAL.map((c) => c.alinea), ["a", "b", "c", "d", "e", "f"]);
    // 7.6.6: o simplificado traz só "a" e "b"
    assert.deepEqual(CONTEUDO_RELATORIO_ANUAL.filter((c) => c.simplificado).map((c) => c.alinea), ["a", "b"]);
});

test("NR-07 7.6.6: simplificado é grau 1–2 com até 25 empregados, ou grau 3–4 com até 10", () => {
    assert.equal(relatorioSimplificado(1, 25), true);
    assert.equal(relatorioSimplificado(2, 26), false, "26 passa do limite do grau 2");
    assert.equal(relatorioSimplificado(3, 10), true);
    assert.equal(relatorioSimplificado(4, 11), false, "11 passa do limite do grau 4");
    assert.equal(relatorioSimplificado(3, 25), false, "o limite de 25 é só para graus 1 e 2");
    // sem grau ou sem número não se afirma: o relatório sai completo
    assert.equal(relatorioSimplificado(null, 5), false);
    assert.equal(relatorioSimplificado(1, null), false);
});

// ─── Exame clínico: periodicidade do 7.5.8-II ───────────────────────────────

test("NR-07 7.5.8-II: clínico anual para grupo com risco no PGR, bienal para os demais", () => {
    const comRisco = exameClinico(true);
    assert.equal(comRisco.periodicidadeMeses, 12);
    assert.match(comRisco.baseLegal, /7\.5\.8-II-a-1/);

    const semRisco = exameClinico(false);
    assert.equal(semRisco.periodicidadeMeses, 24, "alínea 'b': demais empregados, a cada dois anos");
    assert.match(semRisco.baseLegal, /7\.5\.8-II-b/);
});

test("pcmso: todo grupo recebe o clínico, e a periodicidade acompanha o inventário daquele grupo", () => {
    // g1 tem risco, g2 não
    const sugeridos = sugerirExames([risco("r1", "FISICO", "Calor", "g1")], ["g1", "g2"]);
    const clinicoG1 = sugeridos.find((s) => s.gheId === "g1" && /Avaliação clínica ocupacional/.test(s.exame));
    const clinicoG2 = sugeridos.find((s) => s.gheId === "g2" && /Avaliação clínica ocupacional/.test(s.exame));
    assert.equal(clinicoG1?.periodicidadeMeses, 12);
    assert.equal(clinicoG2?.periodicidadeMeses, 24);
    assert.equal(clinicoG1?.riscoId, null, "o clínico não pende de risco nenhum");
});

// ─── Audiometria: Anexo II ──────────────────────────────────────────────────

test("NR-07 Anexo II 4.1: audiometria na admissão, anual e na demissão — é o Anexo II, não o I", () => {
    const s = sugerirExames([risco("r1", "FISICO", "Ruído contínuo ou intermitente")], ["g1"]);
    const a = achar(s, /Audiometria/i);
    assert.ok(a, "ruído pede audiometria");
    assert.equal(a.periodicidadeMeses, 12);
    assert.equal(a.riscoId, "r1", "o exame fica ligado ao risco que o exige");
    assert.match(a.baseLegal, /Anexo II, item 4\.1/);
    assert.deepEqual(a.naturezas, ["ADMISSIONAL", "PERIODICO", "DEMISSIONAL"]);
    assert.match(a.observacoes ?? "", /120 dias/, "Anexo II, 4.1.1");

    // outro risco físico não pede audiometria: a regra é do perigo, não do tipo
    assert.equal(achar(sugerirExames([risco("r2", "FISICO", "Calor")], ["g1"]), /Audiometria/i), undefined);
});

// ─── Poeiras minerais: Anexo III ────────────────────────────────────────────

test("NR-07 Anexo III 3.1: espirometria é admissional e a cada DOIS anos, não anual", () => {
    const s = sugerirExames([risco("r1", "QUIMICO", "Poeira mineral (sílica)")], ["g1"]);
    const e = achar(s, /Espirometria/i);
    assert.ok(e);
    assert.equal(e.periodicidadeMeses, 24, "a cada dois anos");
    assert.match(e.baseLegal, /Anexo III, item 3\.1/);
    assert.deepEqual(e.naturezas, ["ADMISSIONAL", "PERIODICO"]);
});

test("NR-07 Anexo III Quadro 1: o RX de tórax não tem periodicidade fixa — depende de medição e anos de exposição", () => {
    const semMedicao = achar(sugerirExames([risco("r1", "QUIMICO", "Sílica cristalina")], ["g1"]), /Radiografia/i);
    assert.ok(semMedicao);
    assert.equal(semMedicao.periodicidadeMeses, null, "não cabe num número só");
    assert.match(semMedicao.periodicidadeTexto ?? "", /2 anos at[ée] 15 anos/, "linha 'sem avaliações quantitativas'");
    assert.match(semMedicao.baseLegal, /Anexo III, Quadro 1/);

    // com avaliação quantitativa do agente, o enquadramento é por faixa LSC × LEO
    const comMedicao = achar(
        sugerirExames([risco("r1", "QUIMICO", "Sílica cristalina", "g1", "0,06 mg/m³ — LEO 0,05 mg/m³")], ["g1"]),
        /Radiografia/i,
    );
    assert.ok(comMedicao);
    assert.match(comMedicao.periodicidadeTexto ?? "", /LSC . LEO/);
    assert.match(comMedicao.observacoes ?? "", /5 anos a anual/);
});

test("NR-07 Anexo III: poeira que não é sílica nem asbesto não herda o Quadro 1 sem classificação", () => {
    const rx = achar(sugerirExames([risco("r1", "QUIMICO", "Poeira de cimento")], ["g1"]), /Radiografia/i);
    assert.ok(rx);
    assert.equal(rx.periodicidadeMeses, null);
    assert.match(rx.periodicidadeTexto ?? "", /Quadro 1 ou o Quadro 2/);
    assert.match(rx.observacoes ?? "", /PNOS/, "Quadro 2: na admissão e a cada 5 anos");
});

// ─── Indicador biológico: 7.5.13 e 7.5.15 ───────────────────────────────────

test("NR-07 7.5.13: indicador biológico do Anexo I é semestral — e a periodicidade está no corpo, não no anexo", () => {
    const b = achar(sugerirExames([risco("r1", "QUIMICO", "Exposição a benzeno")], ["g1"]), /benzeno/i);
    assert.ok(b);
    assert.equal(b.periodicidadeMeses, 6);
    assert.match(b.baseLegal, /7\.5\.13/);
    assert.match(b.baseLegal, /Anexo I, Quadro 1/);
    assert.match(b.observacoes ?? "", /Anexo V/, "benzeno também é agente do Anexo V");
});

test("NR-07 7.5.15: exame do Quadro 1 do Anexo I NÃO é exigido no admissional, retorno, mudança de risco e demissional", () => {
    for (const perigo of ["Exposição a benzeno", "Chumbo inorgânico", "Vapores de tolueno"]) {
        const s = sugerirExames([risco("r", "QUIMICO", perigo)], ["g1"]);
        const ind = s.find((x) => /indicador biol[óo]gico|clínica dirigida e indicador/i.test(x.exame));
        assert.ok(ind, perigo);
        assert.deepEqual(ind.naturezas, ["PERIODICO"], `${perigo}: só no periódico (7.5.15)`);
    }
});

// ─── Riscos que não pedem exame ─────────────────────────────────────────────

test("risco de acidente sem regra própria não pede exame: é plano de ação do PGR, não exame", () => {
    assert.equal(riscoPedeExameEspecifico({ tipo: "ACIDENTE", perigo: "Queda de mesmo nível" }), false);
    assert.equal(riscoPedeExameEspecifico({ tipo: "ACIDENTE", perigo: "Trabalho em altura" }), true);
    assert.equal(riscoPedeExameEspecifico({ tipo: "ERGONOMICO", perigo: "Mobiliário inadequado" }), true);

    // e a sugestão não inventa exame para ele: só o clínico do grupo
    const s = sugerirExames([risco("r2", "ACIDENTE", "Queda de mesmo nível")], ["g1"]);
    assert.equal(s.length, 1);
    assert.match(s[0].exame, /Avaliação clínica ocupacional/);
});

test("aptidão de NR-35, NR-33 e NR-10 sai com a norma certa citada", () => {
    for (const [perigo, norma] of [
        ["Trabalho em altura", /NR-35/],
        ["Espaço confinado", /NR-33/],
        ["Eletricidade", /NR-10/],
    ] as const) {
        const s = sugerirExames([risco("r", "ACIDENTE", perigo)], ["g1"]);
        const ap = s.find((x) => /aptid[ãa]o/i.test(x.exame));
        assert.ok(ap, perigo);
        assert.match(ap.baseLegal, norma);
    }
});

// ─── Deduplicação e escopo por grupo ────────────────────────────────────────

test("dois riscos de ruído no mesmo grupo não geram duas audiometrias", () => {
    const s = sugerirExames([risco("r1", "FISICO", "Ruído contínuo"), risco("r2", "FISICO", "Ruído de impacto")], ["g1"]);
    assert.equal(s.filter((x) => /Audiometria/i.test(x.exame)).length, 1);
});

test("o mesmo perigo em dois grupos gera o exame em cada um", () => {
    const s = sugerirExames(
        [risco("r1", "FISICO", "Ruído contínuo", "g1"), risco("r2", "FISICO", "Ruído contínuo", "g2")],
        ["g1", "g2"],
    );
    const a = s.filter((x) => /Audiometria/i.test(x.exame));
    assert.equal(a.length, 2);
    assert.deepEqual(a.map((x) => x.gheId).sort(), ["g1", "g2"]);
});

test("toda sugestão sai com base legal preenchida — nenhuma regra sem fonte", () => {
    const todos = sugerirExames(
        [
            risco("r1", "FISICO", "Ruído contínuo"),
            risco("r2", "QUIMICO", "Sílica"),
            risco("r3", "QUIMICO", "Benzeno"),
            risco("r4", "ERGONOMICO", "Movimentos repetitivos"),
            risco("r5", "PSICOSSOCIAL", "Sobrecarga de trabalho"),
            risco("r6", "BIOLOGICO", "Contato com esgoto"),
            risco("r7", "ACIDENTE", "Trabalho em altura"),
            risco("r8", "FISICO", "Vibração de corpo inteiro"),
        ],
        ["g1"],
    );
    assert.ok(todos.length >= 9, `esperava várias sugestões, veio ${todos.length}`);
    for (const s of todos) {
        assert.ok(s.baseLegal && s.baseLegal.length > 8, `sem base legal: ${s.exame}`);
        assert.ok(s.naturezas.length > 0, `sem natureza: ${s.exame}`);
        // periodicidade: ou número, ou a regra escrita — nunca as duas vazias
        assert.ok(
            s.periodicidadeMeses !== null || !!s.periodicidadeTexto,
            `sem periodicidade nem regra: ${s.exame}`,
        );
    }
});

test("periodicidade em texto: o texto da norma vence o número quando existe", () => {
    assert.equal(periodicidadeEmTexto(12), "Anual");
    assert.equal(periodicidadeEmTexto(6), "Semestral");
    assert.equal(periodicidadeEmTexto(24), "Bienal");
    assert.equal(periodicidadeEmTexto(9), "A cada 9 meses");
    assert.equal(periodicidadeEmTexto(null), "Por evento");
    assert.equal(periodicidadeEmTexto(null, "Na admissão e a cada 5 anos"), "Na admissão e a cada 5 anos");
    assert.equal(periodicidadeEmTexto(12, "Conforme o Quadro 1"), "Conforme o Quadro 1");
});

// ─── Agravos à saúde: 7.5.4 "a" ─────────────────────────────────────────────

test("NR-07 7.5.4 'a': todo risco do inventário sai com os possíveis agravos nomeados", () => {
    const casos: [TipoRiscoSst, string, RegExp][] = [
        ["FISICO", "Ruído contínuo", /PAIR|audi/i],
        ["QUIMICO", "Poeira de sílica cristalina", /Silicose/i],
        ["QUIMICO", "Asbesto", /Mesotelioma|asbestose/i],
        ["QUIMICO", "Exposição a benzeno", /Benzenismo|leucemia/i],
        ["QUIMICO", "Chumbo inorgânico", /Saturnismo/i],
        ["FISICO", "Calor de fornos", /intermação|exaustão/i],
        ["FISICO", "Vibração de mãos e braços", /Raynaud/i],
        ["BIOLOGICO", "Contato com esgoto", /Leptospirose|hepatite/i],
        ["ERGONOMICO", "Movimentos repetitivos", /LER\/DORT|tenossinovite/i],
        ["PSICOSSOCIAL", "Sobrecarga de trabalho", /burnout|depress/i],
        ["ACIDENTE", "Trabalho em altura", /queda|NR-35/i],
        ["ACIDENTE", "Eletricidade", /Choque el[ée]trico|arco voltaico/i],
    ];
    for (const [tipo, perigo, esperado] of casos) {
        const texto = agravosPossiveis({ tipo, perigo });
        assert.match(texto, esperado, `${tipo} / ${perigo}`);
    }
});

test("agravos: perigo fora da tabela cai no texto do tipo, nunca em vazio", () => {
    for (const tipo of ["FISICO", "QUIMICO", "BIOLOGICO", "ERGONOMICO", "ACIDENTE", "PSICOSSOCIAL"] as TipoRiscoSst[]) {
        const texto = agravosPossiveis({ tipo, perigo: "Agente não catalogado xyz" });
        assert.ok(texto.length > 20, tipo);
    }
    // e o fallback de acidente diz que o controle não é por exame
    assert.match(agravosPossiveis({ tipo: "ACIDENTE", perigo: "Choque contra objeto" }), /plano de ação/i);
});

// ─── Citações de outras normas ──────────────────────────────────────────────

test("NR-35: a aptidão se apoia no 35.4.1.1 e no 35.4.1.2 'c', não no 35.4.1.3 (que é a consignação)", () => {
    const ap = sugerirExames([risco("r1", "ACIDENTE", "Trabalho em altura")], ["g1"]).find((s) => /altura/i.test(s.exame));
    assert.ok(ap);
    assert.match(ap.baseLegal, /35\.4\.1\.1/);
    assert.match(ap.baseLegal, /35\.4\.1\.2/);
    assert.doesNotMatch(ap.baseLegal, /35\.4\.1\.3 \(aptid/, "35.4.1.3 trata da consignação nos documentos funcionais");
});

test("NR-33: só a equipe de salvamento tem exigência expressa de aptidão (33.4.2)", () => {
    const ap = sugerirExames([risco("r1", "ACIDENTE", "Espaço confinado")], ["g1"]).find((s) => /confinado/i.test(s.exame));
    assert.ok(ap);
    assert.match(ap.baseLegal, /7\.5\.8-II-a-1/, "o exame do entrante se apoia na NR-07 e no risco do PGR");
    assert.match(ap.baseLegal, /33\.4\.2/);
    assert.match(ap.observacoes ?? "", /salvamento/);
});

test("NR-10: o item do exame de saúde mudou de número e a vigência entra na citação", () => {
    const ap = sugerirExames([risco("r1", "ACIDENTE", "Eletricidade")], ["g1"]).find((s) => /eletricidade/i.test(s.exame));
    assert.ok(ap);
    assert.match(ap.baseLegal, /10\.7\.5/);
    assert.match(ap.baseLegal, /01\/06\/2027/, "a redação nova só vige a partir dessa data");
});

test("NR-07 Anexo III 3.2 e 3.3: agente pulmonar que não é poeira mineral não vira espirometria periódica fixa", () => {
    const e = sugerirExames([risco("r1", "QUIMICO", "Fumos metálicos de solda")], ["g1"]).find((s) => /Espirometria/i.test(s.exame));
    assert.ok(e);
    assert.equal(e.periodicidadeMeses, null);
    assert.match(e.periodicidadeTexto ?? "", /sinais ou sintomas/i);
    assert.match(e.baseLegal, /Anexo III, item 3\.2/);
    assert.match(e.observacoes ?? "", /item 3\.3/, "proteção respiratória + histórico: admissional ou mudança de risco");
});

// ─── Código do eSocial na sugestão (Tabela 27) ──────────────────────────────

test("a sugestão já nasce com o código da Tabela 27, para o S-2220 não ficar pendente", () => {
    const sugestoes = sugerirExames(
        [
            risco("r1", "FISICO", "Ruído contínuo"),
            risco("r2", "QUIMICO", "Poeira de sílica"),
            risco("r3", "ERGONOMICO", "Levantamento manual de cargas"),
            risco("r4", "PSICOSSOCIAL", "Pressão por metas"),
        ],
        ["g1"],
    );
    const codigo = (parte: string) => sugestoes.find((s) => s.exame.includes(parte))?.codigoProcedimento;
    assert.equal(codigo("Avaliação clínica ocupacional"), "0295");
    assert.equal(codigo("Audiometria"), "0281");
    assert.equal(codigo("Espirometria"), "1057");
    assert.equal(codigo("Radiografia de tórax"), "1415");
    assert.equal(codigo("osteomuscular"), "0292");
    assert.equal(codigo("saúde mental"), "0289");
    // todo código sugerido tem de existir na tabela oficial
    for (const s of sugestoes) {
        if (s.codigoProcedimento) {
            assert.ok(procedimentoExiste(s.codigoProcedimento), `${s.exame}: código ${s.codigoProcedimento} fora da Tabela 27`);
        }
    }
});

test("indicador biológico do Anexo I fica sem código: ele varia por substância", () => {
    const [chumbo] = sugerirExames([risco("r1", "QUIMICO", "Chumbo inorgânico")], ["g1"]).filter((s) =>
        s.exame.includes("Indicador biológico"),
    );
    assert.equal(chumbo.codigoProcedimento, null);

    const [benzeno] = sugerirExames([risco("r2", "QUIMICO", "Benzeno")], ["g1"]).filter((s) => s.exame.includes("benzeno"));
    assert.equal(benzeno.codigoProcedimento, "0130", "ácido trans,trans-mucônico");
});

// ─── Atividades críticas (NR-07, item 7.5.3) ───────────────────────────────

test("a atividade crítica sai do inventário, com o perigo que a revelou", () => {
    const r = atividadesCriticasDoInventario([
        { perigo: "Trabalho em altura em telhado", fonteGeradora: null },
        { perigo: "Choque elétrico na manutenção", fonteGeradora: "Painel elétrico" },
    ]);
    const rotulos = r.map((x) => x.atividade.rotulo);
    assert.ok(rotulos.some((t) => /altura/i.test(t)));
    assert.ok(rotulos.some((t) => /instalações elétricas/i.test(t)));
    assert.ok(!rotulos.some((t) => /confinado/i.test(t)), "sem espaço confinado no inventário, não entra");
    assert.ok(!rotulos.some((t) => /hiperbár/i.test(t)));
    assert.match(r.find((x) => /altura/i.test(x.atividade.rotulo))!.motivo, /Trabalho em altura em telhado/);
});

test("a atividade crítica também é reconhecida pela fonte geradora", () => {
    const r = atividadesCriticasDoInventario([{ perigo: "Prensagem de chapa", fonteGeradora: "Ponte rolante do galpão" }]);
    assert.ok(r.some((x) => /movimentação de carga/i.test(x.atividade.rotulo)));
});

test("o gatilho da atividade crítica ignora acento e caixa", () => {
    const com = atividadesCriticasDoInventario([{ perigo: "Entrada em Espaço Confinado", fonteGeradora: null }]);
    const sem = atividadesCriticasDoInventario([{ perigo: "entrada em espaco confinado", fonteGeradora: null }]);
    assert.ok(com.some((x) => /confinado/i.test(x.atividade.rotulo)));
    assert.deepEqual(com.map((x) => x.atividade.rotulo), sem.map((x) => x.atividade.rotulo));
});

test("inventário vazio não gera atividade crítica nenhuma", () => {
    assert.deepEqual(atividadesCriticasDoInventario([]), []);
});

test("toda atividade crítica diz o que investigar e cita a base", () => {
    for (const a of ATIVIDADES_CRITICAS) {
        assert.ok(a.investigar.length > 60, `${a.rotulo} sem o que investigar`);
        assert.match(a.base, /NR-\d{2}/, `${a.rotulo} sem base normativa`);
        assert.ok(a.termos.length > 0, `${a.rotulo} sem gatilho`);
        // o gatilho é comparado sem acento e em minúsculas: um termo com
        // acento nunca casaria
        for (const t of a.termos) assert.equal(t, t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(), `gatilho mal escrito: ${t}`);
    }
    const altura = ATIVIDADES_CRITICAS.find((a) => /altura/i.test(a.rotulo))!;
    assert.match(altura.base, /35\.4\.4/, "a NR-35 manda avaliar a aptidão e consigná-la no ASO");
    const confinado = ATIVIDADES_CRITICAS.find((a) => /confinado/i.test(a.rotulo))!;
    assert.match(confinado.base, /33\.3\.4\.1/);
    const eletric = ATIVIDADES_CRITICAS.find((a) => /elétric/i.test(a.rotulo))!;
    assert.match(eletric.base, /10\.7\.5/);
});

// ─── Quadro geral de exames ────────────────────────────────────────────────

test("o quadro geral põe o exame de todos antes do exame de função", () => {
    const g = gradeDeExames([
        {
            exame: "Audiometria",
            naturezas: ["ADMISSIONAL", "PERIODICO"],
            periodicidadeMeses: 12,
            periodicidadeTexto: null,
            obrigatorio: true,
            baseLegal: "NR-07, Anexo II",
            ghe: { setor: "Produção", cargo: "Operador" },
        },
        {
            exame: "Exame clínico",
            naturezas: ["ADMISSIONAL", "PERIODICO", "DEMISSIONAL"],
            periodicidadeMeses: 12,
            periodicidadeTexto: null,
            obrigatorio: true,
            baseLegal: "NR-07, item 7.5.6",
            ghe: null,
        },
        {
            exame: "Acuidade visual",
            naturezas: ["PERIODICO"],
            periodicidadeMeses: null,
            periodicidadeTexto: "a critério do médico",
            obrigatorio: false,
            baseLegal: null,
            ghe: { setor: "Produção", cargo: "Operador" },
        },
    ]);
    assert.deepEqual(g.map((l) => l.exame), ["Exame clínico", "Acuidade visual", "Audiometria"]);
    assert.equal(g[0].publico, "Todos os trabalhadores");
    assert.equal(g[1].publico, "Produção / Operador");
    assert.equal(g[1].periodicidade, "a critério do médico");
    assert.equal(g[1].obrigatorio, false);
    assert.ok(g[2].naturezas.includes("ADMISSIONAL"));
});
