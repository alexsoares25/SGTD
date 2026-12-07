"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { excluirLip, registrarRevisao, removerItem, trazerConclusaoProposta, trazerRiscosDoInventario } from "../acoes";

/** Traz do inventário do PGR os riscos que ainda não estão na perícia. */
export function BotaoTrazerRiscos({ id, jaTem }: { id: string; jaTem: number }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant={jaTem ? "outline" : "default"}
            size="sm"
            disabled={pendente}
            onClick={() =>
                iniciar(async () => {
                    const r = await trazerRiscosDoInventario(id);
                    alert(r.ok ? r.mensagem : r.erros?.join("\n"));
                })
            }
        >
            {pendente ? "Trazendo…" : jaTem ? "Trazer riscos novos" : "Trazer riscos do inventário"}
        </Button>
    );
}

export function BotaoRevisao({ id, revisao }: { id: string; revisao: number }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm(`Registrar a revisão ${String(revisao + 1).padStart(2, "0")}? A data de emissão vira hoje.`)) return;
                iniciar(async () => {
                    const r = await registrarRevisao(id);
                    alert(r.ok ? r.mensagem : r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Registrando…" : "Nova revisão"}
        </Button>
    );
}

export function BotaoConclusaoProposta({ id, jaTem }: { id: string; jaTem: boolean }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pendente}
            onClick={() =>
                iniciar(async () => {
                    const r = await trazerConclusaoProposta(id);
                    alert(r.ok ? r.mensagem : r.erros?.join("\n"));
                })
            }
            title={jaTem ? "Já há conclusão escrita: apague-a antes para não sobrescrever o texto do profissional." : undefined}
        >
            {pendente ? "Trazendo…" : "Trazer conclusão proposta"}
        </Button>
    );
}

/** Retira um agente da perícia (o risco continua no inventário do PGR). */
export function BotaoRemoverItem({ itemId, perigo }: { itemId: string; perigo: string }) {
    const [pendente, iniciar] = useTransition();
    return (
        <button
            type="button"
            disabled={pendente}
            className="text-[11px] text-fg-faint underline hover:text-danger disabled:opacity-50"
            onClick={() => {
                if (!window.confirm(`Tirar "${perigo}" desta perícia? O risco continua no inventário do PGR.`)) return;
                iniciar(async () => {
                    const r = await removerItem(itemId);
                    if (!r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Retirando…" : "Retirar da perícia"}
        </button>
    );
}

export function BotaoExcluir({ id, codigo }: { id: string; codigo: string }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm(`Apagar ${codigo}? O laudo caracteriza (ou afasta) adicional de salário. Não dá para desfazer.`)) return;
                iniciar(async () => {
                    const r = await excluirLip(id);
                    if (r && !r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Apagando…" : "Apagar"}
        </Button>
    );
}
