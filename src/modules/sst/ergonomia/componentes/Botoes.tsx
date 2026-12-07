"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { excluirErgonomia, levarAoInventario, registrarRevisao, removerSituacao, trazerGruposDoPgr } from "../acoes";

export function BotaoTrazerGrupos({ id, jaTem }: { id: string; jaTem: number }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant={jaTem ? "outline" : "default"}
            size="sm"
            disabled={pendente}
            onClick={() =>
                iniciar(async () => {
                    const r = await trazerGruposDoPgr(id);
                    alert(r.ok ? r.mensagem : r.erros?.join("\n"));
                })
            }
        >
            {pendente ? "Trazendo…" : jaTem ? "Trazer grupos novos do PGR" : "Trazer grupos do PGR"}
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

/** Leva a situação ao inventário do PGR e as não conformidades ao plano de ação. */
export function BotaoLevarAoInventario({ situacaoId, jaLevada }: { situacaoId: string; jaLevada: boolean }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pendente}
            onClick={() =>
                iniciar(async () => {
                    const r = await levarAoInventario(situacaoId);
                    alert(r.ok ? r.mensagem : r.erros?.join("\n"));
                })
            }
        >
            {pendente ? "Levando…" : jaLevada ? "Atualizar no PGR" : "Levar ao inventário e plano de ação"}
        </Button>
    );
}

export function BotaoRemoverSituacao({ situacaoId, nome }: { situacaoId: string; nome: string }) {
    const [pendente, iniciar] = useTransition();
    return (
        <button
            type="button"
            disabled={pendente}
            className="text-[11px] text-fg-faint underline hover:text-danger disabled:opacity-50"
            onClick={() => {
                if (!window.confirm(`Retirar "${nome}" deste documento? O risco que ela eventualmente levou ao PGR continua lá.`)) return;
                iniciar(async () => {
                    const r = await removerSituacao(situacaoId);
                    if (!r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Retirando…" : "Retirar situação"}
        </button>
    );
}

export function BotaoExcluir({ id, codigo, aet }: { id: string; codigo: string; aet: boolean }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                const aviso = aet ? " O relatório da AET deve ficar à disposição por 20 anos (NR-17, item 17.3.7)." : "";
                if (!window.confirm(`Apagar ${codigo}?${aviso} Não dá para desfazer.`)) return;
                iniciar(async () => {
                    const r = await excluirErgonomia(id);
                    if (r && !r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Apagando…" : "Apagar"}
        </Button>
    );
}
