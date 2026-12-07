"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { excluirEpc, excluirVerificacao, levarAoPlanoDeAcao } from "../acoes";

export function BotaoExcluirEpc({ id, descricao }: { id: string; descricao: string }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm(`Apagar “${descricao}” do cadastro? Não dá para desfazer.`)) return;
                iniciar(async () => {
                    const r = await excluirEpc(id);
                    if (r && !r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Apagando…" : "Apagar"}
        </Button>
    );
}

export function BotaoExcluirVerificacao({ id }: { id: string }) {
    const router = useRouter();
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm("Apagar esta verificação? O histórico de verificação e ajuste é registro que a NR-01 manda manter (1.5.5.3.1). Não dá para desfazer.")) return;
                iniciar(async () => {
                    const r = await excluirVerificacao(id);
                    if (r.ok) router.refresh();
                    else alert(r.erros?.join("\n"));
                });
            }}
        >
            Apagar
        </Button>
    );
}

export function BotaoLevarAoPlano({ verificacaoId }: { verificacaoId: string }) {
    const router = useRouter();
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pendente}
            onClick={() =>
                iniciar(async () => {
                    const r = await levarAoPlanoDeAcao(verificacaoId);
                    alert(r.ok ? r.mensagem : r.erros?.join("\n"));
                    if (r.ok) router.refresh();
                })
            }
        >
            Levar ao plano de ação
        </Button>
    );
}
