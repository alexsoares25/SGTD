"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { excluirTrabalhador } from "../acoes";

/** Apaga o trabalhador (só administrador). */
export function BotaoExcluirTrabalhador({ id, nome }: { id: string; nome: string }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm(`Apagar ${nome} do cadastro? Não dá para desfazer.`)) return;
                iniciar(async () => {
                    const r = await excluirTrabalhador(id);
                    if (r && !r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Apagando…" : "Apagar"}
        </Button>
    );
}
