/**
 * PCA — Programa de Conservação Auditiva.
 *
 * Duas fontes, lidas do texto oficial, sustentam este módulo:
 *
 *   NR-15, Anexo 1 + NR-09, item 9.6.1 "c"
 *     Quem entra no programa: o empregado exposto a ruído acima do nível de
 *     ação, que é a METADE DA DOSE (NR-09, 9.6.1 "c"). A dose sai do Quadro
 *     do Anexo 1 da NR-15 (85 dB(A) = 8 h; cada 5 dB a mais, metade do tempo).
 *
 *   NR-07, Anexo II
 *     O que se faz com ele: audiometria de referência e sequenciais na
 *     admissão, anualmente e na demissão (item 4.1), com o registro mínimo do
 *     item 3.5 e a interpretação do item 5. A conclusão — diagnóstico,
 *     aptidão — é do médico do trabalho (item 6). O sistema PROPÕE a
 *     classificação pelos critérios numéricos do anexo; não diagnostica.
 */

import type { OrdemExameSst, ResultadoEsocialSst } from "@prisma/client";

/** "PCA-2026-0001" */
export const formatarCodigo = (ano: number, sequencial: number) => `PCA-${ano}-${String(sequencial).padStart(4, "0")}`;

// ── dose de ruído ────────────────────────────────────────────────────────

/** NR-15, Anexo 1: nível dB(A) → máxima exposição diária permissível, em minutos. */
export const QUADRO_RUIDO_NR15: readonly (readonly [number, number])[] = [
    [85, 480],
    [86, 420],
    [87, 360],
    [88, 300],
    [89, 270],
    [90, 240],
    [91, 210],
    [92, 180],
    [93, 160],
    [94, 135],
    [95, 120],
    [96, 105],
    [98, 75],
    [100, 60],
    [102, 45],
    [104, 35],
    [105, 30],
    [106, 25],
    [108, 20],
    [110, 15],
    [112, 10],
    [114, 8],
    [115, 7],
];

export const LIMITE_RUIDO_DB = 85;
export const TETO_RUIDO_DB = 115;
const JORNADA_BASE_MIN = 480;

/** NR-09, item 9.6.1, alínea "c": nível de ação do ruído é a metade da dose. */
export const NIVEL_DE_ACAO_DOSE = 0.5;

/**
 * Máxima exposição diária permissível para o nível, em minutos.
 * Item 4 do Anexo 1: nível intermediário usa o imediatamente mais elevado do
 * quadro. Acima de 115 dB(A) não há exposição permitida sem proteção
 * (item 5): devolve 0.
 */
export function tempoMaximoMinutos(nivel: number): number {
    if (nivel > TETO_RUIDO_DB) return 0;
    const linha = QUADRO_RUIDO_NR15.find(([n]) => n >= nivel);
    return linha ? linha[1] : JORNADA_BASE_MIN;
}

/**
 * Dose diária (1,0 = 100% = limite de tolerância) para um nível equivalente
 * normalizado a 8 h — a intensidade que o inventário do PGR guarda.
 *
 * Do quadro, quando o nível é de 85 dB(A) para cima. Abaixo disso o Anexo 1
 * não fixa tempo, mas o próprio quadro mostra a regra que o gera — dobra a
 * dose a cada 5 dB (85→8 h, 90→4 h, 95→2 h, 100→1 h) —, e é ela que dá o
 * nível de ação: metade da dose a 80 dB(A).
 */
export function doseDoNivel(nivel: number): number {
    if (nivel >= LIMITE_RUIDO_DB) {
        const t = tempoMaximoMinutos(nivel);
        return t === 0 ? Infinity : JORNADA_BASE_MIN / t;
    }
    return 2 ** ((nivel - LIMITE_RUIDO_DB) / 5);
}

/**
 * NR-15, Anexo 1, item 6: com vários períodos a níveis diferentes, soma-se
 * C/T de cada um; acima de 1 a exposição passa do limite.
 */
