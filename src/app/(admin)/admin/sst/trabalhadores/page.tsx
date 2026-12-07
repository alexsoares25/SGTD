import Link from "next/link";
import type { SituacaoTrabalhadorSst } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { listarTrabalhadores, resumoTrabalhadores } from "@/modules/sst/trabalhadores/consultas";
import { pagina } from "@/modules/sst/consultas";
import { formatarCpf, ROTULO_SITUACAO, SITUACOES } from "@/modules/sst/trabalhadores/dominio";
import { Cabecalho, campoClasse, data, FalhaDeCarga, Indicador, Selo } from "@/modules/sst/componentes/Pecas";
import { Paginacao } from "@/modules/qualidade/componentes/Selos";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/trabalhadores", rotulo: "SST — Trabalhadores" };
const MIGRATION = "prisma/migrations_preparadas/20261206_sst_trabalhadores_pcmso";

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

const TOM: Record<SituacaoTrabalhadorSst, "sucesso" | "alerta" | "neutro"> = { ATIVO: "sucesso", AFASTADO: "alerta", DEMITIDO: "neutro" };

export default async function TrabalhadoresPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver os trabalhadores");
    const sp = await searchParams;
    const filtros = {
        busca: um(sp.busca),
        situacao: SITUACOES.find((s) => s === um(sp.situacao)) as SituacaoTrabalhadorSst | undefined,
        semGhe: um(sp.semGhe) === "1" ? "1" : undefined,
    };

    let lista: Awaited<ReturnType<typeof listarTrabalhadores>>;
    let resumo: Awaited<ReturnType<typeof resumoTrabalhadores>>;
    try {
        [lista, resumo] = await Promise.all([
            listarTrabalhadores({ ...filtros, semGhe: !!filtros.semGhe, pagina: pagina(sp.pagina) }),
            resumoTrabalhadores(),
        ]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="SST — Trabalhadores" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Trabalhadores"
                descricao="Quem está exposto. É deste cadastro que dependem o ASO, a ficha de EPI, o treinamento e os eventos do eSocial."
                raiz={RAIZ}
                acoes={<Button asChild size="sm"><Link href="/admin/sst/trabalhadores/novo">Novo trabalhador</Link></Button>}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="Ativos" valor={resumo.ativos} tom="sucesso" />
                <Indicador rotulo="Afastados" valor={resumo.afastados} tom={resumo.afastados ? "alerta" : "neutro"} />
                <Indicador rotulo="Demitidos" valor={resumo.demitidos} />
                <Indicador rotulo="Sem grupo" valor={resumo.semGhe} dica="não alcançados pelo PCMSO" tom={resumo.semGhe ? "alerta" : "neutro"} />
            </div>

            <form method="get" className="grid gap-3 rounded-2xl border border-divider bg-surface-1 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                <label className="text-xs text-fg-subtle lg:col-span-2">Buscar
                    <input name="busca" defaultValue={filtros.busca} className={`${campoClasse} mt-1`} placeholder="Nome, CPF, matrícula, cargo ou setor" />
                </label>
                <label className="text-xs text-fg-subtle">Situação
                    <select name="situacao" defaultValue={filtros.situacao ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todas</option>
                        {SITUACOES.map((s) => <option key={s} value={s}>{ROTULO_SITUACAO[s]}</option>)}
                    </select>
                </label>
                <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs text-fg-subtle">
                        <input type="checkbox" name="semGhe" value="1" defaultChecked={!!filtros.semGhe} /> Sem grupo
                    </label>
                    <Button type="submit" size="sm" variant="outline" className="ml-auto">Filtrar</Button>
                </div>
            </form>

            {lista.itens.length ? (
                <div className="overflow-x-auto rounded-2xl border border-divider bg-surface-1">
                    <table className="w-full min-w-[900px] text-sm">
                        <thead className="border-b border-divider text-left text-[11px] uppercase tracking-wider text-fg-faint">
                            <tr>
                                <th className="px-4 py-3">Nome</th>
                                <th className="px-4 py-3">CPF</th>
                                <th className="px-4 py-3">Cliente</th>
                                <th className="px-4 py-3">Cargo / setor</th>
                                <th className="px-4 py-3">Grupo (GHE)</th>
                                <th className="px-4 py-3">Admissão</th>
                                <th className="px-4 py-3">Situação</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {lista.itens.map((t) => (
                                <tr key={t.id} className="hover:bg-surface-2">
                                    <td className="px-4 py-3">
                                        <Link href={`/admin/sst/trabalhadores/${t.id}`} className="font-medium text-fg hover:underline">{t.nome}</Link>
                                        {t.matricula && <span className="block text-[11px] text-fg-faint">mat. {t.matricula}</span>}
                                    </td>
                                    <td className="px-4 py-3 tabular-nums text-fg-subtle">{formatarCpf(t.cpf)}</td>
                                    <td className="px-4 py-3 text-fg-subtle">{t.empresa.nome}</td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {t.cargo}
                                        {t.setor && <span className="block text-[11px] text-fg-faint">{t.setor}</span>}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">
                                        {t.ghe ? (
                                            <Link href={`/admin/sst/${t.ghe.pgr.id}`} className="hover:underline">
                                                {t.ghe.setor} — {t.ghe.cargo}
                                                <span className="block text-[11px] text-fg-faint">{t.ghe.pgr.codigo}</span>
                                            </Link>
                                        ) : (
                                            <Selo tom="alerta">Sem grupo</Selo>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-fg-subtle">{data(t.dataAdmissao)}</td>
                                    <td className="px-4 py-3"><Selo tom={TOM[t.situacao]}>{ROTULO_SITUACAO[t.situacao]}</Selo></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <EmptyState
                    icon="search"
                    title="Nenhum trabalhador"
                    description="Cadastre os trabalhadores do cliente e ligue cada um ao grupo homogêneo do PGR."
                />
            )}

            {lista.total > 0 && <Paginacao pagina={pagina(sp.pagina)} paginas={lista.paginas} total={lista.total} base="/admin/sst/trabalhadores" params={filtros} />}
        </div>
    );
}
