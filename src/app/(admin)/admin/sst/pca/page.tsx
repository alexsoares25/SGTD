import Link from "next/link";
import type { StatusPgr } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { pagina } from "@/modules/sst/consultas";
import { ROTULO_STATUS_PGR, STATUS_PGR } from "@/modules/sst/dominio";
import { listarPcas, resumoPcas } from "@/modules/sst/pca/consultas";
import { Cabecalho, campoClasse, data, FalhaDeCarga, Indicador, Selo, SeloStatusPgr } from "@/modules/sst/componentes/Pecas";
import { Paginacao } from "@/modules/qualidade/componentes/Selos";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/pca", rotulo: "SST — PCA" };
const MIGRATION = "prisma/migrations_preparadas/20261206h_sst_pca";

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function PcasPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver os PCA");
    const sp = await searchParams;
    const filtros = {
        busca: um(sp.busca),
        status: STATUS_PGR.find((s) => s === um(sp.status)) as StatusPgr | undefined,
        reavaliar: um(sp.reavaliar) === "1" ? "1" : undefined,
    };

    let lista: Awaited<ReturnType<typeof listarPcas>>;
    let resumo: Awaited<ReturnType<typeof resumoPcas>>;
    try {
        [lista, resumo] = await Promise.all([listarPcas({ ...filtros, reavaliar: !!filtros.reavaliar, pagina: pagina(sp.pagina) }), resumoPcas()]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="SST — PCA" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="PCA — Programa de Conservação Auditiva"
                descricao="NR-07, Anexo II, e NR-15, Anexo 1: quem está exposto a ruído acima do nível de ação, audiometria de referência e sequenciais, e a leitura de cada exame pelos critérios do anexo."
                raiz={RAIZ}
                acoes={<Button asChild size="sm"><Link href="/admin/sst/pca/novo">Novo PCA</Link></Button>}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="Vigentes" valor={resumo.vigentes} tom="sucesso" />
                <Indicador rotulo="Em elaboração" valor={resumo.rascunhos} dica="rascunho ou em revisão" />
                <Indicador rotulo="A revisar" valor={resumo.reavaliar} dica="revisão em até 60 dias" tom={resumo.reavaliar ? "alerta" : "neutro"} />
                <Indicador rotulo="Sem PGR ligado" valor={resumo.semPgr} dica="sem PGR não há população" tom={resumo.semPgr ? "perigo" : "neutro"} />
            </div>

            <form method="get" className="grid gap-3 rounded-2xl border border-divider bg-surface-1 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                <label className="text-xs text-fg-subtle lg:col-span-2">Buscar
                    <input name="busca" defaultValue={filtros.busca} className={`${campoClasse} mt-1`} placeholder="Código, cliente, estabelecimento ou coordenador" />
                </label>
                <label className="text-xs text-fg-subtle">Situação
                    <select name="status" defaultValue={filtros.status ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todas</option>
                        {STATUS_PGR.map((s) => <option key={s} value={s}>{ROTULO_STATUS_PGR[s]}</option>)}
                    </select>
                </label>
                <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs text-fg-subtle">
                        <input type="checkbox" name="reavaliar" value="1" defaultChecked={!!filtros.reavaliar} /> A revisar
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
                                <th className="px-4 py-3">PGR</th>
                                <th className="px-4 py-3">Audiogramas</th>
                                <th className="px-4 py-3">Coordenação</th>
                                <th className="px-4 py-3">Situação</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {lista.itens.map((p) => (
                                <tr key={p.id} className="hover:bg-surface-2">
                                    <td className="px-4 py-3">
                                        <Link href={`/admin/sst/pca/${p.id}`} className="font-mono text-xs font-medium text-fg hover:underline">{p.codigo}</Link>
                                        {p.revisao > 0 && <span className="block text-[11px] text-fg-faint">rev {String(p.revisao).padStart(2, "0")}</span>}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {p.empresa.nome}
                                        <span className="block text-[11px] text-fg-faint">{p.estabelecimento}</span>
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {p.pgr ? <Link href={`/admin/sst/${p.pgr.id}`} className="font-mono text-xs hover:underline">{p.pgr.codigo}</Link> : <Selo tom="perigo">sem PGR</Selo>}
                                        {p.reavaliarAte && <span className="block text-[11px] text-fg-faint">revisar até {data(p.reavaliarAte)}</span>}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">{p._count.audiometrias}</td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {p.coordenadorNome ?? <Selo tom="alerta">a definir</Selo>}
                                        {p.coordenadorRegistro && <span className="block text-[11px] text-fg-faint">{p.coordenadorRegistro}</span>}
                                    </td>
                                    <td className="px-4 py-3"><SeloStatusPgr s={p.status} /></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <EmptyState
                    icon="search"
                    title={filtros.busca || filtros.status ? "Nada com esses filtros" : "Nenhum PCA"}
                    description="Crie o programa, ligue ao PGR do cliente e o sistema separa quem está exposto a ruído acima do nível de ação e acompanha a audiometria de cada um."
                />
            )}

            {lista.total > 0 && <Paginacao pagina={pagina(sp.pagina)} paginas={lista.paginas} total={lista.total} base="/admin/sst/pca" params={filtros} />}
        </div>
    );
}
