"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { FormaConfirmacaoEpiSst, MotivoEntregaEpiSst } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse, Selo } from "@/modules/qualidade/componentes/Selos";
import { registrarEntrega } from "../acoes";
import { FORMAS, MOTIVOS, proximaTroca, ROTULO_FORMA, ROTULO_MOTIVO, ROTULO_SITUACAO_CA, situacaoDoCa, validarEntrega } from "../dominio";

export interface EpiParaEntrega {
    id: string;
    descricao: string;
    certificadoAprovacao: string;
    /** "AAAA-MM-DD" ou null */
    caValidade: string | null;
    descartavel: boolean;
    exigeTreinamento: boolean;
    periodicidadeTrocaDias: number | null;
}

export interface ValoresDaEntrega {
    id?: string;
    epiId?: string;
    dataEntrega?: string;
    quantidade?: number;
    motivo?: MotivoEntregaEpiSst;
    lote?: string | null;
    tamanho?: string | null;
    validadeProduto?: string;
    informacoesRepassadas?: boolean;
    treinamentoRealizado?: boolean;
    formaConfirmacao?: FormaConfirmacaoEpiSst | null;
    confirmadoEm?: string;
    devolvidoEm?: string;
    observacoes?: string | null;
    /** CA e validade como estavam no dia da entrega (edição) */
    caValidadeNaEntrega?: string | null;
}