export function doseCombinada(periodos: { nivel: number; minutos: number }[]): number {
    return periodos.reduce((soma, p) => {
        if (p.minutos <= 0) return soma;
        if (p.nivel < LIMITE_RUIDO_DB) return soma + (p.minutos / JORNADA_BASE_MIN) * doseDoNivel(p.nivel);
        const t = tempoMaximoMinutos(p.nivel);
        return soma + (t === 0 ? Infinity : p.minutos / t);
    }, 0);
}

export type SituacaoDaExposicao = "ABAIXO_DO_NIVEL_DE_ACAO" | "ACIMA_DO_NIVEL_DE_ACAO" | "ACIMA_DO_LIMITE";

export const ROTULO_EXPOSICAO_RUIDO: Record<SituacaoDaExposicao, string> = {
    ABAIXO_DO_NIVEL_DE_ACAO: "Abaixo do nível de ação",
    ACIMA_DO_NIVEL_DE_ACAO: "Acima do nível de ação",
    ACIMA_DO_LIMITE: "Acima do limite de tolerância",
};

/**
 * "Acima" do nível de ação é estritamente maior que a metade da dose, como
 * diz o item 2 do Anexo II da NR-07 ("acima dos níveis de ação") e o 9.6.1.2
 * da NR-09 ("o valor acima do qual").
 */
export function situacaoDaExposicao(dose: number): SituacaoDaExposicao {
    if (dose > 1) return "ACIMA_DO_LIMITE";
    if (dose > NIVEL_DE_ACAO_DOSE) return "ACIMA_DO_NIVEL_DE_ACAO";
    return "ABAIXO_DO_NIVEL_DE_ACAO";
}

/** Entra na população do PCA quem está exposto acima do nível de ação. */
export const entraNoPca = (nivel: number) => situacaoDaExposicao(doseDoNivel(nivel)) !== "ABAIXO_DO_NIVEL_DE_ACAO";

/** Em porcentagem, para a tela: 1 casa decimal. */
export const dosePorCento = (dose: number) => (Number.isFinite(dose) ? `${(dose * 100).toFixed(0)}%` : "acima de 115 dB(A)");

// ── audiograma ───────────────────────────────────────────────────────────

/** NR-07, Anexo II, item 3.6: via aérea sempre nestas frequências (Hz). */
export const FREQUENCIAS_AEREA = [500, 1000, 2000, 3000, 4000, 6000, 8000] as const;
/** Item 3.6.1: via óssea quando há alteração na via aérea. */
export const FREQUENCIAS_OSSEA = [500, 1000, 2000, 3000, 4000] as const;
export type Orelha = "OD" | "OE";
export const ORELHAS: Orelha[] = ["OD", "OE"];
export const ROTULO_ORELHA: Record<Orelha, string> = { OD: "Orelha direita", OE: "Orelha esquerda" };

/** Limiares por frequência, em dB (NA). A chave é a frequência em Hz, como texto, para atravessar o JSON do banco. */
export type LimiaresDaOrelha = Record<string, number>;
export interface Limiares {
    aerea: Record<Orelha, LimiaresDaOrelha>;
    ossea: Record<Orelha, LimiaresDaOrelha>;
}

export const LIMIAR_ACEITAVEL = 25; // item 5.1
const LIMIAR_MIN = -10;
const LIMIAR_AEREA_MAX = 120;
const LIMIAR_OSSEA_MAX = 90;

export const limiaresVazios = (): Limiares => ({ aerea: { OD: {}, OE: {} }, ossea: { OD: {}, OE: {} } });

/**
 * Lê os limiares que chegam de um formulário ou do banco. Recusa o que não é
 * número inteiro plausível em dB (NA) e exige as sete frequências da via
 * aérea nas duas orelhas (item 3.6: "sempre").
 */
