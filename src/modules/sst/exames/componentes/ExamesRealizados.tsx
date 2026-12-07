"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { AptidaoSst, EspecieExameSst, InterpretacaoExameSst, OrdemExameSst, ResultadoEsocialSst, TipoExameSst } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse, Selo } from "@/modules/qualidade/componentes/Selos";
import { BuscaDeCodigo } from "../../esocial/componentes/BuscaDeCodigo";
import { EXIGEM_OBSERVACAO, PROCEDIMENTO_AUDIOMETRIA, ROTULO_INDICADOR_RESULTADO } from "../../esocial/dominio";
import { procedimento } from "../../esocial/tabela27";
import { ROTULO_TIPO_EXAME, SIGLA_TIPO_EXAME, TIPOS_EXAME } from "../../pcmso/dominio";
import { removerExameRealizado, salvarExameRealizado } from "../acoes";
import { APTIDOES, ESPECIES, INTERPRETACOES, ROTULO_APTIDAO, ROTULO_ESPECIE, ROTULO_INTERPRETACAO } from "../dominio";

export interface ExameFeito {
    id: string;
    natureza: TipoExameSst;
    especie: EspecieExameSst;
    exame: string;
    dataRealizacao: Date;
    aptidao: AptidaoSst | null;
    interpretacao: InterpretacaoExameSst | null;
    agravoRelacionado: string | null;
    catEmitida: boolean;
    numeroCat: string | null;
    medicoExaminador: string | null;
    crmExaminador: string | null;
    ufCrmExaminador: string | null;
    asoEmitidoEm: Date | null;
    observacoes: string | null;
    pcmsoId: string | null;
    examePrevistoId: string | null;
    codigoProcedimento: string | null;
    observacaoProcedimento: string | null;
    ordemExame: OrdemExameSst | null;
    resultadoEsocial: ResultadoEsocialSst | null;
    autorizaEnvioResultado: boolean;
}

export interface OpcoesDeExame {
    pcmsos: {
        id: string;
        rotulo: string;
        medicoCoordenador: string | null;
        crmCoordenador: string | null;
        exames: {
            id: string;
            exame: string;
            naturezas: TipoExameSst[];
            periodicidadeMeses: number | null;
            baseLegal: string | null;
            codigoProcedimento: string | null;
            doGrupo: boolean;
        }[];
    }[];
}

const dataCurta = (d: Date | null) =>
    d ? new Date(d).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "—";
const paraCampo = (d: Date | null) =>
    d ? new Date(d).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }) : "";

