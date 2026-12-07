import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { conformidadeDaEmpresa, empresasParaTreinamento } from "@/modules/sst/treinamentos/consultas";
import { ROTULO_ESTADO_EXIGIDO, type EstadoDoExigido } from "@/modules/sst/treinamentos/dominio";
import { Cabecalho, campoClasse, data, FalhaDeCarga, Indicador, Selo } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/treinamentos", rotulo: "SST — Treinamentos" };
const MIGRATION = "prisma/migrations_preparadas/20261206j_sst_treinamentos";
const TOM: Record<EstadoDoExigido, "sucesso" | "alerta" | "perigo"> = { EM_DIA: "sucesso", VENCE_LOGO: "alerta", VENCIDO: "perigo", SEM_REGISTRO: "perigo" };

type Busca = Promise<Record<string, string | string[] | undefined>>;

export default async function ConformidadeTreinamentosPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver a conformidade de treinamentos");
    const sp = await searchParams;
    const empresaId = typeof sp.empresaId === "string" && sp.empresaId ? sp.empresaId : undefined;

    let empresas: Awaited<ReturnType<typeof empresasParaTreinamento>>;
    let c: Awaited<ReturnType<typeof conformidadeDaEmpresa>> | null = null;
    try {
        empresas = await empresasParaTreinamento();
        if (empresaId) c = await conformidadeDaEmpresa(empresaId);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="Conformidade de treinamentos" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Conformidade de treinamentos com o PGR"
                descricao="Para cada trabalhador ativo, confere os treinamentos obrigatórios do programa do PGR com o que foi registrado e se está dentro da validade (NR-01, item 1.7)."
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
                <EmptyState icon="search" title="Escolha um cliente" description="O sistema cruza o programa de treinamento do PGR com os treinamentos registrados de cada trabalhador." />
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                        <Indicador rotulo="Trabalhadores" valor={c.totais.trabalhadores} dica="em grupos com programa" />
                        <Indicador rotulo="Em dia" valor={c.totais.emDia} dica={`de ${c.totais.exigencias} exigência(s)`} tom="sucesso" />
                        <Indicador rotulo="Vencem em 30 dias" valor={c.totais.venceLogo} tom={c.totais.venceLogo ? "alerta" : "neutro"} />
                        <Indicador rotulo="Vencidos" valor={c.totais.vencido} tom={c.totais.vencido ? "perigo" : "neutro"} />
                        <Indicador rotulo="Sem registro" valor={c.totais.semRegistro} tom={c.totais.semRegistro ? "perigo" : "neutro"} />
                    </div>

                    {c.gruposSemPrograma.length > 0 && (
                        <p className="rounded-xl border border-divider bg-surface-1 p-3 text-xs text-fg-subtle">
                            Grupos do PGR sem treinamento obrigatório no programa (não há o que cobrar): {c.gruposSemPrograma.join("; ")}. Se há norma que exija treinamento nesses grupos, o programa de treinamento do PGR está incompleto.
                        </p>
                    )}

                    {c.trabalhadores.length === 0 ? (
                        <EmptyState icon="search" title="Nenhum trabalhador a conferir" description="Nenhum trabalhador ativo está ligado a grupo do PGR com treinamento obrigatório." />
                    ) : (
                        <div className="overflow-x-auto rounded-2xl border border-divider bg-surface-1">
                            <table className="w-full min-w-[760px] text-sm">
                                <thead className="border-b border-divider text-left text-[11px] uppercase tracking-wider text-fg-faint">
                                    <tr>
                                        <th className="px-4 py-3">Trabalhador</th>
                                        <th className="px-4 py-3">Grupo</th>
                                        <th className="px-4 py-3">Treinamentos obrigatórios</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-divider-soft">
                                    {c.trabalhadores.map((t) => (
                                        <tr key={t.id} className="align-top hover:bg-surface-2">
                                            <td className="px-4 py-3"><Link href={`/admin/sst/treinamentos/trabalhador/${t.id}`} className="font-medium text-fg hover:underline">{t.nome}</Link></td>
                                            <td className="px-4 py-3 text-fg-subtle">{t.grupo}</td>
                                            <td className="px-4 py-3">
                                                <ul className="space-y-1">
                                                    {t.linhas.map((l) => (
                                                        <li key={l.treinamentoId} className="flex flex-wrap items-center gap-2 text-xs text-fg-subtle">
                                                            <span>{l.titulo}</span>
                                                            <Selo tom={TOM[l.estado]}>{ROTULO_ESTADO_EXIGIDO[l.estado]}</Selo>
                                                            {l.venceEm && <span className="text-fg-faint">até {data(l.venceEm)}</span>}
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
