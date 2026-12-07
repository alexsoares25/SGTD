"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { excluirPgr, registrarRevisao } from "../acoes";

/** Revisão do PGR: revisão + 1, elaboração hoje, vigência de mais 2 anos. */
export function BotaoRevisao({ id, revisao }: { id: string; revisao: number }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm(`Registrar a revisão ${String(revisao + 1).padStart(2, "0")}? A data de elaboração vira hoje e a vigência passa a 2 anos.`)) return;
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

/** Apaga o PGR com grupos, riscos e ações (só administrador). */
export function BotaoExcluir({ id, codigo }: { id: string; codigo: string }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm(`Apagar ${codigo} com todos os grupos, riscos e ações? Não dá para desfazer.`)) return;
                iniciar(async () => {
                    const r = await excluirPgr(id);
                    if (r && !r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Apagando…" : "Apagar"}
        </Button>
    );
}
