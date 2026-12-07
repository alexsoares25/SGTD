"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/Button";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";

import { excluirCat, gerarEventoS2210 } from "../acoes";

export function BotaoExcluirCat({ id, rotulo }: { id: string; rotulo: string }) {
    const router = useRouter();
    const [pendente, iniciar] = useTransition();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={() => {
                if (!window.confirm(`Apagar a CAT de ${rotulo}? A CAT é registro de saúde do trabalhador e não dá para desfazer.`)) return;
                iniciar(async () => {
                    const r = await excluirCat(id);
                    if (!r.ok) {
                        alert(r.erros?.join("\n"));
                        return;
                    }
                    router.push("/admin/sst/cat");
                    router.refresh();
                });
            }}
        >
            {pendente ? "Apagando…" : "Apagar"}
        </Button>
    );
}

/**
 * Geração do S-2210. Com um evento já aceito, o mesmo botão vira retificação
 * e leva o recibo dele: é o que o leiaute pede em {nrRecibo}.
 */
export function GerarEventoCat({
    catId,
    reciboParaRetificar,
    bloqueado,
}: {
    catId: string;
    /** recibo do último evento aceito desta CAT; null quando não há */
    reciboParaRetificar: string | null;
    /** já existe evento gerado, ainda não aceito: gerar outro duplicaria */
    bloqueado: boolean;
}) {
    const router = useRouter();
    const [aberto, setAberto] = useState(false);
    if (bloqueado) return null;
    if (!aberto) {
        return (
            <Button type="button" size="sm" onClick={() => setAberto(true)}>
                {reciboParaRetificar ? "Gerar retificação do S-2210" : "Gerar S-2210"}
            </Button>
        );
    }
    return (
        <FormularioDeAcao
            acao={gerarEventoS2210}
            className="rounded-lg border border-divider bg-surface-2 p-3 text-left"
            aoConcluir={() => {
                setAberto(false);
                router.refresh();
            }}
        >
            <input type="hidden" name="catId" value={catId} />
            {reciboParaRetificar && <input type="hidden" name="numeroRecibo" value={reciboParaRetificar} />}
            <label className="block text-xs text-fg-subtle">
                Ambiente
                <select name="ambiente" defaultValue="2" className={`${campoClasse} mt-1`}>
                    <option value="2">Produção restrita (homologação)</option>
                    <option value="1">Produção</option>
                </select>
            </label>
            {reciboParaRetificar && (
                <p className="text-xs text-fg-subtle">
                    Retifica o recibo <span className="font-mono">{reciboParaRetificar}</span>. Depois de aceita, entregue ao trabalhador uma nova cópia da CAT (MOS 1.5).
                </p>
            )}
            <div className="flex gap-2">
                <BotaoEnviar size="sm" pendente="Gerando…">
                    Gerar
                </BotaoEnviar>
                <Button type="button" variant="ghost" size="sm" onClick={() => setAberto(false)}>
                    Cancelar
                </Button>
            </div>
        </FormularioDeAcao>
    );
}
