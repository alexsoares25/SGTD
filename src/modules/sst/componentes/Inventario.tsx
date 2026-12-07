"use client";

import { useState, useTransition } from "react";
import type { ExposicaoSst, TipoRiscoSst } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { removerGhe, removerRisco, salvarGhe, salvarRisco } from "../acoes";
import {
    classeDaCelula,
    COR_TIPO_RISCO,
    CRITERIO_CLASSE,
    EXEMPLOS_PERIGO,
    EXPOSICOES,
    nivelDeRisco,
    ROTULO_CLASSE,
    ROTULO_EXPOSICAO,
    ROTULO_PROBABILIDADE,
    ROTULO_SEVERIDADE,
    ROTULO_TIPO_RISCO,
    TIPOS_RISCO,
} from "../dominio";
import { COR_CLASSE } from "./cores";

export interface Risco {
    id: string;
    tipo: TipoRiscoSst;
    perigo: string;
    fonteGeradora: string | null;
    possiveisDanos: string | null;
    exposicao: ExposicaoSst;
    probabilidade: number;
    severidade: number;
    avaliacaoQuantitativa: string | null;
    medidasExistentes: string | null;
    episIndicados: string | null;
}

export interface Ghe {
    id: string;
    setor: string;
    cargo: string;
    descricaoAtividades: string | null;
    numeroTrabalhadores: number | null;
    riscos: Risco[];
}

function Classe({ p, s }: { p: number; s: number }) {
    const nivel = nivelDeRisco(p, s);
    const classe = classeDaCelula(p, s);
    const cor = COR_CLASSE[classe];
    return (
        <span className="inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: cor.fundo, color: cor.texto }}>
            {ROTULO_CLASSE[classe]} · {nivel}
        </span>
    );
}