export function validarLimiares(bruto: unknown): { ok: true; limiares: Limiares } | { ok: false; erros: string[] } {
    const erros: string[] = [];
    const limiares = limiaresVazios();
    const raiz = (bruto ?? {}) as Partial<Record<"aerea" | "ossea", Partial<Record<Orelha, Record<string, unknown>>>>>;

    for (const via of ["aerea", "ossea"] as const) {
        const freqs = via === "aerea" ? FREQUENCIAS_AEREA : FREQUENCIAS_OSSEA;
        const max = via === "aerea" ? LIMIAR_AEREA_MAX : LIMIAR_OSSEA_MAX;
        for (const orelha of ORELHAS) {
            const origem = raiz[via]?.[orelha] ?? {};
            for (const f of freqs) {
                const v = origem[String(f)];
                if (v === undefined || v === null || v === "") {
                    if (via === "aerea") erros.push(`Via aérea, ${ROTULO_ORELHA[orelha].toLowerCase()}, ${f} Hz: informe o limiar (item 3.6).`);
                    continue;
                }
                const n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
                if (!Number.isInteger(n) || n < LIMIAR_MIN || n > max) {
                    erros.push(`Via ${via === "aerea" ? "aérea" : "óssea"}, ${ROTULO_ORELHA[orelha].toLowerCase()}, ${f} Hz: o limiar deve ser um número inteiro de ${LIMIAR_MIN} a ${max} dB (NA).`);
                    continue;
                }
                limiares[via][orelha][String(f)] = n;
            }
        }
    }
    return erros.length ? { ok: false, erros } : { ok: true, limiares };
}

const lim = (o: LimiaresDaOrelha, f: number) => o[String(f)];
const media = (o: LimiaresDaOrelha, fs: readonly number[]) => fs.reduce((s, f) => s + lim(o, f), 0) / fs.length;

const GRUPO_AGUDO = [3000, 4000, 6000] as const;
const GRUPO_GRAVE = [500, 1000, 2000] as const;
const FORA_DO_ENTALHE = [500, 1000, 2000, 8000] as const;

export type ClasseDaOrelha = "NORMAL" | "SUGESTIVO_PAINPSE" | "ALTERADO_NAO_SUGESTIVO";

export const ROTULO_CLASSE_ORELHA: Record<ClasseDaOrelha, string> = {
    NORMAL: "Dentro dos limites aceitáveis",
    SUGESTIVO_PAINPSE: "Sugestivo de PAINPSE",
    ALTERADO_NAO_SUGESTIVO: "Alterado, não sugestivo de PAINPSE",
};

export interface ClassificacaoDaOrelha {
    classe: ClasseDaOrelha;
    motivo: string;
}

/**
 * Item 5.1: normal é limiar ≤ 25 dB (NA) em TODAS as frequências examinadas.
 * Item 5.2: sugestivo de PAINPSE é limiar > 25 dB em 3.000, 4.000 e/ou
 * 6.000 Hz e mais elevado que nas outras frequências testadas. Lido assim:
 * a frequência do grupo que passa de 25 dB tem de superar também as de
 * 500, 1.000, 2.000 e 8.000 Hz — o "entalhe" — estando estas comprometidas
 * ou não. Item 5.2.1: o que não se enquadra no 5.2 não é sugestivo.
 */
export function classificarOrelha(aerea: LimiaresDaOrelha): ClassificacaoDaOrelha {
    const todas = FREQUENCIAS_AEREA.map((f) => lim(aerea, f));
    if (todas.every((v) => v <= LIMIAR_ACEITAVEL)) {
        return { classe: "NORMAL", motivo: `Limiares até ${LIMIAR_ACEITAVEL} dB (NA) em todas as frequências (item 5.1).` };
    }

    const maxFora = Math.max(...FORA_DO_ENTALHE.map((f) => lim(aerea, f)));
    const entalhe = GRUPO_AGUDO.filter((f) => lim(aerea, f) > LIMIAR_ACEITAVEL && lim(aerea, f) > maxFora);
    if (entalhe.length) {
        return {
            classe: "SUGESTIVO_PAINPSE",
            motivo: `Limiar acima de ${LIMIAR_ACEITAVEL} dB (NA) em ${entalhe.map((f) => `${f} Hz`).join(", ")}, mais elevado que nas demais frequências (item 5.2).`,
        };
    }
    const alteradas = FREQUENCIAS_AEREA.filter((f) => lim(aerea, f) > LIMIAR_ACEITAVEL).map((f) => `${f} Hz`);
    return {
        classe: "ALTERADO_NAO_SUGESTIVO",
        motivo: `Limiar acima de ${LIMIAR_ACEITAVEL} dB (NA) em ${alteradas.join(", ")}, sem o padrão do item 5.2 (item 5.2.1).`,
    };
}

