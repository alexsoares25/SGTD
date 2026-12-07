import type { ErgonomiaCompleta, SituacaoCompleta } from "./consultas";
import { dadosDaSituacao } from "./consultas";
import {
    classeDaSituacao,
    exigenciaDaAet,
    guardarAte,
    pendenciasDoDocumento,
    resumirSituacao,
    verificarSituacao,
    type LinhaDaVerificacao,
    type ResumoDaSituacao,
} from "./dominio";

export interface SituacaoAvaliada {
    situacao: SituacaoCompleta;
    linhas: LinhaDaVerificacao[];
    resumo: ResumoDaSituacao;
    classe: ReturnType<typeof classeDaSituacao>;
}

/**
 * O documento inteiro, já resolvido: cada situação com seus requisitos, as
 * pendências e a exigência da AET. Tela e documento impresso leem daqui, para
 * dizerem sempre a mesma coisa.
 */
export function avaliarErgonomia(e: ErgonomiaCompleta) {
    const situacoes: SituacaoAvaliada[] = e.situacoes.map((s) => {
        const linhas = verificarSituacao(dadosDaSituacao(s), { numeroEmpregados: e.numeroEmpregados }, s.verificacoes);
        return { situacao: s, linhas, resumo: resumirSituacao(linhas), classe: classeDaSituacao(s) };
    });

    const exigencia = exigenciaDaAet({ porte: e.porte, grauRisco: e.pgr?.grauRisco ?? null, gatilhos: e.gatilhos });

    const pendencias = pendenciasDoDocumento({
        tipo: e.tipo,
        porte: e.porte,
        grauRisco: e.pgr?.grauRisco ?? null,
        pgrId: e.pgrId,
        elaboradoPor: e.elaboradoPor,
        abordagens: e.abordagens,
        gatilhos: e.gatilhos,
        trabalhadoresOuvidos: e.trabalhadoresOuvidos,
        ouvidosDescricao: e.ouvidosDescricao,
        etapas: {
            etapaDemanda: e.etapaDemanda,
            etapaFuncionamento: e.etapaFuncionamento,
            metodologia: e.metodologia,
            diagnostico: e.diagnostico,
            recomendacoes: e.recomendacoes,
            restituicao: e.restituicao,
        },
        restituicaoEm: e.restituicaoEm,
        situacoes: situacoes.map((x) => ({
            nome: x.situacao.nome,
            resumo: x.resumo,
            probabilidade: x.situacao.probabilidade,
            severidade: x.situacao.severidade,
            levadaAoInventario: !!x.situacao.riscoId,
            diagnostico: x.situacao.diagnostico,
        })),
    });

    return {
        situacoes,
        exigencia,
        pendencias,
        /** 17.3.7: só a AET tem prazo de guarda fixado pela norma */
        guardarAte: e.tipo === "AET" && e.dataEmissao ? guardarAte(e.dataEmissao) : null,
        totais: {
            naoAtende: situacoes.reduce((n, x) => n + x.resumo.naoAtende, 0),
            naoAvaliado: situacoes.reduce((n, x) => n + x.resumo.naoAvaliado, 0),
        },
    };
}
