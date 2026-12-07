"use client";

import { useState } from "react";
import type { GrauInsalubridade } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { salvarItem } from "../acoes";
import { ANEXOS_NR15, ANEXOS_NR16, ATIVIDADES_DOS_ANEXOS, acharAnexoNr15, ROTULO_GRAU, PERCENTUAL_DO_GRAU } from "../dominio";

export interface ValoresDoItem {
    itemId: string;
    anexoNr15: string | null;
    atividadeAnexo: string | null;
    grau: GrauInsalubridade;
    neutralizado: boolean;
    justificativaNeutra: string | null;
    anexoNr16: string | null;
    perigosa: boolean;
    fundamentacao: string | null;
}

const GRAUS: GrauInsalubridade[] = ["NAO_APURADO", "NAO_INSALUBRE", "MINIMO", "MEDIO", "MAXIMO"];

/**
 * Enquadramento de um agente neste laudo.
 *
 * O grau não é digitado à toa: quando o anexo o fixa (ruído é sempre médio,
 * poeira mineral é sempre máximo) o campo vem travado com o valor da norma;
 * quando o anexo gradua por atividade (13 e 14), quem manda é a atividade
 * escolhida, e o grau segue dela.
 */
export function FormularioItem({ valores, apura }: { valores: ValoresDoItem; apura: { insalubridade: boolean; periculosidade: boolean } }) {
    const [anexo15, setAnexo15] = useState(valores.anexoNr15 ?? "");
    const [atividade, setAtividade] = useState(valores.atividadeAnexo ?? "");
    const [neutralizado, setNeutralizado] = useState(valores.neutralizado);
    const [anexo16, setAnexo16] = useState(valores.anexoNr16 ?? "");

    const anexo = acharAnexoNr15(anexo15);
    const porAtividade = anexo15 === "13" || anexo15 === "14";
    const atividades = porAtividade ? ATIVIDADES_DOS_ANEXOS.filter((a) => a.anexo === anexo15) : [];
    const grauDaAtividadeEscolhida = atividades.find((a) => a.texto === atividade)?.grau;
    const grauTravado = grauDaAtividadeEscolhida ?? anexo?.grauFixo ?? null;

    return (
        <FormularioDeAcao acao={salvarItem} className="space-y-3">
            <input type="hidden" name="itemId" value={valores.itemId} />

            {apura.insalubridade && (
                <div className="grid gap-3 md:grid-cols-2">
                    <label className="text-[11px] text-fg-subtle">Anexo da NR-15
                        <select name="anexoNr15" value={anexo15} onChange={(e) => { setAnexo15(e.target.value); setAtividade(""); }} className={`${campoClasse} mt-1`}>
                            <option value="">— não insalubre / sem anexo —</option>
                            {ANEXOS_NR15.map((a) => (
                                <option key={a.numero} value={a.numero}>
                                    Anexo {a.numero} — {a.titulo}
                                </option>
                            ))}
                        </select>
                        {anexo && <span className="mt-1 block text-[11px] text-fg-faint">{anexo.base}</span>}
                    </label>

                    <label className="text-[11px] text-fg-subtle">
                        Grau {grauTravado ? "(fixado pela norma)" : ""}
                        <select
                            name="grau"
                            defaultValue={grauTravado ?? valores.grau}
                            disabled={!!grauTravado}
                            className={`${campoClasse} mt-1 disabled:opacity-70`}
                        >
                            {GRAUS.map((g) => (
                                <option key={g} value={g}>
                                    {ROTULO_GRAU[g]}
                                    {PERCENTUAL_DO_GRAU[g] ? ` — ${PERCENTUAL_DO_GRAU[g]}%` : ""}
                                </option>
                            ))}
                        </select>
                        {grauTravado && <input type="hidden" name="grau" value={grauTravado} />}
                        <span className="mt-1 block text-[11px] text-fg-faint">
                            {grauDaAtividadeEscolhida
                                ? "O grau vem da atividade escolhida no anexo."
                                : anexo?.grauFixo
                                  ? "A norma fixa o grau deste anexo."
                                  : "Este anexo gradua caso a caso: informe o grau apurado."}
                        </span>
                    </label>

                    {porAtividade && (
                        <label className="text-[11px] text-fg-subtle md:col-span-2">Atividade do Anexo {anexo15}
                            <select name="atividadeAnexo" value={atividade} onChange={(e) => setAtividade(e.target.value)} className={`${campoClasse} mt-1`}>
                                <option value="">— aponte a atividade da norma —</option>
                                {atividades.map((a) => (
                                    <option key={a.texto} value={a.texto}>
                                        [{a.grupo}] {ROTULO_GRAU[a.grau].toLowerCase()} — {a.texto.slice(0, 120)}
                                        {a.texto.length > 120 ? "…" : ""}
                                    </option>
                                ))}
                            </select>
                            <span className="mt-1 block text-[11px] text-fg-faint">
                                Texto da própria norma. É dele que sai o grau, e é ele que o laudo imprime como fundamento.
                            </span>
                        </label>
                    )}
                    {!porAtividade && <input type="hidden" name="atividadeAnexo" value="" />}

                    <label className="flex items-start gap-2 text-[11px] text-fg-subtle md:col-span-2">
                        <input type="checkbox" name="neutralizado" checked={neutralizado} onChange={(e) => setNeutralizado(e.target.checked)} className="mt-0.5" />
                        <span>
                            Exposição eliminada ou neutralizada — NR-15, item 15.4. Marque só com a comprovação do uso efetivo da proteção
                            (Súmula 289 do TST); o simples fornecimento do EPI não exime o empregador.
                        </span>
                    </label>
                    {neutralizado && (
                        <label className="text-[11px] text-fg-subtle md:col-span-2">Como ficou comprovada a neutralização
                            <textarea name="justificativaNeutra" rows={2} defaultValue={valores.justificativaNeutra ?? ""} className={`${campoClasse} mt-1`} />
                        </label>
                    )}
                </div>
            )}

            {apura.periculosidade && (
                <div className="grid gap-3 md:grid-cols-2">
                    <label className="text-[11px] text-fg-subtle">Anexo da NR-16
                        <select name="anexoNr16" value={anexo16} onChange={(e) => setAnexo16(e.target.value)} className={`${campoClasse} mt-1`}>
                            <option value="">— não perigoso —</option>
                            {ANEXOS_NR16.map((a) => (
                                <option key={a.codigo} value={a.codigo}>
                                    Anexo {a.codigo} — {a.titulo}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex items-start gap-2 self-end pb-2 text-[11px] text-fg-subtle">
                        <input type="checkbox" name="perigosa" defaultChecked={valores.perigosa} disabled={!anexo16} className="mt-0.5" />
                        <span>Atividade perigosa — adicional de 30% (NR-16, item 16.2). Exposição ocasional não dá direito (Súmula 364 do TST).</span>
                    </label>
                </div>
            )}

            <label className="block text-[11px] text-fg-subtle">Fundamentação do perito
                <textarea name="fundamentacao" rows={2} defaultValue={valores.fundamentacao ?? ""} className={`${campoClasse} mt-1`} placeholder="O que foi observado em campo que sustenta este enquadramento." />
            </label>

            <div className="flex justify-end">
                <BotaoEnviar pendente="Salvando…">Salvar enquadramento</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
