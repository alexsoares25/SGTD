import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { pagina } from "@/modules/sst/consultas";
import { listarCats, resumoDeCats } from "@/modules/sst/cat/consultas";
import { ROTULO_SITUACAO_CAT, ROTULO_TIPO_ACIDENTE, ROTULO_TIPO_CAT, type SituacaoDaCat } from "@/modules/sst/cat/dominio";
import { Cabecalho, campoClasse, data, FalhaDeCarga, Indicador, Selo } from "@/modules/sst/componentes/Pecas";
import { Paginacao } from "@/modules/qualidade/componentes/Selos";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/cat", rotulo: "SST — CAT" };
const MIGRATION = "prisma/migrations_preparadas/20261206l_sst_cat";
const TOM: Record<SituacaoDaCat, "neutro" | "alerta" | "info" | "sucesso" | "perigo"> = {
    SEM_EVENTO: "alerta",
    A_ASSINAR: "info",
    TRANSMITIDA: "info",
    ACEITA: "sucesso",
    REJEITADA: "perigo",
};

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function CatsPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver as CAT");
    const sp = await searchParams;
    const filtros = { busca: um(sp.busca), situacao: (["sem_evento", "a_assinar", "rejeitada"] as const).find((s) => s === um(sp.situacao)) };

    let lista: Awaited<ReturnType<typeof listarCats>>;
    let resumo: Awaited<ReturnType<typeof resumoDeCats>>;
    try {
        [lista, resumo] = await Promise.all([listarCats({ ...filtros, pagina: pagina(sp.pagina) }), resumoDeCats()]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="SST — CAT" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="CAT — Comunicação de Acidente de Trabalho"
                descricao="Evento S-2210 do eSocial. Prazo: até o primeiro dia útil seguinte ao acidente e, em caso de morte, de imediato. O número da CAT é o recibo do evento aceito."
                raiz={RAIZ}
                acoes={<Button asChild size="sm"><Link href="/admin/sst/cat/novo">Nova CAT</Link></Button>}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="CATs registradas" valor={resumo.total} tom="neutro" />
                <Indicador rotulo="Sem evento gerado" valor={resumo.semEvento} tom={resumo.semEvento ? "alerta" : "neutro"} dica="o prazo corre desde o acidente" />
                <Indicador rotulo="Eventos a assinar" valor={resumo.aAssinar} tom={resumo.aAssinar ? "alerta" : "neutro"} />
                <Indicador rotulo="Rejeitadas" valor={resumo.rejeitadas} tom={resumo.rejeitadas ? "perigo" : "neutro"} />
            </div>

            <form method="get" className="grid gap-3 rounded-2xl border border-divider bg-surface-1 p-4 sm:grid-cols-3 lg:items-end">
                <label className="text-xs text-fg-subtle">Trabalhador
                    <input name="busca" defaultValue={filtros.busca} className={`${campoClasse} mt-1`} placeholder="Nome" />
                </label>
                <label className="text-xs text-fg-subtle">Situação
                    <select name="situacao" defaultValue={filtros.situacao ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todas</option>
                        <option value="sem_evento">Sem evento gerado</option>
                        <option value="a_assinar">Evento a assinar</option>
                        <option value="rejeitada">Rejeitada</option>
                    </select>
                </label>
                <Button type="submit" size="sm" variant="outline">Filtrar</Button>
            </form>

            {lista.itens.length ? (
                <div className="overflow-x-auto rounded-2xl border border-divider bg-surface-1">
                    <table className="w-full min-w-[860px] text-sm">
                        <thead className="border-b border-divider text-left text-[11px] uppercase tracking-wider text-fg-faint">
                            <tr>
                                <th className="px-4 py-3">Acidente</th>
                                <th className="px-4 py-3">Trabalhador</th>
                                <th className="px-4 py-3">Tipo</th>
                                <th className="px-4 py-3">Situação no eSocial</th>
                                <th className="px-4 py-3">Nº da CAT (recibo)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {lista.itens.map((c) => (
                                <tr key={c.id} className="hover:bg-surface-2">
                                    <td className="px-4 py-3">
                                        <Link href={`/admin/sst/cat/${c.id}`} className="font-medium text-fg hover:underline">{data(c.dataAcidente)}</Link>
                                        <span className="block text-[11px] text-fg-faint">{ROTULO_TIPO_ACIDENTE[c.tipoAcidente]}</span>
                                        {c.obito && <Selo tom="perigo">óbito</Selo>}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {c.trabalhador.nome}
                                        <span className="block text-[11px] text-fg-faint">{c.trabalhador.empresa.nome}</span>
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">{ROTULO_TIPO_CAT[c.tipoCat]}</td>
                                    <td className="px-4 py-3"><Selo tom={TOM[c.situacao]}>{ROTULO_SITUACAO_CAT[c.situacao]}</Selo></td>
                                    <td className="px-4 py-3 font-mono text-xs text-fg-subtle">{c.recibo ?? "—"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <EmptyState
                    icon="search"
                    title={filtros.busca || filtros.situacao ? "Nada com esses filtros" : "Nenhuma CAT registrada"}
                    description="Registre a CAT de cada acidente ou doença relacionada ao trabalho, mesmo sem afastamento (MOS, item 7.2), e gere o evento S-2210."
                />
            )}

            {lista.total > 0 && <Paginacao pagina={pagina(sp.pagina)} paginas={lista.paginas} total={lista.total} base="/admin/sst/cat" params={filtros} />}
        </div>
    );
}
