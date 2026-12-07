import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/PrintButton";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { tituloDoDocumento } from "@/modules/documentos/sgdt/tituloDoDocumento";
import { enderecoEmTexto } from "@/modules/engenharia/dominio";
import { ROTULO_CLASSE } from "@/modules/sst/dominio";
import { avaliarErgonomia } from "@/modules/sst/ergonomia/avaliacao";
import { buscarErgonomia } from "@/modules/sst/ergonomia/consultas";
import {
    ABORDAGENS,
    agruparLinhas,
    ETAPAS_AET,
    GATILHOS,
    LIMITES,
    medicoesDaSituacao,
    ROTULO_ABORDAGEM,
    ROTULO_GATILHO,
    ROTULO_GRUPO,
    ROTULO_PORTE,
    ROTULO_RESULTADO,
} from "@/modules/sst/ergonomia/dominio";
import { dadosDaSituacao } from "@/modules/sst/ergonomia/consultas";
import { data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { id } = await params;
    const e = await buscarErgonomia(decodeURIComponent(id)).catch(() => null);
    if (!e) return { title: "AEP/AET" };
    return { title: tituloDoDocumento(`${e.codigo} rev${String(e.revisao).padStart(2, "0")}`, e.tipo, { tag: e.empresa.nome }) };
}

const th = "border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold";
const td = "border border-neutral-400 px-2 py-1 align-top";
const Pendente = ({ children }: { children: React.ReactNode }) => <span className="font-semibold">PENDENTE — {children}</span>;
const Texto = ({ v, pendente }: { v: string | null; pendente: string }) =>
    v?.trim() ? <p className="whitespace-pre-wrap">{v}</p> : <p><Pendente>{pendente}</Pendente></p>;

