import Link from "next/link";
import type { StatusPgr } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { pagina } from "@/modules/sst/consultas";
import { ROTULO_STATUS_PGR, STATUS_PGR } from "@/modules/sst/dominio";
import { listarLtcats, resumoLtcats } from "@/modules/sst/ltcat/consultas";
import { ROTULO_HABILITACAO } from "@/modules/sst/ltcat/dominio";
import { Cabecalho, campoClasse, data, FalhaDeCarga, Indicador, Selo, SeloStatusPgr } from "@/modules/sst/componentes/Pecas";
import { Paginacao } from "@/modules/qualidade/componentes/Selos";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/ltcat", rotulo: "SST — LTCAT" };
const MIGRATION = "prisma/migrations_preparadas/20261206e_sst_ltcat";

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function LtcatsPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver os LTCATs");
    const sp = await searchParams;
    const filtros = {
        busca: um(sp.busca),
        status: STATUS_PGR.find((s) => s === um(sp.status)) as StatusPgr | undefined,
        reavaliar: um(sp.reavaliar) === "1" ? "1" : undefined,
    };

    let lista: Awaited<ReturnType<typeof listarLtcats>>;
    let resumo: Awaited<ReturnType<typeof resumoLtcats>>;
    try {
        [lista, resumo] = await Promise.all([
            listarLtcats({ ...filtros, reavaliar: !!filtros.reavaliar, pagina: pagina(sp.pagina) }),
            resumoLtcats(),
        ]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="SST — LTCAT" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Laudos Técnicos das Condições Ambientais do Trabalho"
                descricao="LTCAT (art. 58, § 1º, do Decreto 3.048/1999): caracteriza, por função e por período, a exposição a agente nocivo do Anexo IV. É dele que saem o PPP e o enquadramento para aposentadoria especial."
                raiz={RAIZ}
                acoes={<Button asChild size="sm"><Link href="/admin/sst/ltcat/novo">Novo LTCAT</Link></Button>}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="Vigentes" valor={resumo.vigentes} tom="sucesso" />
                <Indicador rotulo="Em elaboração" valor={resumo.rascunhos} dica="rascunho ou em revisão" />
                <Indicador rotulo="A reavaliar" valor={resumo.reavaliar} dica="reavaliação em até 60 dias" tom={resumo.reavaliar ? "alerta" : "neutro"} />
                <Indicador rotulo="Sem PGR" valor={resumo.semPgr} dica="laudo sem inventário de origem" tom={resumo.semPgr ? "perigo" : "neutro"} />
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
                    <table className="w-full min-w-[980px] text-sm">
                        <thead className="border-b border-divider text-left text-[11px] uppercase tracking-wider text-fg-faint">
                            <tr>
                                <th className="px-4 py-3">Código</th>
                                <th className="px-4 py-3">Cliente / estabelecimento</th>
                                <th className="px-4 py-3">Inventário</th>
                                <th className="px-4 py-3">Levantamento</th>
                                <th className="px-4 py-3">Assina</th>
                                <th className="px-4 py-3">Situação</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {lista.itens.map((l) => (
                                <tr key={l.id} className="hover:bg-surface-2">
                                    <td className="px-4 py-3">
                                        <Link href={`/admin/sst/ltcat/${l.id}`} className="font-mono text-xs font-medium text-fg hover:underline">{l.codigo}</Link>
                                        {l.revisao > 0 && <span className="block text-[11px] text-fg-faint">rev {String(l.revisao).padStart(2, "0")}</span>}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {l.empresa.nome}
                                        <span className="block text-[11px] text-fg-faint">{l.estabelecimento}</span>
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {l.pgr ? (
                                            <>
                                                <Link href={`/admin/sst/${l.pgr.id}`} className="font-mono text-xs hover:underline">{l.pgr.codigo}</Link>
                                                <span className="block text-[11px] text-fg-faint">{l.pgr._count.ghes} função(ões)</span>
                                            </>
                                        ) : (
                                            <Selo tom="perigo">sem PGR</Selo>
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
                    title="Nenhum LTCAT"
                    description="Crie o laudo, ligue ao PGR do cliente e o enquadramento por função sai do inventário de riscos já codificado para o eSocial."
                />
            )}

            {lista.total > 0 && <Paginacao pagina={pagina(sp.pagina)} paginas={lista.paginas} total={lista.total} base="/admin/sst/ltcat" params={filtros} />}
        </div>
    );
}
