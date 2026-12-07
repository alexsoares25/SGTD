"use client";

import { useState, useTransition } from "react";
import type { HierarquiaControleSst, StatusAcaoSst } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse, Selo } from "@/modules/qualidade/componentes/Selos";
import { alternarAcao, removerAcao, salvarAcao } from "../acoes";
import { HIERARQUIA, ROTULO_HIERARQUIA, ROTULO_STATUS_ACAO, STATUS_ACAO } from "../dominio";

interface Acao {
    id: string;
    descricao: string;
    hierarquia: HierarquiaControleSst;
    responsavel: string | null;
    prazo: string | null;
    status: StatusAcaoSst;
    atrasada: boolean;
    risco: string | null;
}

const TOM = { PENDENTE: "alerta", EM_ANDAMENTO: "info", CONCLUIDA: "sucesso", CANCELADA: "neutro" } as const;

/** Plano de ação do PGR: clicar na situação avança pendente → em andamento → concluída. */
export function PlanoDeAcao({ pgrId, acoes, riscos }: { pgrId: string; acoes: Acao[]; riscos: { id: string; rotulo: string }[] }) {
    const [abrindo, setAbrindo] = useState(false);
    const [pendente, iniciar] = useTransition();
    const executar = (acao: () => Promise<{ ok: boolean; erros?: string[] }>) =>
        iniciar(async () => {
            const r = await acao();
            if (!r.ok) alert(r.erros?.join("\n") ?? "Não foi possível salvar.");
        });

    return (
        <div className={cn("space-y-3", pendente && "opacity-70")}>
            {acoes.length ? (
                <ul className="divide-y divide-divider-soft">
                    {acoes.map((a) => (
                        <li key={a.id} className="flex flex-wrap items-start justify-between gap-2 py-2">
                            <div className="min-w-0 flex-1">
                                <p className={cn("text-sm text-fg", a.status === "CONCLUIDA" && "text-fg-subtle line-through")}>{a.descricao}</p>
                                <p className="text-xs text-fg-faint">
                                    {[ROTULO_HIERARQUIA[a.hierarquia], a.risco && `risco: ${a.risco}`, a.responsavel, a.prazo && `prazo ${a.prazo}`].filter(Boolean).join(" · ")}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                {a.atrasada && <Selo tom="perigo">Atrasada</Selo>}
                                <button type="button" disabled={pendente} onClick={() => executar(() => alternarAcao(a.id))} title="Clique para avançar a situação">
                                    <Selo tom={TOM[a.status]} className="cursor-pointer hover:brightness-125">{ROTULO_STATUS_ACAO[a.status]}</Selo>
                                </button>
                                <button
                                    type="button"
                                    disabled={pendente}
                                    onClick={() => window.confirm("Remover esta ação?") && executar(() => removerAcao(a.id))}
                                    className="text-xs text-danger hover:underline"
                                >
                                    Remover
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-sm text-fg-subtle">Nenhuma ação registrada. Riscos moderados ou acima pedem ação com prazo.</p>
            )}

            {abrindo ? (
                <FormularioDeAcao acao={salvarAcao} className="grid gap-3 border-t border-divider-soft pt-3 sm:grid-cols-2">
                    <input type="hidden" name="pgrId" value={pgrId} />
                    <label className="text-xs text-fg-subtle sm:col-span-2">Ação *
                        <textarea name="descricao" required rows={2} className={`${campoClasse} mt-1`} placeholder="Ex.: Enclausurar o compressor" />
                    </label>
                    <label className="text-xs text-fg-subtle">Tipo de controle *
                        <select name="hierarquia" required defaultValue="ENGENHARIA" className={`${campoClasse} mt-1`}>
                            {HIERARQUIA.map((h) => <option key={h} value={h}>{ROTULO_HIERARQUIA[h]}</option>)}
                        </select>
                    </label>
                    <label className="text-xs text-fg-subtle">Risco tratado
                        <select name="riscoId" defaultValue="" className={`${campoClasse} mt-1`}>
                            <option value="">Ação geral do programa</option>
                            {riscos.map((r) => <option key={r.id} value={r.id}>{r.rotulo}</option>)}
                        </select>
                    </label>
                    <label className="text-xs text-fg-subtle">Responsável
                        <input name="responsavel" className={`${campoClasse} mt-1`} placeholder="Nome ou cargo" />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        <label className="text-xs text-fg-subtle">Prazo
                            <input type="date" name="prazo" className={`${campoClasse} mt-1`} />
                        </label>
                        <label className="text-xs text-fg-subtle">Situação
                            <select name="status" defaultValue="PENDENTE" className={`${campoClasse} mt-1`}>
                                {STATUS_ACAO.map((s) => <option key={s} value={s}>{ROTULO_STATUS_ACAO[s]}</option>)}
                            </select>
                        </label>
                    </div>
                    <div className="flex justify-end gap-2 sm:col-span-2">
                        <Button type="button" variant="ghost" size="sm" onClick={() => setAbrindo(false)}>Fechar</Button>
                        <BotaoEnviar size="sm" pendente="Salvando…">Salvar ação</BotaoEnviar>
                    </div>
                </FormularioDeAcao>
            ) : (
                <Button type="button" variant="outline" size="sm" onClick={() => setAbrindo(true)}>Nova ação</Button>
            )}
        </div>
    );
}