export type EvolucaoDaOrelha = "SEM_ALTERACAO_SIGNIFICATIVA" | "DESENCADEAMENTO" | "AGRAVAMENTO" | "REFERENCIA_NAO_PAINPSE";

export const ROTULO_EVOLUCAO: Record<EvolucaoDaOrelha, string> = {
    SEM_ALTERACAO_SIGNIFICATIVA: "Sem alteração significativa",
    DESENCADEAMENTO: "Sugestivo de desencadeamento de PAINPSE",
    AGRAVAMENTO: "Sugestivo de agravamento de PAINPSE",
    REFERENCIA_NAO_PAINPSE: "Referência alterada fora do padrão PAINPSE — avaliação médica",
};

export interface ComparacaoDaOrelha {
    evolucao: EvolucaoDaOrelha;
    /** os critérios numéricos que dispararam, com os números */
    criterios: string[];
}

/**
 * Compara o exame sequencial com o de referência, orelha a orelha. A piora é
 * limiar sequencial MENOS limiar de referência (limiar maior = audição pior);
 * melhora não aciona critério.
 *
 *  • Referência normal (5.3 e 5.3.1) → desencadeamento se a média de 3, 4 e
 *    6 kHz piorou 10 dB ou mais, ou se alguma dessas três piorou 15 dB ou mais.
 *  • Referência já sugestiva de PAINPSE (5.4) → agravamento se a média de
 *    500/1.000/2.000 Hz ou a de 3/4/6 kHz piorou 10 dB ou mais, ou se uma
 *    frequência isolada piorou 15 dB ou mais.
 *  • Referência alterada sem o padrão PAINPSE: o Anexo não fixa critério de
 *    evolução (é o caso do item 10), então o sistema não conclui.
 */
export function compararOrelha(referencia: LimiaresDaOrelha, sequencial: LimiaresDaOrelha): ComparacaoDaOrelha {
    const classeRef = classificarOrelha(referencia).classe;
    if (classeRef === "ALTERADO_NAO_SUGESTIVO") {
        return { evolucao: "REFERENCIA_NAO_PAINPSE", criterios: ["O Anexo II não fixa critério numérico de evolução para este caso (item 10): decisão do médico do trabalho."] };
    }

    const criterios: string[] = [];
    const piora = (f: number) => lim(sequencial, f) - lim(referencia, f);
    const difAgudo = media(sequencial, GRUPO_AGUDO) - media(referencia, GRUPO_AGUDO);
    const difGrave = media(sequencial, GRUPO_GRAVE) - media(referencia, GRUPO_GRAVE);

    if (classeRef === "NORMAL") {
        if (difAgudo >= 10) criterios.push(`média de 3.000, 4.000 e 6.000 Hz piorou ${difAgudo.toFixed(1)} dB (critério “a” do item 5.3: 10 dB ou mais)`);
        for (const f of GRUPO_AGUDO) {
            if (piora(f) >= 15) criterios.push(`${f} Hz piorou ${piora(f)} dB (critério “b” do item 5.3: 15 dB ou mais)`);
        }
        return { evolucao: criterios.length ? "DESENCADEAMENTO" : "SEM_ALTERACAO_SIGNIFICATIVA", criterios };
    }

    if (difGrave >= 10) criterios.push(`média de 500, 1.000 e 2.000 Hz piorou ${difGrave.toFixed(1)} dB (critério “a” do item 5.4: 10 dB ou mais)`);
    if (difAgudo >= 10) criterios.push(`média de 3.000, 4.000 e 6.000 Hz piorou ${difAgudo.toFixed(1)} dB (critério “a” do item 5.4: 10 dB ou mais)`);
    for (const f of FREQUENCIAS_AEREA) {
        if (piora(f) >= 15) criterios.push(`${f} Hz piorou ${piora(f)} dB (critério “b” do item 5.4: 15 dB ou mais)`);
    }
    return { evolucao: criterios.length ? "AGRAVAMENTO" : "SEM_ALTERACAO_SIGNIFICATIVA", criterios };
}

