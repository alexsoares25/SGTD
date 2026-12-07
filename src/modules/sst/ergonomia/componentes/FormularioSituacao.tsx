"use client";

import { useState } from "react";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { ROTULO_PROBABILIDADE, ROTULO_SEVERIDADE } from "../../dominio";
import { salvarSituacao } from "../acoes";
import { LIMITES } from "../dominio";

export interface ValoresDaSituacao {
    situacaoId?: string;
    gheId: string | null;
    nome: string;
    descricao: string | null;
    trabalhadoresExpostos: number | null;
    prevPausas: boolean;
    prevAlternancia: boolean;
    prevForma: boolean;
    prevOutras: boolean;
    pausasForaDoPosto: boolean | null;
    pausasSemAumentoCadencia: boolean | null;
    medidasDescricao: string | null;
    manuseioCargas: boolean;
    alcanceHorizontalCm: number | null;
    exigeAtencaoConstante: boolean;
    ruidoDbA: number | null;
    ruidoNormaEspecifica: boolean;
    temperaturaC: number | null;
    ambienteClimatizado: boolean;
    teleatendimento: boolean;
    teleMinutosDia: number | null;
    teleMinutosSemana: number | null;
    telePausas: number | null;
    telePausaMinutos: number | null;
    teleIntervaloMinutos: number | null;
    teleTreinoInicialMin: number | null;
    teleTreinoPeriodicoMeses: number | null;
    probabilidade: number | null;
    severidade: number | null;
    diagnostico: string | null;
    recomendacoes: string | null;
}

export const SITUACAO_NOVA: ValoresDaSituacao = {
    gheId: null,
    nome: "",
    descricao: null,
    trabalhadoresExpostos: null,
    prevPausas: false,
    prevAlternancia: false,
    prevForma: false,
    prevOutras: false,
    pausasForaDoPosto: null,
    pausasSemAumentoCadencia: null,
    medidasDescricao: null,
    manuseioCargas: false,
    alcanceHorizontalCm: null,
    exigeAtencaoConstante: false,
    ruidoDbA: null,
    ruidoNormaEspecifica: false,
    temperaturaC: null,
    ambienteClimatizado: false,
    teleatendimento: false,
    teleMinutosDia: null,
    teleMinutosSemana: null,
    telePausas: null,
    telePausaMinutos: null,
    teleIntervaloMinutos: null,
    teleTreinoInicialMin: null,
    teleTreinoPeriodicoMeses: null,
    probabilidade: null,
    severidade: null,
    diagnostico: null,
    recomendacoes: null,
};

const triValor = (v: boolean | null) => (v === null ? "" : v ? "sim" : "nao");

function Tri({ nome, rotulo, valor }: { nome: string; rotulo: string; valor: boolean | null }) {
    return (
        <label className="text-[11px] text-fg-subtle">{rotulo}
            <select name={nome} defaultValue={triValor(valor)} className={`${campoClasse} mt-1`}>
                <option value="">Não verificado</option>
                <option value="sim">Sim</option>
                <option value="nao">Não</option>
            </select>
        </label>
    );
}

const Num = ({ nome, rotulo, valor, passo, dica }: { nome: string; rotulo: string; valor: number | null; passo?: string; dica?: string }) => (
    <label className="text-[11px] text-fg-subtle">{rotulo}
        <input type="number" name={nome} step={passo ?? "1"} min={0} defaultValue={valor ?? ""} className={`${campoClasse} mt-1`} />
        {dica && <span className="mt-1 block text-[11px] text-fg-faint">{dica}</span>}
    </label>
);

/**
 * Uma situação de trabalho. As medições aparecem só quando o contexto as
 * pede (carga, atenção constante, teleatendimento), e cada campo diz o
 * limite da norma que o resultado vai confrontar.
 */
