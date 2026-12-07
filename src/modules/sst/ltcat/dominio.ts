import type { ExposicaoSst, HabilitacaoLtcat, TipoAvaliacaoAgenteSst } from "@prisma/client";

import { AUSENCIA_DE_AGENTE, agenteNocivo } from "../esocial/tabela24";

/**
 * LTCAT — Laudo Técnico das Condições Ambientais do Trabalho.
 *
 * Base: art. 58, § 1º, do Decreto 3.048/1999 (o laudo é expedido por médico
 * do trabalho ou engenheiro de segurança do trabalho), Anexo IV do mesmo
 * decreto (relação dos agentes nocivos) e art. 65 (trabalho permanente é o
 * exercido de forma não ocasional nem intermitente, cuja exposição é
 * indissociável da produção do bem ou da prestação do serviço).
 *
 * O que este módulo faz é propor o enquadramento a partir do que está no
 * inventário do PGR — código da Tabela 24, forma de avaliação, intensidade,
 * limite de tolerância, EPC e EPI. A conclusão é do profissional que assina;
 * o sistema mostra o caminho que levou a cada proposta, para ele conferir.
 */

export const formatarCodigo = (ano: number, sequencial: number) => `LTCAT-${ano}-${String(sequencial).padStart(4, "0")}`;

export const ROTULO_HABILITACAO: Record<HabilitacaoLtcat, string> = {
    ENGENHEIRO_SEGURANCA: "Engenheiro de segurança do trabalho",
    MEDICO_TRABALHO: "Médico do trabalho",
};

export const HABILITACOES = Object.keys(ROTULO_HABILITACAO) as HabilitacaoLtcat[];

/** Só o engenheiro recolhe ART; o médico não tem documento equivalente. */
export const exigeArt = (h: HabilitacaoLtcat | null | undefined) => h === "ENGENHEIRO_SEGURANCA";

export type SituacaoEnquadramento = "ENQUADRA" | "NAO_ENQUADRA" | "DEPENDE_DE_AVALIACAO";

export const ROTULO_ENQUADRAMENTO: Record<SituacaoEnquadramento, string> = {
    ENQUADRA: "Enquadra",
    NAO_ENQUADRA: "Não enquadra",
    DEPENDE_DE_AVALIACAO: "Depende de avaliação",
};

/**
 * Limite de tolerância que o sistema conhece sem o técnico digitar.
 *
 * Só o ruído entra: é fixo (85 dB(A) para a jornada de 8 h, NR-15, Anexo 1)
 * e é o mesmo valor que o Decreto 4.882/2003 fixou para a aposentadoria
 * especial a partir de 19/11/2003. Para períodos anteriores a essa data o
 * limite foi outro, por isso o motivo escrito pelo sistema avisa o
 * profissional em vez de esconder a premissa.
 *
 * Sílica (01.18.001) e calor (02.01.014) ficam de fora de propósito: o
 * limite varia com a fração respirável e com a taxa metabólica, e é por
 * isso que o próprio eSocial pede o limite aplicado no campo limTol.
 */
export const LIMITE_CONHECIDO: Record<string, { valor: number; unidade: string; base: string }> = {
    "02.01.001": { valor: 85, unidade: "dB(A)", base: "NR-15, Anexo 1, para jornada de 8 horas; Decreto 4.882/2003 desde 19/11/2003" },
};

/** Ruído: o uso de EPI eficaz não descaracteriza o tempo especial. */
export const CODIGO_RUIDO = "02.01.001";

const TEMA_555 =
    "STF, ARE 664.335 (Tema 555): o EPI comprovadamente eficaz afasta o enquadramento, salvo quanto ao ruído, em que o uso do equipamento não descaracteriza o tempo especial";

export interface RiscoDoLaudo {
    perigo: string;
    codigoAgenteNocivo: string | null;
    descricaoAgenteNocivo?: string | null;
    foraDoAnexoIv: boolean;
    exposicao: ExposicaoSst;
    tipoAvaliacaoAgente: TipoAvaliacaoAgenteSst | null;
    intensidade: number | null;
    limiteTolerancia: number | null;
    epiEficaz: boolean | null;
    epcEficaz: boolean | null;
}