export interface InterpretacaoDaAudiometria {
    orelhas: Record<Orelha, { classificacao: ClassificacaoDaOrelha; comparacao: ComparacaoDaOrelha | null }>;
    /** Item 5.5.1: o sequencial que mostra desencadeamento ou agravamento vira o novo exame de referência. */
    viraReferencia: boolean;
    /** leitura do exame complementar para o 7.6.2 "c" */
    interpretacao: "NORMAL" | "ALTERADO";
    /** indResult do S-2220, como proposta (o dado é sigilo médico — decisão e envio são do médico) */
    resultadoEsocial: ResultadoEsocialSst;
    /** deve entrar no relatório analítico do PCMSO como caso (item 9 "b") */
    casoParaRelatorio: boolean;
}

/**
 * Interpreta o exame atual diante do de referência. `referencia` vazio =
 * este é o exame de referência (item 4.3.1 "a").
 *
 * indResult (MOS do S-2220, item 1.6): "estável" e "agravamento" só existem na
 * segunda avaliação de um exame que já estava alterado.
 */
export function interpretarAudiometria(atual: Limiares, referencia: Limiares | null): InterpretacaoDaAudiometria {
    const orelhas = {} as InterpretacaoDaAudiometria["orelhas"];
    for (const o of ORELHAS) {
        orelhas[o] = {
            classificacao: classificarOrelha(atual.aerea[o]),
            comparacao: referencia ? compararOrelha(referencia.aerea[o], atual.aerea[o]) : null,
        };
    }

    const algumaAlterada = ORELHAS.some((o) => orelhas[o].classificacao.classe !== "NORMAL");
    const evolucoes = referencia ? ORELHAS.map((o) => orelhas[o].comparacao!.evolucao) : [];
    const houveEvolucao = evolucoes.some((e) => e === "DESENCADEAMENTO" || e === "AGRAVAMENTO");
    const referenciaAlterada = referencia ? ORELHAS.some((o) => classificarOrelha(referencia.aerea[o]).classe !== "NORMAL") : false;

    let resultadoEsocial: ResultadoEsocialSst;
    if (referencia && referenciaAlterada) resultadoEsocial = evolucoes.includes("AGRAVAMENTO") ? "AGRAVAMENTO" : "ESTAVEL";
    else resultadoEsocial = algumaAlterada || houveEvolucao ? "ALTERADO" : "NORMAL";

    return {
        orelhas,
        viraReferencia: houveEvolucao,
        interpretacao: algumaAlterada || houveEvolucao ? "ALTERADO" : "NORMAL",
        resultadoEsocial,
        casoParaRelatorio: houveEvolucao || ORELHAS.some((o) => orelhas[o].classificacao.classe === "SUGESTIVO_PAINPSE"),
    };
}

/** O exame que vale como referência: o mais recente marcado como INICIAL (4.3.1). */
export function ordemDoNovoExame(temReferencia: boolean): OrdemExameSst {
    return temReferencia ? "SEQUENCIAL" : "INICIAL";
}

// ── periodicidade (item 4.1) ─────────────────────────────────────────────

export type SituacaoDaPeriodicidade = "SEM_EXAME" | "EM_DIA" | "VENCE_LOGO" | "VENCIDA";

export const ROTULO_PERIODICIDADE: Record<SituacaoDaPeriodicidade, string> = {
    SEM_EXAME: "Sem audiometria",
    EM_DIA: "Em dia",
    VENCE_LOGO: "Vence em 30 dias",
    VENCIDA: "Vencida",
};

/** Item 4.1 "b": anualmente. Conta-se a partir do último exame. */
export function proximaAudiometria(ultimo: Date): Date {
    const d = new Date(ultimo);
    d.setFullYear(d.getFullYear() + 1);
    return d;
}

