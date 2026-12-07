import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { ROTULO_RESULTADO } from "@/modules/sst/epc/dominio";
import { BotaoExcluirItem, LevarAoPlano } from "@/modules/sst/inspecoes/componentes/Botoes";
import { FormularioItem } from "@/modules/sst/inspecoes/componentes/FormularioItem";
import { buscarInspecao } from "@/modules/sst/inspecoes/consultas";
import { ROTULO_CONCLUSAO } from "@/modules/sst/inspecoes/dominio";
import { Cabecalho, Cartao, data, FalhaDeCarga, Selo } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

const MIGRATION = "prisma/migrations_preparadas/20261206k_sst_epc_inspecoes";
const TOM = { CONFORME: "sucesso", NAO_CONFORME: "alerta", NAO_APLICAVEL: "neutro" } as const;

export default async function InspecaoPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver a inspeção");
    const { id } = await params;

    let i: Awaited<ReturnType<typeof buscarInspecao>>;
    try {
        i = await buscarInspecao(decodeURIComponent(id));
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="Inspeção" raiz={{ href: "/admin/sst/inspecoes", rotulo: "SST — Inspeções" }} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    if (!i) notFound();
    const r = i.resumo;

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={i.titulo}
                descricao={`${i.empresa.nome} · ${data(i.dataInspecao)}${i.local ? ` · ${i.local}` : ""}`}
                raiz={{ href: "/admin/sst/inspecoes", rotulo: "SST — Inspeções" }}
                acoes={
                    <>
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/inspecoes/${i.id}/documento`}>Relatório</Link></Button>
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/inspecoes/${i.id}/editar`}>Editar</Link></Button>
                    </>
                }
            />

            <Cartao>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Selo tom={i.conclusao === "COM_NAO_CONFORMIDADE" ? "alerta" : i.conclusao === "CONFORME" ? "sucesso" : "neutro"}>{ROTULO_CONCLUSAO[i.conclusao]}</Selo>
                    <span className="text-xs text-fg-subtle">
                        {r.total} item(ns): {r.conformes} conforme(s), {r.naoConformes} não conforme(s), {r.naoAplicaveis} não aplicável(is)
                    </span>
                    {i.pgr ? <Link href={`/admin/sst/${i.pgr.id}`} className="font-mono text-xs text-fg-subtle hover:underline">{i.pgr.codigo}</Link> : <Selo tom="neutro">sem PGR</Selo>}
                </div>
                {!i.pgr && r.naoConformes > 0 && <p className="mt-2 text-xs text-warning">Ligue a inspeção a um PGR (em Editar) para levar as não conformidades ao plano de ação.</p>}
                {r.semAcao > 0 && i.pgr && <p className="mt-2 text-xs text-warning">{r.semAcao} não conformidade(s) ainda fora do plano de ação.</p>}
            </Cartao>

            <Cartao>
                <FormularioItem inspecaoId={i.id} />
            </Cartao>

            <Cartao titulo="Itens inspecionados">
                {i.itens.length === 0 ? (
                    <EmptyState icon="search" title="Nenhum item" description="Liste o que foi verificado e o resultado de cada item." />
                ) : (
                    <ol className="divide-y divide-divider-soft">
                        {i.itens.map((it) => (
                            <li key={it.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs text-fg-faint">{it.ordem}.</span>
                                    <span className="text-sm text-fg">{it.descricao}</span>
                                    <Selo tom={TOM[it.resultado]}>{ROTULO_RESULTADO[it.resultado]}</Selo>
                                    {it.acao && <Selo tom="info">no plano de ação</Selo>}
                                </div>
                                {it.observacao && <p className="text-xs text-fg-subtle">{it.observacao}</p>}
                                <div className="flex flex-wrap items-center gap-2">
                                    {it.resultado === "NAO_CONFORME" && i.pgrId && !it.acao && <LevarAoPlano itemId={it.id} />}
                                    {!it.acao && <BotaoExcluirItem id={it.id} />}
                                </div>
                            </li>
                        ))}
                    </ol>
                )}
            </Cartao>
        </div>
    );
}
