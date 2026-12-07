import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarPcmso } from "@/modules/sst/pcmso/consultas";
import {
    atividadesCriticasDoInventario,
    periodicidadeEmTexto,
    proximoRelatorioAnual,
    riscoPedeExameEspecifico,
    situacaoVigencia,
} from "@/modules/sst/pcmso/dominio";
import { ROTULO_TIPO_RISCO } from "@/modules/sst/dominio";
import { Cabecalho, Cartao, data, FalhaDeCarga, Indicador, Selo, SeloStatusPgr } from "@/modules/sst/componentes/Pecas";
import { Exames } from "@/modules/sst/pcmso/componentes/Exames";
import { BotaoDerivarExames, BotaoExcluir, BotaoRelatorioAnual, BotaoRevisao } from "@/modules/sst/pcmso/componentes/Botoes";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/pcmso", rotulo: "SST — PCMSO" };
const MIGRATION = "prisma/migrations_preparadas/20261206_sst_trabalhadores_pcmso";

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
    return (
        <div className="min-w-0">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-fg-faint">{rotulo}</dt>
            <dd className="mt-0.5 text-sm text-fg">{children || "—"}</dd>
        </div>
    );
}

export default async function PcmsoPage({ params }: { params: Promise<{ id: string }> }) {
    const papel = await exigirPapel(PAPEIS_TECNICOS, "ver o PCMSO");
    const { id } = await params;

    let p: Awaited<ReturnType<typeof buscarPcmso>>;
    try {
        p = await buscarPcmso(decodeURIComponent(id));
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="PCMSO" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    if (!p) notFound();

    const vig = p.status === "VIGENTE" ? situacaoVigencia(p.vigenciaAte) : null;
    const grupos = p.pgr?.ghes ?? [];
    const riscos = grupos.flatMap((g) => g.riscos);
    // riscos que PEDEM exame próprio e ainda não têm nenhum ligado. Risco de
    // acidente comum (queda de mesmo nível) não entra: ele se trata por plano de
    // ação no PGR, não por exame — contá-lo criava uma pendência impossível de zerar.
    const semExame = riscos.filter((r) => riscoPedeExameEspecifico(r) && !p.exames.some((e) => e.risco?.id === r.id));
    // atividades críticas do item 7.5.3: saem do inventário, não de um modelo
    const criticas = atividadesCriticasDoInventario(riscos);
    const periodicidades = [...new Set(p.exames.map((e) => e.periodicidadeMeses).filter((m): m is number => !!m))].sort((a, b) => a - b);
    const porRegra = p.exames.filter((e) => e.periodicidadeMeses === null && e.periodicidadeTexto).length;
    const agora = new Date();
    const proximoRelatorio = proximoRelatorioAnual(p.relatorioAnualEm, p.dataElaboracao);
    const relatorioAtrasado = !!proximoRelatorio && proximoRelatorio < agora;
    const semBaseLegal = p.exames.filter((e) => !e.baseLegal).length;

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`${p.empresa.nome} — ${p.estabelecimento}`}
                descricao={`${p.codigo} · revisão ${String(p.revisao).padStart(2, "0")}`}
                raiz={RAIZ}
                acoes={
                    <>
                        {vig === "vencido" && <Selo tom="perigo">Vigência vencida</Selo>}
                        {vig === "vence_logo" && <Selo tom="alerta">Vence em breve</Selo>}
                        <SeloStatusPgr s={p.status} />
                        <Button asChild size="sm"><Link href={`/admin/sst/pcmso/${p.id}/documento`}>Documento PCMSO</Link></Button>
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/pcmso/${p.id}/relatorio-anual`}>Relatório anual</Link></Button>
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/pcmso/${p.id}/agenda`}>Agenda de exames</Link></Button>
                        <BotaoRevisao id={p.id} revisao={p.revisao} />
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/pcmso/${p.id}/editar`}>Editar</Link></Button>
                        {papel === "ADMIN" && <BotaoExcluir id={p.id} codigo={p.codigo} />}
                    </>
                }
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="Exames previstos" valor={p.exames.length} tom={p.exames.length ? "neutro" : "perigo"} />
                <Indicador rotulo="Grupos do PGR" valor={grupos.length} />
                <Indicador
                    rotulo="Riscos sem exame"
                    valor={semExame.length}
                    dica="só os que pedem exame próprio"
                    tom={semExame.length ? "alerta" : "sucesso"}
                />
                <Indicador
                    rotulo={p.relatorioAnualEm ? "Próximo relatório" : "Relatório anual"}
                    valor={proximoRelatorio ? data(proximoRelatorio) : "—"}
                    dica={p.relatorioAnualEm ? `último em ${data(p.relatorioAnualEm)} · NR-07, 7.6.2` : "NR-07, item 7.6.2"}
                    tom={relatorioAtrasado ? "perigo" : p.relatorioAnualEm ? "sucesso" : "alerta"}
                />
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
                <Cartao titulo="Dados do programa" className="xl:col-span-2">
                    <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        <div className="col-span-2">
                            <Dado rotulo="Cliente">
                                <Link href={`/admin/parceiros/${p.empresa.id}`} className="hover:text-accent hover:underline">{p.empresa.nome}</Link>
                                {p.empresa.cpfCnpj && <span className="text-fg-subtle"> · {p.empresa.cpfCnpj}</span>}
                            </Dado>
                        </div>
                        <Dado rotulo="Trabalhadores">{p.numeroTrabalhadores}</Dado>
                        <Dado rotulo="Responsável técnico">{p.responsavel?.nome}</Dado>
                        <Dado rotulo="Médico coordenador">{p.medicoCoordenador}</Dado>
                        <Dado rotulo="CRM">{p.crmCoordenador}</Dado>
                        <Dado rotulo="Elaboração">{p.dataElaboracao ? data(p.dataElaboracao) : ""}</Dado>
                        <Dado rotulo="Vigente até">{p.vigenciaAte ? data(p.vigenciaAte) : ""}</Dado>
                        <div className="col-span-2 md:col-span-4">
                            <Dado rotulo="PGR de origem">
                                {p.pgr ? (
                                    <>
                                        <Link href={`/admin/sst/${p.pgr.id}`} className="font-mono text-xs hover:text-accent hover:underline">{p.pgr.codigo}</Link>
                                        <span className="text-fg-subtle"> · {p.pgr.estabelecimento} · {riscos.length} risco(s) no inventário</span>
                                    </>
                                ) : (
                                    <span className="text-fg-subtle">Nenhum. A NR-07 manda o PCMSO partir do inventário de riscos — ligue um PGR na edição.</span>
                                )}
                            </Dado>
                        </div>
                        {(periodicidades.length > 0 || porRegra > 0) && (
                            <div className="col-span-2 md:col-span-4">
                                <Dado rotulo="Periodicidades em uso">
                                    {[
                                        ...periodicidades.map((m) => periodicidadeEmTexto(m)),
                                        ...(porRegra ? [`${porRegra} por regra escrita da norma`] : []),
                                    ].join(" · ")}
                                </Dado>
                            </div>
                        )}
                    </dl>
                    {p.diretrizes && <p className="mt-4 whitespace-pre-wrap border-t border-divider-soft pt-4 text-sm text-fg-subtle">{p.diretrizes}</p>}
                    {p.criteriosConduta ? (
                        <div className="mt-3 border-t border-divider-soft pt-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-faint">Critérios de conduta (7.5.4 &quot;c&quot;)</p>
                            <p className="mt-1 whitespace-pre-wrap text-sm text-fg-subtle">{p.criteriosConduta}</p>
                        </div>
                    ) : (
                        <p className="mt-3 border-t border-divider-soft pt-3 text-sm text-danger">
                            Faltam os critérios de interpretação e de conduta diante dos achados — conteúdo obrigatório do
                            documento pela NR-07, 7.5.4 &quot;c&quot;. Preencha na edição.
                        </p>
                    )}
                    {p.atividadesCriticas ? (
                        <div className="mt-3 border-t border-divider-soft pt-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-faint">Atividades críticas (7.5.3)</p>
                            <p className="mt-1 whitespace-pre-wrap text-sm text-fg-subtle">{p.atividadesCriticas}</p>
                        </div>
                    ) : (
                        criticas.length > 0 && (
                            <p className="mt-3 border-t border-divider-soft pt-3 text-sm text-warning">
                                O inventário revela {criticas.length} atividade(s) crítica(s) e falta o critério de avaliação da
                                aptidão — exigido pela NR-07, 7.5.3. Preencha na edição.
                            </p>
                        )
                    )}
                    {p.observacoes && <p className="mt-3 whitespace-pre-wrap text-sm text-fg-subtle">{p.observacoes}</p>}
                </Cartao>

                <Cartao titulo="Do inventário aos exames">
                    <p className="text-sm text-fg-subtle">
                        O PCMSO não se inventa: a NR-07 manda partir do inventário de riscos do PGR. O botão abaixo propõe os
                        exames que costumam acompanhar cada risco já cadastrado.
                    </p>
                    <p className="mt-2 text-xs text-fg-faint">
                        É sugestão, não o programa. Quem define exame, periodicidade e indicador biológico é o médico coordenador.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                        <BotaoDerivarExames id={p.id} temExames={p.exames.length > 0} />
                        <BotaoRelatorioAnual id={p.id} jaEm={p.relatorioAnualEm ? data(p.relatorioAnualEm) : null} />
                    </div>

                    {semBaseLegal > 0 && (
                        <p className="mt-3 text-xs text-warning">
                            {semBaseLegal} exame(s) sem base legal registrada. Numa fiscalização é ela que sustenta a
                            escolha — preencha no quadro abaixo.
                        </p>
                    )}

                    {semExame.length > 0 && (
                        <div className="mt-4 border-t border-divider-soft pt-3">
                            <p className="text-xs font-semibold text-fg">Riscos que pedem exame e ainda não têm ({semExame.length})</p>
                            <ul className="mt-2 space-y-1 text-xs text-fg-subtle">
                                {semExame.slice(0, 8).map((r) => (
                                    <li key={r.id}>{ROTULO_TIPO_RISCO[r.tipo]}: {r.perigo}</li>
                                ))}
                                {semExame.length > 8 && <li className="text-fg-faint">e mais {semExame.length - 8}…</li>}
                            </ul>
                        </div>
                    )}
                </Cartao>
            </div>

            <Cartao>
                <Exames pcmsoId={p.id} exames={p.exames} grupos={grupos} podeEditar />
            </Cartao>
        </div>
    );
}
