import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/PrintButton";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { tituloDoDocumento } from "@/modules/documentos/sgdt/tituloDoDocumento";
import { ROTULO_TIPO_RISCO } from "@/modules/sst/dominio";
import { dadosDoRelatorioAnual } from "@/modules/sst/pcmso/consultas";
import { inicioDoPeriodo, numerosDoRelatorio } from "@/modules/sst/exames/consultas";
import { compararPeriodos, ROTULO_APTIDAO } from "@/modules/sst/exames/dominio";
import { CONTEUDO_RELATORIO_ANUAL, periodicidadeEmTexto, proximoRelatorioAnual, ROTULO_TIPO_EXAME, SIGLA_TIPO_EXAME } from "@/modules/sst/pcmso/dominio";
import { ROTULO_SITUACAO } from "@/modules/sst/trabalhadores/dominio";
import { data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }>; searchParams?: Promise<{ completo?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { id } = await params;
    const d = await dadosDoRelatorioAnual(decodeURIComponent(id)).catch(() => null);
    if (!d) return { title: "Relatório anual do PCMSO" };
    return { title: tituloDoDocumento(`${d.pcmso.codigo} — relatório anual`, "PCMSO", { tag: d.pcmso.empresa.nome }) };
}

const th = "border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold";
const td = "border border-neutral-400 px-2 py-1 align-top";

/**
 * Relatório analítico anual do PCMSO — NR-07, item 7.6.2 (não 7.6.1, que é o
 * prontuário médico individual). O documento é estruturado nas alíneas "a" a
 * "f" do 7.6.2, e o item 7.6.6 permite, para grau de risco 1-2 com até 25
 * empregados e grau 3-4 com até 10, trazer apenas "a" e "b".
 */
