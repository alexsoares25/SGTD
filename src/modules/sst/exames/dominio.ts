import type { AptidaoSst, EspecieExameSst, InterpretacaoExameSst, TipoExameSst } from "@prisma/client";

/**
 * Exames realizados e ASO (NR-07), sem banco.
 *
 * FONTE: NR-07 atualizada 2022 (Portaria SEPRT 6.734/2020, alterada pela
 * Portaria MTP 567/2022), texto oficial do Ministério do Trabalho. Os prazos
 * daqui estão no corpo da norma:
 *
 *   7.5.8-I   admissional: antes de o empregado assumir as atividades
 *   7.5.9     retorno ao trabalho: ausência igual ou maior que 30 dias por
 *             doença ou acidente, de natureza ocupacional ou não, e antes de
 *             reassumir
 *   7.5.10    mudança de risco: antes da data da mudança
 *   7.5.11    demissional: até 10 dias do término do contrato, dispensável se
 *             o clínico mais recente tiver menos de 135 dias (grau de risco
 *             1 e 2) ou menos de 90 dias (grau 3 e 4)
 *   7.5.19.1  o que o ASO tem de conter, alíneas "a" a "g"
 *   7.6.2     o que o relatório anual conta, alíneas "a" a "f"
 *
 * As contagens do relatório moram aqui, e não na consulta, porque são a
 * parte que o fiscal confere e que precisa de teste.
 */

export const ROTULO_ESPECIE: Record<EspecieExameSst, string> = {
    CLINICO: "Exame clínico",
    COMPLEMENTAR: "Exame complementar",
};
export const ESPECIES = Object.keys(ROTULO_ESPECIE) as EspecieExameSst[];

export const ROTULO_APTIDAO: Record<AptidaoSst, string> = {
    APTO: "Apto",
    APTO_COM_RESTRICAO: "Apto com restrição",
    INAPTO: "Inapto",
};
export const APTIDOES = Object.keys(ROTULO_APTIDAO) as AptidaoSst[];

export const ROTULO_INTERPRETACAO: Record<InterpretacaoExameSst, string> = {
    NORMAL: "Normal",
    ALTERADO: "Alterado",
    INCONCLUSIVO: "Inconclusivo",
};
export const INTERPRETACOES = Object.keys(ROTULO_INTERPRETACAO) as InterpretacaoExameSst[];

const DIA = 24 * 60 * 60 * 1000;
const somarDias = (d: Date, dias: number) => new Date(d.getTime() + dias * DIA);
export const diasEntre = (de: Date, ate: Date) => Math.floor((ate.getTime() - de.getTime()) / DIA);

/** 7.5.11: o clínico demissional tem de sair em até 10 dias do término. */
export function prazoDoDemissional(terminoDoContrato: Date): Date {
    return somarDias(terminoDoContrato, 10);
}

/** 7.5.9: a ausência que obriga exame de retorno é de 30 dias ou mais. */
export const DIAS_PARA_RETORNO = 30;
export const exigeExameDeRetorno = (diasAusente: number) => diasAusente >= DIAS_PARA_RETORNO;

/**
 * 7.5.11: dispensa do clínico demissional. O limite é de 135 dias para grau
 * de risco 1 e 2 e de 90 dias para grau 3 e 4, contados do clínico mais
 * recente. Sem grau de risco ou sem clínico anterior não se dispensa nada:
 * na dúvida o exame é feito.
 */
