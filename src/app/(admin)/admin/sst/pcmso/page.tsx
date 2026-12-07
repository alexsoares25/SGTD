import Link from "next/link";
import type { StatusPgr } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { pagina } from "@/modules/sst/consultas";
import { ROTULO_STATUS_PGR, STATUS_PGR } from "@/modules/sst/dominio";
import { listarPcmsos, resumoPcmsos } from "@/modules/sst/pcmso/consultas";
import { situacaoVigencia } from "@/modules/sst/pcmso/dominio";
import { Cabecalho, campoClasse, data, FalhaDeCarga, Indicador, Selo, SeloStatusPgr } from "@/modules/sst/componentes/Pecas";
import { Paginacao } from "@/modules/qualidade/componentes/Selos";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/pcmso", rotulo: "SST — PCMSO" };
const MIGRATION = "prisma/migrations_preparadas/20261206_sst_trabalhadores_pcmso";

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function PcmsosPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver os PCMSOs");
    const sp = await searchParams;
    const filtros = {
        busca: um(sp.busca),
        status: STATUS_PGR.find((s) => s === um(sp.status)) as StatusPgr | undefined,
        vencendo: um(sp.vencendo) === "1" ? "1" : undefined,
    };

    let lista: Awaited<ReturnType<typeof listarPcmsos>>;
    let resumo: Awaited<ReturnType<typeof resumoPcmsos>>;
    try {
        [lista, resumo] = await Promise.all([
            listarPcmsos({ ...filtros, vencendo: !!filtros.vencendo, pagina: pagina(sp.pagina) }),
            resumoPcmsos(),
        ]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="SST — PCMSO" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Programas de Controle Médico de Saúde Ocupacional"
                descricao="PCMSO dos clientes (NR-07): exames previstos por grupo homogêneo, ligados ao risco do inventário do PGR, e relatório analítico anual."
                raiz={RAIZ}
                acoes={<Button asChild size="sm"><Link href="/admin/sst/pcmso/novo">Novo PCMSO</Link></Button>}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <Indicador rotulo="Vigentes" valor={resumo.vigentes} tom="sucesso" />
                <Indicador rotulo="Em elaboração" valor={resumo.rascunhos} dica="rascunho ou em revisão" />
                <Indicador rotulo="Vencendo" valor={resumo.vencendo} dica="vigência em até 60 dias" tom={resumo.vencendo ? "alerta" : "neutro"} />
                <Indicador rotulo="Sem exame" valor={resumo.semExame} dica="programa sem exame previsto" tom={resumo.semExame ? "perigo" : "neutro"} />
                <Indicador rotulo="Relatório anual em falta" valor={resumo.semRelatorio} dica="vigente há mais de um ano" tom={resumo.semRelatorio ? "perigo" : "neutro"} />
            </div>

            <form method="get" className="grid gap-3 rounded-2xl border border-divider bg-surface-1 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                <label className="text-xs text-fg-subtle lg:col-span-2">Buscar
                    <input name="busca" defaultValue={filtros.busca} className={`${campoClasse} mt-1`} placeholder="Código, cliente, estabelecimento ou médico" />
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
                    <table className="w-full min-w-[920px] text-sm">
                        <thead className="border-b border-divider text-left text-[11px] uppercase tracking-wider text-fg-faint">
                            <tr>
                                <th className="px-4 py-3">Código</th>
                                <th className="px-4 py-3">Cliente / estabelecimento</th>
                                <th className="px-4 py-3">PGR de origem</th>
                                <th className="px-4 py-3">Exames</th>
                                <th className="px-4 py-3">Vigência</th>
                                <th className="px-4 py-3">Situação</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {lista.itens.map((p) => {
                                const v = situacaoVigencia(p.vigenciaAte);
                                return (
                                    <tr key={p.id} className="hover:bg-surface-2">
                                        <td className="px-4 py-3">
                                            <Link href={`/admin/sst/pcmso/${p.id}`} className="font-mono text-xs font-medium text-fg hover:underline">{p.codigo}</Link>
                                            {p.revisao > 0 && <span className="block text-[11px] text-fg-faint">rev {String(p.revisao).padStart(2, "0")}</span>}
                                        </td>
                                        <td className="px-4 py-3 text-fg-subtle">
                                            {p.empresa.nome}
                                            <span className="block text-[11px] text-fg-faint">{p.estabelecimento}</span>
                                        </td>
                                        <td className="px-4 py-3 text-fg-subtle">
                                            {p.pgr ? (
                                                <Link href={`/admin/sst/${p.pgr.id}`} className="font-mono text-xs hover:underline">{p.pgr.codigo}</Link>
                                            ) : (
                                                <Selo tom="alerta">sem PGR</Selo>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 tabular-nums text-fg-subtle">
                                            {p._count.exames || <Selo tom="perigo">0</Selo>}
                                        </td>
                                        <td className="px-4 py-3 text-fg-subtle">
                                            {data(p.vigenciaAte)}
                                            {v === "vencido" && <Selo tom="perigo">vencido</Selo>}
                                            {v === "vence_logo" && <Selo tom="alerta">vence logo</Selo>}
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
                    icon="search"
                    title="Nenhum PCMSO"
                    description="Crie o programa, ligue ao PGR do cliente e gere os exames a partir do inventário de riscos."
                />
            )}

            {lista.total > 0 && <Paginacao pagina={pagina(sp.pagina)} paginas={lista.paginas} total={lista.total} base="/admin/sst/pcmso" params={filtros} />}
        </div>
    );
}
