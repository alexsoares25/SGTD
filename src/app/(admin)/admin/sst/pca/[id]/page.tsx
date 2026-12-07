import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarPca, painelDoPca } from "@/modules/sst/pca/consultas";
import { dosePorCento, ROTULO_EXPOSICAO_RUIDO, ROTULO_PERIODICIDADE, type SituacaoDaPeriodicidade } from "@/modules/sst/pca/dominio";
import { BotaoExcluirPca, BotaoRevisaoPca } from "@/modules/sst/pca/componentes/Botoes";
import { Cabecalho, Cartao, data, FalhaDeCarga, Indicador, Selo, SeloStatusPgr } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/pca", rotulo: "SST — PCA" };
const MIGRATION = "prisma/migrations_preparadas/20261206h_sst_pca";

const TOM_PERIODICIDADE: Record<SituacaoDaPeriodicidade, "perigo" | "alerta" | "sucesso"> = {
    SEM_EXAME: "perigo",
    VENCIDA: "perigo",
    VENCE_LOGO: "alerta",
    EM_DIA: "sucesso",
};

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
    return (
        <div className="min-w-0">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-fg-faint">{rotulo}</dt>
            <dd className="mt-0.5 text-sm text-fg">{children || "—"}</dd>
        </div>
    );
}

export default async function PcaPage({ params }: { params: Promise<{ id: string }> }) {
    const papel = await exigirPapel(PAPEIS_TECNICOS, "ver o PCA");
    const { id } = await params;

    let p: Awaited<ReturnType<typeof buscarPca>>;
    let painel: Awaited<ReturnType<typeof painelDoPca>>;
    try {
        const pid = decodeURIComponent(id);
        [p, painel] = await Promise.all([buscarPca(pid), painelDoPca(pid)]);
    } catch (erro) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="PCA" raiz={RAIZ} />
                <FalhaDeCarga erro={erro} migration={MIGRATION} />
            </div>
        );
    }
    if (!p || !painel) notFound();

    const { grupos, trabalhadores, semGrupo, semPgr } = painel;
    const emDia = trabalhadores.filter((t) => t.periodicidade === "EM_DIA" || t.periodicidade === "VENCE_LOGO").length;
    const atrasados = trabalhadores.filter((t) => t.periodicidade === "SEM_EXAME" || t.periodicidade === "VENCIDA").length;
    const sugestivos = trabalhadores.filter((t) => t.resultado === "SUGESTIVO_PAINPSE").length;
    const semNivel = grupos.filter((g) => g.enquadramento.tipo === "RUIDO_SEM_NIVEL");

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`${p.empresa.nome} — ${p.estabelecimento}`}
                descricao={`${p.codigo} · revisão ${String(p.revisao).padStart(2, "0")}`}
                raiz={RAIZ}
                acoes={
                    <>
                        <SeloStatusPgr s={p.status} />
                        <Button asChild size="sm"><Link href={`/admin/sst/pca/${p.id}/documento`}>Documento PCA</Link></Button>
                        <BotaoRevisaoPca id={p.id} revisao={p.revisao} />
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/pca/${p.id}/editar`}>Editar</Link></Button>
                        {papel === "ADMIN" && <BotaoExcluirPca id={p.id} codigo={p.codigo} />}
                    </>
                }
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="Expostos no programa" valor={trabalhadores.length} dica="ativos em grupos acima do nível de ação" />
                <Indicador rotulo="Audiometria em dia" valor={emDia} tom={trabalhadores.length && emDia === trabalhadores.length ? "sucesso" : "neutro"} />
                <Indicador rotulo="Sem exame ou vencida" valor={atrasados} tom={atrasados ? "perigo" : "sucesso"} dica="periodicidade anual (item 4.1)" />
                <Indicador rotulo="Sugestivos de PAINPSE" valor={sugestivos} tom={sugestivos ? "alerta" : "neutro"} dica="no último exame" />
            </div>

            {semPgr && (
                <Cartao titulo="Sem PGR ligado">
                    <p className="text-sm text-warning">Este PCA não está ligado a um PGR, então o sistema não sabe quem está exposto. Ligue o PGR do cliente em Editar.</p>
                </Cartao>
            )}

            {semNivel.length > 0 && (
                <Cartao titulo="Falta o nível de ruído no inventário">
                    <p className="text-sm text-warning">
                        {semNivel.map((g) => `${g.setor} / ${g.cargo}`).join("; ")}: o inventário tem risco de ruído sem o nível de exposição. Sem ele, o grupo não entra no programa — informe o nível no PGR.
                    </p>
                </Cartao>
            )}

            {!semPgr && (
                <Cartao titulo="Grupos do inventário">
                    {grupos.length ? (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[640px] text-sm">
                                <thead className="text-left text-[11px] uppercase tracking-wider text-fg-faint">
                                    <tr>
                                        <th className="px-2 py-2">Grupo</th>
                                        <th className="px-2 py-2">Nível (dB(A))</th>
                                        <th className="px-2 py-2">Dose</th>
                                        <th className="px-2 py-2">Enquadramento</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-divider-soft">
                                    {grupos.map((g) => (
                                        <tr key={g.id}>
                                            <td className="px-2 py-2 text-fg-subtle">{g.setor} — {g.cargo}</td>
                                            {g.enquadramento.tipo === "ENTRA" || g.enquadramento.tipo === "ABAIXO" ? (
                                                <>
                                                    <td className="px-2 py-2 text-fg-subtle">{g.enquadramento.nivel.toLocaleString("pt-BR")}</td>
                                                    <td className="px-2 py-2 text-fg-subtle">{dosePorCento(g.enquadramento.dose)}</td>
                                                    <td className="px-2 py-2">
                                                        {g.enquadramento.tipo === "ENTRA" ? (
                                                            <Selo tom={g.enquadramento.situacao === "ACIMA_DO_LIMITE" ? "perigo" : "alerta"}>{ROTULO_EXPOSICAO_RUIDO[g.enquadramento.situacao]}</Selo>
                                                        ) : (
                                                            <Selo tom="neutro">{ROTULO_EXPOSICAO_RUIDO.ABAIXO_DO_NIVEL_DE_ACAO}</Selo>
                                                        )}
                                                    </td>
                                                </>
                                            ) : (
                                                <>
                                                    <td className="px-2 py-2 text-fg-faint">—</td>
                                                    <td className="px-2 py-2 text-fg-faint">—</td>
                                                    <td className="px-2 py-2">
                                                        {g.enquadramento.tipo === "RUIDO_SEM_NIVEL" ? <Selo tom="alerta">ruído sem nível no inventário</Selo> : <Selo tom="neutro">sem ruído no inventário</Selo>}
                                                    </td>
                                                </>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="text-sm text-fg-subtle">O PGR ligado ainda não tem grupos homogêneos.</p>
                    )}
                    <p className="mt-2 text-[11px] text-fg-faint">Nível de ação: metade da dose (NR-09, 9.6.1 “c”); a dose vem do quadro do Anexo 1 da NR-15 (85 dB(A) = 8 h). “Acima” é estritamente maior.</p>
                </Cartao>
            )}

            {!semPgr && (
                <Cartao titulo="Trabalhadores expostos">
                    {trabalhadores.length ? (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[880px] text-sm">
                                <thead className="text-left text-[11px] uppercase tracking-wider text-fg-faint">
                                    <tr>
                                        <th className="px-2 py-2">Trabalhador</th>
                                        <th className="px-2 py-2">Grupo</th>
                                        <th className="px-2 py-2">Último exame</th>
                                        <th className="px-2 py-2">Próximo</th>
                                        <th className="px-2 py-2">Periodicidade</th>
                                        <th className="px-2 py-2">Leitura</th>
                                        <th className="px-2 py-2"><span className="sr-only">Ações</span></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-divider-soft">
                                    {trabalhadores.map((t) => (
                                        <tr key={t.id}>
                                            <td className="px-2 py-2">
                                                <Link href={`/admin/sst/pca/trabalhador/${t.id}?pca=${p.id}`} className="font-medium text-fg hover:underline">{t.nome}</Link>
                                                <span className="block text-[11px] text-fg-faint">{t.audiogramas} audiograma(s)</span>
                                            </td>
                                            <td className="px-2 py-2 text-fg-subtle">{t.grupo}</td>
                                            <td className="px-2 py-2 text-fg-subtle">{t.ultimoExame ? data(t.ultimoExame) : "—"}</td>
                                            <td className="px-2 py-2 text-fg-subtle">{t.proximo ? data(t.proximo) : "—"}</td>
                                            <td className="px-2 py-2"><Selo tom={TOM_PERIODICIDADE[t.periodicidade]}>{ROTULO_PERIODICIDADE[t.periodicidade]}</Selo></td>
                                            <td className="px-2 py-2">
                                                {t.resultado === null ? (
                                                    <span className="text-fg-faint">—</span>
                                                ) : t.evolucao ? (
                                                    <Selo tom="perigo">{t.evolucao === "AGRAVAMENTO" ? "Agravamento" : "Desencadeamento"}</Selo>
                                                ) : t.resultado === "SUGESTIVO_PAINPSE" ? (
                                                    <Selo tom="alerta">Sugestivo de PAINPSE</Selo>
                                                ) : t.resultado === "ALTERADO_NAO_SUGESTIVO" ? (
                                                    <Selo tom="alerta">Alterado</Selo>
                                                ) : (
                                                    <Selo tom="sucesso">Normal</Selo>
                                                )}
                                            </td>
                                            <td className="px-2 py-2 text-right">
                                                <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/pca/trabalhador/${t.id}/novo?pca=${p.id}`}>Lançar exame</Link></Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="text-sm text-fg-subtle">Nenhum trabalhador ativo nos grupos acima do nível de ação. Cadastre os trabalhadores e vincule cada um ao seu grupo do PGR.</p>
                    )}
                    {semGrupo > 0 && (
                        <p className="mt-3 text-xs text-warning">
                            {semGrupo} trabalhador(es) ativo(s) deste cliente estão sem grupo do PGR e por isso não aparecem aqui. Vincule-os ao grupo para que o programa os alcance.
                        </p>
                    )}
                </Cartao>
            )}

            <Cartao titulo="Dados do programa">
                <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Dado rotulo="PGR">{p.pgr ? <Link href={`/admin/sst/${p.pgr.id}`} className="font-mono hover:underline">{p.pgr.codigo}</Link> : null}</Dado>
                    <Dado rotulo="Coordenação">{p.coordenadorNome ? `${p.coordenadorNome}${p.coordenadorRegistro ? ` — ${p.coordenadorRegistro}` : ""}` : null}</Dado>
                    <Dado rotulo="Elaboração">{p.dataElaboracao ? data(p.dataElaboracao) : null}</Dado>
                    <Dado rotulo="Revisar até">{p.reavaliarAte ? data(p.reavaliarAte) : null}</Dado>
                </dl>
            </Cartao>
        </div>
    );
}
