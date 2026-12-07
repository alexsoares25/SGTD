import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { pagina } from "@/modules/sst/consultas";
import { listarEpcs, opcoesDoEpc, resumoEpcs } from "@/modules/sst/epc/consultas";
import { ROTULO_ACOMPANHAMENTO, type Acompanhamento } from "@/modules/sst/epc/dominio";
import { Cabecalho, campoClasse, data, FalhaDeCarga, Indicador, Selo } from "@/modules/sst/componentes/Pecas";
import { Paginacao } from "@/modules/qualidade/componentes/Selos";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/epc", rotulo: "SST — EPC" };
const MIGRATION = "prisma/migrations_preparadas/20261206k_sst_epc_inspecoes";
const TOM: Record<Acompanhamento, "sucesso" | "alerta" | "perigo" | "neutro"> = { EM_DIA: "sucesso", VENCE_LOGO: "alerta", ATRASADO: "perigo", NAO_PLANEJADO: "neutro" };

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function EpcsPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver os EPC");
    const sp = await searchParams;
    const filtros = {
        busca: um(sp.busca),
        empresaId: um(sp.empresaId),
        situacao: (["atrasados", "correcao", "pendencias"] as const).find((s) => s === um(sp.situacao)),
        inativos: um(sp.inativos) === "1" ? "1" : undefined,
    };

    let lista: Awaited<ReturnType<typeof listarEpcs>>;
    let resumo: Awaited<ReturnType<typeof resumoEpcs>>;
    let opcoes: Awaited<ReturnType<typeof opcoesDoEpc>>;
    try {
        [lista, resumo, opcoes] = await Promise.all([listarEpcs({ ...filtros, inativos: !!filtros.inativos, pagina: pagina(sp.pagina) }), resumoEpcs(), opcoesDoEpc()]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="SST — EPC" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="EPC — Proteção coletiva"
                descricao="NR-01, itens 1.5.5.1 e 1.5.5.3: medidas de proteção coletiva têm prioridade, são registradas na implantação e nos ajustes, e acompanhadas de forma planejada."
                raiz={RAIZ}
                acoes={<Button asChild size="sm"><Link href="/admin/sst/epc/novo">Novo EPC</Link></Button>}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="EPC ativos" valor={resumo.ativos} tom="sucesso" />
                <Indicador rotulo="Verificação atrasada" valor={resumo.atrasados} tom={resumo.atrasados ? "perigo" : "neutro"} />
                <Indicador rotulo="Aguardam correção" valor={resumo.aguardaCorrecao} tom={resumo.aguardaCorrecao ? "alerta" : "neutro"} dica="última verificação não conforme" />
                <Indicador rotulo="Sem plano de verificação" valor={resumo.naoPlanejados} tom={resumo.naoPlanejados ? "alerta" : "neutro"} />
            </div>

            <form method="get" className="grid gap-3 rounded-2xl border border-divider bg-surface-1 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                <label className="text-xs text-fg-subtle lg:col-span-2">Buscar
                    <input name="busca" defaultValue={filtros.busca} className={`${campoClasse} mt-1`} placeholder="Descrição, localização ou cliente" />
                </label>
                <label className="text-xs text-fg-subtle">Cliente
                    <select name="empresaId" defaultValue={filtros.empresaId ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todos</option>
                        {opcoes.empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle">Situação
                    <select name="situacao" defaultValue={filtros.situacao ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todas</option>
                        <option value="atrasados">Verificação atrasada</option>
                        <option value="correcao">Aguardam correção</option>
                        <option value="pendencias">Com pendência</option>
                    </select>
                </label>
                <label className="flex items-center gap-2 text-xs text-fg-subtle lg:col-span-3">
                    <input type="checkbox" name="inativos" value="1" defaultChecked={!!filtros.inativos} /> Incluir inativos
                </label>
                <Button type="submit" size="sm" variant="outline">Filtrar</Button>
            </form>

            {lista.itens.length ? (
                <div className="overflow-x-auto rounded-2xl border border-divider bg-surface-1">
                    <table className="w-full min-w-[860px] text-sm">
                        <thead className="border-b border-divider text-left text-[11px] uppercase tracking-wider text-fg-faint">
                            <tr>
                                <th className="px-4 py-3">Medida</th>
                                <th className="px-4 py-3">Cliente</th>
                                <th className="px-4 py-3">Implantada</th>
                                <th className="px-4 py-3">Acompanhamento</th>
                                <th className="px-4 py-3">Pendências</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {lista.itens.map((e) => (
                                <tr key={e.id} className="hover:bg-surface-2">
                                    <td className="px-4 py-3">
                                        <Link href={`/admin/sst/epc/${e.id}`} className="font-medium text-fg hover:underline">{e.descricao}</Link>
                                        {!e.ativo && <Selo tom="neutro">inativa</Selo>}
                                        {(e.localizacao || e.ghe) && <span className="block text-[11px] text-fg-faint">{[e.localizacao, e.ghe && `${e.ghe.setor} — ${e.ghe.cargo}`].filter(Boolean).join(" · ")}</span>}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">{e.empresa.nome}</td>
                                    <td className="px-4 py-3 text-fg-subtle">{e.implantadoEm ? data(e.implantadoEm) : "—"}</td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        <Selo tom={TOM[e.situacao.acompanhamento]}>{ROTULO_ACOMPANHAMENTO[e.situacao.acompanhamento]}</Selo>
                                        {e.situacao.proxima && <span className="block text-[11px] text-fg-faint">próxima até {data(e.situacao.proxima)}</span>}
                                        {e.situacao.aguardaCorrecao && <span className="mt-1 block"><Selo tom="alerta">aguarda correção</Selo></span>}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">{e.situacao.pendencias.length || "—"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <EmptyState
                    icon="search"
                    title={filtros.busca || filtros.empresaId || filtros.situacao ? "Nada com esses filtros" : "Nenhum EPC cadastrado"}
                    description="Cadastre as medidas de proteção coletiva do cliente, defina de quanto em quanto tempo são verificadas e registre cada verificação e manutenção."
                />
            )}
            {lista.truncado && <p className="text-xs text-fg-faint">A lista mostra os primeiros 2.000 registros; use os filtros para chegar aos demais.</p>}

            {lista.total > 0 && <Paginacao pagina={pagina(sp.pagina)} paginas={lista.paginas} total={lista.total} base="/admin/sst/epc" params={filtros} />}
        </div>
    );
}
