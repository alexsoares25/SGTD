"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse, Selo } from "@/modules/qualidade/componentes/Selos";
import { removerTreinamento, salvarTreinamento, trazerTreinamentosDaNorma } from "../acoes";
import { periodicidadeDoTreinamento } from "../dominio";

export interface LinhaDeTreinamento {
    id: string;
    titulo: string;
    norma: string | null;
    cargaHorariaInicial: number | null;
    cargaHorariaReciclagem: number | null;
    reciclagemMeses: number | null;
    obrigatorio: boolean;
    observacoes: string | null;
    gheId: string | null;
    publico: string;
}

export interface SugestaoDeTreinamento {
    chave: string;
    norma: string;
    titulo: string;
    base: string;
    motivo: string;
}

const horas = (h: number | null) => (h ? `${h} h` : "definida pela organização");

/**
 * Matriz de treinamentos do PGR: o que cada função precisa ter feito, com a
 * norma que exige, a carga horária e a reciclagem. O botão de trazer da
 * norma grava só o que falta, com os números que a própria NR fixa.
 */
export function Treinamentos({
    pgrId,
    linhas,
    ghes,
    faltantes,
}: {
    pgrId: string;
    linhas: LinhaDeTreinamento[];
    ghes: { id: string; setor: string; cargo: string }[];
    faltantes: SugestaoDeTreinamento[];
}) {
    const [abrindo, setAbrindo] = useState(false);
    const [editando, setEditando] = useState<LinhaDeTreinamento | null>(null);
    const [pendente, iniciar] = useTransition();

    const executar = (acao: () => Promise<{ ok: boolean; mensagem?: string; erros?: string[] }>, avisar = false) =>
        iniciar(async () => {
            const r = await acao();
            if (!r.ok) alert(r.erros?.join("\n") ?? "Não foi possível salvar.");
            else if (avisar && r.mensagem) alert(r.mensagem);
        });

    const emEdicao = editando;

    return (
        <div className={cn("space-y-3", pendente && "opacity-70")}>
            {faltantes.length > 0 && (
                <div className="rounded-lg border border-warning/30 bg-warning/10 p-3">
                    <p className="text-xs font-semibold text-warning">
                        {faltantes.length} treinamento(s) que o inventário exige e a matriz não tem
                    </p>
                    <ul className="mt-1 space-y-0.5 text-xs text-fg-subtle">
                        {faltantes.map((f) => (
                            <li key={f.chave}>
                                <span className="font-semibold text-fg">{f.norma}</span> — {f.titulo} · {f.base} · {f.motivo}
                            </li>
                        ))}
                    </ul>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        disabled={pendente}
                        onClick={() => executar(() => trazerTreinamentosDaNorma(pgrId, faltantes.map((f) => f.chave)), true)}
                    >
                        Trazer os {faltantes.length} da norma
                    </Button>
                </div>
            )}

            {linhas.length ? (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-divider-soft text-left text-[11px] uppercase tracking-wider text-fg-faint">
                                <th className="py-1.5 pr-3 font-semibold">Público</th>
                                <th className="py-1.5 pr-3 font-semibold">Treinamento</th>
                                <th className="py-1.5 pr-3 font-semibold">Norma</th>
                                <th className="py-1.5 pr-3 font-semibold">Inicial</th>
                                <th className="py-1.5 pr-3 font-semibold">Reciclagem</th>
                                <th className="py-1.5 font-semibold" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {linhas.map((t) => (
                                <tr key={t.id} className="align-top">
                                    <td className="py-2 pr-3 text-xs text-fg-subtle">{t.publico}</td>
                                    <td className="py-2 pr-3">
                                        {t.titulo}
                                        {!t.obrigatorio && <Selo tom="neutro" className="ml-1">facultativo</Selo>}
                                        {t.observacoes && <p className="text-xs text-fg-faint">{t.observacoes}</p>}
                                    </td>
                                    <td className="whitespace-nowrap py-2 pr-3 text-xs">{t.norma ?? "—"}</td>
                                    <td className="whitespace-nowrap py-2 pr-3 text-xs">{horas(t.cargaHorariaInicial)}</td>
                                    <td className="whitespace-nowrap py-2 pr-3 text-xs">
                                        {periodicidadeDoTreinamento(t.reciclagemMeses)}
                                        {t.reciclagemMeses && t.cargaHorariaReciclagem ? ` · ${t.cargaHorariaReciclagem} h` : ""}
                                    </td>
                                    <td className="whitespace-nowrap py-2 text-right">
                                        <button
                                            type="button"
                                            disabled={pendente}
                                            onClick={() => {
                                                setEditando(t);
                                                setAbrindo(true);
                                            }}
                                            className="text-xs text-fg-subtle hover:text-fg hover:underline"
                                        >
                                            Editar
                                        </button>
                                        <button
                                            type="button"
                                            disabled={pendente}
                                            onClick={() => window.confirm(`Remover "${t.titulo}" da matriz?`) && executar(() => removerTreinamento(t.id))}
                                            className="ml-3 text-xs text-danger hover:underline"
                                        >
                                            Remover
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <p className="text-sm text-fg-subtle">Nenhum treinamento na matriz.</p>
            )}

            {abrindo ? (
                <FormularioDeAcao
                    key={emEdicao?.id ?? "novo"}
                    acao={salvarTreinamento}
                    className="grid gap-3 border-t border-divider-soft pt-3 sm:grid-cols-2"
                    aoConcluir={() => {
                        setAbrindo(false);
                        setEditando(null);
                    }}
                >
                    <input type="hidden" name="pgrId" value={pgrId} />
                    {emEdicao && <input type="hidden" name="id" value={emEdicao.id} />}
                    <label className="text-xs text-fg-subtle sm:col-span-2">
                        Treinamento *
                        <input
                            name="titulo"
                            required
                            defaultValue={emEdicao?.titulo ?? ""}
                            className={`${campoClasse} mt-1`}
                            placeholder="Ex.: Trabalho em altura"
                        />
                    </label>
                    <label className="text-xs text-fg-subtle">
                        Público
                        <select name="gheId" defaultValue={emEdicao?.gheId ?? ""} className={`${campoClasse} mt-1`}>
                            <option value="">Todos os trabalhadores</option>
                            {ghes.map((g) => (
                                <option key={g.id} value={g.id}>
                                    {g.setor} / {g.cargo}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="text-xs text-fg-subtle">
                        Norma
                        <input name="norma" defaultValue={emEdicao?.norma ?? ""} maxLength={20} className={`${campoClasse} mt-1`} placeholder="NR-35" />
                    </label>
                    <div className="grid grid-cols-3 gap-3 sm:col-span-2">
                        <label className="text-xs text-fg-subtle">
                            Carga inicial (h)
                            <input
                                type="number"
                                name="cargaHorariaInicial"
                                min={1}
                                max={500}
                                defaultValue={emEdicao?.cargaHorariaInicial ?? ""}
                                className={`${campoClasse} mt-1`}
                            />
                        </label>
                        <label className="text-xs text-fg-subtle">
                            Reciclagem (meses)
                            <input
                                type="number"
                                name="reciclagemMeses"
                                min={1}
                                max={120}
                                defaultValue={emEdicao?.reciclagemMeses ?? ""}
                                className={`${campoClasse} mt-1`}
                            />
                        </label>
                        <label className="text-xs text-fg-subtle">
                            Carga da reciclagem (h)
                            <input
                                type="number"
                                name="cargaHorariaReciclagem"
                                min={1}
                                max={500}
                                defaultValue={emEdicao?.cargaHorariaReciclagem ?? ""}
                                className={`${campoClasse} mt-1`}
                            />
                        </label>
                    </div>
                    <label className="text-xs text-fg-subtle sm:col-span-2">
                        Observações
                        <input name="observacoes" defaultValue={emEdicao?.observacoes ?? ""} className={`${campoClasse} mt-1`} />
                    </label>
                    <label className="flex items-center gap-2 text-xs text-fg-subtle">
                        <input type="checkbox" name="obrigatorio" defaultChecked={emEdicao ? emEdicao.obrigatorio : true} className="size-4" />
                        Obrigatório para o público
                    </label>
                    <div className="flex justify-end gap-2 sm:col-span-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setAbrindo(false);
                                setEditando(null);
                            }}
                        >
                            Fechar
                        </Button>
                        <BotaoEnviar size="sm" pendente="Salvando…">
                            {emEdicao ? "Salvar alteração" : "Acrescentar treinamento"}
                        </BotaoEnviar>
                    </div>
                </FormularioDeAcao>
            ) : (
                <Button type="button" variant="outline" size="sm" onClick={() => setAbrindo(true)}>
                    Novo treinamento
                </Button>
            )}
        </div>
    );
}
