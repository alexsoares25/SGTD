import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { pagina } from "@/modules/sst/consultas";
import { opcoesDoEpc } from "@/modules/sst/epc/consultas";
import { listarInspecoes, resumoInspecoes } from "@/modules/sst/inspecoes/consultas";
import { ROTULO_CONCLUSAO } from "@/modules/sst/inspecoes/dominio";
import { Cabecalho, campoClasse, data, FalhaDeCarga, Indicador, Selo } from "@/modules/sst/componentes/Pecas";
import { Paginacao } from "@/modules/qualidade/componentes/Selos";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/inspecoes", rotulo: "SST — Inspeções" };
const MIGRATION = "prisma/migrations_preparadas/20261206k_sst_epc_inspecoes";

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function InspecoesPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver as inspeções");
    const sp = await searchParams;
    const filtros = { busca: um(sp.busca), empresaId: um(sp.empresaId), semAcao: um(sp.semAcao) === "1" ? "1" : undefined };

    let lista: Awaited<ReturnType<typeof listarInspecoes>>;
    let resumo: Awaited<ReturnType<typeof resumoInspecoes>>;
    let opcoes: Awaited<ReturnType<typeof opcoesDoEpc>>;
    try {
        [lista, resumo, opcoes] = await Promise.all([listarInspecoes({ ...filtros, semAcao: !!filtros.semAcao, pagina: pagina(sp.pagina) }), resumoInspecoes(), opcoesDoEpc()]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="SST — Inspeções" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Inspeções de locais e equipamentos"
                descricao="NR-01, item 1.5.5.3.2 “b”: o desempenho das medidas de prevenção é acompanhado por inspeção. Cada item não conforme pode virar ação do plano de ação do PGR."
                raiz={RAIZ}
                acoes={<Button asChild size="sm"><Link href="/admin/sst/inspecoes/novo">Nova inspeção</Link></Button>}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                <Indicador rotulo="Inspeções" valor={resumo.total} tom="sucesso" />
                <Indicador rotulo="Com não conformidade" valor={resumo.comNaoConformidade} tom={resumo.comNaoConformidade ? "alerta" : "neutro"} />
                <Indicador rotulo="Não conformidades sem ação" valor={resumo.semAcao} tom={resumo.semAcao ? "perigo" : "neutro"} dica="ainda fora do plano de ação" />
            </div>

            <form method="get" className="grid gap-3 rounded-2xl border border-divider bg-surface-1 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                <label className="text-xs text-fg-subtle lg:col-span-2">Buscar
                    <input name="busca" defaultValue={filtros.busca} className={`${campoClasse} mt-1`} placeholder="Título, local, responsável ou cliente" />
                </label>
                <label className="text-xs text-fg-subtle">Cliente
                    <select name="empresaId" defaultValue={filtros.empresaId ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todos</option>
                        {opcoes.empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                    </select>
                </label>
                <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs text-fg-subtle">
                        <input type="checkbox" name="semAcao" value="1" defaultChecked={!!filtros.semAcao} /> Não conformidade sem ação
                    </label>
                    <Button type="submit" size="sm" variant="outline" className="ml-auto">Filtrar</Button>
                </div>
            </form>

            {lista.itens.length ? (
                <div className="overflow-x-auto rounded-2xl border border-divider bg-surface-1">
                    <table className="w-full min-w-[820px] text-sm">
                        <thead className="border-b border-divider text-left text-[11px] uppercase tracking-wider text-fg-faint">
                            <tr>
                                <th className="px-4 py-3">Inspeção</th>
                                <th className="px-4 py-3">Cliente</th>
                                <th className="px-4 py-3">Data</th>
                                <th className="px-4 py-3">Itens</th>
                                <th className="px-4 py-3">Conclusão</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {lista.itens.map((i) => (
                                <tr key={i.id} className="hover:bg-surface-2">
                                    <td className="px-4 py-3">
                                        <Link href={`/admin/sst/inspecoes/${i.id}`} className="font-medium text-fg hover:underline">{i.titulo}</Link>
                                        {i.local && <span className="block text-[11px] text-fg-faint">{i.local}</span>}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">{i.empresa.nome}</td>
                                    <td className="px-4 py-3 text-fg-subtle">{data(i.dataInspecao)}</td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {i.resumo.total}
                                        {i.resumo.naoConformes > 0 && <span className="block text-[11px] text-fg-faint">{i.resumo.naoConformes} não conforme(s), {i.resumo.semAcao} sem ação</span>}
                                    </td>
                                    <td className="px-4 py-3">
                                        <Selo tom={i.conclusao === "COM_NAO_CONFORMIDADE" ? "alerta" : i.conclusao === "CONFORME" ? "sucesso" : "neutro"}>{ROTULO_CONCLUSAO[i.conclusao]}</Selo>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <EmptyState
                    icon="search"
                    title={filtros.busca || filtros.empresaId || filtros.semAcao ? "Nada com esses filtros" : "Nenhuma inspeção registrada"}
                    description="Registre a inspeção, liste os itens verificados e leve cada não conformidade ao plano de ação do PGR."
                />
            )}

            {lista.total > 0 && <Paginacao pagina={pagina(sp.pagina)} paginas={lista.paginas} total={lista.total} base="/admin/sst/inspecoes" params={filtros} />}
        </div>
    );
}
