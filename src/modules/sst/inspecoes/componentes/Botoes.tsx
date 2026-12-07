"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { excluirInspecao, excluirItem, levarAoPlanoDeAcao } from "../acoes";

const HIERARQUIAS: [string, string][] = [
    ["ELIMINACAO", "Eliminação"],
    ["SUBSTITUICAO", "Substituição"],
    ["ENGENHARIA", "Proteção coletiva (engenharia)"],
    ["ADMINISTRATIVA", "Administrativa ou organização do trabalho"],
    ["EPI", "EPI"],
];

export function BotaoExcluirInspecao({ id, titulo }: { id: string; titulo: string }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm(`Apagar a inspeção “${titulo}” e todos os itens? As ações já criadas no plano de ação permanecem. Não dá para desfazer.`)) return;
                iniciar(async () => {
                    const r = await excluirInspecao(id);
                    if (r && !r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Apagando…" : "Apagar"}
        </Button>
    );
}

export function BotaoExcluirItem({ id }: { id: string }) {
    const router = useRouter();
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm("Apagar este item da inspeção?")) return;
                iniciar(async () => {
                    const r = await excluirItem(id);
                    if (r.ok) router.refresh();
                    else alert(r.erros?.join("\n"));
                });
            }}
        >
            Apagar
        </Button>
    );
}

/** A hierarquia da medida corretiva é escolha de quem decide a correção; não há padrão. */
export function LevarAoPlano({ itemId }: { itemId: string }) {
    const router = useRouter();
    const [aberto, setAberto] = useState(false);
    const [pendente, iniciar] = useTransition();
    if (!aberto) return <Button type="button" variant="outline" size="sm" onClick={() => setAberto(true)}>Levar ao plano de ação</Button>;
    return (
        <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                iniciar(async () => {
                    const r = await levarAoPlanoDeAcao(itemId, String(f.get("hierarquia")), String(f.get("prazo") ?? ""), String(f.get("responsavel") ?? ""));
                    if (r.ok) router.refresh();
                    else alert(r.erros?.join("\n"));
                });
            }}
        >
            <label className="text-[11px] text-fg-subtle">Medida corretiva
                <select name="hierarquia" required defaultValue="" className={`${campoClasse} mt-0.5 w-64`}>
                    <option value="" disabled>Escolha…</option>
                    {HIERARQUIAS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                </select>
            </label>
            <label className="text-[11px] text-fg-subtle">Prazo
                <input type="date" name="prazo" className={`${campoClasse} mt-0.5 w-40`} />
            </label>
            <label className="text-[11px] text-fg-subtle">Responsável
                <input name="responsavel" maxLength={120} className={`${campoClasse} mt-0.5 w-48`} />
            </label>
            <Button type="submit" size="sm" disabled={pendente}>Criar ação</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setAberto(false)}>Cancelar</Button>
        </form>
    );
}
