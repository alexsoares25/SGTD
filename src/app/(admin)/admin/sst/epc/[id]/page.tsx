import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarEpc } from "@/modules/sst/epc/consultas";
import { ROTULO_ACOMPANHAMENTO, ROTULO_RESULTADO, ROTULO_TIPO_VERIFICACAO, type Acompanhamento } from "@/modules/sst/epc/dominio";
import { BotaoExcluirVerificacao, BotaoLevarAoPlano } from "@/modules/sst/epc/componentes/Botoes";
import { FormularioVerificacao } from "@/modules/sst/epc/componentes/FormularioVerificacao";
import { Cabecalho, Cartao, data, FalhaDeCarga, Selo } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

const MIGRATION = "prisma/migrations_preparadas/20261206k_sst_epc_inspecoes";
const TOM: Record<Acompanhamento, "sucesso" | "alerta" | "perigo" | "neutro"> = { EM_DIA: "sucesso", VENCE_LOGO: "alerta", ATRASADO: "perigo", NAO_PLANEJADO: "neutro" };

export default async function EpcPage({ params }: { params: Promise<{ id: string }> }) {
    const papel = await exigirPapel(PAPEIS_TECNICOS, "ver o EPC");
    const { id } = await params;
    const podeApagar = (PAPEIS_QUE_APAGAM as readonly string[]).includes(papel);

    let e: Awaited<ReturnType<typeof buscarEpc>>;
    try {
        e = await buscarEpc(decodeURIComponent(id));
    } catch (erro) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="EPC" raiz={{ href: "/admin/sst/epc", rotulo: "SST — EPC" }} />
                <FalhaDeCarga erro={erro} migration={MIGRATION} />
            </div>
        );
    }
    if (!e) notFound();
    const s = e.situacao;

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={e.descricao}
                descricao={`${e.empresa.nome}${e.localizacao ? ` · ${e.localizacao}` : ""}`}
                raiz={{ href: "/admin/sst/epc", rotulo: "SST — EPC" }}
                acoes={<Button asChild size="sm" variant="outline"><Link href={`/admin/sst/epc/${e.id}/editar`}>Editar</Link></Button>}
            />

            <Cartao>
                <div className="flex flex-wrap items-center gap-2">
                    <Selo tom={TOM[s.acompanhamento]}>{ROTULO_ACOMPANHAMENTO[s.acompanhamento]}</Selo>
                    {s.proxima && <span className="text-xs text-fg-subtle">próxima verificação até {data(s.proxima)}</span>}
                    {s.aguardaCorrecao && <Selo tom="alerta">aguarda correção</Selo>}
                    {!e.ativo && <Selo tom="neutro">inativa</Selo>}
                </div>
                <dl className="mt-3 grid gap-2 text-xs text-fg-subtle sm:grid-cols-2 lg:grid-cols-4">
                    <div><dt className="text-fg-faint">Implantada em</dt><dd>{e.implantadoEm ? data(e.implantadoEm) : "—"}</dd></div>
                    <div><dt className="text-fg-faint">Verificação a cada</dt><dd>{e.periodicidadeVerificacaoDias ? `${e.periodicidadeVerificacaoDias} dias` : "não planejada"}</dd></div>
                    <div><dt className="text-fg-faint">PGR / grupo</dt><dd>{e.pgr ? <Link href={`/admin/sst/${e.pgr.id}`} className="hover:underline">{e.pgr.codigo}</Link> : "sem PGR"}{e.ghe ? ` · ${e.ghe.setor} — ${e.ghe.cargo}` : ""}</dd></div>
                    <div><dt className="text-fg-faint">Risco controlado</dt><dd>{e.risco?.perigo ?? "—"}</dd></div>
                </dl>
                {s.pendencias.length > 0 && (
                    <ul className="mt-3 space-y-0.5 text-xs text-warning">
                        {s.pendencias.map((p) => <li key={p}>• {p}</li>)}
                    </ul>
                )}
            </Cartao>

            <Cartao>
                <FormularioVerificacao epcId={e.id} />
            </Cartao>

            <Cartao titulo="Histórico de verificações e manutenções">
                {e.verificacoes.length === 0 ? (
                    <EmptyState icon="search" title="Nenhuma verificação" description="A implantação e os ajustes das medidas de prevenção devem ser registrados (NR-01, 1.5.5.3.1)." />
                ) : (
                    <ul className="divide-y divide-divider-soft">
                        {e.verificacoes.map((v) => (
                            <li key={v.id} className="space-y-1 py-3 first:pt-0 last:pb-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-medium text-fg">{data(v.data)}</span>
                                    <Selo tom="neutro">{ROTULO_TIPO_VERIFICACAO[v.tipo]}</Selo>
                                    <Selo tom={v.resultado === "CONFORME" ? "sucesso" : "alerta"}>{ROTULO_RESULTADO[v.resultado]}</Selo>
                                    {v.responsavel && <span className="text-xs text-fg-subtle">{v.responsavel}</span>}
                                </div>
                                {v.descricao && <p className="text-xs text-fg-subtle">{v.descricao}</p>}
                                <div className="flex flex-wrap items-center gap-2">
                                    {v.resultado === "NAO_CONFORME" && e.pgrId && <BotaoLevarAoPlano verificacaoId={v.id} />}
                                    {podeApagar && <BotaoExcluirVerificacao id={v.id} />}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </Cartao>
        </div>
    );
}