function Formulario({
    trabalhadorId,
    opcoes,
    exame,
    aoFechar,
}: {
    trabalhadorId: string;
    opcoes: OpcoesDeExame;
    exame?: ExameFeito;
    aoFechar: () => void;
}) {
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const [especie, setEspecie] = useState<EspecieExameSst>(exame?.especie ?? "CLINICO");
    const [pcmsoId, setPcmsoId] = useState(exame?.pcmsoId ?? opcoes.pcmsos[0]?.id ?? "");
    const [previstoId, setPrevistoId] = useState(exame?.examePrevistoId ?? "");
    const [nome, setNome] = useState(exame?.exame ?? "");
    const [cat, setCat] = useState(exame?.catEmitida ?? false);
    const [codigo, setCodigo] = useState(exame?.codigoProcedimento ?? "");
    const [autoriza, setAutoriza] = useState(exame?.autorizaEnvioResultado ?? false);

    const previstos = opcoes.pcmsos.find((p) => p.id === pcmsoId)?.exames ?? [];

    // escolher o exame previsto preenche o nome: evita o mesmo exame
    // cadastrado com três grafias diferentes, que estragaria a contagem do
    // relatório anual por tipo de exame (7.6.2 "b")
    function escolherPrevisto(id: string) {
        setPrevistoId(id);
        const p = previstos.find((x) => x.id === id);
        if (p) {
            setNome(p.exame);
            setEspecie(/avalia[çc][ãa]o cl[íi]nica/i.test(p.exame) ? "CLINICO" : "COMPLEMENTAR");
            // o quadro do PCMSO já traz o código da Tabela 27: o exame nasce
            // codificado e o S-2220 não fica esperando alguém classificar
            if (p.codigoProcedimento) setCodigo(p.codigoProcedimento);
        }
    }

    return (
        <FormularioDeAcao acao={salvarExameRealizado} aoConcluir={aoFechar} className="grid gap-3 rounded-xl border border-divider bg-surface-2 p-3 sm:grid-cols-2 lg:grid-cols-4">
            <input type="hidden" name="trabalhadorId" value={trabalhadorId} />
            {exame && <input type="hidden" name="id" value={exame.id} />}

            <label className="text-xs text-fg-subtle sm:col-span-2">Programa (PCMSO)
                <select name="pcmsoId" value={pcmsoId} onChange={(e) => { setPcmsoId(e.target.value); setPrevistoId(""); }} className={`${campoClasse} mt-1`}>
                    <option value="">— fora de programa —</option>
                    {opcoes.pcmsos.map((p) => <option key={p.id} value={p.id}>{p.rotulo}</option>)}
                </select>
                <span className="mt-1 block text-[11px] text-fg-faint">É por aqui que o exame entra no relatório anual do programa.</span>
            </label>

            <label className="text-xs text-fg-subtle sm:col-span-2">Exame previsto que ele atende
                <select name="examePrevistoId" value={previstoId} onChange={(e) => escolherPrevisto(e.target.value)} className={`${campoClasse} mt-1`} disabled={!pcmsoId}>
                    <option value="">— nenhum / fora do quadro —</option>
                    {previstos.map((e) => (
                        <option key={e.id} value={e.id}>{e.exame}{e.doGrupo ? "" : " (todos)"}</option>
                    ))}
                </select>
            </label>

            <label className="text-xs text-fg-subtle sm:col-span-2">Exame *
                <input name="exame" required maxLength={200} value={nome} onChange={(e) => setNome(e.target.value)} className={`${campoClasse} mt-1`} placeholder="Ex.: Audiometria tonal" />
            </label>
            <label className="text-xs text-fg-subtle">Natureza *
                <select name="natureza" defaultValue={exame?.natureza ?? "PERIODICO"} className={`${campoClasse} mt-1`}>
                    {TIPOS_EXAME.map((t) => <option key={t} value={t}>{ROTULO_TIPO_EXAME[t]}</option>)}
                </select>
            </label>
            <label className="text-xs text-fg-subtle">Espécie *
                <select name="especie" value={especie} onChange={(e) => setEspecie(e.target.value as EspecieExameSst)} className={`${campoClasse} mt-1`}>
                    {ESPECIES.map((e) => <option key={e} value={e}>{ROTULO_ESPECIE[e]}</option>)}
                </select>
            </label>

            <label className="text-xs text-fg-subtle">Data em que foi feito *
                <input type="date" name="dataRealizacao" required defaultValue={exame ? paraCampo(exame.dataRealizacao) : hoje} max={hoje} className={`${campoClasse} mt-1`} />
            </label>

            {especie === "CLINICO" ? (
                <label className="text-xs text-fg-subtle">Conclusão (vai no ASO) *
                    <select name="aptidao" defaultValue={exame?.aptidao ?? "APTO"} className={`${campoClasse} mt-1`}>
                        {APTIDOES.map((a) => <option key={a} value={a}>{ROTULO_APTIDAO[a]}</option>)}
                    </select>
                    <span className="mt-1 block text-[11px] text-fg-faint">NR-07, 7.5.19.1 &quot;e&quot;.</span>
                </label>
            ) : (
                <label className="text-xs text-fg-subtle">Leitura do resultado *
                    <select name="interpretacao" defaultValue={exame?.interpretacao ?? "NORMAL"} className={`${campoClasse} mt-1`}>
                        {INTERPRETACOES.map((i) => <option key={i} value={i}>{ROTULO_INTERPRETACAO[i]}</option>)}
                    </select>
                    <span className="mt-1 block text-[11px] text-fg-faint">Alimenta a estatística de anormais do 7.6.2 &quot;c&quot;.</span>
                </label>
            )}

            <label className="text-xs text-fg-subtle">Médico examinador
                <input name="medicoExaminador" maxLength={200} defaultValue={exame?.medicoExaminador ?? ""} className={`${campoClasse} mt-1`} />
            </label>
            <label className="text-xs text-fg-subtle">CRM do examinador
                <input name="crmExaminador" maxLength={40} defaultValue={exame?.crmExaminador ?? ""} className={`${campoClasse} mt-1`} placeholder="CRM/MG 00000" />
            </label>
            <label className="text-xs text-fg-subtle">UF do CRM
                <input name="ufCrmExaminador" maxLength={2} defaultValue={exame?.ufCrmExaminador ?? ""} className={`${campoClasse} mt-1 uppercase`} placeholder="MG" />
                <span className="mt-1 block text-[11px] text-fg-faint">Campo ufCRM do S-2220.</span>
            </label>
            <label className="text-xs text-fg-subtle">ASO emitido em
                <input type="date" name="asoEmitidoEm" defaultValue={paraCampo(exame?.asoEmitidoEm ?? null)} className={`${campoClasse} mt-1`} />
            </label>

            <label className="text-xs text-fg-subtle sm:col-span-2">Doença relacionada ao trabalho identificada
                <input name="agravoRelacionado" maxLength={200} defaultValue={exame?.agravoRelacionado ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: PAIR — perda auditiva induzida por ruído" />
                <span className="mt-1 block text-[11px] text-fg-faint">Entra na incidência do relatório anual (7.6.2 &quot;d&quot;).</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-fg-subtle">
                <input type="checkbox" name="catEmitida" value="1" checked={cat} onChange={(e) => setCat(e.target.checked)} /> CAT emitida
            </label>
            <label className="text-xs text-fg-subtle">Número da CAT
                <input name="numeroCat" maxLength={60} defaultValue={exame?.numeroCat ?? ""} className={`${campoClasse} mt-1`} disabled={!cat} />
            </label>

            <fieldset className="space-y-3 rounded-lg border border-divider p-3 sm:col-span-2 lg:col-span-4">
                <legend className="px-1 text-[11px] font-semibold uppercase tracking-wider text-fg-faint">eSocial — S-2220</legend>

                <div className="space-y-1">
                    <span className="text-xs text-fg-subtle">Procedimento diagnóstico (Tabela 27)</span>
                    <BuscaDeCodigo
                        tabela="procedimento"
                        nome="codigoProcedimento"
                        valorInicial={exame?.codigoProcedimento}
                        rotuloInicial={exame?.codigoProcedimento ? procedimento(exame.codigoProcedimento) : null}
                        aoMudar={setCodigo}
                    />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    {codigo === PROCEDIMENTO_AUDIOMETRIA ? (
                        <label className="text-xs text-fg-subtle">Ordem do exame *
                            <select name="ordemExame" defaultValue={exame?.ordemExame ?? ""} className={`${campoClasse} mt-1`}>
                                <option value="">Escolha</option>
                                <option value="INICIAL">Inicial</option>
                                <option value="SEQUENCIAL">Sequencial</option>
                            </select>
                            <span className="mt-1 block text-[11px] text-fg-faint">
                                Inicial é o primeiro exame desse tipo no empregador, mesmo que anterior à obrigatoriedade (MOS, item 2.1).
                            </span>
                        </label>
                    ) : null}

                    {codigo && EXIGEM_OBSERVACAO.includes(codigo) ? (
                        <label className="text-xs text-fg-subtle">Observação do procedimento *
                            <input name="observacaoProcedimento" maxLength={999} defaultValue={exame?.observacaoProcedimento ?? ""} className={`${campoClasse} mt-1`} />
                            <span className="mt-1 block text-[11px] text-fg-faint">Obrigatória neste código do leiaute.</span>
                        </label>
                    ) : (
                        <input type="hidden" name="observacaoProcedimento" value={exame?.observacaoProcedimento ?? ""} />
                    )}
                </div>

                <label className="flex items-start gap-2 text-xs text-fg-subtle">
                    <input
                        type="checkbox"
                        name="autorizaEnvioResultado"
                        value="1"
                        checked={autoriza}
                        onChange={(e) => setAutoriza(e.target.checked)}
                        className="mt-0.5"
                    />
                    <span>
                        O trabalhador autorizou informar o resultado ao eSocial
                        <span className="mt-0.5 block text-[11px] text-fg-faint">
                            O campo indResult é sigilo médico: sem autorização, ele não vai no evento (MOS, item 1.6 do S-2220). O
                            ASO e o relatório anual continuam usando a leitura do exame normalmente.
                        </span>
                    </span>
                </label>

                {autoriza ? (
                    <label className="text-xs text-fg-subtle sm:w-1/2">Resultado para o eSocial
                        <select name="resultadoEsocial" defaultValue={exame?.resultadoEsocial ?? ""} className={`${campoClasse} mt-1`}>
                            <option value="">— não informar —</option>
                            {(Object.keys(ROTULO_INDICADOR_RESULTADO) as (keyof typeof ROTULO_INDICADOR_RESULTADO)[]).map((r) => (
                                <option key={r} value={r}>{ROTULO_INDICADOR_RESULTADO[r]}</option>
                            ))}
                        </select>
                        <span className="mt-1 block text-[11px] text-fg-faint">
                            Estável e agravamento só na segunda avaliação de um exame que já estava alterado.
                        </span>
                    </label>
                ) : null}
            </fieldset>

            <label className="text-xs text-fg-subtle sm:col-span-2 lg:col-span-4">Observações
                <input name="observacoes" maxLength={300} defaultValue={exame?.observacoes ?? ""} className={`${campoClasse} mt-1`} />
            </label>

            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="button" variant="ghost" size="sm" onClick={aoFechar}>Fechar</Button>
                <BotaoEnviar size="sm" pendente="Salvando…">{exame ? "Salvar exame" : "Registrar exame"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}

function BotaoRemover({ id }: { id: string }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm("Apagar este registro de exame? É dado de saúde que sustenta ASO e relatório anual.")) return;
                iniciar(async () => {
                    const r = await removerExameRealizado(id);
                    if (!r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "…" : "Apagar"}
        </Button>
    );
}

/** Histórico de exames realizados do trabalhador, com ASO. */
export function ExamesRealizados({
    trabalhadorId,
    exames,
    opcoes,
    podeApagar,
}: {
    trabalhadorId: string;
    exames: ExameFeito[];
    opcoes: OpcoesDeExame;
    podeApagar: boolean;
}) {
    const [novo, setNovo] = useState(false);
    const [editando, setEditando] = useState<string | null>(null);

    return (
        <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-fg">Exames realizados ({exames.length})</h2>
                {!novo && <Button type="button" size="sm" variant="outline" onClick={() => setNovo(true)}>Registrar exame</Button>}
            </div>

            {novo && <Formulario trabalhadorId={trabalhadorId} opcoes={opcoes} aoFechar={() => setNovo(false)} />}

            {!exames.length && !novo && (
                <p className="text-sm text-fg-subtle">
                    Nenhum exame registrado. Enquanto não houver registro, o relatório analítico anual do programa sai sem
                    as alíneas &quot;a&quot; a &quot;e&quot; do item 7.6.2 e não há ASO para imprimir.
                </p>
            )}

            {exames.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-divider">
                    <table className="w-full text-sm">
                        <thead className="border-b border-divider-soft text-left text-[11px] uppercase tracking-wider text-fg-faint">
                            <tr>
                                <th className="px-3 py-2">Data</th>
                                <th className="px-3 py-2">Exame</th>
                                <th className="px-3 py-2">Natureza</th>
                                <th className="px-3 py-2">Resultado</th>
                                <th className="px-3 py-2">ASO</th>
                                <th className="px-3 py-2" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {exames.map((e) => (
                                <tr key={e.id}>
                                    {editando === e.id ? (
                                        <td colSpan={6} className="p-3">
                                            <Formulario trabalhadorId={trabalhadorId} opcoes={opcoes} exame={e} aoFechar={() => setEditando(null)} />
                                        </td>
                                    ) : (
                                        <>
                                            <td className="px-3 py-2 whitespace-nowrap tabular-nums text-fg-subtle">{dataCurta(e.dataRealizacao)}</td>
                                            <td className="px-3 py-2">
                                                <span className="text-fg">{e.exame}</span>
                                                <span className="block text-[11px] text-fg-faint">{ROTULO_ESPECIE[e.especie]}</span>
                                                {e.agravoRelacionado && (
                                                    <span className="block text-[11px] text-warning">Agravo: {e.agravoRelacionado}{e.catEmitida ? ` · CAT ${e.numeroCat ?? "emitida"}` : ""}</span>
                                                )}
                                            </td>
                                            <td className="px-3 py-2 text-fg-subtle">{SIGLA_TIPO_EXAME[e.natureza]}</td>
                                            <td className="px-3 py-2">
                                                {e.especie === "CLINICO" ? (
                                                    <Selo tom={e.aptidao === "INAPTO" ? "perigo" : e.aptidao === "APTO_COM_RESTRICAO" ? "alerta" : "sucesso"}>
                                                        {e.aptidao ? ROTULO_APTIDAO[e.aptidao] : "—"}
                                                    </Selo>
                                                ) : (
                                                    <Selo tom={e.interpretacao === "ALTERADO" ? "alerta" : e.interpretacao === "INCONCLUSIVO" ? "neutro" : "sucesso"}>
                                                        {e.interpretacao ? ROTULO_INTERPRETACAO[e.interpretacao] : "—"}
                                                    </Selo>
                                                )}
                                            </td>
                                            <td className="px-3 py-2 text-fg-subtle">
                                                {e.especie === "CLINICO" ? (
                                                    <Link href={`/admin/sst/exames/${e.id}/aso`} className="underline hover:text-accent">
                                                        {e.asoEmitidoEm ? dataCurta(e.asoEmitidoEm) : "emitir"}
                                                    </Link>
                                                ) : (
                                                    "—"
                                                )}
                                            </td>
                                            <td className="px-3 py-2 text-right whitespace-nowrap">
                                                <Button type="button" variant="ghost" size="sm" onClick={() => setEditando(e.id)}>Editar</Button>
                                                {podeApagar && <BotaoRemover id={e.id} />}
                                            </td>
                                        </>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
