import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { conformidadeDaEmpresa, empresasParaEpi } from "@/modules/sst/epi/consultas";
import { ROTULO_ESTADO_EPI, type EstadoDoEpi } from "@/modules/sst/epi/dominio";
import { Cabecalho, campoClasse, FalhaDeCarga, Indicador, Selo } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/epi", rotulo: "SST — EPI" };
const MIGRATION = "prisma/migrations_preparadas/20261206i_sst_epi";
const TOM: Record<EstadoDoEpi, "sucesso" | "alerta" | "perigo"> = { OK: "sucesso", TROCA_VENCIDA: "alerta", PRODUTO_VENCIDO: "perigo", SEM_ENTREGA: "perigo" };

type Busca = Promise<Record<string, string | string[] | undefined>>;

export default async function ConformidadeEpiPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver a conformidade de EPI");
    const sp = await searchParams;
    const empresaId = typeof sp.empresaId === "string" && sp.empresaId ? sp.empresaId : undefined;

    let empresas: Awaited<ReturnType<typeof empresasParaEpi>>;
    let c: Awaited<ReturnType<typeof conformidadeDaEmpresa>> | null = null;
    try {
        empresas = await empresasParaEpi();
        if (empresaId) c = await conformidadeDaEmpresa(empresaId);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="Conformidade de EPI" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Conformidade de EPI com o PGR"
                descricao="A seleção do EPI integra o PGR (NR-06, item 6.5.2.1). Para cada trabalhador ativo, confere se o EPI que o inventário indica para o grupo foi fornecido, está dentro da troca e do prazo de validade."
                raiz={RAIZ}
            />

            <form method="get" className="flex flex-wrap items-end gap-3 rounded-2xl border border-divider bg-surface-1 p-4">
                <label className="min-w-64 flex-1 text-xs text-fg-subtle">Cliente
                    <select name="empresaId" defaultValue={empresaId ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Selecione…</option>
                        {empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                    </select>
                </label>
                <Button type="submit" size="sm" variant="outline">Conferir</Button>
            </form>

            {!c ? (
                <EmptyState icon="search" title="Escolha um cliente" description="O sistema cruza o EPI indicado no inventário do PGR com os fornecimentos registrados." />
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                        <Indicador rotulo="Trabalhadores" valor={c.totais.trabalhadores} dica="em grupos com EPI no inventário" />
                        <Indicador rotulo="Em conformidade" valor={c.totais.ok} dica={`de ${c.totais.exigencias} exigência(s)`} tom="sucesso" />
                        <Indicador rotulo="Sem fornecimento" valor={c.totais.semEntrega} tom={c.totais.semEntrega ? "perigo" : "neutro"} />
                        <Indicador rotulo="Troca vencida" valor={c.totais.trocaVencida} tom={c.totais.trocaVencida ? "alerta" : "neutro"} />
                        <Indicador rotulo="Produto vencido" valor={c.totais.produtoVencido} tom={c.totais.produtoVencido ? "perigo" : "neutro"} />
                    </div>

                    {c.gruposSemEpi.length > 0 && (
                        <p className="rounded-xl border border-divider bg-surface-1 p-3 text-xs text-fg-subtle">
                            Grupos do PGR sem EPI indicado no inventário (não há o que cobrar): {c.gruposSemEpi.join("; ")}. Se há risco que dependa de EPI nesses grupos, o inventário está incompleto.
                        </p>
                    )}

                    {c.trabalhadores.length === 0 ? (
                        <EmptyState icon="search" title="Nenhum trabalhador a conferir" description="Nenhum trabalhador ativo está ligado a grupo do PGR com EPI indicado." />
                    ) : (
                        <div className="overflow-x-auto rounded-2xl border border-divider bg-surface-1">
                            <table className="w-full min-w-[760px] text-sm">
                                <thead className="border-b border-divider text-left text-[11px] uppercase tracking-wider text-fg-faint">
                                    <tr>
                                        <th className="px-4 py-3">Trabalhador</th>
                                        <th className="px-4 py-3">Grupo</th>
                                        <th className="px-4 py-3">EPI exigido pelo inventário</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-divider-soft">
                                    {c.trabalhadores.map((t) => (
                                        <tr key={t.id} className="align-top hover:bg-surface-2">
                                            <td className="px-4 py-3"><Link href={`/admin/sst/epi/trabalhador/${t.id}`} className="font-medium text-fg hover:underline">{t.nome}</Link></td>
                                            <td className="px-4 py-3 text-fg-subtle">{t.grupo}</td>
                                            <td className="px-4 py-3">
                                                <ul className="space-y-1">
                                                    {t.linhas.map((l) => (
                                                        <li key={l.ca} className="flex flex-wrap items-center gap-2 text-xs text-fg-subtle">
                                                            <span className="font-mono">CA {l.ca}</span>
                                                            {l.descricao && <span>{l.descricao}</span>}
                                                            <Selo tom={TOM[l.estado]}>{ROTULO_ESTADO_EPI[l.estado]}</Selo>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
