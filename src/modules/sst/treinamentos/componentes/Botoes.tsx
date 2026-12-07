"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { excluirTreinamento } from "../acoes";

export function BotaoExcluirTreinamento({ id }: { id: string }) {
    const router = useRouter();
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm("Apagar este registro de treinamento? O certificado é documento que a NR-01 manda arquivar (1.7.3). Não dá para desfazer.")) return;
                iniciar(async () => {
                    const r = await excluirTreinamento(id);
                    if (r.ok) router.refresh();
                    else alert(r.erros?.join("\n"));
                });
            }}
        >
            Apagar
        </Button>
    );
}
