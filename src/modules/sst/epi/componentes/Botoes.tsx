"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { confirmarRecebimento, excluirEntrega, excluirEpi, registrarDevolucao } from "../acoes";
import { FORMAS, ROTULO_FORMA } from "../dominio";

const hojeBR = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

export function BotaoDevolver({ id }: { id: string }) {
    const router = useRouter();
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pendente}
            onClick={() => {
                const data = window.prompt("Data da devolução (AAAA-MM-DD):", hojeBR());
                if (!data) return;
                iniciar(async () => {
                    const r = await registrarDevolucao(id, data);
                    if (r.ok) router.refresh();
                    else alert(r.erros?.join("\n"));
                });
            }}
        >
            Devolvido
        </Button>
    );
}

/** Confirma o recebimento de uma entrega já registrada, com a forma escolhida num seletor. */
export function ConfirmarRecebimento({ id }: { id: string }) {
    const router = useRouter();
    const [pendente, iniciar] = useTransition();
    return (
        <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                iniciar(async () => {
                    const r = await confirmarRecebimento(id, String(f.get("data")), String(f.get("forma")));
                    if (r.ok) router.refresh();
                    else alert(r.erros?.join("\n"));
                });
            }}
        >
            <input type="date" name="data" required max={hojeBR()} defaultValue={hojeBR()} aria-label="Data da confirmação" className={`${campoClasse} w-40`} />
            <select name="forma" required defaultValue="" aria-label="Forma de confirmação" className={`${campoClasse} w-48`}>
                <option value="" disabled>Como confirmou…</option>
                {FORMAS.map((f) => <option key={f} value={f}>{ROTULO_FORMA[f]}</option>)}
            </select>
            <Button type="submit" size="sm" variant="outline" disabled={pendente}>Confirmar recebimento</Button>
        </form>
    );
}

export function BotaoExcluirEntrega({ id }: { id: string }) {
    const router = useRouter();
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm("Apagar este fornecimento? A ficha de EPI é o registro que a NR-06 manda manter (6.5.1 “d”). Não dá para desfazer.")) return;
                iniciar(async () => {
                    const r = await excluirEntrega(id);
                    if (r.ok) router.refresh();
                    else alert(r.erros?.join("\n"));
                });
            }}
        >
            Apagar
        </Button>
    );
}

export function BotaoExcluirEpi({ id, descricao }: { id: string; descricao: string }) {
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
                    const r = await excluirEpi(id);
                    if (r && !r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Apagando…" : "Apagar"}
        </Button>
    );
}