export interface Enquadramento {
    situacao: SituacaoEnquadramento;
    /** o caminho que levou à proposta, com a base legal */
    motivo: string;
    /** limite aplicado na comparação, quando houve comparação */
    limiteAplicado: { valor: number; unidade: string; base: string } | null;
}

/**
 * Proposta de enquadramento de um risco do inventário para aposentadoria
 * especial. A ordem das regras é a da análise: primeiro se o agente é do
 * Anexo IV, depois a permanência da exposição, depois a intensidade contra
 * o limite e, por último, a eficácia da proteção.
 */
export function enquadramentoDoRisco(r: RiscoDoLaudo): Enquadramento {
    if (r.foraDoAnexoIv) {
        return {
            situacao: "NAO_ENQUADRA",
            motivo: "Risco marcado como fora do Anexo IV do Decreto 3.048/1999: é gerenciado pelo PGR e não gera efeito previdenciário.",
            limiteAplicado: null,
        };
    }
    if (!r.codigoAgenteNocivo) {
        return {
            situacao: "DEPENDE_DE_AVALIACAO",
            motivo: "Agente ainda sem código da Tabela 24 do eSocial. Enquadre o agente, ou marque o risco como fora do Anexo IV, para concluir.",
            limiteAplicado: null,
        };
    }
    if (r.codigoAgenteNocivo === AUSENCIA_DE_AGENTE) {
        return {
            situacao: "NAO_ENQUADRA",
            motivo: "Informado o código de ausência de agente nocivo (09.01.001).",
            limiteAplicado: null,
        };
    }
    if (r.exposicao === "OCASIONAL") {
        return {
            situacao: "NAO_ENQUADRA",
            motivo: "Exposição eventual: o art. 65 do Decreto 3.048/1999 exige trabalho não ocasional nem intermitente, cuja exposição seja indissociável da produção.",
            limiteAplicado: null,
        };
    }

    const limite = r.limiteTolerancia !== null
        ? { valor: r.limiteTolerancia, unidade: "", base: "limite informado no laudo" }
        : (LIMITE_CONHECIDO[r.codigoAgenteNocivo] ?? null);

    if (r.tipoAvaliacaoAgente === "QUANTITATIVO") {
        if (r.intensidade === null) {
            return {
                situacao: "DEPENDE_DE_AVALIACAO",
                motivo: "Avaliação quantitativa sem a intensidade medida. Informe a medição para comparar com o limite de tolerância.",
                limiteAplicado: null,
            };
        }
        if (!limite) {
            return {
                situacao: "DEPENDE_DE_AVALIACAO",
                motivo: "Avaliação quantitativa sem limite de tolerância. Informe o limite do anexo aplicável para concluir.",
                limiteAplicado: null,
            };
        }
        if (r.intensidade <= limite.valor) {
            return {
                situacao: "NAO_ENQUADRA",
                motivo: `Intensidade medida (${r.intensidade}${limite.unidade ? ` ${limite.unidade}` : ""}) igual ou abaixo do limite de tolerância (${limite.valor}${limite.unidade ? ` ${limite.unidade}` : ""} — ${limite.base}).`,
                limiteAplicado: limite,
            };
        }
        return proposta(r, limite, `Intensidade medida (${r.intensidade}${limite.unidade ? ` ${limite.unidade}` : ""}) acima do limite de tolerância (${limite.valor}${limite.unidade ? ` ${limite.unidade}` : ""} — ${limite.base}).`);
    }

    const nome = agenteNocivo(r.codigoAgenteNocivo)?.agente ?? r.descricaoAgenteNocivo ?? r.perigo;
    return proposta(r, null, `Agente do Anexo IV do Decreto 3.048/1999 (${r.codigoAgenteNocivo} — ${nome}), com avaliação qualitativa pela presença no ambiente.`);
}

