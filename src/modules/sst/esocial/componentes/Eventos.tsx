"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { StatusEventoEsocial } from "@prisma/client";

import { Button } from "@/components/ui/Button";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";

import { atualizarSituacaoDoEvento, gerarEventoS2220, gerarEventoS2240, removerEvento } from "../acoes";
import { ROTULO_STATUS_EVENTO } from "./Pecas";

/** Escolha do ambiente, igual nos dois eventos (campo {tpAmb}). */
function EscolhaDeAmbiente() {
    return (
        <label className="block text-xs text-fg-subtle">
            Ambiente
            <select name="ambiente" defaultValue="2" className={`${campoClasse} mt-1`}>
                <option value="2">Produção restrita (homologação)</option>
                <option value="1">Produção</option>
            </select>
        </label>
    );
}

/**
 * Geração do S-2220 a partir de um ASO. A data de emissão é a chave: o
 * evento leva todos os exames que constam daquele ASO (MOS, item 1.5).
 */
export function GerarS2220({ trabalhadorId, asoEmitidoEm, rotulo }: { trabalhadorId: string; asoEmitidoEm: string; rotulo?: string }) {
    const [aberto, setAberto] = useState(false);
    if (!aberto) {
        return (
            <Button type="button" variant="outline" size="sm" onClick={() => setAberto(true)}>
                {rotulo ?? "Gerar S-2220"}
            </Button>
        );
    }
    return (
        <FormularioDeAcao acao={gerarEventoS2220} className="rounded-lg border border-divider bg-surface-2 p-3 text-left">
            <input type="hidden" name="trabalhadorId" value={trabalhadorId} />
            <input type="hidden" name="asoEmitidoEm" value={asoEmitidoEm} />
            <EscolhaDeAmbiente />
            <label className="block text-xs text-fg-subtle">
                Recibo a retificar (só em retificação)
                <input name="numeroRecibo" className={`${campoClasse} mt-1`} placeholder="1.2.0000000000000123456" />
            </label>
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

/**
 * Geração do S-2240. A data de início da condição é informada por quem
 * gera: ela é a data em que o trabalhador passou a exercer as atividades
 * nas condições descritas, ou a do início da obrigatoriedade, a mais
 * recente das duas.
 */
export function GerarS2240({ trabalhadorId, inicioSugerido }: { trabalhadorId: string; inicioSugerido: string }) {
    const [aberto, setAberto] = useState(false);
    if (!aberto) {
        return (
            <Button type="button" variant="outline" size="sm" onClick={() => setAberto(true)}>
                Gerar S-2240
            </Button>
        );
    }
    return (
        <FormularioDeAcao acao={gerarEventoS2240} className="rounded-lg border border-divider bg-surface-2 p-3 text-left">
            <input type="hidden" name="trabalhadorId" value={trabalhadorId} />
            <label className="block text-xs text-fg-subtle">
                Início da condição
                <input type="date" name="inicioDaCondicao" required defaultValue={inicioSugerido} className={`${campoClasse} mt-1`} />
                <span className="mt-1 block text-fg-faint">
                    A data em que o trabalhador passou a exercer as atividades nas condições descritas, ou a do início da
                    obrigatoriedade dos eventos de SST — a mais recente.
                </span>
            </label>
            <EscolhaDeAmbiente />
            <label className="block text-xs text-fg-subtle">
                Observações nos registros ambientais
                <textarea name="observacoes" rows={2} maxLength={999} className={`${campoClasse} mt-1`} />
            </label>
            <label className="block text-xs text-fg-subtle">
                Recibo a retificar (só em retificação)
                <input name="numeroRecibo" className={`${campoClasse} mt-1`} placeholder="1.2.0000000000000123456" />
            </label>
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

/**
 * Situação do evento depois de sair daqui. O recibo é obrigatório em
 * transmitido e aceito porque é ele que uma retificação tem de citar em
 * {nrRecibo}; sem guardá-lo, a retificação não pode ser montada.
 */
export function SituacaoDoEvento({
    id,
    status,
    recibo,
    mensagem,
}: {
    id: string;
    status: StatusEventoEsocial;
    recibo: string | null;
    mensagem: string | null;
}) {
    const [escolhido, setEscolhido] = useState<StatusEventoEsocial>(status);
    return (
        <FormularioDeAcao acao={atualizarSituacaoDoEvento}>
            <input type="hidden" name="id" value={id} />
            <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs text-fg-subtle">
                    Situação
                    <select
                        name="status"
                        value={escolhido}
                        onChange={(e) => setEscolhido(e.target.value as StatusEventoEsocial)}
                        className={`${campoClasse} mt-1`}
                    >
                        {(Object.keys(ROTULO_STATUS_EVENTO) as StatusEventoEsocial[]).map((s) => (
                            <option key={s} value={s}>
                                {ROTULO_STATUS_EVENTO[s]}
                            </option>
                        ))}
                    </select>
                </label>
                {escolhido === "ENVIADO" || escolhido === "ACEITO" ? (
                    <label className="block text-xs text-fg-subtle">
                        Recibo devolvido pelo eSocial
                        <input name="recibo" defaultValue={recibo ?? ""} required className={`${campoClasse} mt-1`} />
                    </label>
                ) : null}
            </div>
            {escolhido === "REJEITADO" ? (
                <label className="block text-xs text-fg-subtle">
                    Mensagem da rejeição
                    <textarea name="mensagem" defaultValue={mensagem ?? ""} rows={2} required className={`${campoClasse} mt-1`} />
                </label>
            ) : null}
            <BotaoEnviar size="sm" pendente="Salvando…">
                Salvar situação
            </BotaoEnviar>
        </FormularioDeAcao>
    );
}

/** Baixa o XML pelo navegador, sem rota nova: o conteúdo já está na tela. */
export function BotaoBaixarXml({ xml, nome }: { xml: string; nome: string }) {
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
                const url = URL.createObjectURL(new Blob([xml], { type: "application/xml" }));
                const a = document.createElement("a");
                a.href = url;
                a.download = nome;
                a.click();
                URL.revokeObjectURL(url);
            }}
        >
            Baixar XML
        </Button>
    );
}

/**
 * Apagar o evento tira do ar a própria tela em que o botão está: sem sair
 * dela, o usuário ficava diante de um evento que já não existe, e um F5
 * caía em "não encontrado". Por isso a volta é para a fila do cliente.
 */
export function BotaoApagarEvento({ id, idEvento, voltarPara }: { id: string; idEvento: string; voltarPara: string }) {
    const [pendente, setPendente] = useState(false);
    const router = useRouter();
    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pendente}
            onClick={async () => {
                if (!window.confirm(`Apagar o evento ${idEvento}? Se ele já foi transmitido, o recibo se perde e a retificação fica sem referência.`)) return;
                setPendente(true);
                const r = await removerEvento(id);
                if (!r.ok) {
                    setPendente(false);
                    alert(r.erros?.join("\n"));
                    return;
                }
                router.replace(voltarPara);
                router.refresh();
            }}
        >
            {pendente ? "Apagando…" : "Apagar"}
        </Button>
    );
}