export function dispensaDoDemissional(
    grauRisco: number | null | undefined,
    ultimoClinicoEm: Date | null | undefined,
    terminoDoContrato: Date,
): { dispensavel: boolean; limiteDias: number | null; diasDesdeUltimo: number | null; motivo: string; baseLegal: string } {
    const baseLegal = "NR-07, item 7.5.11";
    if (!grauRisco) {
        return { dispensavel: false, limiteDias: null, diasDesdeUltimo: null, motivo: "Sem grau de risco do estabelecimento (NR-04) não há como aplicar a dispensa.", baseLegal };
    }
    const limiteDias = grauRisco <= 2 ? 135 : 90;
    if (!ultimoClinicoEm) {
        return { dispensavel: false, limiteDias, diasDesdeUltimo: null, motivo: "Nenhum exame clínico ocupacional registrado antes do desligamento.", baseLegal };
    }
    const diasDesdeUltimo = diasEntre(ultimoClinicoEm, terminoDoContrato);
    if (diasDesdeUltimo < 0) {
        return { dispensavel: false, limiteDias, diasDesdeUltimo, motivo: "O último exame clínico é posterior ao término do contrato: conferir as datas.", baseLegal };
    }
    const dispensavel = diasDesdeUltimo < limiteDias;
    return {
        dispensavel,
        limiteDias,
        diasDesdeUltimo,
        motivo: dispensavel
            ? `Último clínico há ${diasDesdeUltimo} dia(s), abaixo do limite de ${limiteDias} dias para grau de risco ${grauRisco}.`
            : `Último clínico há ${diasDesdeUltimo} dia(s), igual ou acima do limite de ${limiteDias} dias para grau de risco ${grauRisco}.`,
        baseLegal,
    };
}

/** Quando cai o próximo exame, pela periodicidade do quadro do PCMSO. */
export function proximoExame(ultimoEm: Date | null | undefined, periodicidadeMeses: number | null | undefined): Date | null {
    if (!ultimoEm || !periodicidadeMeses) return null;
    const d = new Date(ultimoEm);
    d.setMonth(d.getMonth() + periodicidadeMeses);
    return d;
}

export const DIAS_DE_AVISO = 30;
/** Situação do vencimento, para a agenda de exames. */
export function situacaoDoVencimento(vencimento: Date | null, agora = new Date()): "vencido" | "vence_logo" | "em_dia" | "sem_data" {
    if (!vencimento) return "sem_data";
    const dias = diasEntre(agora, vencimento);
    if (dias < 0) return "vencido";
    if (dias <= DIAS_DE_AVISO) return "vence_logo";
    return "em_dia";
}

/** Conteúdo mínimo do ASO (7.5.19.1), alíneas "a" a "g". */
export const CONTEUDO_ASO = [
    { alinea: "a", texto: "Razão social e CNPJ ou CAEPF da organização", campo: "organizacao" },
    { alinea: "b", texto: "Nome completo do empregado, número do CPF e função", campo: "empregado" },
    { alinea: "c", texto: "Descrição dos perigos ou fatores de risco do PGR que exigem controle médico, ou a sua inexistência", campo: "riscos" },
    { alinea: "d", texto: "Indicação e data dos exames ocupacionais clínicos e complementares realizados", campo: "exames" },
    { alinea: "e", texto: "Definição de apto ou inapto para a função", campo: "aptidao" },
    { alinea: "f", texto: "Nome e registro profissional do médico responsável pelo PCMSO, se houver", campo: "medicoPcmso" },
    { alinea: "g", texto: "Data, registro profissional e assinatura do médico que realizou o exame clínico", campo: "medicoExaminador" },
] as const;

export type CampoDoAso = (typeof CONTEUDO_ASO)[number]["campo"];

/**
 * Quais alíneas do 7.5.19.1 ainda não têm como ser impressas. A assinatura
 * ("g") é sempre manual: o que se confere aqui é se há médico e registro
 * para imprimir ao lado da linha de assinatura.
 */
export function faltasDoAso(dados: Record<CampoDoAso, boolean>): { alinea: string; texto: string }[] {
    return CONTEUDO_ASO.filter((c) => !dados[c.campo]).map((c) => ({ alinea: c.alinea, texto: c.texto }));
}

// ─── Contagens do relatório analítico (7.6.2) ───────────────────────────────

export interface ExameContado {
    especie: EspecieExameSst;
    natureza: TipoExameSst;
    exame: string;
    aptidao: AptidaoSst | null;
    interpretacao: InterpretacaoExameSst | null;
    agravoRelacionado: string | null;
    catEmitida: boolean;
    numeroCat: string | null;
    /** unidade, setor ou função, como o 7.6.2 "c" e "d" pedem */
    lotacao: string;
}