export function situacaoDaPeriodicidade(ultimo: Date | null, agora: Date): SituacaoDaPeriodicidade {
    if (!ultimo) return "SEM_EXAME";
    const proxima = proximaAudiometria(ultimo).getTime();
    if (agora.getTime() > proxima) return "VENCIDA";
    return proxima - agora.getTime() <= 30 * 86_400_000 ? "VENCE_LOGO" : "EM_DIA";
}

/** Item 4.1.1: na demissão vale exame feito até 120 dias antes do fim do contrato. */
export function demissionalAceito(exame: Date, demissao: Date): boolean {
    const dias = (demissao.getTime() - exame.getTime()) / 86_400_000;
    return dias >= 0 && dias <= 120;
}

// ── registro mínimo (itens 3.1 a 3.6) ────────────────────────────────────

export interface RegistroDaAudiometria {
    dataExame: Date;
    repousoHoras: number | null;
    cabinaConforme: boolean | null;
    audiometroFabricante: string | null;
    audiometroModelo: string | null;
    afericaoAcusticaEm: Date | null;
    profissionalNome: string | null;
    profissionalRegistro: string | null;
    limiares: Limiares;
    justificativaSemViaOssea: string | null;
}

export const REPOUSO_MINIMO_HORAS = 14; // item 3.4

/**
 * O que falta no registro para ele atender o Anexo II. Cada pendência cita o
 * item. O exame sem o mínimo do 3.5 não deveria virar referência de ninguém.
 */
export function pendenciasDoRegistro(r: RegistroDaAudiometria): string[] {
    const p: string[] = [];
    if (r.repousoHoras === null) p.push("Registre o tempo de repouso auditivo cumprido (itens 3.4 e 3.5 “c”).");
    else if (r.repousoHoras < REPOUSO_MINIMO_HORAS) p.push(`Repouso auditivo de ${r.repousoHoras} h, abaixo das ${REPOUSO_MINIMO_HORAS} h do item 3.4.`);

    if (r.cabinaConforme === null) p.push("Informe se o exame foi feito em cabina ou ambiente que atende a ISO 8253-1 (itens 3.1 e 3.1.1).");
    else if (!r.cabinaConforme) p.push("Exame fora de cabina/ambiente conforme a ISO 8253-1: o item 3.2.1.1 exige verificar a viabilidade com dois indivíduos de limiares conhecidos.");

    if (!r.audiometroFabricante?.trim() || !r.audiometroModelo?.trim()) p.push("Informe fabricante e modelo do audiômetro (item 3.5 “d”).");
    if (!r.afericaoAcusticaEm) p.push("Informe a data da última aferição acústica do audiômetro (item 3.5 “d”).");
    else {
        const limite = proximaAudiometria(r.afericaoAcusticaEm);
        if (r.dataExame.getTime() > limite.getTime()) p.push("A aferição acústica do audiômetro tinha mais de um ano na data do exame; o item 3.2, “I”, exige aferição anual.");
    }

    if (!r.profissionalNome?.trim() || !r.profissionalRegistro?.trim()) {
        p.push("Informe nome e registro no conselho de quem executou o exame — médico ou fonoaudiólogo (itens 3.3 e 3.5 “f”).");
    }

    const alterada = ORELHAS.some((o) => classificarOrelha(r.limiares.aerea[o]).classe !== "NORMAL");
    if (alterada) {
        const osseaCompleta = ORELHAS.every((o) => FREQUENCIAS_OSSEA.every((f) => lim(r.limiares.ossea[o], f) !== undefined));
        if (!osseaCompleta && !r.justificativaSemViaOssea?.trim()) {
            p.push("Via aérea alterada: faça a via óssea (500 a 4.000 Hz) ou registre a avaliação do profissional que a dispensa (item 3.6.1).");
        }
    }
    return p;
}

// ── qual exame é a referência ────────────────────────────────────────────

export interface ExameParaReferencia {
    id: string;
    dataExame: Date;
    limiares: Limiares;
}