/** Último passo das duas vias: a eficácia da proteção, pelo Tema 555. */
function proposta(r: RiscoDoLaudo, limite: Enquadramento["limiteAplicado"], base: string): Enquadramento {
    const protegido = r.epiEficaz === true || r.epcEficaz === true;
    if (!protegido) {
        const complemento =
            r.epiEficaz === false || r.epcEficaz === false
                ? " A proteção registrada não neutraliza a nocividade."
                : " Não há registro de proteção comprovadamente eficaz.";
        return { situacao: "ENQUADRA", motivo: `${base}${complemento}`, limiteAplicado: limite };
    }
    if (r.codigoAgenteNocivo === CODIGO_RUIDO) {
        return {
            situacao: "ENQUADRA",
            motivo: `${base} Há proteção registrada como eficaz, mas o agente é ruído — ${TEMA_555}.`,
            limiteAplicado: limite,
        };
    }
    return {
        situacao: "NAO_ENQUADRA",
        motivo: `${base} Proteção registrada como comprovadamente eficaz — ${TEMA_555}.`,
        limiteAplicado: limite,
    };
}

export interface EnquadramentoDaFuncao {
    situacao: SituacaoEnquadramento;
    /** agentes que sustentam o enquadramento, na ordem do inventário */
    agentes: string[];
    /** riscos cuja conclusão ainda depende de dado que falta */
    pendentes: string[];
}

/**
 * Enquadramento da função: basta um agente enquadrar para a função enquadrar.
 * Se nenhum enquadra mas há risco sem dado suficiente, a função fica em
 * "depende de avaliação" — um laudo que conclui "não enquadra" escondendo
 * uma medição que falta é pior do que um laudo incompleto.
 */
export function enquadramentoDaFuncao(riscos: RiscoDoLaudo[]): EnquadramentoDaFuncao {
    const agentes: string[] = [];
    const pendentes: string[] = [];
    for (const r of riscos) {
        const e = enquadramentoDoRisco(r);
        if (e.situacao === "ENQUADRA") agentes.push(rotuloDoAgente(r));
        else if (e.situacao === "DEPENDE_DE_AVALIACAO") pendentes.push(r.perigo);
    }
    const situacao: SituacaoEnquadramento = agentes.length ? "ENQUADRA" : pendentes.length ? "DEPENDE_DE_AVALIACAO" : "NAO_ENQUADRA";
    return { situacao, agentes, pendentes };
}

export function rotuloDoAgente(r: RiscoDoLaudo): string {
    if (!r.codigoAgenteNocivo) return r.perigo;
    const nome = r.descricaoAgenteNocivo?.trim() || agenteNocivo(r.codigoAgenteNocivo)?.agente || r.perigo;
    return `${r.codigoAgenteNocivo} — ${nome}`;
}

export interface FuncaoDoLaudo {
    setor: string;
    cargo: string;
    enquadramento: EnquadramentoDaFuncao;
}

/**
 * Conclusão do laudo escrita a partir das funções avaliadas. Como a análise
 * global do PGR, é gerada dos dados e não digitada: é aqui que o laudo de
 * modelo costuma afirmar o que não levantou.
 */
