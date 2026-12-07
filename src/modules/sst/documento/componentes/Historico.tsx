"use client";

import { useState, useTransition } from "react";
import type { MotivoRevisaoSst } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse, Selo } from "@/modules/qualidade/componentes/Selos";
import { removerRevisaoDoHistorico, salvarRevisaoDoHistorico } from "../acoes";
import { MOTIVOS_REVISAO, ROTULO_MOTIVO_REVISAO } from "../dominio";

export interface LinhaDeRevisao {
    id: string;
    numero: number;
    data: string;
    descricao: string;
    motivo: MotivoRevisaoSst;
    responsavel: string | null;
    /** valor para o <input type="date"> ao editar */
    dataCampo: string;
    responsavelId: string | null;
    responsavelNome: string | null;
}

/**
 * Histórico de revisões: o que mudou em cada revisão e por quê. A NR-01
 * (1.5.7.3.2) pede o rastro das alterações, e o número da revisão sozinho
 * não conta nada a quem lê o documento dois anos depois.
 */
export function Historico({
    pgrId,
    revisao,
    linhas,
    responsaveis,
}: {
    pgrId: string;
    /** revisão em vigor do programa, para sugerir o número da linha nova */
    revisao: number;
    linhas: LinhaDeRevisao[];
    responsaveis: { id: string; nome: string }[];
}) {
    const [abrindo, setAbrindo] = useState(false);
    const [editando, setEditando] = useState<LinhaDeRevisao | null>(null);
    const [pendente, iniciar] = useTransition();

    const remover = (id: string) =>
        iniciar(async () => {
            const r = await removerRevisaoDoHistorico(id);
            if (!r.ok) alert(r.erros?.join("\n") ?? "Não foi possível remover.");
        });

    const emEdicao = editando;
    // o número sugerido é o da revisão em vigor, que é a que falta descrever;
    // só depois de descrita é que se passa a sugerir a seguinte — sugerir
    // sempre "a última + 1" fazia descrever uma revisão que ainda não existe
    const proximo = linhas.some((l) => l.numero === revisao) ? revisao + 1 : revisao;

    return (
        <div className={cn("space-y-3", pendente && "opacity-70")}>
            {linhas.length ? (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-divider-soft text-left text-[11px] uppercase tracking-wider text-fg-faint">
                                <th className="py-1.5 pr-3 font-semibold">Rev.</th>
                                <th className="py-1.5 pr-3 font-semibold">Data</th>
                                <th className="py-1.5 pr-3 font-semibold">O que mudou</th>
                                <th className="py-1.5 pr-3 font-semibold">Motivo</th>
                                <th className="py-1.5 pr-3 font-semibold">Responsável</th>
                                <th className="py-1.5 font-semibold" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {linhas.map((l) => (
                                <tr key={l.id} className="align-top">
                                    <td className="py-2 pr-3 font-mono text-xs">
                                        {String(l.numero).padStart(2, "0")}
                                        {l.numero === revisao && <Selo tom="info" className="ml-1">em vigor</Selo>}
                                    </td>
                                    <td className="whitespace-nowrap py-2 pr-3 text-xs text-fg-subtle">{l.data}</td>
                                    <td className="py-2 pr-3">{l.descricao}</td>
                                    <td className="py-2 pr-3 text-xs text-fg-subtle">{ROTULO_MOTIVO_REVISAO[l.motivo]}</td>
                                    <td className="py-2 pr-3 text-xs text-fg-subtle">{l.responsavel ?? "—"}</td>
                                    <td className="whitespace-nowrap py-2 text-right">
                                        <button
                                            type="button"
                                            disabled={pendente}
                                            onClick={() => {
                                                setEditando(l);
                                                setAbrindo(true);
                                            }}
                                            className="text-xs text-fg-subtle hover:text-fg hover:underline"
                                        >
                                            Editar
                                        </button>
                                        <button
                                            type="button"
                                            disabled={pendente}
                                            onClick={() => window.confirm(`Remover a linha da revisão ${String(l.numero).padStart(2, "0")}?`) && remover(l.id)}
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
                <p className="text-sm text-fg-subtle">
                    Nenhuma revisão descrita. Sem histórico, o documento sai com uma linha deduzida do programa, dizendo que as
                    alterações não foram descritas.
                </p>
            )}

            {abrindo ? (
                <FormularioDeAcao
                    key={emEdicao?.id ?? "nova"}
                    acao={salvarRevisaoDoHistorico}
                    className="grid gap-3 border-t border-divider-soft pt-3 sm:grid-cols-2"
                    aoConcluir={() => {
                        setAbrindo(false);
                        setEditando(null);
                    }}
                >
                    <input type="hidden" name="pgrId" value={pgrId} />
                    {emEdicao && <input type="hidden" name="id" value={emEdicao.id} />}
                    <div className="grid grid-cols-2 gap-3">
                        <label className="text-xs text-fg-subtle">
                            Revisão *
                            <input
                                type="number"
                                name="numero"
                                required
                                min={0}
                                max={999}
                                defaultValue={emEdicao?.numero ?? proximo}
                                className={`${campoClasse} mt-1`}
                            />
                        </label>
                        <label className="text-xs text-fg-subtle">
                            Data *
                            <input type="date" name="data" required defaultValue={emEdicao?.dataCampo ?? ""} className={`${campoClasse} mt-1`} />
                        </label>
                    </div>
                    <label className="text-xs text-fg-subtle">
                        Motivo *
                        <select name="motivo" required defaultValue={emEdicao?.motivo ?? "PERIODICA"} className={`${campoClasse} mt-1`}>
                            {MOTIVOS_REVISAO.map((m) => (
                                <option key={m} value={m}>
                                    {ROTULO_MOTIVO_REVISAO[m]}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="text-xs text-fg-subtle sm:col-span-2">
                        O que mudou *
                        <textarea
                            name="descricao"
                            required
                            rows={2}
                            defaultValue={emEdicao?.descricao ?? ""}
                            className={`${campoClasse} mt-1`}
                            placeholder="Ex.: incluído o GHE de solda, com ruído e fumos metálicos; três ações novas no plano"
                        />
                    </label>
                    <label className="text-xs text-fg-subtle">
                        Responsável (usuário)
                        <select name="responsavelId" defaultValue={emEdicao?.responsavelId ?? ""} className={`${campoClasse} mt-1`}>
                            <option value="">Não vincular</option>
                            {responsaveis.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.nome}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="text-xs text-fg-subtle">
                        Responsável (nome livre)
                        <input
                            name="responsavelNome"
                            defaultValue={emEdicao?.responsavelNome ?? ""}
                            className={`${campoClasse} mt-1`}
                            placeholder="Quem assinou, se não é usuário do sistema"
                        />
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
                            {emEdicao ? "Salvar alteração" : "Registrar revisão"}
                        </BotaoEnviar>
                    </div>
                </FormularioDeAcao>
            ) : (
                <Button type="button" variant="outline" size="sm" onClick={() => setAbrindo(true)}>
                    Descrever revisão
                </Button>
            )}
        </div>
    );
}