export interface ContagemDoRelatorio {
    /** "a": exames clínicos realizados, no total e por natureza */
    clinicos: { total: number; porNatureza: { natureza: TipoExameSst; quantidade: number }[] };
    /** "b": complementares realizados, no total e por tipo de exame */
    complementares: { total: number; porTipo: { exame: string; quantidade: number }[] };
    /** "c": resultados anormais dos complementares, por tipo e por lotação */
    anormais: { total: number; porTipo: { exame: string; quantidade: number }[]; porLotacao: { lotacao: string; quantidade: number }[] };
    /** "d": doenças relacionadas ao trabalho, por agravo e por lotação */
    agravos: { total: number; porAgravo: { agravo: string; quantidade: number }[]; porLotacao: { lotacao: string; quantidade: number }[] };
    /** "e": CAT emitidas */
    cats: { total: number; numeros: string[] };
    /** inaptidões do período: não é alínea, mas o médico sempre pergunta */
    inaptos: number;
    aptosComRestricao: number;
}

const contar = <T>(itens: T[], chave: (i: T) => string | null) => {
    const m = new Map<string, number>();
    for (const i of itens) {
        const k = chave(i);
        if (!k) continue;
        m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m.entries()]
        .map(([valor, quantidade]) => ({ valor, quantidade }))
        .sort((a, b) => b.quantidade - a.quantidade || a.valor.localeCompare(b.valor, "pt-BR"));
};

/** Monta as contagens das alíneas "a" a "e" do 7.6.2 a partir dos exames do período. */
export function contarParaRelatorio(exames: ExameContado[]): ContagemDoRelatorio {
    const clinicos = exames.filter((e) => e.especie === "CLINICO");
    const complementares = exames.filter((e) => e.especie === "COMPLEMENTAR");
    const anormais = complementares.filter((e) => e.interpretacao === "ALTERADO");
    const comAgravo = exames.filter((e) => !!e.agravoRelacionado);
    const comCat = exames.filter((e) => e.catEmitida);

    return {
        clinicos: {
            total: clinicos.length,
            porNatureza: contar(clinicos, (e) => e.natureza).map((x) => ({ natureza: x.valor as TipoExameSst, quantidade: x.quantidade })),
        },
        complementares: {
            total: complementares.length,
            porTipo: contar(complementares, (e) => e.exame).map((x) => ({ exame: x.valor, quantidade: x.quantidade })),
        },
        anormais: {
            total: anormais.length,
            porTipo: contar(anormais, (e) => e.exame).map((x) => ({ exame: x.valor, quantidade: x.quantidade })),
            porLotacao: contar(anormais, (e) => e.lotacao).map((x) => ({ lotacao: x.valor, quantidade: x.quantidade })),
        },
        agravos: {
            total: comAgravo.length,
            porAgravo: contar(comAgravo, (e) => e.agravoRelacionado).map((x) => ({ agravo: x.valor, quantidade: x.quantidade })),
            porLotacao: contar(comAgravo, (e) => e.lotacao).map((x) => ({ lotacao: x.valor, quantidade: x.quantidade })),
        },
        cats: {
            total: comCat.length,
            numeros: comCat.map((e) => e.numeroCat).filter((n): n is string => !!n),
        },
        inaptos: clinicos.filter((e) => e.aptidao === "INAPTO").length,
        aptosComRestricao: clinicos.filter((e) => e.aptidao === "APTO_COM_RESTRICAO").length,
    };
}

/**
 * 7.6.2 "f": comparação com o relatório anterior. Devolve a variação de cada
 * número que o relatório traz, para o texto da discussão não ser escrito no
 * olho.
 */
export function compararPeriodos(atual: ContagemDoRelatorio, anterior: ContagemDoRelatorio | null) {
    const linha = (rotulo: string, agora: number, antes: number | null) => ({
        rotulo,
        agora,
        antes,
        variacao: antes === null ? null : agora - antes,
        percentual: antes === null || antes === 0 ? null : Math.round(((agora - antes) / antes) * 100),
    });
    return [
        linha("Exames clínicos", atual.clinicos.total, anterior?.clinicos.total ?? null),
        linha("Exames complementares", atual.complementares.total, anterior?.complementares.total ?? null),
        linha("Resultados alterados", atual.anormais.total, anterior?.anormais.total ?? null),
        linha("Doenças relacionadas ao trabalho", atual.agravos.total, anterior?.agravos.total ?? null),
        linha("CAT emitidas", atual.cats.total, anterior?.cats.total ?? null),
        linha("Inaptidões", atual.inaptos, anterior?.inaptos ?? null),
    ];
}
