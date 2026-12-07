import Link from "next/link";
import type { TipoTreinamentoSst } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { pagina } from "@/modules/sst/consultas";
import { empresasParaTreinamento, listarTreinamentos, pendenciasDe, resumoTreinamentos, situacaoDoRegistro } from "@/modules/sst/treinamentos/consultas";
import { ROTULO_SITUACAO, ROTULO_TIPO, TIPOS } from "@/modules/sst/treinamentos/dominio";
import { Cabecalho, campoClasse, data, FalhaDeCarga, Indicador, Selo } from "@/modules/sst/componentes/Pecas";
import { Paginacao } from "@/modules/qualidade/componentes/Selos";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/treinamentos", rotulo: "SST — Treinamentos" };
const MIGRATION = "prisma/migrations_preparadas/20261206j_sst_treinamentos";

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function TreinamentosPage({ searchParams }: { searchParams: Busca }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver os treinamentos");
    const sp = await searchParams;
    const filtros = {
        busca: um(sp.busca),
        empresaId: um(sp.empresaId),
        tipo: TIPOS.find((t) => t === um(sp.tipo)) as TipoTreinamentoSst | undefined,
        situacao: (["vencidos", "logo"] as const).find((s) => s === um(sp.situacao)),
        certificadoPendente: um(sp.certificadoPendente) === "1" ? "1" : undefined,
    };

    let lista: Awaited<ReturnType<typeof listarTreinamentos>>;
    let resumo: Awaited<ReturnType<typeof resumoTreinamentos>>;
    let empresas: Awaited<ReturnType<typeof empresasParaTreinamento>>;
    try {
        [lista, resumo, empresas] = await Promise.all([
            listarTreinamentos({ ...filtros, certificadoPendente: !!filtros.certificadoPendente, pagina: pagina(sp.pagina) }),
            resumoTreinamentos(),
            empresasParaTreinamento(),
        ]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="SST — Treinamentos" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    const hoje = new Date();

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Treinamentos realizados"
                descricao="NR-01, item 1.7: capacitação inicial, periódica e eventual de cada trabalhador, com certificado, vencimento e a conferência com o programa de treinamento do PGR."
                raiz={RAIZ}
                acoes={<Button asChild size="sm" variant="outline"><Link href="/admin/sst/treinamentos/conformidade">Conformidade com o PGR</Link></Button>}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="Registros" valor={resumo.total} tom="sucesso" />
                <Indicador rotulo="Vencidos" valor={resumo.vencidos} tom={resumo.vencidos ? "perigo" : "neutro"} dica="último registro de cada tema" />
                <Indicador rotulo="Vencem em 30 dias" valor={resumo.vencemLogo} tom={resumo.vencemLogo ? "alerta" : "neutro"} />
                <Indicador rotulo="Certificado incompleto" valor={resumo.certificadoPendente} tom={resumo.certificadoPendente ? "alerta" : "neutro"} dica="1.7.1.1 e 1.7.3" />
            </div>

            <form method="get" className="grid gap-3 rounded-2xl border border-divider bg-surface-1 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                <label className="text-xs text-fg-subtle lg:col-span-2">Buscar
                    <input name="busca" defaultValue={filtros.busca} className={`${campoClasse} mt-1`} placeholder="Título, norma, trabalhador ou cliente" />
                </label>
                <label className="text-xs text-fg-subtle">Cliente
                    <select name="empresaId" defaultValue={filtros.empresaId ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todos</option>
                        {empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle">Tipo
                    <select name="tipo" defaultValue={filtros.tipo ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todos</option>
                        {TIPOS.map((t) => <option key={t} value={t}>{ROTULO_TIPO[t]}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle">Vencimento
                    <select name="situacao" defaultValue={filtros.situacao ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Todos</option>
                        <option value="vencidos">Vencidos</option>
                        <option value="logo">Vencem em 30 dias</option>
                    </select>
                </label>
                <label className="flex items-center gap-2 text-xs text-fg-subtle">
                    <input type="checkbox" name="certificadoPendente" value="1" defaultChecked={!!filtros.certificadoPendente} /> Certificado incompleto
                </label>
                <Button type="submit" size="sm" variant="outline" className="lg:col-start-4">Filtrar</Button>
            </form>

            {lista.itens.length ? (
                <div className="overflow-x-auto rounded-2xl border border-divider bg-surface-1">
                    <table className="w-full min-w-[900px] text-sm">
                        <thead className="border-b border-divider text-left text-[11px] uppercase tracking-wider text-fg-faint">
                            <tr>
                                <th className="px-4 py-3">Trabalhador</th>
                                <th className="px-4 py-3">Treinamento</th>
                                <th className="px-4 py-3">Realizado</th>
                                <th className="px-4 py-3">Validade</th>
                                <th className="px-4 py-3">Certificado</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider-soft">
                            {lista.itens.map((r) => {
                                const { situacao, venceEm } = situacaoDoRegistro(r, hoje);
                                const pend = pendenciasDe(r).length;
                                return (
                                    <tr key={r.id} className="hover:bg-surface-2">
                                        <td className="px-4 py-3">
                                            <Link href={`/admin/sst/treinamentos/trabalhador/${r.trabalhador.id}`} className="font-medium text-fg hover:underline">{r.trabalhador.nome}</Link>
                                            <span className="block text-[11px] text-fg-faint">{r.trabalhador.empresa.nome}</span>
                                        </td>
                                        <td className="px-4 py-3 text-fg-subtle">
                                            {r.titulo} <Selo tom="neutro">{ROTULO_TIPO[r.tipo]}</Selo>
                                            {r.norma && <span className="block text-[11px] text-fg-faint">{r.norma}</span>}
                                        </td>
                                        <td className="px-4 py-3 text-fg-subtle">{data(r.dataRealizacao)}{r.cargaHoraria ? <span className="block text-[11px] text-fg-faint">{r.cargaHoraria} h</span> : null}</td>
                                        <td className="px-4 py-3 text-fg-subtle">
                                            <Selo tom={situacao === "VENCIDO" ? "perigo" : situacao === "VENCE_LOGO" ? "alerta" : situacao === "EM_DIA" ? "sucesso" : "neutro"}>{ROTULO_SITUACAO[situacao]}</Selo>
                                            {venceEm && <span className="block text-[11px] text-fg-faint">até {data(venceEm)}</span>}
                                        </td>
                                        <td className="px-4 py-3 text-fg-subtle">
                                            {pend ? <Selo tom="alerta">{pend} pendência{pend > 1 ? "s" : ""}</Selo> : <Selo tom="sucesso">completo</Selo>}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <EmptyState
                    icon="search"
                    title={filtros.busca || filtros.empresaId || filtros.tipo || filtros.situacao ? "Nada com esses filtros" : "Nenhum treinamento registrado"}
                    description="Registre os treinamentos na ficha de cada trabalhador. O sistema calcula o vencimento e confere com o programa de treinamento do PGR."
                />
            )}

            {lista.total > 0 && <Paginacao pagina={pagina(sp.pagina)} paginas={lista.paginas} total={lista.total} base="/admin/sst/treinamentos" params={filtros} />}
        </div>
    );
}
