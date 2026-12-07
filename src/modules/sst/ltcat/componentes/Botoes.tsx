"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { excluirLtcat, registrarRevisao, trazerConclusaoProposta } from "../acoes";

/** Revisão do laudo: revisão + 1 e emissão hoje. */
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

/** Traz a conclusão que o sistema propõe a partir do inventário. */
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

/** Apaga o laudo (só administrador): ele é prova do período trabalhado. */
export function BotaoExcluir({ id, codigo }: { id: string; codigo: string }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm(`Apagar ${codigo}? O laudo é prova do período trabalhado perante o INSS. Não dá para desfazer.`)) return;
                iniciar(async () => {
                    const r = await excluirLtcat(id);
                    if (r && !r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Apagando…" : "Apagar"}
        </Button>
    );
}
