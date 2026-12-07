"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { excluirAudiometria, excluirPca, registrarRevisaoPca } from "../acoes";

export function BotaoRevisaoPca({ id, revisao }: { id: string; revisao: number }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm(`Registrar a revisão ${String(revisao + 1).padStart(2, "0")}? A data de elaboração vira hoje.`)) return;
                iniciar(async () => {
                    const r = await registrarRevisaoPca(id);
                    alert(r.ok ? r.mensagem : r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Registrando…" : "Nova revisão"}
        </Button>
    );
}

export function BotaoExcluirPca({ id, codigo }: { id: string; codigo: string }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm(`Apagar ${codigo}? Os audiogramas dos trabalhadores continuam guardados; só perdem o vínculo com este programa. Não dá para desfazer.`)) return;
                iniciar(async () => {
                    const r = await excluirPca(id);
                    if (r && !r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Apagando…" : "Apagar"}
        </Button>
    );
}

export function BotaoExcluirAudiometria({ id, data }: { id: string; data: string }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                const aviso = "O exame seguinte passa a ser comparado com a referência anterior, e o registro do exame 0281 deste audiograma também é apagado.";
                if (!window.confirm(`Apagar o audiograma de ${data}? ${aviso} Não dá para desfazer.`)) return;
                iniciar(async () => {
                    const r = await excluirAudiometria(id);
                    if (r.ok) window.location.reload();
                    else alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Apagando…" : "Apagar"}
        </Button>
    );
}
