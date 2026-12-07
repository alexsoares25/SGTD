import Link from "next/link";
import type { CategoriaEpiSst } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { pagina } from "@/modules/sst/consultas";
import { empresasParaEpi, listarEpis, resumoEpis } from "@/modules/sst/epi/consultas";
import { CATEGORIAS, ROTULO_CATEGORIA, ROTULO_SITUACAO_CA, situacaoDoCa } from "@/modules/sst/epi/dominio";
import { Cabecalho, campoClasse, data, FalhaDeCarga, Indicador, Selo } from "@/modules/sst/componentes/Pecas";
import { Paginacao } from "@/modules/qualidade/componentes/Selos";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/epi", rotulo: "SST — EPI" };
const MIGRATION = "prisma/migrations_preparadas/20261206i_sst_epi";

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function EpisPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver os EPI");
    const sp = await searchParams;
    const filtros = {
        busca: um(sp.busca),
        empresaId: um(sp.empresaId),
        categoria: CATEGORIAS.find((c) => c === um(sp.categoria)) as CategoriaEpiSst | undefined,
        caAtencao: um(sp.caAtencao) === "1" ? "1" : undefined,
        inativos: um(sp.inativos) === "1" ? "1" : undefined,
    };

    let lista: Awaited<ReturnType<typeof listarEpis>>;
    let resumo: Awaited<ReturnType<typeof resumoEpis>>;
    let empresas: Awaited<ReturnType<typeof empresasParaEpi>>;
    try {
        [lista, resumo, empresas] = await Promise.all([
            listarEpis({ ...filtros, caAtencao: !!filtros.caAtencao, inativos: !!filtros.inativos, pagina: pagina(sp.pagina) }),
            resumoEpis(),
            empresasParaEpi(),
        ]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="SST — EPI" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    const hoje = new Date();

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="EPI — Equipamento de Proteção Individual"
                descricao="NR-06: cadastro por cliente com o Certificado de Aprovação, ficha de fornecimento de cada trabalhador, troca e confirmação de recebimento."
                raiz={RAIZ}
                acoes={
                    <>
                        <Button asChild size="sm" variant="outline"><Link href="/admin/sst/epi/conformidade">Conformidade com o PGR</Link></Button>
                        <Button asChild size="sm"><Link href="/admin/sst/epi/novo">Novo EPI</Link></Button>
                    </>
                }
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <Indicador rotulo="EPI ativos" valor={resumo.ativos} tom="sucesso" />
                <Indicador rotulo="CA vencido" valor={resumo.caVencido} tom={resumo.caVencido ? "perigo" : "neutro"} dica="cadastros com CA vencido" />
                <Indicador rotulo="CA vence em 60 dias" valor={resumo.caVenceBreve} tom={resumo.caVenceBreve ? "alerta" : "neutro"} />
                <Indicador rotulo="Troca vencida" valor={resumo.trocasVencidas} tom={resumo.trocasVencidas ? "alerta" : "neutro"} dica="trabalhadores ativos" />
                <Indicador rotulo="Sem confirmação" valor={resumo.semConfirmacao} tom={resumo.semConfirmacao ? "alerta" : "neutro"} dica="recebimento não confirmado" />
            </div>

            <form method="get" className="grid gap-3 rounded-2xl border border-divider bg-surface-1 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                <label className="text-xs text-fg-subtle lg:col-span-2">Buscar
                    <input name="busca" defaultValue={filtros.busca} className={`${campoClasse} mt-1`} placeholder="Descrição, nº do CA, fabricante ou cliente" />
                </label>
                <label className="text-xs text-fg-subtle">Cliente
                    <select name="empresaId" defaultValue={filtros.empresaId ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todos</option>
                        {empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle">Categoria
                    <select name="categoria" defaultValue={filtros.categoria ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todas</option>
                        {CATEGORIAS.map((c) => <option key={c} value={c}>{ROTULO_CATEGORIA[c]}</option>)}
                    </select>
                </label>
                <div className="flex flex-wrap items-center gap-4 lg:col-span-4">
                    <label className="flex items-center gap-2 text-xs text-fg-subtle">
                        <input type="checkbox" name="caAtencao" value="1" defaultChecked={!!filtros.caAtencao} /> CA vencido ou perto de vencer
                    </label>
                    <label className="flex items-center gap-2 text-xs text-fg-subtle">
                        <input type="checkbox" name="inativos" value="1" defaultChecked={!!filtros.inativos} /> Incluir inativos
                    </label>
                    <Button type="submit" size="sm" variant="outline" className="ml-auto">Filtrar</Button>
                </div>
            </form>

            {lista.itens.length ? (
                <div className="overflow-x-auto rounded-2xl border border-divider bg-surface-1">
                    <table className="w-full min-w-[860px] text-sm">
                        <thead className="border-b border-divider text-left text-[11px] uppercase tracking-wider text-fg-faint">
                            <tr>
                                <th className="px-4 py-3">EPI</th>
                                <th className="px-4 py-3">Cliente</th>
                                <th className="px-4 py-3">Categoria</th>
                                <th className="px-4 py-3">CA</th>
                                <th className="px-4 py-3">Troca</th>
                                <th className="px-4 py-3">Fornecimentos</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {lista.itens.map((e) => {
                                const s = situacaoDoCa(e.caValidade, hoje);
                                return (
                                    <tr key={e.id} className="hover:bg-surface-2">
                                        <td className="px-4 py-3">
                                            <Link href={`/admin/sst/epi/${e.id}/editar`} className="font-medium text-fg hover:underline">{e.descricao}</Link>
                                            {!e.ativo && <Selo tom="neutro">inativo</Selo>}
                                            {(e.fabricante || e.modelo) && <span className="block text-[11px] text-fg-faint">{[e.fabricante, e.modelo].filter(Boolean).join(" · ")}</span>}
                                        </td>
                                        <td className="px-4 py-3 text-fg-subtle">{e.empresa.nome}</td>
                                        <td className="px-4 py-3 text-fg-subtle">{ROTULO_CATEGORIA[e.categoria]}</td>
                                        <td className="px-4 py-3 text-fg-subtle">
                                            <span className="font-mono text-xs">{e.certificadoAprovacao}</span>{" "}
                                            <Selo tom={s === "VENCIDO" ? "perigo" : s === "VENCE_EM_BREVE" ? "alerta" : s === "VALIDO" ? "sucesso" : "neutro"}>{ROTULO_SITUACAO_CA[s]}</Selo>
                                            {e.caValidade && <span className="block text-[11px] text-fg-faint">até {data(e.caValidade)}</span>}
                                        </td>
                                        <td className="px-4 py-3 text-fg-subtle">{e.periodicidadeTrocaDias ? `${e.periodicidadeTrocaDias} dias` : e.descartavel ? "descartável" : "—"}</td>
                                        <td className="px-4 py-3 text-fg-subtle">{e._count.entregas}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <EmptyState
                    icon="search"
                    title={filtros.busca || filtros.empresaId || filtros.categoria ? "Nada com esses filtros" : "Nenhum EPI cadastrado"}
                    description="Cadastre os EPI do cliente com o Certificado de Aprovação. Depois registre o fornecimento na ficha de cada trabalhador."
                />
            )}

            {lista.total > 0 && <Paginacao pagina={pagina(sp.pagina)} paginas={lista.paginas} total={lista.total} base="/admin/sst/epi" params={filtros} />}
        </div>
    );
}
