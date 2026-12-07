import Link from "next/link";
import type { StatusPgr } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { listarPgrs, pagina, resumoPgrs } from "@/modules/sst/consultas";
import { contagemPorClasse, ROTULO_STATUS_PGR, situacaoVigencia, STATUS_PGR } from "@/modules/sst/dominio";
import { Cabecalho, campoClasse, data, FalhaDeCarga, Indicador, Selo, SeloStatusPgr } from "@/modules/sst/componentes/Pecas";
import { Paginacao } from "@/modules/qualidade/componentes/Selos";

export const dynamic = "force-dynamic";

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function PgrsPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver os PGRs");
    const sp = await searchParams;
    const filtros = {
        busca: um(sp.busca),
        status: STATUS_PGR.find((s) => s === um(sp.status)) as StatusPgr | undefined,
        vencendo: um(sp.vencendo) === "1" ? "1" : undefined,
    };

    let lista: Awaited<ReturnType<typeof listarPgrs>>;
    let resumo: Awaited<ReturnType<typeof resumoPgrs>>;
    try {
        [lista, resumo] = await Promise.all([listarPgrs({ ...filtros, vencendo: !!filtros.vencendo, pagina: pagina(sp.pagina) }), resumoPgrs()]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="SST — PGR" />
                <FalhaDeCarga erro={e} />
            </div>
        );
    }
    const agora = new Date();

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Programas de Gerenciamento de Riscos"
                descricao="PGR dos clientes (NR-01): grupos homogêneos de exposição, inventário de riscos com matriz probabilidade × severidade e plano de ação."
                acoes={<Button asChild size="sm"><Link href="/admin/sst/novo">Novo PGR</Link></Button>}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <Indicador rotulo="Vigentes" valor={resumo.vigentes} tom="sucesso" />
                <Indicador rotulo="Em elaboração" valor={resumo.rascunhos} dica="rascunho ou em revisão" />
                <Indicador rotulo="Vencendo" valor={resumo.vencendo} dica="vigência em até 60 dias" tom={resumo.vencendo ? "alerta" : "neutro"} />
                <Indicador rotulo="Riscos altos" valor={resumo.riscosAltos} dica="substanciais e intoleráveis" tom={resumo.riscosAltos ? "perigo" : "neutro"} />
                <Indicador rotulo="Ações atrasadas" valor={resumo.acoesAtrasadas} tom={resumo.acoesAtrasadas ? "perigo" : "neutro"} />
            </div>

            <form method="get" className="grid gap-3 rounded-2xl border border-divider bg-surface-1 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                <label className="text-xs text-fg-subtle lg:col-span-2">Buscar
                    <input name="busca" defaultValue={filtros.busca} className={`${campoClasse} mt-1`} placeholder="Código, cliente ou estabelecimento" />
                </label>
                <label className="text-xs text-fg-subtle">Situação
                    <select name="status" defaultValue={filtros.status ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todas</option>
                        {STATUS_PGR.map((s) => <option key={s} value={s}>{ROTULO_STATUS_PGR[s]}</option>)}
                    </select>
                </label>
                <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs text-fg-subtle">
                        <input type="checkbox" name="vencendo" value="1" defaultChecked={!!filtros.vencendo} /> Vencendo
                    </label>
                    <Button type="submit" size="sm" variant="outline" className="ml-auto">Filtrar</Button>
                </div>
            </form>

            {lista.itens.length ? (
                <div className="overflow-x-auto rounded-2xl border border-divider bg-surface-1">
                    <table className="w-full min-w-[860px] text-sm">
                        <thead className="border-b border-divider text-left text-[11px] uppercase tracking-wider text-fg-faint">
                            <tr>
                                <th className="px-4 py-3">Código</th>
                                <th className="px-4 py-3">Cliente / estabelecimento</th>
                                <th className="px-4 py-3">GHE</th>
                                <th className="px-4 py-3">Riscos</th>
                                <th className="px-4 py-3">Vigência</th>
                                <th className="px-4 py-3">Situação</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {lista.itens.map((p) => {
                                const riscos = p.ghes.flatMap((g) => g.riscos);
                                const c = contagemPorClasse(riscos);
                                const altos = c.INTOLERAVEL + c.SUBSTANCIAL;
                                const vig = p.status === "VIGENTE" ? situacaoVigencia(p.vigenciaAte, agora) : null;
                                return (
                                    <tr key={p.id} className="hover:bg-surface-2">
                                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">
                                            <Link href={`/admin/sst/${p.id}`} className="text-accent hover:underline">{p.codigo}</Link>
                                            <span className="ml-1 text-fg-faint">rev. {String(p.revisao).padStart(2, "0")}</span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <Link href={`/admin/sst/${p.id}`} className="font-medium text-fg hover:underline">{p.empresa.nome}</Link>
                                            <p className="text-xs text-fg-faint">{p.estabelecimento}</p>
                                        </td>
                                        <td className="px-4 py-3 tabular-nums text-fg-muted">{p._count.ghes}</td>
                                        <td className="px-4 py-3">
                                            <span className="tabular-nums text-fg-muted">{riscos.length}</span>
                                            {altos > 0 && <Selo tom="perigo" className="ml-2">{altos} alto(s)</Selo>}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3">
                                            <span className={vig === "vencido" ? "font-semibold text-danger" : "text-fg-muted"}>{data(p.vigenciaAte)}</span>
                                            {vig === "vencido" && <Selo tom="perigo" className="ml-2">Vencido</Selo>}
                                            {vig === "vence_logo" && <Selo tom="alerta" className="ml-2">Vence em breve</Selo>}
                                        </td>
                                        <td className="px-4 py-3"><SeloStatusPgr s={p.status} /></td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <EmptyState
                    title="Nenhum PGR encontrado"
                    description={Object.values(filtros).some(Boolean) ? "Nada com esses filtros. Limpe a busca para ver todos." : "Crie o primeiro PGR de um cliente."}
                    action={<Button asChild size="sm"><Link href="/admin/sst/novo">Novo PGR</Link></Button>}
                />
            )}

            {lista.total > 0 && <Paginacao pagina={pagina(sp.pagina)} paginas={lista.paginas} total={lista.total} base="/admin/sst" params={filtros} />}
        </div>
    );
}