export default async function RelatorioAnualPage({ params, searchParams }: Params) {
    await exigirPapel(PAPEIS_TECNICOS, "emitir o relatório anual do PCMSO");
    const { id } = await params;
    // o 7.6.6 é uma faculdade ("podem elaborar"), não uma obrigação: quem
    // quiser emitir completo mesmo tendo direito ao simplificado, emite
    const forcarCompleto = (await searchParams)?.completo === "1";
    const d = await dadosDoRelatorioAnual(decodeURIComponent(id));
    if (!d) notFound();

    const { pcmso: p, quadro, porGhe, naoAlcancados, empregadosParaRegra } = d;
    const temDireitoAoSimplificado = d.simplificado;
    const simplificado = temDireitoAoSimplificado && !forcarCompleto;
    const grupos = p.pgr?.ghes ?? [];
    const hoje = new Date();
    const vencimento = proximoRelatorioAnual(p.relatorioAnualEm, p.dataElaboracao);
    const exigidas = CONTEUDO_RELATORIO_ANUAL.filter((c) => !simplificado || c.simplificado);

    // período do relatório: do último relatório até hoje; no primeiro, desde
    // o começo do programa ou do primeiro exame lançado nele (7.6.2)
    const inicio = await inicioDoPeriodo(p.id, p.relatorioAnualEm, p.dataElaboracao, hoje);
    const n = await numerosDoRelatorio(p.id, inicio, hoje);
    const atual = n.atual;
    const comparacao = compararPeriodos(atual, n.anterior);
    const semRegistro = atual.clinicos.total === 0 && atual.complementares.total === 0;

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                <Link href={`/admin/sst/pcmso/${p.id}`} className="text-sm text-fg-subtle hover:text-fg hover:underline">← Voltar ao PCMSO</Link>
                {temDireitoAoSimplificado && (
                    <Link
                        href={`/admin/sst/pcmso/${p.id}/relatorio-anual${forcarCompleto ? "" : "?completo=1"}`}
                        className="text-sm text-fg-subtle underline hover:text-fg"
                    >
                        {forcarCompleto ? "Emitir na forma simplificada (7.6.6)" : "Emitir completo mesmo assim"}
                    </Link>
                )}
                <PrintButton label="Imprimir / salvar PDF" />
            </div>

            <div className="mx-auto max-w-[1100px] rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-fg print:hidden">
                <p className="font-semibold">De onde vêm os números deste relatório.</p>
                <p className="mt-1 text-fg-subtle">
                    As alíneas &quot;a&quot; a &quot;e&quot; do item 7.6.2 são contadas a partir dos exames lançados na ficha
                    de cada trabalhador, sob este programa e dentro do período. Exame feito e não lançado não aparece aqui.
                    A alínea &quot;f&quot; compara com o período anterior de mesma duração; a discussão das variações e o
                    campo de encaminhamento continuam sendo do médico responsável.
                </p>
            </div>

            <article className="mx-auto max-w-[1100px] space-y-6 rounded-lg bg-white p-8 text-[12px] leading-relaxed text-black shadow-lg print:max-w-none print:rounded-none print:p-0 print:shadow-none">
                <header className="border-b-2 border-black pb-3 text-center">
                    <p className="text-[11px] uppercase tracking-widest">Relatório analítico do PCMSO</p>
                    <h1 className="text-xl font-bold">NR-07, item 7.6.2</h1>
                    <p className="mt-1 font-mono text-[11px]">
                        {p.codigo} · Revisão {String(p.revisao).padStart(2, "0")} · Emitido em {data(hoje)}
                        {p.relatorioAnualEm ? ` · Relatório anterior: ${data(p.relatorioAnualEm)}` : " · Primeiro relatório do programa"}
                    </p>
                </header>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">1. Identificação e período</h2>
                    <table className="w-full border-collapse">
                        <tbody>
                            <tr><th className={th}>Empresa</th><td className={td} colSpan={3}>{p.empresa.nome}</td></tr>
                            <tr>
                                <th className={th}>CNPJ / CPF</th><td className={td}>{p.empresa.cpfCnpj ?? "—"}</td>
                                <th className={th}>Estabelecimento</th><td className={td}>{p.estabelecimento}</td>
                            </tr>
                            <tr>
                                <th className={th}>Médico responsável pelo PCMSO</th><td className={td}>{p.medicoCoordenador ?? "—"}</td>
                                <th className={th}>CRM</th><td className={td}>{p.crmCoordenador ?? "—"}</td>
                            </tr>
                            <tr>
                                <th className={th}>Período coberto</th>
                                <td className={td}>
                                    {data(inicio)} a {data(hoje)}
                                    {!p.relatorioAnualEm && <span className="block text-[10px]">primeiro relatório: conta do início do programa ou do exame mais antigo lançado nele</span>}
                                </td>
                                <th className={th}>Próximo relatório até</th>
                                <td className={td}>{vencimento ? data(vencimento) : "—"}</td>
                            </tr>
                            <tr>
                                <th className={th}>PGR de origem</th><td className={td}>{p.pgr ? `${p.pgr.codigo} — ${p.pgr.estabelecimento}` : "—"}</td>
                                <th className={th}>Grau de risco (NR-04)</th><td className={td}>{p.pgr?.grauRisco ?? "—"}</td>
                            </tr>
                            <tr>
                                <th className={th}>Regime do relatório</th>
                                <td className={td} colSpan={3}>
                                    {simplificado ? (
                                        <>
                                            <strong>Simplificado</strong> — grau de risco {p.pgr?.grauRisco} com {empregadosParaRegra} empregado(s):
                                            o item 7.6.6 autoriza trazer apenas as alíneas &quot;a&quot; e &quot;b&quot; do 7.6.2.
                                        </>
                                    ) : temDireitoAoSimplificado && forcarCompleto ? (
                                        <>
                                            <strong>Completo por opção</strong> — o item 7.6.6 autorizaria o simplificado (grau de risco{" "}
                                            {p.pgr?.grauRisco} com {empregadosParaRegra} empregado(s)), mas o 7.6.6 é faculdade: este
                                            relatório traz as alíneas &quot;a&quot; a &quot;f&quot;.
                                        </>
                                    ) : (
                                        <>
                                            <strong>Completo</strong> — alíneas &quot;a&quot; a &quot;f&quot; do item 7.6.2.
                                            {p.pgr?.grauRisco
                                                ? ` O regime simplificado do 7.6.6 não se aplica (grau ${p.pgr.grauRisco} com ${empregadosParaRegra ?? "—"} empregado(s)).`
                                                : " Sem grau de risco informado no PGR, o relatório sai completo."}
                                        </>
                                    )}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">2. Conteúdo do item 7.6.2</h2>
                    <p className="mb-3">
                        Período apurado: {data(inicio)} a {data(hoje)}. Os números abaixo saem dos exames registrados no
                        sistema sob este programa.
                    </p>

                    {semRegistro && (
                        <p className="mb-3 border border-neutral-400 px-2 py-2 font-semibold">
                            Nenhum exame foi registrado no sistema neste período. As alíneas abaixo saem zeradas — se houve
                            exame feito, ele precisa ser lançado na ficha do trabalhador para constar deste relatório.
                        </p>
                    )}

                    {exigidas.map((c) => (
                        <div key={c.alinea} className="mb-4 break-inside-avoid">
                            <p className="mb-1 font-semibold">{c.alinea}) {c.texto}</p>

                            {c.alinea === "a" && (
                                <table className="w-full border-collapse text-[11px]">
                                    <thead><tr><th className={th}>Natureza do exame clínico</th><th className={th}>Realizados</th></tr></thead>
                                    <tbody>
                                        {atual.clinicos.porNatureza.map((x) => (
                                            <tr key={x.natureza}><td className={td}>{ROTULO_TIPO_EXAME[x.natureza]}</td><td className={td}>{x.quantidade}</td></tr>
                                        ))}
                                        <tr><td className={`${td} font-semibold`}>Total</td><td className={`${td} font-semibold`}>{atual.clinicos.total}</td></tr>
                                    </tbody>
                                </table>
                            )}

                            {c.alinea === "b" && (
                                <table className="w-full border-collapse text-[11px]">
                                    <thead><tr><th className={th}>Exame complementar</th><th className={th}>Realizados</th></tr></thead>
                                    <tbody>
                                        {atual.complementares.porTipo.map((x) => (
                                            <tr key={x.exame}><td className={td}>{x.exame}</td><td className={td}>{x.quantidade}</td></tr>
                                        ))}
                                        {!atual.complementares.porTipo.length && <tr><td className={td} colSpan={2}>Nenhum exame complementar no período.</td></tr>}
                                        <tr><td className={`${td} font-semibold`}>Total</td><td className={`${td} font-semibold`}>{atual.complementares.total}</td></tr>
                                    </tbody>
                                </table>
                            )}

                            {c.alinea === "c" && (
                                <>
                                    {/* duas quebras independentes do mesmo total: numa só tabela, lado a lado,
                                        o leitor entenderia que a linha de cima corresponde à de baixo */}
                                    <div className="grid gap-3 md:grid-cols-2">
                                        <table className="w-full border-collapse text-[11px]">
                                            <thead><tr><th className={th}>Exame com resultado alterado</th><th className={th}>Casos</th></tr></thead>
                                            <tbody>
                                                {atual.anormais.porTipo.map((x) => (
                                                    <tr key={x.exame}><td className={td}>{x.exame}</td><td className={td}>{x.quantidade}</td></tr>
                                                ))}
                                                {!atual.anormais.total && <tr><td className={td} colSpan={2}>Nenhum resultado alterado no período.</td></tr>}
                                            </tbody>
                                        </table>
                                        <table className="w-full border-collapse text-[11px]">
                                            <thead><tr><th className={th}>Unidade, setor ou função</th><th className={th}>Casos</th></tr></thead>
                                            <tbody>
                                                {atual.anormais.porLotacao.map((x) => (
                                                    <tr key={x.lotacao}><td className={td}>{x.lotacao}</td><td className={td}>{x.quantidade}</td></tr>
                                                ))}
                                                {!atual.anormais.total && <tr><td className={td} colSpan={2}>—</td></tr>}
                                            </tbody>
                                        </table>
                                    </div>
                                    <p className="mt-1 text-[11px]">
                                        Total de resultados alterados: {atual.anormais.total} de {atual.complementares.total} exames
                                        complementares{atual.complementares.total ? ` (${Math.round((atual.anormais.total / atual.complementares.total) * 100)}%)` : ""}.
                                    </p>
                                </>
                            )}

                            {c.alinea === "d" && (
                                <div className="grid gap-3 md:grid-cols-2">
                                    <table className="w-full border-collapse text-[11px]">
                                        <thead><tr><th className={th}>Doença relacionada ao trabalho</th><th className={th}>Casos</th></tr></thead>
                                        <tbody>
                                            {atual.agravos.porAgravo.map((x) => (
                                                <tr key={x.agravo}><td className={td}>{x.agravo}</td><td className={td}>{x.quantidade}</td></tr>
                                            ))}
                                            {!atual.agravos.total && <tr><td className={td} colSpan={2}>Nenhuma doença relacionada ao trabalho identificada no período.</td></tr>}
                                        </tbody>
                                    </table>
                                    <table className="w-full border-collapse text-[11px]">
                                        <thead><tr><th className={th}>Unidade, setor ou função</th><th className={th}>Casos</th></tr></thead>
                                        <tbody>
                                            {atual.agravos.porLotacao.map((x) => (
                                                <tr key={x.lotacao}><td className={td}>{x.lotacao}</td><td className={td}>{x.quantidade}</td></tr>
                                            ))}
                                            {!atual.agravos.total && <tr><td className={td} colSpan={2}>—</td></tr>}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {c.alinea === "e" && (
                                <table className="w-full border-collapse text-[11px]">
                                    <thead><tr><th className={th}>CAT emitidas no período</th><th className={th}>Números</th></tr></thead>
                                    <tbody>
                                        <tr>
                                            <td className={td}>{atual.cats.total}</td>
                                            <td className={td}>{atual.cats.numeros.length ? atual.cats.numeros.join(" · ") : "—"}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            )}

                            {c.alinea === "f" && (
                                <>
                                    <table className="w-full border-collapse text-[11px]">
                                        <thead>
                                            <tr>
                                                <th className={th}>Indicador</th>
                                                <th className={th}>Período atual</th>
                                                <th className={th}>Período anterior</th>
                                                <th className={th}>Variação</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {comparacao.map((l) => (
                                                <tr key={l.rotulo}>
                                                    <td className={td}>{l.rotulo}</td>
                                                    <td className={td}>{l.agora}</td>
                                                    <td className={td}>{l.antes === null ? "—" : l.antes}</td>
                                                    <td className={td}>
                                                        {l.variacao === null ? "—" : `${l.variacao > 0 ? "+" : ""}${l.variacao}`}
                                                        {l.percentual !== null && ` (${l.percentual > 0 ? "+" : ""}${l.percentual}%)`}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    <p className="mt-1 text-[11px]">
                                        {n.houveAnterior
                                            ? `Período anterior considerado: ${data(n.periodoAnterior.inicio)} a ${data(n.periodoAnterior.fim)}.`
                                            : "Não há exame registrado no período anterior: esta é a primeira apuração com dados, e não há com o que comparar."}
                                    </p>
                                    <p className="mt-2 border border-neutral-400 px-2 py-2">
                                        <span className="font-semibold">Discussão das variações:</span> campo do médico responsável.
                                    </p>
                                </>
                            )}
                        </div>
                    ))}

                    {(atual.inaptos > 0 || atual.aptosComRestricao > 0) && (
                        <p className="text-[11px]">
                            Conclusões de aptidão no período: {atual.inaptos} {ROTULO_APTIDAO.INAPTO.toLowerCase()}(s) e{" "}
                            {atual.aptosComRestricao} {ROTULO_APTIDAO.APTO_COM_RESTRICAO.toLowerCase()}. Não é alínea do
                            7.6.2, mas sustenta as medidas de prevenção discutidas no item 7.6.5.
                        </p>
                    )}

                    {simplificado && (
                        <p className="text-[11px]">
                            As alíneas &quot;c&quot; a &quot;f&quot; foram dispensadas pelo item 7.6.6. Se o quadro de empregados
                            passar do limite, o relatório seguinte volta a ser completo.
                        </p>
                    )}
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">3. Quadro de trabalhadores alcançados</h2>
                    <table className="w-full border-collapse">
                        <tbody>
                            <tr>
                                <th className={th}>Nos grupos do PGR</th><td className={td}>{quadro.total}</td>
                                <th className={th}>Ativos</th><td className={td}>{quadro.ativos}</td>
                                <th className={th}>Afastados</th><td className={td}>{quadro.afastados}</td>
                            </tr>
                            <tr>
                                <th className={th}>Demitidos no cadastro</th><td className={td}>{quadro.demitidos}</td>
                                <th className={th}>Idade média (ativos)</th><td className={td}>{quadro.idadeMedia !== null ? `${quadro.idadeMedia} anos` : "—"}</td>
                                <th className={th}>Ativos sem grupo</th><td className={td}>{quadro.semGrupo}</td>
                            </tr>
                        </tbody>
                    </table>
                    <p className="mt-2 text-[11px]">
                        O quadro conta apenas os trabalhadores vinculados aos grupos homogêneos do PGR ligado a este programa —
                        é o alcance do PCMSO deste estabelecimento, não o cadastro inteiro do cliente.
                    </p>
                </section>

                {naoAlcancados.length > 0 && (
                    <section className="break-inside-avoid">
                        <h2 className="mb-2 text-sm font-bold uppercase">4. Trabalhadores sem grupo homogêneo</h2>
                        <p className="mb-2">
                            {naoAlcancados.length} trabalhador(es) ativo(s) deste cliente não estão vinculados a nenhum grupo
                            homogêneo e, por isso, não são alcançados pelos exames previstos abaixo nem pelo S-2240. Vincular ao
                            GHE correspondente ou registrar o motivo.
                        </p>
                        <table className="w-full border-collapse text-[11px]">
                            <thead>
                                <tr>
                                    <th className={th}>Nome</th>
                                    <th className={th}>Cargo</th>
                                    <th className={th}>Setor</th>
                                    <th className={th}>Situação</th>
                                </tr>
                            </thead>
                            <tbody>
                                {naoAlcancados.map((t) => (
                                    <tr key={t.id}>
                                        <td className={td}>{t.nome}</td>
                                        <td className={td}>{t.cargo}</td>
                                        <td className={td}>{t.setor ?? "—"}</td>
                                        <td className={td}>{ROTULO_SITUACAO[t.situacao]}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>
                )}

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">
                        {naoAlcancados.length > 0 ? "5" : "4"}. Exames previstos por grupo
                    </h2>
                    {!grupos.length && <p>Nenhum grupo homogêneo no PGR ligado a este programa.</p>}
                    {grupos.map((g, i) => {
                        const exames = p.exames.filter((e) => e.gheId === g.id);
                        return (
                            <div key={g.id} className="mb-4 break-inside-avoid">
                                <p className="mb-1 font-semibold">
                                    GHE {String(i + 1).padStart(2, "0")} — {g.setor} / {g.cargo}
                                    <span className="font-normal"> · {porGhe.get(g.id) ?? 0} trabalhador(es) ativo(s) no cadastro</span>
                                </p>
                                <table className="w-full border-collapse text-[11px]">
                                    <thead>
                                        <tr>
                                            <th className={th}>Exame previsto</th>
                                            <th className={th}>Risco que o exige</th>
                                            <th className={th}>Naturezas</th>
                                            <th className={th}>Periodicidade</th>
                                            <th className={th}>Base legal</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {exames.map((e) => (
                                            <tr key={e.id}>
                                                <td className={td}>{e.exame}</td>
                                                <td className={td}>{e.risco ? `${ROTULO_TIPO_RISCO[e.risco.tipo]}: ${e.risco.perigo}` : "Clínico geral"}</td>
                                                <td className={td}>{e.naturezas.map((n) => SIGLA_TIPO_EXAME[n]).join(" · ") || "—"}</td>
                                                <td className={td}>{periodicidadeEmTexto(e.periodicidadeMeses, e.periodicidadeTexto)}</td>
                                                <td className={td}>{e.baseLegal ?? "—"}</td>
                                            </tr>
                                        ))}
                                        {!exames.length && <tr><td className={td} colSpan={5}>Nenhum exame previsto para este grupo.</td></tr>}
                                    </tbody>
                                </table>
                            </div>
                        );
                    })}
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">
                        {naoAlcancados.length > 0 ? "6" : "5"}. Relação de trabalhadores alcançados
                    </h2>
                    {!d.trabalhadores.length ? (
                        <p>Nenhum trabalhador vinculado aos grupos homogêneos deste programa.</p>
                    ) : (
                        <table className="w-full border-collapse text-[11px]">
                            <thead>
                                <tr>
                                    <th className={th}>Nome</th>
                                    <th className={th}>Cargo</th>
                                    <th className={th}>Setor</th>
                                    <th className={th}>Admissão</th>
                                    <th className={th}>Situação</th>
                                </tr>
                            </thead>
                            <tbody>
                                {d.trabalhadores.map((t) => (
                                    <tr key={t.id}>
                                        <td className={td}>{t.nome}</td>
                                        <td className={td}>{t.cargo}</td>
                                        <td className={td}>{t.setor ?? "—"}</td>
                                        <td className={td}>{t.dataAdmissao ? data(t.dataAdmissao) : "—"}</td>
                                        <td className={td}>{ROTULO_SITUACAO[t.situacao]}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                    <p className="mt-2 text-[11px]">
                        O CPF e a data de nascimento não saem neste relatório: são dado pessoal e o sistema os usa apenas nos
                        eventos do eSocial.
                    </p>
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">
                        {naoAlcancados.length > 0 ? "7" : "6"}. Encaminhamento
                    </h2>
                    <p>
                        Este relatório deve ser apresentado e discutido com os responsáveis por segurança e saúde no trabalho da
                        organização, incluída a CIPA quando existente, para que as medidas de prevenção necessárias sejam
                        adotadas (NR-07, item 7.6.5). Na sua elaboração, o médico responsável considera os prontuários médicos a
                        ele transferidos (item 7.6.3) e, se não os recebeu ou considera as informações insuficientes, registra o
                        ocorrido neste documento (item 7.6.4).
                    </p>
                    <table className="mt-2 w-full border-collapse text-[11px]">
                        <tbody>
                            <tr><th className={th}>Apresentado em</th><td className={td} /><th className={th}>Participantes</th><td className={td} /></tr>
                            <tr><th className={th}>Prontuários recebidos / suficientes (7.6.3 e 7.6.4)</th><td className={td} colSpan={3} /></tr>
                            <tr><th className={th}>Medidas de prevenção decididas</th><td className={td} colSpan={3} /></tr>
                        </tbody>
                    </table>
                </section>

                <section className="grid grid-cols-2 gap-10 pt-12 text-center text-[11px] break-inside-avoid">
                    <div className="border-t border-black pt-1">
                        {p.medicoCoordenador ?? "Médico responsável pelo PCMSO"}
                        <br />Médico responsável pelo PCMSO{p.crmCoordenador ? ` — ${p.crmCoordenador}` : ""}
                    </div>
                    <div className="border-t border-black pt-1">
                        {p.empresa.nome}
                        <br />Representante da organização
                    </div>
                </section>
            </article>
        </div>
    );
}