export function conclusaoAutomatica(funcoes: FuncaoDoLaudo[]): string {
    if (!funcoes.length) return "Nenhuma função foi avaliada neste laudo.";
    const enquadram = funcoes.filter((f) => f.enquadramento.situacao === "ENQUADRA");
    const dependem = funcoes.filter((f) => f.enquadramento.situacao === "DEPENDE_DE_AVALIACAO");
    const partes: string[] = [];

    if (enquadram.length) {
        partes.push(
            `Das ${funcoes.length} função(ões) avaliada(s), ${enquadram.length} ${enquadram.length === 1 ? "está exposta" : "estão expostas"} a agente nocivo do Anexo IV do Decreto 3.048/1999 em condição que enseja o enquadramento para aposentadoria especial: ${enquadram.map((f) => `${f.setor} / ${f.cargo}`).join("; ")}.`,
        );
    } else {
        partes.push(
            `Nenhuma das ${funcoes.length} função(ões) avaliada(s) apresentou exposição a agente nocivo do Anexo IV do Decreto 3.048/1999 em condição que enseje o enquadramento para aposentadoria especial.`,
        );
    }
    if (dependem.length) {
        partes.push(
            `${dependem.length} função(ões) ${dependem.length === 1 ? "depende" : "dependem"} de avaliação complementar antes de conclusão definitiva: ${dependem.map((f) => `${f.setor} / ${f.cargo}`).join("; ")}.`,
        );
    }
    partes.push(
        "Este laudo reflete as condições ambientais verificadas no período do levantamento e deve ser revisto sempre que houver alteração no ambiente, no processo ou na organização do trabalho que modifique a exposição.",
    );
    return partes.join(" ");
}

export interface PendenciaDoLaudo {
    campo: string;
    mensagem: string;
}

/**
 * O que falta para o laudo poder ser emitido. Separado da tela porque é
 * regra do documento, não do formulário: a mesma lista aparece no painel e
 * barra a emissão.
 */
export function pendenciasDoLaudo(
    l: {
        responsavelNome?: string | null;
        habilitacao: HabilitacaoLtcat | null;
        registroConselho: string | null;
        numeroArt: string | null;
        levantamentoInicio: Date | null;
        levantamentoFim: Date | null;
        metodologia: string | null;
        equipamentos: string | null;
        conclusao: string | null;
    },
    riscos: RiscoDoLaudo[],
): PendenciaDoLaudo[] {
    const p: PendenciaDoLaudo[] = [];
    if (!l.responsavelNome?.trim()) p.push({ campo: "responsavelId", mensagem: "Indique quem assina o laudo." });
    if (!l.habilitacao) {
        p.push({
            campo: "habilitacao",
            mensagem: "Informe a habilitação de quem assina: o art. 58, § 1º, do Decreto 3.048/1999 só admite médico do trabalho ou engenheiro de segurança do trabalho.",
        });
    }
    if (!l.registroConselho?.trim()) p.push({ campo: "registroConselho", mensagem: "Informe o registro no conselho de quem assina (CREA ou CRM)." });
    if (exigeArt(l.habilitacao) && !l.numeroArt?.trim()) {
        p.push({ campo: "numeroArt", mensagem: "Laudo assinado por engenheiro: informe o número da ART recolhida." });
    }
    if (!l.levantamentoInicio || !l.levantamentoFim) {
        p.push({ campo: "levantamentoInicio", mensagem: "Informe o período do levantamento de campo: é o período que o INSS confere contra o tempo trabalhado." });
    } else if (l.levantamentoFim < l.levantamentoInicio) {
        p.push({ campo: "levantamentoFim", mensagem: "O fim do levantamento é anterior ao início." });
    }
    if (!l.metodologia?.trim()) p.push({ campo: "metodologia", mensagem: "Descreva a metodologia do levantamento." });
    const temQuantitativo = riscos.some((r) => r.tipoAvaliacaoAgente === "QUANTITATIVO" && !r.foraDoAnexoIv);
    if (temQuantitativo && !l.equipamentos?.trim()) {
        p.push({ campo: "equipamentos", mensagem: "Há avaliação quantitativa: informe a aparelhagem usada, com número de série e data de calibração." });
    }
    if (!l.conclusao?.trim()) p.push({ campo: "conclusao", mensagem: "O laudo precisa de conclusão. Você pode partir da conclusão proposta pelo sistema." });
    const semCodigo = riscos.filter((r) => !r.foraDoAnexoIv && !r.codigoAgenteNocivo);
    if (semCodigo.length) {
        p.push({
            campo: "inventario",
            mensagem: `${semCodigo.length} risco(s) do inventário sem código da Tabela 24 e sem marca de "fora do Anexo IV": a conclusão sobre eles fica em aberto.`,
        });
    }
    return p;
}
