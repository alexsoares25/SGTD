"use client";

import { useState, useTransition } from "react";
import type { TipoExameSst, TipoRiscoSst } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse, Selo } from "@/modules/qualidade/componentes/Selos";
import { ROTULO_TIPO_RISCO } from "../../dominio";
import { removerExame, salvarExame } from "../acoes";
import { periodicidadeEmTexto, ROTULO_TIPO_EXAME, SIGLA_TIPO_EXAME, TIPOS_EXAME } from "../dominio";

export interface ExamePrevisto {
    id: string;
    exame: string;
    naturezas: TipoExameSst[];
    periodicidadeMeses: number | null;
    periodicidadeTexto: string | null;
    baseLegal: string | null;
    obrigatorio: boolean;
    observacoes: string | null;
    gheId: string | null;
    ghe: { id: string; setor: string; cargo: string } | null;
    risco: { id: string; tipo: TipoRiscoSst; perigo: string } | null;
}

export interface GrupoDoPgr {
    id: string;
    setor: string;
    cargo: string;
    riscos: { id: string; tipo: TipoRiscoSst; perigo: string }[];
}

function FormularioExame({
    pcmsoId,
    grupos,
    exame,
    aoFechar,
}: {
    pcmsoId: string;
    grupos: GrupoDoPgr[];
    exame?: ExamePrevisto;
    aoFechar: () => void;
}) {
    // o risco oferecido tem de ser do grupo escolhido: é ele que justifica o exame
    const [gheId, setGheId] = useState(exame?.gheId ?? "");
    const riscos = grupos.find((g) => g.id === gheId)?.riscos ?? [];

    return (
        <FormularioDeAcao acao={salvarExame} aoConcluir={aoFechar} className="grid gap-3 rounded-xl border border-divider bg-surface-2 p-3 sm:grid-cols-2 lg:grid-cols-4">
            <input type="hidden" name="pcmsoId" value={pcmsoId} />
            {exame && <input type="hidden" name="id" value={exame.id} />}

            <label className="text-xs text-fg-subtle sm:col-span-2">Exame *
                <input name="exame" required maxLength={200} defaultValue={exame?.exame} className={`${campoClasse} mt-1`} placeholder="Ex.: Audiometria tonal" />
            </label>
            <label className="text-xs text-fg-subtle">Grupo (GHE)
                <select name="gheId" value={gheId} onChange={(e) => setGheId(e.target.value)} className={`${campoClasse} mt-1`}>
                    <option value="">Todos os trabalhadores</option>
                    {grupos.map((g) => <option key={g.id} value={g.id}>{g.setor} — {g.cargo}</option>)}
                </select>
            </label>
            <label className="text-xs text-fg-subtle">Risco que o exige
                <select name="riscoId" defaultValue={exame?.risco?.id ?? ""} className={`${campoClasse} mt-1`} disabled={!gheId}>
                    <option value="">— exame clínico geral —</option>
                    {riscos.map((r) => <option key={r.id} value={r.id}>{ROTULO_TIPO_RISCO[r.tipo]}: {r.perigo}</option>)}
                </select>
            </label>

            <fieldset className="text-xs text-fg-subtle sm:col-span-2 lg:col-span-3">
                <legend>Naturezas *</legend>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                    {TIPOS_EXAME.map((t) => (
                        <label key={t} className="flex items-center gap-1.5">
                            <input
                                type="checkbox"
                                name="naturezas"
                                value={t}
                                defaultChecked={exame ? exame.naturezas.includes(t) : t === "ADMISSIONAL" || t === "PERIODICO" || t === "DEMISSIONAL"}
                            />
                            {ROTULO_TIPO_EXAME[t]}
                        </label>
                    ))}
                </div>
            </fieldset>
            <label className="text-xs text-fg-subtle">Periodicidade (meses)
                <input name="periodicidadeMeses" type="number" min={1} max={120} defaultValue={exame?.periodicidadeMeses ?? 12} className={`${campoClasse} mt-1`} />
                <span className="mt-1 block text-[11px] text-fg-faint">Em branco: só por evento, ou use a regra ao lado.</span>
            </label>

            <label className="text-xs text-fg-subtle sm:col-span-2">Regra de periodicidade, quando não cabe num número
                <input name="periodicidadeTexto" maxLength={300} defaultValue={exame?.periodicidadeTexto ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: a cada 2 anos até 15 anos de exposição e, após, a cada ano" />
                <span className="mt-1 block text-[11px] text-fg-faint">Preenchida, é ela que vale no documento. O RX de tórax do Anexo III é o caso típico.</span>
            </label>
            <label className="text-xs text-fg-subtle sm:col-span-2">Base legal
                <input name="baseLegal" maxLength={200} defaultValue={exame?.baseLegal ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: NR-07, Anexo II, item 4.1" />
                <span className="mt-1 block text-[11px] text-fg-faint">Vai impressa no PCMSO: é o que sustenta o exame numa fiscalização.</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-fg-subtle sm:col-span-2">
                <input type="checkbox" name="obrigatorio" value="1" defaultChecked={exame?.obrigatorio ?? true} /> Obrigatório
            </label>
            <label className="text-xs text-fg-subtle sm:col-span-2 lg:col-span-4">Observações
                <input name="observacoes" maxLength={300} defaultValue={exame?.observacoes ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: a coleta segue o momento indicado no Quadro 1 do Anexo I" />
            </label>

            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="button" variant="ghost" size="sm" onClick={aoFechar}>Fechar</Button>
                <BotaoEnviar size="sm" pendente="Salvando…">{exame ? "Salvar exame" : "Acrescentar exame"}</BotaoEnviar>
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
                if (!window.confirm("Remover este exame do programa?")) return;
                iniciar(async () => {
                    const r = await removerExame(id);
                    if (!r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "…" : "Remover"}
        </Button>
    );
}

/** Quadro de exames previstos, agrupado por grupo homogêneo. */
export function Exames({
    pcmsoId,
    exames,
    grupos,
    podeEditar,
}: {
    pcmsoId: string;
    exames: ExamePrevisto[];
    grupos: GrupoDoPgr[];
    podeEditar: boolean;
}) {
    const [novo, setNovo] = useState(false);
    const [editando, setEditando] = useState<string | null>(null);

    // "Todos os trabalhadores" primeiro, depois cada grupo na ordem do PGR
    const chaves = ["", ...grupos.map((g) => g.id)];
    const porGrupo = chaves
        .map((k) => ({
            chave: k,
            titulo: k ? (() => { const g = grupos.find((x) => x.id === k); return g ? `${g.setor} — ${g.cargo}` : "Grupo removido"; })() : "Todos os trabalhadores",
            itens: exames.filter((e) => (e.gheId ?? "") === k),
        }))
        .filter((g) => g.itens.length);

    // exames cujo grupo não está mais no PGR ligado
    const orfaos = exames.filter((e) => e.gheId && !grupos.some((g) => g.id === e.gheId));
    if (orfaos.length) porGrupo.push({ chave: "orfaos", titulo: "Fora dos grupos do PGR atual", itens: orfaos });

    return (
        <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-fg">Exames previstos ({exames.length})</h2>
                {podeEditar && !novo && (
                    <Button type="button" size="sm" variant="outline" onClick={() => setNovo(true)}>Acrescentar exame</Button>
                )}
            </div>

            {novo && <FormularioExame pcmsoId={pcmsoId} grupos={grupos} aoFechar={() => setNovo(false)} />}

            {!exames.length && !novo && (
                <p className="text-sm text-fg-subtle">
                    Nenhum exame previsto. Use <strong>Gerar do inventário</strong> para partir dos riscos do PGR, ou acrescente à mão.
                </p>
            )}

            {porGrupo.map((g) => (
                <div key={g.chave} className="overflow-hidden rounded-xl border border-divider">
                    <p className="border-b border-divider bg-surface-2 px-3 py-2 text-xs font-semibold text-fg">{g.titulo}</p>
                    <table className="w-full text-sm">
                        <thead className="border-b border-divider-soft text-left text-[11px] uppercase tracking-wider text-fg-faint">
                            <tr>
                                <th className="px-3 py-2">Exame</th>
                                <th className="px-3 py-2">Risco</th>
                                <th className="px-3 py-2">Naturezas</th>
                                <th className="px-3 py-2">Periodicidade</th>
                                {podeEditar && <th className="px-3 py-2" />}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {g.itens.map((e) => (
                                <tr key={e.id}>
                                    {editando === e.id ? (
                                        <td colSpan={podeEditar ? 5 : 4} className="p-3">
                                            <FormularioExame pcmsoId={pcmsoId} grupos={grupos} exame={e} aoFechar={() => setEditando(null)} />
                                        </td>
                                    ) : (
                                        <>
                                            <td className="px-3 py-2">
                                                <span className="text-fg">{e.exame}</span>
                                                {!e.obrigatorio && <Selo tom="neutro">facultativo</Selo>}
                                                {e.baseLegal && <span className="block text-[11px] text-fg-subtle">{e.baseLegal}</span>}
                                                {e.observacoes && <span className="block text-[11px] text-fg-faint">{e.observacoes}</span>}
                                            </td>
                                            <td className="px-3 py-2 text-fg-subtle">
                                                {e.risco ? `${ROTULO_TIPO_RISCO[e.risco.tipo]}: ${e.risco.perigo}` : "Clínico geral"}
                                            </td>
                                            <td className="px-3 py-2 text-fg-subtle">
                                                {e.naturezas.map((n) => SIGLA_TIPO_EXAME[n]).join(" · ") || "—"}
                                            </td>
                                            <td className="px-3 py-2 text-fg-subtle">{periodicidadeEmTexto(e.periodicidadeMeses, e.periodicidadeTexto)}</td>
                                            {podeEditar && (
                                                <td className="px-3 py-2 text-right whitespace-nowrap">
                                                    <Button type="button" variant="ghost" size="sm" onClick={() => setEditando(e.id)}>Editar</Button>
                                                    <BotaoRemover id={e.id} />
                                                </td>
                                            )}
                                        </>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ))}

            <p className="text-[11px] text-fg-faint">
                Siglas: {TIPOS_EXAME.map((t) => `${SIGLA_TIPO_EXAME[t]} = ${ROTULO_TIPO_EXAME[t]}`).join(" · ")}.
            </p>
        </section>
    );
}