/**
 * Item 5.5: o exame de referência permanece até que um sequencial mostre
 * desencadeamento ou agravamento (5.5.1), e este passa a ser o novo.
 * Percorre o histórico em ordem de data e devolve a referência vigente
 * antes de `antesDe` (ou a vigente hoje, sem a data). Sem exame anterior,
 * devolve null: o próximo é o de referência (item 4.3.1 "a").
 */
export function referenciaVigente(exames: ExameParaReferencia[], antesDe?: Date): ExameParaReferencia | null {
    const ordenados = [...exames].sort((a, b) => a.dataExame.getTime() - b.dataExame.getTime()).filter((e) => !antesDe || e.dataExame.getTime() < antesDe.getTime());
    let referencia: ExameParaReferencia | null = null;
    for (const e of ordenados) {
        if (!referencia) {
            referencia = e;
            continue;
        }
        if (interpretarAudiometria(e.limiares, referencia.limiares).viraReferencia) referencia = e;
    }
    return referencia;
}

// ── histórico de um trabalhador ──────────────────────────────────────────

export interface AudiometriaDoHistorico extends ExameParaReferencia {
    natureza?: string;
}

export interface LeituraDaAudiometria {
    id: string;
    /** o exame de referência contra o qual este foi comparado; null = ele é a referência */
    referenciaId: string | null;
    ordem: OrdemExameSst;
    interpretacao: InterpretacaoDaAudiometria;
}

/**
 * Lê o histórico inteiro de um trabalhador em ordem de data. Cada exame é
 * comparado com a referência vigente NA DATA dele (5.5): quem corrige uma data
 * ou lança um exame antigo depois não deixa conclusão velha no meio.
 */
export function analisarHistorico(exames: ExameParaReferencia[]): LeituraDaAudiometria[] {
    const ordenados = [...exames].sort((a, b) => a.dataExame.getTime() - b.dataExame.getTime());
    return ordenados.map((e, i) => {
        const anteriores = ordenados.slice(0, i);
        const ref = anteriores.length ? referenciaVigente(anteriores) : null;
        return {
            id: e.id,
            referenciaId: ref?.id ?? null,
            ordem: ordemDoNovoExame(ref !== null),
            interpretacao: interpretarAudiometria(e.limiares, ref?.limiares ?? null),
        };
    });
}

// ── quem entra no programa ───────────────────────────────────────────────

export interface RiscoParaPopulacao {
    codigoAgenteNocivo: string | null;
    /** a intensidade medida; para ruído, o nível de exposição normalizado (NEN) em dB(A) */
    intensidade: number | null;
}

export type EnquadramentoDoGrupo =
    | { tipo: "SEM_RUIDO" }
    /** há risco de ruído no inventário, mas sem o nível: não dá para decidir pela dose */
    | { tipo: "RUIDO_SEM_NIVEL" }
    | { tipo: "ABAIXO"; nivel: number; dose: number }
    | { tipo: "ENTRA"; nivel: number; dose: number; situacao: SituacaoDaExposicao };

/**
 * Enquadra um grupo homogêneo: usa o pior nível de ruído entre os riscos do
 * grupo. O nível ausente NÃO é tratado como "abaixo": o grupo aparece como
 * pendência, porque excluí-lo do programa por falta de dado esconde exposição.
 */
export function enquadrarGrupo(riscos: RiscoParaPopulacao[], codigoRuido: string): EnquadramentoDoGrupo {
    const deRuido = riscos.filter((r) => r.codigoAgenteNocivo === codigoRuido);
    if (!deRuido.length) return { tipo: "SEM_RUIDO" };
    const niveis = deRuido.map((r) => r.intensidade).filter((n): n is number => n !== null && Number.isFinite(n));
    if (!niveis.length) return { tipo: "RUIDO_SEM_NIVEL" };
    const nivel = Math.max(...niveis);
    const dose = doseDoNivel(nivel);
    const situacao = situacaoDaExposicao(dose);
    return situacao === "ABAIXO_DO_NIVEL_DE_ACAO" ? { tipo: "ABAIXO", nivel, dose } : { tipo: "ENTRA", nivel, dose, situacao };
}
