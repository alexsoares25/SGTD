import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { episParaEntrega, fichaDoTrabalhador } from "@/modules/sst/epi/consultas";
import {
    pendenciasDaEntrega,
    proximaTroca,
    ROTULO_ESTADO_EPI,
    ROTULO_FORMA,
    ROTULO_MOTIVO,
    ROTULO_SITUACAO_TROCA,
    situacaoDaTroca,
    type EstadoDoEpi,
} from "@/modules/sst/epi/dominio";
import { BotaoDevolver, BotaoExcluirEntrega, ConfirmarRecebimento } from "@/modules/sst/epi/componentes/Botoes";
import { FormularioEntrega } from "@/modules/sst/epi/componentes/FormularioEntrega";
import { Cabecalho, Cartao, data, FalhaDeCarga, paraCampoDeData, Selo } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

const MIGRATION = "prisma/migrations_preparadas/20261206i_sst_epi";
const TOM: Record<EstadoDoEpi, "sucesso" | "alerta" | "perigo"> = { OK: "sucesso", TROCA_VENCIDA: "alerta", PRODUTO_VENCIDO: "perigo", SEM_ENTREGA: "perigo" };

export default async function FichaDeEpiPage({ params }: { params: Promise<{ trabalhadorId: string }> }) {
    const papel = await exigirPapel(PAPEIS_TECNICOS, "ver a ficha de EPI");
    const { trabalhadorId } = await params;
    const tid = decodeURIComponent(trabalhadorId);
    const podeApagar = (PAPEIS_QUE_APAGAM as readonly string[]).includes(papel);

    let f: Awaited<ReturnType<typeof fichaDoTrabalhador>>;
    try {
        f = await fichaDoTrabalhador(tid);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="Ficha de EPI" raiz={{ href: "/admin/sst/epi", rotulo: "SST — EPI" }} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    if (!f) notFound();
    const t = f.trabalhador;
    const epis = await episParaEntrega(t.empresa.id);
    const porId = new Map(epis.map((e) => [e.id, e]));

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={t.nome}
                descricao={`${t.empresa.nome} · ${[t.cargo, t.setor].filter(Boolean).join(" — ") || "sem cargo"} · ficha de EPI`}
                raiz={{ href: "/admin/sst/epi", rotulo: "SST — EPI" }}
                trilha={{ href: `/admin/sst/trabalhadores/${t.id}`, rotulo: "Trabalhador" }}
                acoes={<Button asChild size="sm" variant="outline"><Link href={`/admin/sst/epi/trabalhador/${t.id}/ficha`}>Ficha para impressão</Link></Button>}
            />

            {t.ghe ? (
                <Cartao titulo={`EPI indicado no inventário — ${t.ghe.setor} / ${t.ghe.cargo}`}>
                    {f.conformidade.length ? (
                        <ul className="space-y-2">
                            {f.conformidade.map((l) => (
                                <li key={l.ca} className="flex flex-wrap items-center gap-2 text-sm text-fg-subtle">
                                    <span className="font-mono text-xs">CA {l.ca}</span>
                                    {l.descricao && <span>{l.descricao}</span>}
                                    <Selo tom={TOM[l.estado]}>{ROTULO_ESTADO_EPI[l.estado]}</Selo>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-fg-subtle">O inventário do PGR não indica EPI para este grupo.</p>
                    )}
                </Cartao>
            ) : (
                <p className="rounded-xl border border-divider bg-surface-1 p-3 text-xs text-fg-subtle">
                    Trabalhador sem grupo do PGR: não há como cruzar com o EPI indicado no inventário. Vincule-o ao grupo no cadastro.
                </p>
            )}

            {t.situacao !== "DEMITIDO" && (
                <Cartao>
                    <FormularioEntrega
                        trabalhadorId={t.id}
                        epis={epis.map((e) => ({ ...e, caValidade: e.caValidade ? paraCampoDeData(e.caValidade) : null }))}
                        dataAdmissao={t.dataAdmissao ? paraCampoDeData(t.dataAdmissao) : null}
                    />
                </Cartao>
            )}

            <Cartao titulo="Fornecimentos">
                {f.entregas.length === 0 ? (
                    <EmptyState icon="search" title="Nenhum fornecimento" description="Registre acima cada EPI entregue. A ficha é o registro que a NR-06 manda manter (6.5.1 “d”)." />
                ) : (
                    <ul className="divide-y divide-divider-soft">
                        {f.entregas.map((e) => {
                            const pend = pendenciasDaEntrega(e, e.epi);
                            const emUso = f.idsEmUso.has(e.id) && !e.devolvidoEm;
                            const troca = emUso ? situacaoDaTroca(e.dataEntrega, e.epi.periodicidadeTrocaDias, f.hoje) : null;
                            const proxima = proximaTroca(e.dataEntrega, e.epi.periodicidadeTrocaDias);
                            return (
                                <li key={e.id} className="space-y-2 py-4 first:pt-0 last:pb-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-medium text-fg">{e.epi.descricao}</span>
                                        <span className="font-mono text-xs text-fg-subtle">CA {e.caNaEntrega}</span>
                                        <Selo tom="neutro">{ROTULO_MOTIVO[e.motivo]}</Selo>
                                        {e.devolvidoEm && <Selo tom="neutro">devolvido em {data(e.devolvidoEm)}</Selo>}
                                        {troca && troca !== "SEM_PERIODICIDADE" && (
                                            <Selo tom={troca === "VENCIDA" ? "alerta" : troca === "VENCE_LOGO" ? "info" : "sucesso"}>{ROTULO_SITUACAO_TROCA[troca]}</Selo>
                                        )}
                                    </div>
                                    <p className="text-xs text-fg-subtle">
                                        Entregue em {data(e.dataEntrega)} · {e.quantidade} un.
                                        {e.tamanho && <> · tam. {e.tamanho}</>}
                                        {e.lote && <> · lote {e.lote}</>}
                                        {e.validadeProduto && <> · produto válido até {data(e.validadeProduto)}</>}
                                        {proxima && emUso && <> · troca até {data(proxima)}</>}
                                        {e.confirmadoEm && e.formaConfirmacao && <> · recebimento confirmado em {data(e.confirmadoEm)} ({ROTULO_FORMA[e.formaConfirmacao]})</>}
                                    </p>
                                    {pend.length > 0 && (
                                        <ul className="space-y-0.5 text-xs text-warning">
                                            {pend.map((p) => <li key={p}>• {p}</li>)}
                                        </ul>
                                    )}
                                    <div className="flex flex-wrap items-center gap-2">
                                        {!e.confirmadoEm && !e.epi.descartavel && !e.devolvidoEm && <ConfirmarRecebimento id={e.id} />}
                                        {!e.devolvidoEm && <BotaoDevolver id={e.id} />}
                                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/epi/trabalhador/${t.id}/entrega/${e.id}`}>Editar</Link></Button>
                                        {podeApagar && <BotaoExcluirEntrega id={e.id} />}
                                    </div>
                                    {porId.get(e.epiId) === undefined && <p className="text-[11px] text-fg-faint">EPI inativo no cadastro; o registro permanece na ficha.</p>}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </Cartao>
        </div>
    );
}