export function FormularioSituacao({
    ergonomiaId,
    valores,
    grupos,
    comPgr,
}: {
    ergonomiaId: string;
    valores: ValoresDaSituacao;
    grupos: { id: string; rotulo: string }[];
    comPgr: boolean;
}) {
    const [cargas, setCargas] = useState(valores.manuseioCargas);
    const [atencao, setAtencao] = useState(valores.exigeAtencaoConstante);
    const [clima, setClima] = useState(valores.ambienteClimatizado);
    const [tele, setTele] = useState(valores.teleatendimento);
    const [pausas, setPausas] = useState(valores.prevPausas);

    return (
        <FormularioDeAcao acao={salvarSituacao} className="space-y-5">
            <input type="hidden" name="ergonomiaId" value={ergonomiaId} />
            {valores.situacaoId && <input type="hidden" name="situacaoId" value={valores.situacaoId} />}

            <div className="grid gap-3 md:grid-cols-4">
                <label className="text-[11px] text-fg-subtle md:col-span-2">Situação de trabalho *
                    <input name="nome" required minLength={2} maxLength={160} defaultValue={valores.nome} className={`${campoClasse} mt-1`} placeholder="Ex.: Expedição — separação de pedidos" />
                </label>
                <label className="text-[11px] text-fg-subtle">Grupo do PGR
                    <select name="gheId" defaultValue={valores.gheId ?? ""} className={`${campoClasse} mt-1`} disabled={!comPgr}>
                        <option value="">— nenhum —</option>
                        {grupos.map((g) => <option key={g.id} value={g.id}>{g.rotulo}</option>)}
                    </select>
                    <span className="mt-1 block text-[11px] text-fg-faint">{comPgr ? "Necessário para levar ao inventário." : "Ligue um PGR ao documento."}</span>
                </label>
                <Num nome="trabalhadoresExpostos" rotulo="Trabalhadores" valor={valores.trabalhadoresExpostos} />
                <label className="text-[11px] text-fg-subtle md:col-span-4">Tarefa e posto
                    <textarea name="descricao" rows={2} defaultValue={valores.descricao ?? ""} className={`${campoClasse} mt-1`} placeholder="O que é feito, em que posição, com que equipamento, em que ritmo." />
                </label>
            </div>

            <fieldset className="space-y-3 rounded-lg border border-divider-soft p-3">
                <legend className="px-1 text-xs font-semibold text-fg">Medidas de prevenção (item 17.4.3.1 — duas ou mais)</legend>
                <div className="flex flex-wrap gap-4 text-[11px] text-fg-subtle">
                    <label className="flex items-center gap-2"><input type="checkbox" name="prevPausas" checked={pausas} onChange={(e) => setPausas(e.target.checked)} /> Pausas (tempo de trabalho efetivo)</label>
                    <label className="flex items-center gap-2"><input type="checkbox" name="prevAlternancia" defaultChecked={valores.prevAlternancia} /> Alternância de atividades</label>
                    <label className="flex items-center gap-2"><input type="checkbox" name="prevForma" defaultChecked={valores.prevForma} /> Alteração da forma de execução ou organização</label>
                    <label className="flex items-center gap-2"><input type="checkbox" name="prevOutras" defaultChecked={valores.prevOutras} /> Outras medidas técnicas</label>
                </div>
                {pausas && (
                    <div className="grid gap-3 md:grid-cols-2">
                        <Tri nome="pausasSemAumentoCadencia" rotulo="A introdução das pausas NÃO aumentou a cadência individual? (17.4.3.2 “a”)" valor={valores.pausasSemAumentoCadencia} />
                        <Tri nome="pausasForaDoPosto" rotulo="As pausas são usufruídas fora do posto? (17.4.3.2 “b”)" valor={valores.pausasForaDoPosto} />
                    </div>
                )}
                <label className="block text-[11px] text-fg-subtle">Descrição das medidas
                    <textarea name="medidasDescricao" rows={2} defaultValue={valores.medidasDescricao ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: pausas de 10 min a cada 2 h na copa; rodízio entre separação e conferência." />
                </label>
            </fieldset>

            <fieldset className="space-y-3 rounded-lg border border-divider-soft p-3">
                <legend className="px-1 text-xs font-semibold text-fg">Onde a norma fixa número</legend>
                <label className="flex items-center gap-2 text-[11px] text-fg-subtle">
                    <input type="checkbox" name="manuseioCargas" checked={cargas} onChange={(e) => setCargas(e.target.checked)} />
                    Há levantamento, transporte ou descarga manual não eventual de cargas (capítulo 17.5)
                </label>
                {cargas && (
                    <Num nome="alcanceHorizontalCm" rotulo="Alcance horizontal da pega (cm)" valor={valores.alcanceHorizontalCm} dica={`Até ${LIMITES.alcanceHorizontalCm} cm do corpo (17.5.2.1).`} />
                )}

                <label className="flex items-center gap-2 text-[11px] text-fg-subtle">
                    <input type="checkbox" name="exigeAtencaoConstante" checked={atencao} onChange={(e) => setAtencao(e.target.checked)} />
                    Ambiente interno com solicitação intelectual e atenção constantes (17.8.4)
                </label>
                {atencao && (
                    <div className="grid gap-3 md:grid-cols-4">
                        <Num nome="ruidoDbA" rotulo="Ruído de fundo dB(A)" valor={valores.ruidoDbA} passo="0.1" dica={`Até ${LIMITES.ruidoDbA} dB(A), Leq, Slow (17.8.4.1.2).`} />
                        <label className="flex items-start gap-2 text-[11px] text-fg-subtle">
                            <input type="checkbox" name="ruidoNormaEspecifica" defaultChecked={valores.ruidoNormaEspecifica} className="mt-0.5" />
                            Há norma técnica oficial para este tipo de ambiente (17.8.4.1.1): vale o valor dela
                        </label>
                        <Num nome="temperaturaC" rotulo="Temperatura do ar (°C)" valor={valores.temperaturaC} passo="0.1" dica={`${LIMITES.temperaturaMinC} a ${LIMITES.temperaturaMaxC} °C em ambiente climatizado.`} />
                        <label className="flex items-start gap-2 text-[11px] text-fg-subtle">
                            <input type="checkbox" name="ambienteClimatizado" checked={clima} onChange={(e) => setClima(e.target.checked)} className="mt-0.5" />
                            Ambiente climatizado
                        </label>
                    </div>
                )}
            </fieldset>

            <fieldset className="space-y-3 rounded-lg border border-divider-soft p-3">
                <legend className="px-1 text-xs font-semibold text-fg">Teleatendimento / telemarketing (Anexo II)</legend>
                <label className="flex items-center gap-2 text-[11px] text-fg-subtle">
                    <input type="checkbox" name="teleatendimento" checked={tele} onChange={(e) => setTele(e.target.checked)} />
                    A situação é de teleatendimento (comunicação a distância por voz ou mensagem, com headset e terminal)
                </label>
                {tele && (
                    <div className="grid gap-3 md:grid-cols-4">
                        <Num nome="teleMinutosDia" rotulo="Tempo efetivo por dia (min)" valor={valores.teleMinutosDia} dica="Máx. 360 min, pausas incluídas (6.3)." />
                        <Num nome="teleMinutosSemana" rotulo="Tempo efetivo por semana (min)" valor={valores.teleMinutosSemana} dica="Máx. 2.160 min (6.3.1)." />
                        <Num nome="telePausas" rotulo="Pausas por jornada" valor={valores.telePausas} dica="2 acima de 4 h; 1 até 4 h (6.4.1, 6.4.3)." />
                        <Num nome="telePausaMinutos" rotulo="Minutos contínuos por pausa" valor={valores.telePausaMinutos} dica="Mínimo de 10 min." />
                        <Num nome="teleIntervaloMinutos" rotulo="Intervalo de repouso e alimentação (min)" valor={valores.teleIntervaloMinutos} dica="20 min (6.4.2)." />
                        <Num nome="teleTreinoInicialMin" rotulo="Treinamento inicial (min)" valor={valores.teleTreinoInicialMin} dica="4 h na admissão (7.1.2.1)." />
                        <Num nome="teleTreinoPeriodicoMeses" rotulo="Treinamento periódico a cada (meses)" valor={valores.teleTreinoPeriodicoMeses} dica="No máximo 6 meses." />
                    </div>
                )}
            </fieldset>

            <fieldset className="space-y-3 rounded-lg border border-divider-soft p-3">
                <legend className="px-1 text-xs font-semibold text-fg">Classificação pela matriz do PGR (17.3.5)</legend>
                <div className="grid gap-3 md:grid-cols-2">
                    <label className="text-[11px] text-fg-subtle">Probabilidade
                        <select name="probabilidade" defaultValue={valores.probabilidade ?? ""} className={`${campoClasse} mt-1`}>
                            <option value="">— ainda não classificada —</option>
                            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{ROTULO_PROBABILIDADE[n]}</option>)}
                        </select>
                    </label>
                    <label className="text-[11px] text-fg-subtle">Severidade
                        <select name="severidade" defaultValue={valores.severidade ?? ""} className={`${campoClasse} mt-1`}>
                            <option value="">— ainda não classificada —</option>
                            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{ROTULO_SEVERIDADE[n]}</option>)}
                        </select>
                    </label>
                </div>
                <label className="block text-[11px] text-fg-subtle">Diagnóstico
                    <textarea name="diagnostico" rows={2} defaultValue={valores.diagnostico ?? ""} className={`${campoClasse} mt-1`} />
                </label>
                <label className="block text-[11px] text-fg-subtle">Recomendações
                    <textarea name="recomendacoes" rows={2} defaultValue={valores.recomendacoes ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            <div className="flex justify-end">
                <BotaoEnviar pendente="Salvando…">{valores.situacaoId ? "Salvar situação" : "Criar situação"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