/** A AEP/AET para imprimir ou salvar em PDF (fundo branco, A4). */
export default async function DocumentoErgonomiaPage({ params }: Params) {
    await exigirPapel(PAPEIS_TECNICOS, "emitir a AEP/AET");
    const { id } = await params;
    const e = await buscarErgonomia(decodeURIComponent(id));
    if (!e) notFound();

    const av = avaliarErgonomia(e);
    const aet = e.tipo === "AET";
    const obrigatorias = av.pendencias.filter((p) => p.gravidade === "obrigatoria");

    // numeração corrida: as seções só entram quando se aplicam ao tipo
    let n = 0;
    const num = () => ++n;
    const nIdent = num();
    const nObjetivo = num();
    const nMetodo = num();
    const nGatilho = aet ? num() : null;
    const nEtapas = aet ? num() : null;
    const nSituacoes = num();
    const nConclusao = num();
    const nObs = e.observacoes?.trim() ? num() : null;
    const nAssina = num();

    const assinatura = [e.elaboradoPor, e.formacao, e.registroProfissional].filter(Boolean);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                <Link href={`/admin/sst/ergonomia/${e.id}`} className="text-sm text-fg-subtle hover:text-fg hover:underline">← Voltar à {e.tipo}</Link>
                <PrintButton label="Imprimir / salvar PDF" />
            </div>

            {obrigatorias.length > 0 && (
                <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 print:hidden">
                    <p className="text-xs font-semibold text-warning">{obrigatorias.length} pendência(s) obrigatória(s) antes de emitir — o documento sai marcando cada uma.</p>
                </div>
            )}

            <article className="mx-auto max-w-[1100px] space-y-6 rounded-lg bg-white p-8 text-[12px] leading-relaxed text-black shadow-lg print:max-w-none print:rounded-none print:p-0 print:shadow-none">
                <header className="border-b-2 border-black pb-3 text-center">
                    <p className="text-[11px] uppercase tracking-widest">{aet ? "Análise Ergonômica do Trabalho" : "Avaliação Ergonômica Preliminar"}</p>
                    <h1 className="text-xl font-bold">{e.tipo}</h1>
                    <p className="mt-1 font-mono text-[11px]">
                        {e.codigo} · Revisão {String(e.revisao).padStart(2, "0")} · Emissão {e.dataEmissao ? data(e.dataEmissao) : "—"}
                    </p>
                    <p className="text-[10px]">NR-17 — Ergonomia, item 17.3 ({aet ? "17.3.2 e 17.3.3" : "17.3.1"})</p>
                </header>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nIdent}. Identificação</h2>
                    <table className="w-full border-collapse">
                        <tbody>
                            <tr><th className={th}>Empresa</th><td className={td} colSpan={3}>{e.empresa.nome}</td></tr>
                            <tr>
                                <th className={th}>CNPJ / CPF</th><td className={td}>{e.empresa.cpfCnpj ?? "—"}</td>
                                <th className={th}>CNAE</th><td className={td}>{e.pgr?.cnae ?? "—"}</td>
                            </tr>
                            <tr><th className={th}>Estabelecimento</th><td className={td} colSpan={3}>{e.estabelecimento}</td></tr>
                            <tr><th className={th}>Endereço</th><td className={td} colSpan={3}>{enderecoEmTexto(e.pgr?.endereco ?? e.empresa.endereco) || "—"}</td></tr>
                            <tr>
                                <th className={th}>Porte</th><td className={td}>{ROTULO_PORTE[e.porte]}</td>
                                <th className={th}>Grau de risco (NR-04)</th><td className={td}>{e.pgr?.grauRisco ?? "—"}</td>
                            </tr>
                            <tr>
                                <th className={th}>Empregados</th><td className={td}>{e.numeroEmpregados ?? "—"}</td>
                                <th className={th}>Inventário (PGR)</th>
                                <td className={td}>{e.pgr ? `${e.pgr.codigo} rev${String(e.pgr.revisao).padStart(2, "0")}` : "—"}</td>
                            </tr>
                            <tr>
                                <th className={th}>Período da avaliação</th>
                                <td className={td} colSpan={3}>
                                    {e.avaliacaoInicio && e.avaliacaoFim ? `${data(e.avaliacaoInicio)} a ${data(e.avaliacaoFim)}` : <Pendente>informe o período da avaliação</Pendente>}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nObjetivo}. Objetivo</h2>
                    <Texto v={e.objetivo} pendente="descreva o objetivo" />
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nMetodo}. {aet ? "Participação dos trabalhadores e abordagem" : "Método e participação dos trabalhadores"}</h2>
                    <p>
                        <strong>Abordagem (item 17.3.1.1):</strong>{" "}
                        {e.abordagens.length ? ABORDAGENS.filter((a) => e.abordagens.includes(a)).map((a) => ROTULO_ABORDAGEM[a].toLowerCase()).join(", ") : <Pendente>informe a abordagem</Pendente>}.
                    </p>
                    {!aet && <div className="mt-1"><Texto v={e.metodologia} pendente="descreva o método e os instrumentos usados" /></div>}
                    <p className="mt-2">
                        <strong>Trabalhadores ouvidos (item 17.3.8):</strong>{" "}
                        {e.trabalhadoresOuvidos ? (e.ouvidosDescricao?.trim() || "sim.") : <Pendente>registre a oitiva dos trabalhadores</Pendente>}
                    </p>
                </section>

                {aet && nGatilho && (
                    <section>
                        <h2 className="mb-2 text-sm font-bold uppercase">{nGatilho}. Motivo da AET e exigência</h2>
                        {e.gatilhos.length ? (
                            <ul className="list-disc space-y-0.5 pl-5">
                                {GATILHOS.filter((g) => e.gatilhos.includes(g)).map((g) => <li key={g}>{ROTULO_GATILHO[g]}</li>)}
                            </ul>
                        ) : (
                            <p><Pendente>registre o gatilho do item 17.3.2 que motivou a análise</Pendente></p>
                        )}
                        {e.gatilhoDescricao && <p className="mt-1 whitespace-pre-wrap">{e.gatilhoDescricao}</p>}
                        <p className="mt-2">{av.exigencia.motivo}</p>
                    </section>
                )}

                {aet && nEtapas && (
                    <section>
                        <h2 className="mb-2 text-sm font-bold uppercase">{nEtapas}. Etapas da análise (item 17.3.3)</h2>
                        <div className="space-y-3">
                            {ETAPAS_AET.map((et) => {
                                const valor = et.campo === "metodologia" ? e.metodologia : et.campo === "etapaDemanda" ? e.etapaDemanda : et.campo === "etapaFuncionamento" ? e.etapaFuncionamento : et.campo === "diagnostico" ? e.diagnostico : et.campo === "recomendacoes" ? e.recomendacoes : e.restituicao;
                                return (
                                    <div key={et.alinea}>
                                        <h3 className="font-semibold">{nEtapas}.{et.alinea.charCodeAt(0) - 96} {et.titulo}</h3>
                                        <Texto v={valor} pendente={`descreva esta etapa (${et.norma})`} />
                                        {et.campo === "restituicao" && e.restituicaoEm && <p className="mt-1">Restituição realizada em {data(e.restituicaoEm)}.</p>}
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nSituacoes}. Situações de trabalho avaliadas</h2>
                    {!av.situacoes.length && <p><Pendente>nenhuma situação de trabalho foi avaliada</Pendente></p>}
                    <div className="space-y-5">
                        {av.situacoes.map(({ situacao: s, linhas, resumo, classe }, i) => {
                            const medicoes = medicoesDaSituacao(dadosDaSituacao(s));
                            const grupos = agruparLinhas(linhas);
                            return (
                                <div key={s.id} className="break-inside-avoid-page">
                                    <h3 className="font-semibold">{nSituacoes}.{i + 1} {s.nome}</h3>
                                    <p className="text-[11px]">
                                        {s.ghe ? `Grupo do PGR: ${s.ghe.setor} / ${s.ghe.cargo}` : "Sem grupo do PGR"}
                                        {s.trabalhadoresExpostos !== null && ` · ${s.trabalhadoresExpostos} trabalhador(es)`}
                                    </p>
                                    {s.descricao && <p className="mt-1 whitespace-pre-wrap">{s.descricao}</p>}
                                    {medicoes && <p className="mt-1"><strong>Medições:</strong> {medicoes}.</p>}
                                    {s.medidasDescricao && <p className="mt-1"><strong>Medidas de prevenção existentes:</strong> {s.medidasDescricao}</p>}

                                    <p className="mt-1">
                                        <strong>Requisitos da NR-17:</strong> {resumo.atende} atendido(s), {resumo.naoAtende} não atendido(s),{" "}
                                        {resumo.naoAvaliado ? <Pendente>{resumo.naoAvaliado} ainda não avaliado(s)</Pendente> : "nenhum sem avaliar"}; {resumo.naoSeAplica} não se aplicam a esta situação.
                                    </p>

                                    <table className="mt-1 w-full border-collapse">
                                        <thead>
                                            <tr><th className={th} style={{ width: "26%" }}>Item da norma</th><th className={th}>Requisito</th><th className={th} style={{ width: "13%" }}>Resultado</th></tr>
                                        </thead>
                                        <tbody>
                                            {grupos.map((g) => {
                                                const aplicaveis = g.linhas.filter((l) => l.resultado.resultado !== "NAO_SE_APLICA");
                                                if (!aplicaveis.length) return null;
                                                return [
                                                    <tr key={g.grupo}><th className={th} colSpan={3}>{ROTULO_GRUPO[g.grupo]}</th></tr>,
                                                    ...aplicaveis.map((l) => (
                                                        <tr key={l.item.chave}>
                                                            <td className={td}>{l.item.norma.replace(/^NR-17, /, "")}</td>
                                                            <td className={td}>
                                                                {l.item.texto}
                                                                {l.resultado.motivo && <span className="block text-[11px]">{l.resultado.motivo}</span>}
                                                            </td>
                                                            <td className={td}>{l.resultado.resultado === "NAO_AVALIADO" ? <Pendente>avaliar</Pendente> : ROTULO_RESULTADO[l.resultado.resultado]}</td>
                                                        </tr>
                                                    )),
                                                ];
                                            })}
                                        </tbody>
                                    </table>

                                    <p className="mt-1">
                                        <strong>Classificação de risco (matriz do PGR):</strong>{" "}
                                        {classe ? `${ROTULO_CLASSE[classe]} (probabilidade ${s.probabilidade}, severidade ${s.severidade})` : <Pendente>classifique probabilidade e severidade</Pendente>}
                                        {s.riscoId && " — risco incluído no inventário do PGR."}
                                    </p>
                                    {s.diagnostico && <p className="mt-1 whitespace-pre-wrap"><strong>Diagnóstico:</strong> {s.diagnostico}</p>}
                                    {s.recomendacoes && <p className="mt-1 whitespace-pre-wrap"><strong>Recomendações:</strong> {s.recomendacoes}</p>}
                                </div>
                            );
                        })}
                    </div>
                    {av.situacoes.length > 0 && (
                        <p className="mt-3 text-[11px]">
                            Limites usados nas medições (texto da NR-17): alcance horizontal de até {LIMITES.alcanceHorizontalCm} cm (17.5.2.1);
                            ruído de fundo de até {LIMITES.ruidoDbA} dB(A) (17.8.4.1.2); temperatura de {LIMITES.temperaturaMinC} a {LIMITES.temperaturaMaxC} °C em ambiente
                            climatizado (17.8.4.2); no teleatendimento, até 6 horas diárias e 36 semanais, duas pausas de 10 minutos, intervalo de 20 minutos e treinamento de
                            4 horas com reciclagem a cada 6 meses (Anexo II). O nível de iluminamento deve ser conferido com a NHO 11 da Fundacentro (17.8.3).
                            Os resultados {e.pgr ? "integram o inventário de riscos e as adequações, o plano de ação do PGR (itens 17.3.5 e 17.3.6)" : "devem integrar o inventário de riscos e o plano de ação do PGR (itens 17.3.5 e 17.3.6) — nenhum PGR foi ligado a este documento"}.
                        </p>
                    )}
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nConclusao}. Conclusão</h2>
                    <Texto v={e.conclusao} pendente="redija a conclusão" />
                </section>

                {nObs && (
                    <section>
                        <h2 className="mb-2 text-sm font-bold uppercase">{nObs}. Observações</h2>
                        <p className="whitespace-pre-wrap">{e.observacoes}</p>
                    </section>
                )}

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">{nAssina}. Responsável</h2>
                    <div className="mt-8 w-72 border-t border-black pt-1">
                        {assinatura.length ? assinatura.map((l) => <p key={l}>{l}</p>) : <p><Pendente>identifique quem elaborou o documento</Pendente></p>}
                    </div>
                    {av.guardarAte && (
                        <p className="mt-3 text-[11px]">Este relatório deve ficar à disposição na organização até {data(av.guardarAte)} — 20 anos (NR-17, item 17.3.7).</p>
                    )}
                </section>
            </article>
        </div>
    );
}
