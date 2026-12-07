"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { derivarExamesDoPgr, excluirPcmso, marcarRelatorioAnual, registrarRevisao } from "../acoes";

/** Revisão do PCMSO: revisão + 1, elaboração hoje, vigência de mais 1 ano. */
export function BotaoRevisao({ id, revisao }: { id: string; revisao: number }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm(`Registrar a revisão ${String(revisao + 1).padStart(2, "0")}? A data de elaboração vira hoje e a vigência passa a 1 ano.`)) return;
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

/** Gera os exames previstos a partir do inventário de riscos do PGR ligado. */
export function BotaoDerivarExames({ id, temExames }: { id: string; temExames: boolean }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pendente}
            onClick={() => {
                const aviso = temExames
                    ? "Acrescentar os exames que faltam a partir do inventário de riscos? O que já está cadastrado não é alterado."
                    : "Gerar os exames previstos a partir do inventário de riscos do PGR? É uma sugestão: confira cada um com o médico coordenador.";
                if (!window.confirm(aviso)) return;
                iniciar(async () => {
                    const r = await derivarExamesDoPgr(id);
                    alert(r.ok ? r.mensagem : r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Gerando…" : "Gerar do inventário"}
        </Button>
    );
}

/** Marca a data do relatório analítico anual (NR-07, item 7.6.2). */
export function BotaoRelatorioAnual({ id, jaEm }: { id: string; jaEm: string | null }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pendente}
            onClick={() => {
                const aviso = jaEm
                    ? `O último relatório anual foi registrado em ${jaEm}. Registrar um novo com a data de hoje?`
                    : "Registrar que o relatório analítico anual foi emitido hoje?";
                if (!window.confirm(aviso)) return;
                iniciar(async () => {
                    const r = await marcarRelatorioAnual(id);
                    alert(r.ok ? r.mensagem : r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Registrando…" : "Registrar relatório anual"}
        </Button>
    );
}

/** Apaga o PCMSO com os exames previstos (só administrador). */
export function BotaoExcluir({ id, codigo }: { id: string; codigo: string }) {
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm(`Apagar ${codigo} com todos os exames previstos? Não dá para desfazer.`)) return;
                iniciar(async () => {
                    const r = await excluirPcmso(id);
                    if (r && !r.ok) alert(r.erros?.join("\n"));
                });
            }}
        >
            {pendente ? "Apagando…" : "Apagar"}
        </Button>
    );
}
