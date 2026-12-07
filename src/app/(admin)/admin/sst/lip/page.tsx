import Link from "next/link";
import type { StatusPgr } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { pagina } from "@/modules/sst/consultas";
import { ROTULO_STATUS_PGR, STATUS_PGR } from "@/modules/sst/dominio";
import { listarLips, resumoLips } from "@/modules/sst/lip/consultas";
import { ROTULO_HABILITACAO } from "@/modules/sst/lip/dominio";
import { Cabecalho, campoClasse, data, FalhaDeCarga, Indicador, Selo, SeloStatusPgr } from "@/modules/sst/componentes/Pecas";
import { Paginacao } from "@/modules/qualidade/componentes/Selos";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/lip", rotulo: "SST — LIP" };
const MIGRATION = "prisma/migrations_preparadas/20261206f_sst_lip";

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function LipsPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver os LIPs");
    const sp = await searchParams;
    const filtros = {
        busca: um(sp.busca),
        status: STATUS_PGR.find((s) => s === um(sp.status)) as StatusPgr | undefined,
        reavaliar: um(sp.reavaliar) === "1" ? "1" : undefined,
    };

    let lista: Awaited<ReturnType<typeof listarLips>>;
    let resumo: Awaited<ReturnType<typeof resumoLips>>;
    try {
        [lista, resumo] = await Promise.all([
            listarLips({ ...filtros, reavaliar: !!filtros.reavaliar, pagina: pagina(sp.pagina) }),
            resumoLips(),
        ]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="SST — LIP" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Laudos de Insalubridade e Periculosidade"
                descricao="LIP (arts. 189 a 195 da CLT, NR-15 e NR-16): diz, função por função, se a atividade é insalubre — e em que grau — ou perigosa. É o documento que sustenta, ou afasta, o adicional na folha."
                raiz={RAIZ}
                acoes={<Button asChild size="sm"><Link href="/admin/sst/lip/novo">Novo LIP</Link></Button>}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="Vigentes" valor={resumo.vigentes} tom="sucesso" />
                <Indicador rotulo="Em elaboração" valor={resumo.rascunhos} dica="rascunho ou em revisão" />
                <Indicador rotulo="A reavaliar" valor={resumo.reavaliar} dica="reavaliação em até 60 dias" tom={resumo.reavaliar ? "alerta" : "neutro"} />
                <Indicador rotulo="Sem agente periciado" valor={resumo.semItem} dica="laudo sem nenhum risco trazido do inventário" tom={resumo.semItem ? "perigo" : "neutro"} />
            </div>

            <form method="get" className="grid gap-3 rounded-2xl border border-divider bg-surface-1 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                <label className="text-xs text-fg-subtle lg:col-span-2">Buscar
                    <input name="busca" defaultValue={filtros.busca} className={`${campoClasse} mt-1`} placeholder="Código, cliente, estabelecimento ou ART" />
                </label>
                <label className="text-xs text-fg-subtle">Situação
                    <select name="status" defaultValue={filtros.status ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todas</option>
                        {STATUS_PGR.map((s) => <option key={s} value={s}>{ROTULO_STATUS_PGR[s]}</option>)}
                    </select>
                </label>
                <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs text-fg-subtle">
                        <input type="checkbox" name="reavaliar" value="1" defaultChecked={!!filtros.reavaliar} /> A reavaliar
                    </label>
                    <Button type="submit" size="sm" variant="outline" className="ml-auto">Filtrar</Button>
                </div>
            </form>

            {lista.itens.length ? (
                <div className="overflow-x-auto rounded-2xl border border-divider bg-surface-1">
                    <table className="w-full min-w-[1040px] text-sm">
                        <thead className="border-b border-divider text-left text-[11px] uppercase tracking-wider text-fg-faint">
                            <tr>
                                <th className="px-4 py-3">Código</th>
                                <th className="px-4 py-3">Cliente / estabelecimento</th>
                                <th className="px-4 py-3">Apura</th>
                                <th className="px-4 py-3">Agentes</th>
                                <th className="px-4 py-3">Levantamento</th>
                                <th className="px-4 py-3">Assina</th>
                                <th className="px-4 py-3">Situação</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {lista.itens.map((l) => (
                                <tr key={l.id} className="hover:bg-surface-2">
                                    <td className="px-4 py-3">
                                        <Link href={`/admin/sst/lip/${l.id}`} className="font-mono text-xs font-medium text-fg hover:underline">{l.codigo}</Link>
                                        {l.revisao > 0 && <span className="block text-[11px] text-fg-faint">rev {String(l.revisao).padStart(2, "0")}</span>}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {l.empresa.nome}
                                        <span className="block text-[11px] text-fg-faint">{l.estabelecimento}</span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-wrap gap-1">
                                            {l.apuraInsalubridade && <Selo tom="neutro">NR-15</Selo>}
                                            {l.apuraPericulosidade && <Selo tom="neutro">NR-16</Selo>}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {l._count.itens ? `${l._count.itens} periciado(s)` : <Selo tom="perigo">nenhum</Selo>}
                                        {l.pgr && (
                                            <Link href={`/admin/sst/${l.pgr.id}`} className="block font-mono text-[11px] text-fg-faint hover:underline">
                                                {l.pgr.codigo}
                                            </Link>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {l.levantamentoInicio && l.levantamentoFim ? (
                                            `${data(l.levantamentoInicio)} a ${data(l.levantamentoFim)}`
                                        ) : (
                                            <Selo tom="alerta">sem período</Selo>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {l.responsavel?.nome ?? "—"}
                                        {l.habilitacao && <span className="block text-[11px] text-fg-faint">{ROTULO_HABILITACAO[l.habilitacao]}</span>}
                                    </td>
                                    <td className="px-4 py-3"><SeloStatusPgr s={l.status} /></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <EmptyState
                    icon="search"
                    title="Nenhum LIP"
                    description="Crie o laudo, ligue ao PGR do cliente e traga os riscos do inventário: o sistema propõe o anexo da NR-15 ou da NR-16 de cada agente, e o grau que a norma fixa."
                />
            )}

            {lista.total > 0 && <Paginacao pagina={pagina(sp.pagina)} paginas={lista.paginas} total={lista.total} base="/admin/sst/lip" params={filtros} />}
        </div>
    );
}