const paraData = (s: string | null | undefined) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T12:00:00-03:00`) : null);

export function FormularioEntrega(props: {
    trabalhadorId: string;
    epis: EpiParaEntrega[];
    dataAdmissao: string | null;
    valores?: ValoresDaEntrega;
}) {
    const router = useRouter();
    const [chave, setChave] = useState(0);
    const editando = !!props.valores?.id;
    return (
        <Interno
            key={chave}
            {...props}
            aoConcluir={() => {
                if (editando) router.push(`/admin/sst/epi/trabalhador/${props.trabalhadorId}`);
                else {
                    setChave((c) => c + 1);
                    router.refresh();
                }
            }}
        />
    );
}

function Interno({ trabalhadorId, epis, dataAdmissao, valores = {}, aoConcluir }: { trabalhadorId: string; epis: EpiParaEntrega[]; dataAdmissao: string | null; valores?: ValoresDaEntrega; aoConcluir: () => void }) {
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const novo = !valores.id;
    const [epiId, setEpiId] = useState(valores.epiId ?? "");
    const [dataEntrega, setDataEntrega] = useState(valores.dataEntrega ?? hoje);
    const [quantidade, setQuantidade] = useState(String(valores.quantidade ?? 1));
    const [validadeProduto, setValidadeProduto] = useState(valores.validadeProduto ?? "");
    const [confirmadoEm, setConfirmadoEm] = useState(valores.confirmadoEm ?? "");
    const [forma, setForma] = useState<string>(valores.formaConfirmacao ?? "");
    const [devolvidoEm, setDevolvidoEm] = useState(valores.devolvidoEm ?? "");

    const epi = epis.find((e) => e.id === epiId);
    const caValidade = valores.id ? (valores.caValidadeNaEntrega ?? null) : (epi?.caValidade ?? null);

    const leitura = useMemo(() => {
        const d = paraData(dataEntrega);
        if (!epi || !d) return null;
        return validarEntrega(
            {
                dataEntrega: d,
                quantidade: Number(quantidade),
                validadeProduto: paraData(validadeProduto),
                devolvidoEm: paraData(devolvidoEm),
                confirmadoEm: paraData(confirmadoEm),
                formaConfirmacao: (forma || null) as FormaConfirmacaoEpiSst | null,
                dataAdmissao: paraData(dataAdmissao),
                caValidade: paraData(caValidade),
            },
            new Date(),
        );
    }, [epi, dataEntrega, quantidade, validadeProduto, devolvidoEm, confirmadoEm, forma, dataAdmissao, caValidade]);

    const troca = epi && paraData(dataEntrega) ? proximaTroca(paraData(dataEntrega)!, epi.periodicidadeTrocaDias) : null;
    const situacaoCa = epi ? situacaoDoCa(paraData(caValidade), paraData(dataEntrega) ?? new Date()) : null;

    return (
        <FormularioDeAcao acao={registrarEntrega} className="space-y-5" aoConcluir={aoConcluir}>
            <input type="hidden" name="trabalhadorId" value={trabalhadorId} />
            {valores.id && <input type="hidden" name="id" value={valores.id} />}

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">{novo ? "Registrar fornecimento" : "Editar fornecimento"}</legend>
                <label className="text-xs text-fg-subtle md:col-span-2">EPI *
                    <select name="epiId" required value={epiId} onChange={(e) => setEpiId(e.target.value)} className={`${campoClasse} mt-1`}>
                        <option value="">Selecione…</option>
                        {epis.map((e) => <option key={e.id} value={e.id}>{e.descricao} — CA {e.certificadoAprovacao}</option>)}
                    </select>
                    {epis.length === 0 && <span className="mt-1 block text-[11px] text-warning">Este cliente ainda não tem EPI cadastrado.</span>}
                </label>
                <label className="text-xs text-fg-subtle">Data da entrega *
                    <input type="date" name="dataEntrega" required max={hoje} value={dataEntrega} onChange={(e) => setDataEntrega(e.target.value)} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Quantidade
                    <input type="number" name="quantidade" min={1} max={10000} step={1} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Motivo *
                    <select name="motivo" required defaultValue={valores.motivo ?? "PRIMEIRO_FORNECIMENTO"} className={`${campoClasse} mt-1`}>
                        {MOTIVOS.map((m) => <option key={m} value={m}>{ROTULO_MOTIVO[m]}</option>)}
                    </select>
                    <span className="mt-1 block text-[11px] text-fg-faint">Danificado ou extraviado: a substituição é imediata (6.5.1 “g”).</span>
                </label>
                <label className="text-xs text-fg-subtle">Lote
                    <input name="lote" maxLength={60} defaultValue={valores.lote ?? ""} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Tamanho
                    <input name="tamanho" maxLength={30} defaultValue={valores.tamanho ?? ""} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Validade do produto
                    <input type="date" name="validadeProduto" value={validadeProduto} onChange={(e) => setValidadeProduto(e.target.value)} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Prazo informado pelo fabricante (6.9.2.1.1).</span>
                </label>
            </fieldset>

            <fieldset className="grid gap-3">
                <legend className="mb-2 text-sm font-semibold text-fg">Informação e treinamento</legend>
                <label className="flex items-start gap-2 text-xs text-fg-subtle">
                    <input type="checkbox" name="informacoesRepassadas" defaultChecked={valores.informacoesRepassadas} className="mt-0.5" />
                    <span><span className="block font-semibold text-fg">Informações repassadas ao empregado — item 6.7.2</span>Descrição e componentes, risco contra o qual protege, restrições e limitações, uso e ajuste, manutenção e substituição, limpeza, higienização e guarda.</span>
                </label>
                <label className="flex items-start gap-2 text-xs text-fg-subtle">
                    <input type="checkbox" name="treinamentoRealizado" defaultChecked={valores.treinamentoRealizado} className="mt-0.5" />
                    <span><span className="block font-semibold text-fg">Treinamento realizado — item 6.7.2.1</span>{epi?.exigeTreinamento ? "Este EPI exige treinamento." : "Marque se o EPI requer e o treinamento foi feito."}</span>
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Confirmação de recebimento (6.5.1 “d”)</legend>
                <label className="text-xs text-fg-subtle">Confirmado em
                    <input type="date" name="confirmadoEm" max={hoje} value={confirmadoEm} onChange={(e) => setConfirmadoEm(e.target.value)} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Como foi confirmado
                    <select name="formaConfirmacao" value={forma} onChange={(e) => setForma(e.target.value)} className={`${campoClasse} mt-1`}>
                        <option value="">—</option>
                        {FORMAS.map((f) => <option key={f} value={f}>{ROTULO_FORMA[f]}</option>)}
                    </select>
                </label>
                {!novo && (
                    <label className="text-xs text-fg-subtle">Devolvido em
                        <input type="date" name="devolvidoEm" value={devolvidoEm} onChange={(e) => setDevolvidoEm(e.target.value)} className={`${campoClasse} mt-1`} />
                    </label>
                )}
                <label className="text-xs text-fg-subtle md:col-span-4">Observações
                    <textarea name="observacoes" rows={2} defaultValue={valores.observacoes ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            {epi && (
                <div aria-live="polite" className="space-y-1 rounded-lg border border-divider bg-surface-1 p-3 text-xs text-fg-subtle">
                    <p>
                        CA {epi.certificadoAprovacao}: {situacaoCa && <Selo tom={situacaoCa === "VENCIDO" ? "perigo" : situacaoCa === "VENCE_EM_BREVE" ? "alerta" : situacaoCa === "VALIDO" ? "sucesso" : "neutro"}>{ROTULO_SITUACAO_CA[situacaoCa]}</Selo>}
                        {troca && <> · próxima troca em {troca.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })} ({epi.periodicidadeTrocaDias} dias)</>}
                    </p>
                    {leitura?.erros.map((e) => <p key={e} className="text-danger">• {e}</p>)}
                    {leitura?.avisos.map((a) => <p key={a} className="text-warning">• {a}</p>)}
                </div>
            )}

            <div className="flex items-center gap-3">
                <BotaoEnviar disabled={!!leitura?.erros.length}>{novo ? "Registrar fornecimento" : "Salvar"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
