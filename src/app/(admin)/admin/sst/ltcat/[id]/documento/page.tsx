import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/PrintButton";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { tituloDoDocumento } from "@/modules/documentos/sgdt/tituloDoDocumento";
import { enderecoEmTexto } from "@/modules/engenharia/dominio";
import { ROTULO_EXPOSICAO, ROTULO_TIPO_RISCO } from "@/modules/sst/dominio";
import { buscarLtcat } from "@/modules/sst/ltcat/consultas";
import {
    conclusaoAutomatica,
    enquadramentoDaFuncao,
    enquadramentoDoRisco,
    pendenciasDoLaudo,
    ROTULO_ENQUADRAMENTO,
    ROTULO_HABILITACAO,
    rotuloDoAgente,
} from "@/modules/sst/ltcat/dominio";
import { data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { id } = await params;
    const l = await buscarLtcat(decodeURIComponent(id)).catch(() => null);
    if (!l) return { title: "LTCAT" };
    return { title: tituloDoDocumento(`${l.codigo} rev${String(l.revisao).padStart(2, "0")}`, "LTCAT", { tag: l.empresa.nome }) };
}

const th = "border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold";
const td = "border border-neutral-400 px-2 py-1 align-top";

/** O LTCAT para imprimir ou salvar em PDF (fundo branco, A4). */
export default async function DocumentoLtcatPage({ params }: Params) {
    await exigirPapel(PAPEIS_TECNICOS, "emitir o LTCAT");
    const { id } = await params;
    const l = await buscarLtcat(decodeURIComponent(id));
    if (!l) notFound();

    const agora = new Date();
    const ghes = l.pgr?.ghes ?? [];
    const riscos = ghes.flatMap((g) => g.riscos);
    const funcoes = ghes.map((g) => ({ setor: g.setor, cargo: g.cargo, enquadramento: enquadramentoDaFuncao(g.riscos) }));
    const pendencias = pendenciasDoLaudo({ ...l, responsavelNome: l.responsavel?.nome }, riscos);
    const assinatura = [l.responsavel?.nome, l.habilitacao ? ROTULO_HABILITACAO[l.habilitacao] : null, l.registroConselho].filter(Boolean);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                <Link href={`/admin/sst/ltcat/${l.id}`} className="text-sm text-fg-subtle hover:text-fg hover:underline">← Voltar ao LTCAT</Link>
                <PrintButton label="Imprimir / salvar PDF" />
            </div>

            {pendencias.length > 0 && (
                <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 print:hidden">
                    <p className="text-xs font-semibold text-warning">
                        {pendencias.length} pendência(s) antes de emitir — o documento sai marcando cada uma.
                    </p>
                </div>
            )}

            <article className="mx-auto max-w-[1100px] space-y-6 rounded-lg bg-white p-8 text-[12px] leading-relaxed text-black shadow-lg print:max-w-none print:rounded-none print:p-0 print:shadow-none">
                <header className="border-b-2 border-black pb-3 text-center">
                    <p className="text-[11px] uppercase tracking-widest">Laudo Técnico das Condições Ambientais do Trabalho</p>
                    <h1 className="text-xl font-bold">LTCAT</h1>
                    <p className="mt-1 font-mono text-[11px]">
                        {l.codigo} · Revisão {String(l.revisao).padStart(2, "0")} · Emissão {l.dataEmissao ? data(l.dataEmissao) : "—"}
                    </p>
                    <p className="text-[10px]">Art. 58, § 1º, do Decreto 3.048/1999 · Anexo IV do mesmo decreto</p>
                </header>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">1. Identificação</h2>
                    <table className="w-full border-collapse">
                        <tbody>
                            <tr><th className={th}>Empresa</th><td className={td} colSpan={3}>{l.empresa.nome}</td></tr>
                            <tr>
                                <th className={th}>CNPJ / CPF</th><td className={td}>{l.empresa.cpfCnpj ?? "—"}</td>
                                <th className={th}>CNAE</th><td className={td}>{l.pgr?.cnae ?? "—"}</td>
                            </tr>
                            <tr><th className={th}>Estabelecimento</th><td className={td} colSpan={3}>{l.estabelecimento}</td></tr>
                            <tr><th className={th}>Endereço</th><td className={td} colSpan={3}>{enderecoEmTexto(l.endereco ?? l.pgr?.endereco ?? l.empresa.endereco) || "—"}</td></tr>
                            <tr>
                                <th className={th}>Grau de risco (NR-04)</th><td className={td}>{l.pgr?.grauRisco ?? "—"}</td>
                                <th className={th}>Inventário avaliado</th>
                                <td className={td}>{l.pgr ? `${l.pgr.codigo} rev${String(l.pgr.revisao).padStart(2, "0")}` : "—"}</td>
                            </tr>
                            <tr>
                                <th className={th}>Período do levantamento</th>
                                <td className={td} colSpan={3}>
                                    {l.levantamentoInicio && l.levantamentoFim ? (
                                        `${data(l.levantamentoInicio)} a ${data(l.levantamentoFim)}`
                                    ) : (
                                        <span className="font-semibold">PENDENTE — é o período que caracteriza a exposição perante o INSS.</span>
                                    )}
                                </td>
                            </tr>
                            <tr>
                                <th className={th}>Responsável pelo laudo</th>
                                <td className={td} colSpan={3}>
                                    {assinatura.length ? (
                                        assinatura.join(" · ")
                                    ) : (
                                        <span className="font-semibold">PENDENTE — o laudo é expedido por médico do trabalho ou engenheiro de segurança do trabalho.</span>
                                    )}
                                    {l.numeroArt ? (
                                        <span className="block">ART {l.numeroArt}</span>
                                    ) : (
                                        l.habilitacao === "ENGENHEIRO_SEGURANCA" && (
                                            <span className="block font-semibold">
                                                PENDENTE — laudo assinado por engenheiro: informe o número da ART recolhida.
                                            </span>
                                        )
                                    )}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">2. Objetivo</h2>
                    <p className="whitespace-pre-line">
                        {l.objetivo || "Caracterizar as condições ambientais de trabalho, por função, para fins de comprovação da exposição a agentes nocivos do Anexo IV do Decreto 3.048/1999."}
                    </p>
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">3. Metodologia e aparelhagem</h2>
                    {l.metodologia ? (
                        <p className="whitespace-pre-line">{l.metodologia}</p>
                    ) : (
                        <p className="font-semibold">PENDENTE — o laudo tem de dizer como a exposição foi levantada.</p>
                    )}
                    <p className="mt-2 font-semibold">Aparelhagem utilizada</p>
                    {l.equipamentos ? (
                        <p className="whitespace-pre-line">{l.equipamentos}</p>
                    ) : riscos.some((r) => r.tipoAvaliacaoAgente === "QUANTITATIVO" && !r.foraDoAnexoIv) ? (
                        <p className="font-semibold">PENDENTE — há avaliação quantitativa neste laudo: informe o aparelho, o número de série e a calibração.</p>
                    ) : (
                        <p>Não houve avaliação quantitativa neste levantamento: a caracterização dos agentes foi qualitativa.</p>
                    )}
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">4. Caracterização da exposição por função</h2>
                    {ghes.length === 0 && <p className="font-semibold">PENDENTE — nenhum inventário de riscos ligado a este laudo.</p>}
                    {ghes.map((g, i) => {
                        const e = enquadramentoDaFuncao(g.riscos);
                        return (
                            <div key={g.id} className="mb-4 break-inside-avoid">
                                <p className="mb-1 font-semibold">
                                    Função {String(i + 1).padStart(2, "0")} — {g.setor} / {g.cargo}
                                    {g.numeroTrabalhadores !== null && <span className="font-normal"> · {g.numeroTrabalhadores} trabalhador(es)</span>}
                                </p>
                                {g.descricaoAtividades && <p className="mb-1 text-[11px]">Atividades: {g.descricaoAtividades}</p>}
                                <table className="w-full border-collapse text-[11px]">
                                    <thead>
                                        <tr>
                                            <th className={th}>Agente nocivo</th>
                                            <th className={th}>Tipo</th>
                                            <th className={th}>Fonte</th>
                                            <th className={th}>Exposição</th>
                                            <th className={th}>Avaliação</th>
                                            <th className={th}>Intensidade / LT</th>
                                            <th className={th}>Técnica</th>
                                            <th className={th}>EPC / EPI</th>
                                            <th className={th}>Enquadramento</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {g.riscos.map((r) => {
                                            const q = enquadramentoDoRisco(r);
                                            return (
                                                <tr key={r.id}>
                                                    <td className={td}>
                                                        {r.perigo}
                                                        <span className="block text-[10px] text-neutral-600">{rotuloDoAgente(r)}</span>
                                                    </td>
                                                    <td className={td}>{ROTULO_TIPO_RISCO[r.tipo]}</td>
                                                    <td className={td}>{r.fonteGeradora ?? "—"}</td>
                                                    <td className={td}>{ROTULO_EXPOSICAO[r.exposicao]}</td>
                                                    <td className={td}>{r.tipoAvaliacaoAgente === "QUANTITATIVO" ? "Quantitativa" : r.tipoAvaliacaoAgente === "QUALITATIVO" ? "Qualitativa" : "—"}</td>
                                                    <td className={td}>
                                                        {r.intensidade ?? "—"}
                                                        {r.limiteTolerancia !== null ? ` / ${r.limiteTolerancia}` : q.limiteAplicado ? ` / ${q.limiteAplicado.valor} ${q.limiteAplicado.unidade}` : ""}
                                                    </td>
                                                    <td className={td}>{r.tecnicaMedicao ?? "—"}</td>
                                                    <td className={td}>
                                                        {r.epcEficaz === true ? "EPC eficaz" : r.epcEficaz === false ? "EPC não eficaz" : "EPC —"}
                                                        <span className="block">{r.epiEficaz === true ? "EPI eficaz" : r.epiEficaz === false ? "EPI não eficaz" : "EPI —"}</span>
                                                        {r.epis.length > 0 && (
                                                            <span className="block text-[10px] text-neutral-600">
                                                                CA {r.epis.map((x) => x.certificadoAprovacao).join(", ")}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className={td}>
                                                        <span className="font-semibold">{ROTULO_ENQUADRAMENTO[q.situacao]}</span>
                                                        <span className="block text-[10px]">{q.motivo}</span>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {!g.riscos.length && <tr><td className={td} colSpan={9}>Nenhum agente levantado para esta função.</td></tr>}
                                    </tbody>
                                </table>
                                <p className="mt-1 text-[11px]">
                                    <span className="font-semibold">Conclusão da função:</span> {ROTULO_ENQUADRAMENTO[e.situacao]}
                                    {e.agentes.length > 0 && `, pelos agentes: ${e.agentes.join("; ")}`}
                                    {e.pendentes.length > 0 && `. Depende de avaliação complementar quanto a: ${e.pendentes.join("; ")}`}.
                                </p>
                            </div>
                        );
                    })}
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">5. Quadro-resumo do enquadramento</h2>
                    <table className="w-full border-collapse text-[11px]">
                        <thead>
                            <tr>
                                <th className={th}>Setor</th>
                                <th className={th}>Função</th>
                                <th className={th}>Enquadramento para aposentadoria especial</th>
                                <th className={th}>Agentes que o sustentam</th>
                            </tr>
                        </thead>
                        <tbody>
                            {funcoes.map((f) => (
                                <tr key={`${f.setor}-${f.cargo}`}>
                                    <td className={td}>{f.setor}</td>
                                    <td className={td}>{f.cargo}</td>
                                    <td className={`${td} font-semibold`}>{ROTULO_ENQUADRAMENTO[f.enquadramento.situacao]}</td>
                                    <td className={td}>{f.enquadramento.agentes.join("; ") || "—"}</td>
                                </tr>
                            ))}
                            {!funcoes.length && <tr><td className={td} colSpan={4}>Nenhuma função avaliada.</td></tr>}
                        </tbody>
                    </table>
                    <p className="mt-2 text-[11px]">
                        Critério: agente relacionado no Anexo IV do Decreto 3.048/1999, com exposição não ocasional nem
                        intermitente (art. 65 do mesmo decreto) e, na avaliação quantitativa, intensidade acima do limite de
                        tolerância. A proteção comprovadamente eficaz afasta o enquadramento, salvo quanto ao ruído (STF,
                        ARE 664.335, Tema 555).
                    </p>
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">6. Conclusão</h2>
                    {l.conclusao ? (
                        <p className="whitespace-pre-line">{l.conclusao}</p>
                    ) : (
                        <>
                            <p className="font-semibold">
                                PENDENTE — conclusão não escrita pelo profissional. O texto abaixo é a proposta do sistema a
                                partir do inventário e não substitui a conclusão assinada.
                            </p>
                            <p className="mt-1 italic">{conclusaoAutomatica(funcoes)}</p>
                        </>
                    )}
                </section>

                {l.observacoes && (
                    <section className="break-inside-avoid">
                        <h2 className="mb-2 text-sm font-bold uppercase">7. Observações</h2>
                        <p className="whitespace-pre-line">{l.observacoes}</p>
                    </section>
                )}

                <section className="grid grid-cols-2 gap-10 pt-12 text-center text-[11px] break-inside-avoid">
                    <div className="border-t border-black pt-1">
                        {l.responsavel?.nome ?? "Responsável técnico"}
                        <br />
                        {l.habilitacao ? ROTULO_HABILITACAO[l.habilitacao] : "Médico do trabalho ou engenheiro de segurança do trabalho"}
                        {l.registroConselho && <><br /><span className="text-[10px]">{l.registroConselho}</span></>}
                        {l.numeroArt && <><br /><span className="text-[10px]">ART {l.numeroArt}</span></>}
                    </div>
                    <div className="border-t border-black pt-1">
                        {l.empresa.nome}
                        <br />Representante da organização
                    </div>
                </section>
                <p className="text-[10px] text-neutral-600">
                    {l.codigo} · revisão {String(l.revisao).padStart(2, "0")} · documento emitido em {data(agora)}. O laudo
                    reflete as condições verificadas no período do levantamento e deve ser revisto sempre que houver alteração
                    no ambiente, no processo ou na organização do trabalho que modifique a exposição. Os dados de exposição
                    aqui caracterizados são a base do PPP e do evento S-2240 do eSocial.
                </p>
            </article>
        </div>
    );
}
