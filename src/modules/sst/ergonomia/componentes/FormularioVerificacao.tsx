"use client";

import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse, Selo } from "@/modules/qualidade/componentes/Selos";
import { salvarVerificacoes } from "../acoes";
import { agruparLinhas, ROTULO_GRUPO, ROTULO_RESULTADO, type LinhaDaVerificacao } from "../dominio";

const TOM = { ATENDE: "sucesso", NAO_ATENDE: "perigo", NAO_AVALIADO: "alerta", NAO_SE_APLICA: "neutro" } as const;

/**
 * Checklist da NR-17 de uma situação. O requisito que sai de número medido
 * (60 cm, 65 dB(A), jornada…) mostra o resultado calculado e só deixa o
 * profissional declarar "não se aplica"; o resto é marcado à mão.
 */
export function FormularioVerificacao({ situacaoId, linhas }: { situacaoId: string; linhas: LinhaDaVerificacao[] }) {
    return (
        <FormularioDeAcao acao={salvarVerificacoes} className="space-y-5">
            <input type="hidden" name="situacaoId" value={situacaoId} />

            {agruparLinhas(linhas).map(({ grupo, linhas: doGrupo }) => (
                <section key={grupo}>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-faint">{ROTULO_GRUPO[grupo]}</h4>
                    <ul className="divide-y divide-divider-soft rounded-lg border border-divider-soft">
                        {doGrupo.map(({ item, resultado }) => {
                            // não se aplica por escopo ou por porte: a norma decide, não há o que marcar
                            const daNorma = resultado.origem === "norma";
                            const calculado = !!resultado.porMedicao;
                            const declarado = resultado.origem === "manual" && resultado.resultado === "NAO_SE_APLICA";
                            return (
                                <li key={item.chave} className="grid gap-2 p-3 md:grid-cols-[1fr_190px]">
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-semibold text-fg-subtle">{item.norma}</p>
                                        <p className="text-xs text-fg">{item.texto}</p>
                                        {resultado.motivo && <p className="mt-1 text-[11px] text-fg-faint">{resultado.motivo}</p>}
                                    </div>
                                    <div className="space-y-1">
                                        {daNorma ? (
                                            <Selo tom="neutro">Não se aplica</Selo>
                                        ) : calculado ? (
                                            <>
                                                <Selo tom={TOM[resultado.resultado]}>
                                                    {ROTULO_RESULTADO[resultado.resultado]}
                                                    {declarado ? " — declarado" : " — pela medição"}
                                                </Selo>
                                                <select name={`r:${item.chave}`} defaultValue={declarado ? "NAO_SE_APLICA" : "NAO_AVALIADO"} className={`${campoClasse} text-[11px]`}>
                                                    <option value="NAO_AVALIADO">Decidir pela medição</option>
                                                    <option value="NAO_SE_APLICA">Declarar “não se aplica”</option>
                                                </select>
                                                <input name={`o:${item.chave}`} maxLength={300} defaultValue={declarado ? resultado.motivo ?? "" : ""} placeholder="Justificativa, se não se aplica" className={`${campoClasse} text-[11px]`} />
                                            </>
                                        ) : (
                                            <>
                                                <select name={`r:${item.chave}`} defaultValue={resultado.resultado} className={`${campoClasse} text-[11px]`}>
                                                    {(Object.keys(ROTULO_RESULTADO) as (keyof typeof ROTULO_RESULTADO)[]).map((r) => (
                                                        <option key={r} value={r}>{ROTULO_RESULTADO[r]}</option>
                                                    ))}
                                                </select>
                                                <input name={`o:${item.chave}`} maxLength={300} defaultValue={resultado.origem === "manual" ? resultado.motivo ?? "" : ""} placeholder="Observação" className={`${campoClasse} text-[11px]`} />
                                            </>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ))}

            <div className="flex justify-end">
                <BotaoEnviar pendente="Salvando…">Salvar verificação</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
