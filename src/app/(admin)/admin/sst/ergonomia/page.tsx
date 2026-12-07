import Link from "next/link";
import type { StatusPgr, TipoErgonomiaSst } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { pagina } from "@/modules/sst/consultas";
import { ROTULO_STATUS_PGR, STATUS_PGR } from "@/modules/sst/dominio";
import { listarErgonomias, resumoErgonomias } from "@/modules/sst/ergonomia/consultas";
import { ROTULO_TIPO, TIPOS } from "@/modules/sst/ergonomia/dominio";
import { Cabecalho, campoClasse, data, FalhaDeCarga, Indicador, Selo, SeloStatusPgr } from "@/modules/sst/componentes/Pecas";
import { Paginacao } from "@/modules/qualidade/componentes/Selos";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/ergonomia", rotulo: "SST — Ergonomia" };
const MIGRATION = "prisma/migrations_preparadas/20261206g_sst_ergonomia";

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function ErgonomiasPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver as AEP/AET");
    const sp = await searchParams;
    const filtros = {
        busca: um(sp.busca),
        tipo: TIPOS.find((t) => t === um(sp.tipo)) as TipoErgonomiaSst | undefined,
        status: STATUS_PGR.find((s) => s === um(sp.status)) as StatusPgr | undefined,
        reavaliar: um(sp.reavaliar) === "1" ? "1" : undefined,
    };

    let lista: Awaited<ReturnType<typeof listarErgonomias>>;
    let resumo: Awaited<ReturnType<typeof resumoErgonomias>>;
    try {
        [lista, resumo] = await Promise.all([
            listarErgonomias({ ...filtros, reavaliar: !!filtros.reavaliar, pagina: pagina(sp.pagina) }),
            resumoErgonomias(),
        ]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="SST — Ergonomia" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Ergonomia — AEP e AET"
                descricao="NR-17, item 17.3: a avaliação preliminar de toda situação de trabalho e a análise aprofundada quando há gatilho. O resultado entra no inventário do PGR e as adequações, no plano de ação."
                raiz={RAIZ}
                acoes={<Button asChild size="sm"><Link href="/admin/sst/ergonomia/novo">Nova AEP / AET</Link></Button>}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="Vigentes" valor={resumo.vigentes} tom="sucesso" />
                <Indicador rotulo="Em elaboração" valor={resumo.rascunhos} dica="rascunho ou em revisão" />
                <Indicador rotulo="A reavaliar" valor={resumo.reavaliar} dica="reavaliação em até 60 dias" tom={resumo.reavaliar ? "alerta" : "neutro"} />
                <Indicador rotulo="Vigentes sem oitiva" valor={resumo.semOitiva} dica="trabalhadores não ouvidos (17.3.8)" tom={resumo.semOitiva ? "perigo" : "neutro"} />
            </div>

            <form method="get" className="grid gap-3 rounded-2xl border border-divider bg-surface-1 p-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
                <label className="text-xs text-fg-subtle lg:col-span-2">Buscar
                    <input name="busca" defaultValue={filtros.busca} className={`${campoClasse} mt-1`} placeholder="Código, cliente, estabelecimento ou profissional" />
                </label>
                <label className="text-xs text-fg-subtle">Tipo
                    <select name="tipo" defaultValue={filtros.tipo ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todos</option>
                        {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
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
                    <table className="w-full min-w-[960px] text-sm">
                        <thead className="border-b border-divider text-left text-[11px] uppercase tracking-wider text-fg-faint">
                            <tr>
                                <th className="px-4 py-3">Código</th>
                                <th className="px-4 py-3">Cliente / estabelecimento</th>
                                <th className="px-4 py-3">Situações</th>
                                <th className="px-4 py-3">Avaliação</th>
                                <th className="px-4 py-3">Elaborado por</th>
                                <th className="px-4 py-3">Oitiva</th>
                                <th className="px-4 py-3">Situação</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {lista.itens.map((e) => (
                                <tr key={e.id} className="hover:bg-surface-2">
                                    <td className="px-4 py-3">
                                        <Link href={`/admin/sst/ergonomia/${e.id}`} className="font-mono text-xs font-medium text-fg hover:underline">{e.codigo}</Link>
                                        <span className="block text-[11px] text-fg-faint">{ROTULO_TIPO[e.tipo].split(" — ")[1]}{e.revisao > 0 ? ` · rev ${String(e.revisao).padStart(2, "0")}` : ""}</span>
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {e.empresa.nome}
                                        <span className="block text-[11px] text-fg-faint">{e.estabelecimento}</span>
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {e._count.situacoes ? `${e._count.situacoes} situação(ões)` : <Selo tom="perigo">nenhuma</Selo>}
                                        {e.pgr && (
                                            <Link href={`/admin/sst/${e.pgr.id}`} className="block font-mono text-[11px] text-fg-faint hover:underline">{e.pgr.codigo}</Link>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {e.avaliacaoInicio && e.avaliacaoFim ? `${data(e.avaliacaoInicio)} a ${data(e.avaliacaoFim)}` : "—"}
                                        {e.reavaliarAte && <span className="block text-[11px] text-fg-faint">reavaliar até {data(e.reavaliarAte)}</span>}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {e.elaboradoPor ?? "—"}
                                        {e.registroProfissional && <span className="block text-[11px] text-fg-faint">{e.registroProfissional}</span>}
                                    </td>
                                    <td className="px-4 py-3">
                                        {e.trabalhadoresOuvidos ? <Selo tom="sucesso">ouvidos</Selo> : <Selo tom="alerta">pendente</Selo>}
                                    </td>
                                    <td className="px-4 py-3"><SeloStatusPgr s={e.status} /></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <EmptyState
                    icon="search"
                    title={filtros.busca || filtros.tipo || filtros.status ? "Nada com esses filtros" : "Nenhuma AEP ou AET"}
                    description="Crie o documento, ligue ao PGR do cliente e traga os grupos como situações de trabalho: o sistema confere cada requisito da NR-17 e leva o resultado ao inventário."
                />
            )}

            {lista.total > 0 && <Paginacao pagina={pagina(sp.pagina)} paginas={lista.paginas} total={lista.total} base="/admin/sst/ergonomia" params={filtros} />}
        </div>
    );
}