function FormularioRisco({ gheId, risco, aoFechar }: { gheId: string; risco?: Risco; aoFechar: () => void }) {
    const [tipo, setTipo] = useState<TipoRiscoSst>(risco?.tipo ?? "FISICO");
    const [p, setP] = useState(risco?.probabilidade ?? 3);
    const [s, setS] = useState(risco?.severidade ?? 3);
    const classe = classeDaCelula(p, s);
    const lista = `perigos-${gheId}-${risco?.id ?? "novo"}`;

    return (
        <FormularioDeAcao acao={salvarRisco} className="grid gap-3 rounded-xl border border-divider bg-surface-2 p-3 sm:grid-cols-2 lg:grid-cols-4">
            <input type="hidden" name="gheId" value={gheId} />
            {risco && <input type="hidden" name="id" value={risco.id} />}
            <label className="text-xs text-fg-subtle">Tipo *
                <select name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoRiscoSst)} className={`${campoClasse} mt-1`}>
                    {TIPOS_RISCO.map((t) => <option key={t} value={t}>{ROTULO_TIPO_RISCO[t]}</option>)}
                </select>
            </label>
            <label className="text-xs text-fg-subtle sm:col-span-1 lg:col-span-2">Perigo / agente *
                <input name="perigo" required list={lista} defaultValue={risco?.perigo} className={`${campoClasse} mt-1`} placeholder="Escolha da lista ou escreva" />
                <datalist id={lista}>{EXEMPLOS_PERIGO[tipo].map((x) => <option key={x} value={x} />)}</datalist>
            </label>
            <label className="text-xs text-fg-subtle">Exposição
                <select name="exposicao" defaultValue={risco?.exposicao ?? "HABITUAL_INTERMITENTE"} className={`${campoClasse} mt-1`}>
                    {EXPOSICOES.map((x) => <option key={x} value={x}>{ROTULO_EXPOSICAO[x]}</option>)}
                </select>
            </label>
            <label className="text-xs text-fg-subtle sm:col-span-2">Fonte geradora
                <input name="fonteGeradora" defaultValue={risco?.fonteGeradora ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: compressor, britador, andaime" />
            </label>
            <label className="text-xs text-fg-subtle sm:col-span-2">Possíveis danos à saúde
                <input name="possiveisDanos" defaultValue={risco?.possiveisDanos ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: PAIR, fraturas, LER/DORT" />
            </label>
            <label className="text-xs text-fg-subtle">Probabilidade *
                <select name="probabilidade" value={p} onChange={(e) => setP(Number(e.target.value))} className={`${campoClasse} mt-1`}>
                    {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{ROTULO_PROBABILIDADE[n]}</option>)}
                </select>
            </label>
            <label className="text-xs text-fg-subtle">Severidade *
                <select name="severidade" value={s} onChange={(e) => setS(Number(e.target.value))} className={`${campoClasse} mt-1`}>
                    {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{ROTULO_SEVERIDADE[n]}</option>)}
                </select>
            </label>
            <div className="text-xs text-fg-subtle sm:col-span-2">
                Classificação
                <p className="mt-2 flex flex-wrap items-center gap-2">
                    <Classe p={p} s={s} />
                    <span className="text-fg-faint">{CRITERIO_CLASSE[classe]}</span>
                </p>
            </div>
            <label className="text-xs text-fg-subtle sm:col-span-2">Avaliação quantitativa
                <input name="avaliacaoQuantitativa" defaultValue={risco?.avaliacaoQuantitativa ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: 88 dB(A) — LT 85 dB(A)" />
            </label>
            <label className="text-xs text-fg-subtle sm:col-span-2">EPIs indicados
                <input name="episIndicados" defaultValue={risco?.episIndicados ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: protetor auricular CA 00000" />
            </label>
            <label className="text-xs text-fg-subtle sm:col-span-2 lg:col-span-4">Medidas de controle existentes
                <textarea name="medidasExistentes" rows={2} defaultValue={risco?.medidasExistentes ?? ""} className={`${campoClasse} mt-1`} />
            </label>
            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="button" variant="ghost" size="sm" onClick={aoFechar}>Fechar</Button>
                <BotaoEnviar size="sm" pendente="Salvando…">{risco ? "Salvar risco" : "Registrar risco"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}

function FormularioGhe({ pgrId, ghe, aoFechar }: { pgrId: string; ghe?: Ghe; aoFechar?: () => void }) {
    return (
        <FormularioDeAcao acao={salvarGhe} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
            <input type="hidden" name="pgrId" value={pgrId} />
            {ghe && <input type="hidden" name="id" value={ghe.id} />}
            <label className="text-xs text-fg-subtle lg:col-span-2">Setor *
                <input name="setor" required defaultValue={ghe?.setor} className={`${campoClasse} mt-1`} placeholder="Ex.: Manutenção" />
            </label>
            <label className="text-xs text-fg-subtle lg:col-span-2">Cargo / função *
                <input name="cargo" required defaultValue={ghe?.cargo} className={`${campoClasse} mt-1`} placeholder="Ex.: Mecânico" />
            </label>
            <label className="text-xs text-fg-subtle">Nº de trabalhadores
                <input name="numeroTrabalhadores" type="number" min={0} defaultValue={ghe?.numeroTrabalhadores ?? ""} className={`${campoClasse} mt-1`} />
            </label>
            <div className="flex gap-2">
                {aoFechar && <Button type="button" variant="ghost" size="sm" onClick={aoFechar}>Fechar</Button>}
                <BotaoEnviar size="sm" variant={ghe ? "default" : "outline"} pendente="…">{ghe ? "Salvar" : "Acrescentar"}</BotaoEnviar>
            </div>
            <label className="text-xs text-fg-subtle sm:col-span-2 lg:col-span-6">Descrição das atividades
                <textarea name="descricaoAtividades" rows={2} defaultValue={ghe?.descricaoAtividades ?? ""} className={`${campoClasse} mt-1`} placeholder="O que o trabalhador faz, onde e com quais equipamentos" />
            </label>
        </FormularioDeAcao>
    );
}

function BlocoGhe({ pgrId, ghe, indice }: { pgrId: string; ghe: Ghe; indice: number }) {
    const [editandoGhe, setEditandoGhe] = useState(false);
    const [riscoAberto, setRiscoAberto] = useState<string | "novo" | null>(null);
    const [pendente, iniciar] = useTransition();
    const executar = (acao: () => Promise<{ ok: boolean; erros?: string[] }>) =>
        iniciar(async () => {
            const r = await acao();
            if (!r.ok) alert(r.erros?.join("\n") ?? "Não foi possível salvar.");
        });

    return (
        <section className="rounded-xl border border-divider bg-surface-1 p-4">
            {editandoGhe ? (
                <FormularioGhe pgrId={pgrId} ghe={ghe} aoFechar={() => setEditandoGhe(false)} />
            ) : (
                <header className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-faint">GHE {String(indice + 1).padStart(2, "0")} · {ghe.setor}</p>
                        <h3 className="text-base font-semibold text-fg">{ghe.cargo}</h3>
                        <p className="text-xs text-fg-subtle">
                            {ghe.numeroTrabalhadores !== null ? `${ghe.numeroTrabalhadores} trabalhador(es)` : "Nº de trabalhadores não informado"}
                            {ghe.descricaoAtividades && ` · ${ghe.descricaoAtividades}`}
                        </p>
                    </div>
                    <div className="flex gap-3 text-xs">
                        <button type="button" onClick={() => setEditandoGhe(true)} className="text-fg-subtle hover:text-fg hover:underline">Editar</button>
                        <button
                            type="button"
                            disabled={pendente}
                            onClick={() => window.confirm(`Remover ${ghe.setor} / ${ghe.cargo} e os ${ghe.riscos.length} risco(s) dele?`) && executar(() => removerGhe(ghe.id))}
                            className="text-danger hover:underline"
                        >
                            Remover
                        </button>
                    </div>
                </header>
            )}

            <div className="mt-3 space-y-2">
                {ghe.riscos.map((r) =>
                    riscoAberto === r.id ? (
                        <FormularioRisco key={r.id} gheId={ghe.id} risco={r} aoFechar={() => setRiscoAberto(null)} />
                    ) : (
                        <div key={r.id} className="flex flex-wrap items-start gap-3 rounded-lg border border-divider-soft px-3 py-2">
                            <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: COR_TIPO_RISCO[r.tipo] }} title={ROTULO_TIPO_RISCO[r.tipo]} />
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-fg">
                                    {r.perigo} <span className="font-normal text-fg-faint">· {ROTULO_TIPO_RISCO[r.tipo]}</span>
                                </p>
                                <p className="text-xs text-fg-subtle">
                                    {[r.fonteGeradora && `Fonte: ${r.fonteGeradora}`, r.possiveisDanos && `Danos: ${r.possiveisDanos}`, ROTULO_EXPOSICAO[r.exposicao], r.avaliacaoQuantitativa]
                                        .filter(Boolean)
                                        .join(" · ")}
                                </p>
                                {(r.medidasExistentes || r.episIndicados) && (
                                    <p className="text-xs text-fg-faint">
                                        {[r.medidasExistentes && `Controles: ${r.medidasExistentes}`, r.episIndicados && `EPI: ${r.episIndicados}`].filter(Boolean).join(" · ")}
                                    </p>
                                )}
                            </div>
                            <Classe p={r.probabilidade} s={r.severidade} />
                            <div className="flex gap-3 text-xs">
                                <button type="button" onClick={() => setRiscoAberto(r.id)} className="text-fg-subtle hover:text-fg hover:underline">Editar</button>
                                <button
                                    type="button"
                                    disabled={pendente}
                                    onClick={() => window.confirm(`Remover o risco "${r.perigo}"?`) && executar(() => removerRisco(r.id))}
                                    className="text-danger hover:underline"
                                >
                                    Remover
                                </button>
                            </div>
                        </div>
                    ),
                )}
                {!ghe.riscos.length && riscoAberto !== "novo" && <p className="text-sm text-fg-subtle">Nenhum risco registrado neste grupo.</p>}
                {riscoAberto === "novo" ? (
                    <FormularioRisco gheId={ghe.id} aoFechar={() => setRiscoAberto(null)} />
                ) : (
                    <Button type="button" variant="outline" size="sm" onClick={() => setRiscoAberto("novo")}>Registrar risco</Button>
                )}
            </div>
        </section>
    );
}

/** Inventário de riscos: um bloco por grupo homogêneo (setor / cargo). */
export function Inventario({ pgrId, ghes }: { pgrId: string; ghes: Ghe[] }) {
    return (
        <div className="space-y-4">
            {ghes.map((g, i) => <BlocoGhe key={g.id} pgrId={pgrId} ghe={g} indice={i} />)}
            {!ghes.length && (
                <p className="text-sm text-fg-subtle">
                    Comece pelos grupos homogêneos de exposição: cada setor com o cargo ou função que tem a mesma exposição. Os riscos são registrados dentro de cada grupo.
                </p>
            )}
            <div className="rounded-xl border border-dashed border-divider-strong p-4">
                <p className="mb-3 text-sm font-semibold text-fg">Novo grupo (setor / cargo)</p>
                <FormularioGhe pgrId={pgrId} />
            </div>
        </div>
    );
}
