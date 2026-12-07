import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/PrintButton";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { tituloDoDocumento } from "@/modules/documentos/sgdt/tituloDoDocumento";
import { enderecoEmTexto } from "@/modules/engenharia/dominio";
import { ROTULO_EXPOSICAO, ROTULO_TIPO_RISCO } from "@/modules/sst/dominio";
import { buscarLip } from "@/modules/sst/lip/consultas";
import {
    acharAnexoNr15,
    acharAnexoNr16,
    BASE_INSALUBRIDADE,
    BASE_PERICULOSIDADE,
    concluirFuncao,
    conclusaoAutomatica,
    DEVER_DE_DISPONIBILIZAR,
    enquadrarItem,
    OPCAO_DO_EMPREGADO,
    PERCENTUAL_DO_GRAU,
    pendenciasDoLaudo,
    ROTULO_GRAU,
    ROTULO_HABILITACAO,
    type ItemAvaliado,
} from "@/modules/sst/lip/dominio";
import { data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { id } = await params;
    const l = await buscarLip(decodeURIComponent(id)).catch(() => null);
    if (!l) return { title: "LIP" };
    return { title: tituloDoDocumento(`${l.codigo} rev${String(l.revisao).padStart(2, "0")}`, "LIP", { tag: l.empresa.nome }) };
}

const th = "border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold";
const td = "border border-neutral-400 px-2 py-1 align-top";
const Pendente = ({ children }: { children: React.ReactNode }) => <span className="font-semibold">PENDENTE — {children}</span>;

/** O LIP para imprimir ou salvar em PDF (fundo branco, A4). */
export default async function DocumentoLipPage({ params }: Params) {
    await exigirPapel(PAPEIS_TECNICOS, "emitir o LIP");
    const { id } = await params;
    const l = await buscarLip(decodeURIComponent(id));
    if (!l) notFound();

    const agora = new Date();
    const ghes = l.pgr?.ghes ?? [];
    const avaliados = l.itens.map((i) => ({
        item: i,
        gheId: i.risco.gheId,
        avaliado: { riscoId: i.riscoId, perigo: i.risco.perigo, enquadramento: enquadrarItem(i.risco, i) } satisfies ItemAvaliado,
    }));
    const funcoes = ghes.map((g) => {
        const itens = avaliados.filter((a) => a.gheId === g.id);
        return { ghe: g, itens, conclusao: concluirFuncao(itens.map((a) => a.avaliado)) };
    });
    const comItens = funcoes.filter((f) => f.itens.length);

    const temMedicao = l.itens.some((i) => i.risco.tipoAvaliacaoAgente === "QUANTITATIVO");
    const pendencias = pendenciasDoLaudo(l, avaliados.map((a) => a.avaliado), temMedicao);
    const assinatura = [l.responsavel?.nome, l.habilitacao ? ROTULO_HABILITACAO[l.habilitacao] : null, l.registroConselho].filter(Boolean);

    // numeração corrida: as seções da NR-15 e da NR-16 só entram se o laudo
    // apura aquela parte, e as observações só se houver texto
    let n = 0;
    const num = () => ++n;
    const nIdentificacao = num();
    const nObjetivo = num();
    const nMetodologia = num();
    const nInsalubridade = l.apuraInsalubridade ? num() : null;
    const nPericulosidade = l.apuraPericulosidade ? num() : null;
    const nQuadro = num();
    const nConclusao = num();
    const nObservacoes = l.observacoes?.trim() ? num() : null;

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                <Link href={`/admin/sst/lip/${l.id}`} className="text-sm text-fg-subtle hover:text-fg hover:underline">← Voltar ao LIP</Link>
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
                    <p className="text-[11px] uppercase tracking-widest">
                        Laudo Técnico de {[l.apuraInsalubridade && "Insalubridade", l.apuraPericulosidade && "Periculosidade"].filter(Boolean).join(" e ")}
                    </p>
                    <h1 className="text-xl font-bold">LIP</h1>
                    <p className="mt-1 font-mono text-[11px]">
                        {l.codigo} · Revisão {String(l.revisao).padStart(2, "0")} · Emissão {l.dataEmissao ? data(l.dataEmissao) : "—"}
                    </p>
                    <p className="text-[10px]">
                        Arts. 189 a 195 da CLT · NR-15 (atividades e operações insalubres) · NR-16 (atividades e operações perigosas)
                    </p>
                </header>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nIdentificacao}. Identificação</h2>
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
                                <th className={th}>Inventário periciado</th>
                                <td className={td}>{l.pgr ? `${l.pgr.codigo} rev${String(l.pgr.revisao).padStart(2, "0")}` : "—"}</td>
                            </tr>
                            <tr>
                                <th className={th}>Período do levantamento</th>
                                <td className={td} colSpan={3}>
                                    {l.levantamentoInicio && l.levantamentoFim ? (
                                        `${data(l.levantamentoInicio)} a ${data(l.levantamentoFim)}`
                                    ) : (
                                        <Pendente>é o período a que se referem as condições verificadas.</Pendente>
                                    )}
                                </td>
                            </tr>
                            <tr>
                                <th className={th}>Responsável pelo laudo</th>
                                <td className={td} colSpan={3}>
                                    {assinatura.length ? (
                                        assinatura.join(" · ")
                                    ) : (
                                        <Pendente>o art. 195 da CLT exige médico do trabalho ou engenheiro de segurança do trabalho.</Pendente>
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

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nObjetivo}. Objetivo</h2>
                    {l.objetivo?.trim() ? (
                        <p className="whitespace-pre-wrap">{l.objetivo}</p>
                    ) : (
                        <p><Pendente>o laudo tem de dizer a que veio.</Pendente></p>
                    )}
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nMetodologia}. Técnica e aparelhagem utilizadas</h2>
                    <p className="mb-2 text-[11px] italic">NR-15, item 15.6: o perito descreverá no laudo a técnica e a aparelhagem utilizadas.</p>
                    {l.metodologia?.trim() ? (
                        <p className="whitespace-pre-wrap">{l.metodologia}</p>
                    ) : (
                        <p><Pendente>descreva como a exposição foi verificada.</Pendente></p>
                    )}
                    <p className="mt-3 font-semibold">Aparelhagem utilizada</p>
                    {l.equipamentos?.trim() ? (
                        <p className="whitespace-pre-wrap">{l.equipamentos}</p>
                    ) : temMedicao ? (
                        <p><Pendente>há avaliação quantitativa neste laudo: informe o aparelho, o número de série e a calibração.</Pendente></p>
                    ) : (
                        <p>Não houve avaliação quantitativa: a caracterização se deu por atividade e por inspeção no local de trabalho.</p>
                    )}
                </section>

                {nInsalubridade !== null && (
                    <section>
                        <h2 className="mb-2 text-sm font-bold uppercase">{nInsalubridade}. Insalubridade — NR-15, por função</h2>
                        {comItens.length === 0 && <p><Pendente>nenhum agente do inventário foi trazido para perícia.</Pendente></p>}
                        <div className="space-y-4">
                            {comItens.map((f, i) => (
                                <div key={f.ghe.id}>
                                    <p className="font-semibold">
                                        Função {String(i + 1).padStart(2, "0")} — {f.ghe.setor} / {f.ghe.cargo} · {f.ghe.numeroTrabalhadores} trabalhador(es)
                                    </p>
                                    {f.ghe.descricaoAtividades && <p className="mb-1 text-[11px]">Atividades: {f.ghe.descricaoAtividades}</p>}
                                    <table className="w-full border-collapse">
                                        <thead>
                                            <tr>
                                                <th className={th}>Agente</th>
                                                <th className={th}>Tipo</th>
                                                <th className={th}>Exposição</th>
                                                <th className={th}>Anexo</th>
                                                <th className={th}>Intensidade / LT</th>
                                                <th className={th}>Grau</th>
                                                <th className={th}>Fundamento</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {f.itens.map(({ item, avaliado }) => {
                                                const anexo = acharAnexoNr15(item.anexoNr15);
                                                const ins = avaliado.enquadramento.insalubridade;
                                                return (
                                                    <tr key={item.id}>
                                                        <td className={td}>
                                                            {item.risco.perigo}
                                                            {item.risco.fonteGeradora && <span className="block text-[10px]">Fonte: {item.risco.fonteGeradora}</span>}
                                                        </td>
                                                        <td className={td}>{ROTULO_TIPO_RISCO[item.risco.tipo]}</td>
                                                        <td className={td}>{ROTULO_EXPOSICAO[item.risco.exposicao]}</td>
                                                        <td className={td}>{anexo ? `Anexo ${anexo.numero}` : "—"}</td>
                                                        <td className={td}>
                                                            {item.risco.intensidade !== null ? item.risco.intensidade : "—"}
                                                            {item.risco.limiteTolerancia !== null && ` / ${item.risco.limiteTolerancia}`}
                                                        </td>
                                                        <td className={td}>
                                                            {ins.situacao === "INSALUBRE" ? (
                                                                <span className="font-semibold">
                                                                    {ROTULO_GRAU[ins.grau]} — {PERCENTUAL_DO_GRAU[ins.grau]}%
                                                                </span>
                                                            ) : ins.situacao === "PENDENTE" ? (
                                                                <span className="font-semibold">PENDENTE</span>
                                                            ) : (
                                                                "Não insalubre"
                                                            )}
                                                        </td>
                                                        <td className={td}>
                                                            {ins.motivo}
                                                            {item.atividadeAnexo && <span className="block text-[10px] italic">Atividade do anexo: {item.atividadeAnexo}</span>}
                                                            {item.fundamentacao && <span className="block text-[10px]">{item.fundamentacao}</span>}
                                                            {item.neutralizado && item.justificativaNeutra && (
                                                                <span className="block text-[10px]">Neutralização: {item.justificativaNeutra}</span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                    <p className="mt-1 text-[11px]">
                                        <span className="font-semibold">Conclusão da função:</span>{" "}
                                        {(f.conclusao.percentual ?? 0) > 0
                                            ? `insalubre em grau ${ROTULO_GRAU[f.conclusao.grau].toLowerCase()} (${f.conclusao.percentual}%), pelo(s) agente(s): ${f.conclusao.porInsalubridade.join("; ")}. Incidindo mais de um fator, considera-se apenas o de grau mais elevado, vedada a percepção cumulativa (NR-15, item 15.3).`
                                            : "não insalubre nos termos da NR-15."}
                                        {f.conclusao.pendentes.length > 0 && ` Falta concluir: ${f.conclusao.pendentes.join("; ")}.`}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {nPericulosidade !== null && (
                    <section>
                        <h2 className="mb-2 text-sm font-bold uppercase">{nPericulosidade}. Periculosidade — NR-16, por função</h2>
                        {comItens.every((f) => !f.itens.some(({ item }) => item.anexoNr16)) ? (
                            <p>Nenhum agente periciado foi enquadrado em anexo da NR-16.</p>
                        ) : (
                            <table className="w-full border-collapse">
                                <thead>
                                    <tr>
                                        <th className={th}>Setor / função</th>
                                        <th className={th}>Agente ou operação</th>
                                        <th className={th}>Anexo da NR-16</th>
                                        <th className={th}>Exposição</th>
                                        <th className={th}>Enquadramento</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {comItens.flatMap((f) =>
                                        f.itens
                                            .filter(({ item }) => item.anexoNr16)
                                            .map(({ item, avaliado }) => {
                                                const anexo = acharAnexoNr16(item.anexoNr16);
                                                const per = avaliado.enquadramento.periculosidade;
                                                return (
                                                    <tr key={item.id}>
                                                        <td className={td}>{f.ghe.setor} / {f.ghe.cargo}</td>
                                                        <td className={td}>{item.risco.perigo}</td>
                                                        <td className={td}>{anexo ? `Anexo ${anexo.codigo} — ${anexo.titulo}` : "—"}</td>
                                                        <td className={td}>{ROTULO_EXPOSICAO[item.risco.exposicao]}</td>
                                                        <td className={td}>
                                                            <span className="font-semibold">{per.perigosa ? "Perigosa — adicional de 30%" : "Não perigosa"}</span>
                                                            <span className="block text-[10px]">{per.motivo}</span>
                                                        </td>
                                                    </tr>
                                                );
                                            }),
                                    )}
                                </tbody>
                            </table>
                        )}
                    </section>
                )}

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nQuadro}. Quadro-resumo do adicional devido</h2>
                    <table className="w-full border-collapse">
                        <thead>
                            <tr>
                                <th className={th}>Setor</th>
                                <th className={th}>Função</th>
                                {l.apuraInsalubridade && <th className={th}>Insalubridade</th>}
                                {l.apuraPericulosidade && <th className={th}>Periculosidade</th>}
                                <th className={th}>Observação</th>
                            </tr>
                        </thead>
                        <tbody>
                            {comItens.map((f) => (
                                <tr key={f.ghe.id}>
                                    <td className={td}>{f.ghe.setor}</td>
                                    <td className={td}>{f.ghe.cargo}</td>
                                    {l.apuraInsalubridade && (
                                        <td className={td}>
                                            {(f.conclusao.percentual ?? 0) > 0
                                                ? `Grau ${ROTULO_GRAU[f.conclusao.grau].toLowerCase()} — ${f.conclusao.percentual}%`
                                                : "Não devida"}
                                        </td>
                                    )}
                                    {l.apuraPericulosidade && <td className={td}>{f.conclusao.perigosa ? "Devida — 30%" : "Não devida"}</td>}
                                    <td className={td}>
                                        {f.conclusao.haOpcao ? "Cabem os dois adicionais: o empregado opta por um deles." : "—"}
                                        {f.conclusao.pendentes.length > 0 && (
                                            <span className="block font-semibold">PENDENTE — {f.conclusao.pendentes.join("; ")}</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <div className="mt-2 space-y-1 text-[11px]">
                        {l.apuraInsalubridade && <p>{BASE_INSALUBRIDADE}</p>}
                        {l.apuraPericulosidade && <p>{BASE_PERICULOSIDADE}</p>}
                        {l.apuraInsalubridade && l.apuraPericulosidade && <p>{OPCAO_DO_EMPREGADO}</p>}
                    </div>
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nConclusao}. Conclusão</h2>
                    {l.conclusao?.trim() ? (
                        <p className="whitespace-pre-wrap">{l.conclusao}</p>
                    ) : (
                        <>
                            <p className="mb-1">
                                <Pendente>conclusão não escrita pelo profissional. O texto abaixo é a proposta do sistema a partir dos agentes periciados.</Pendente>
                            </p>
                            <p className="whitespace-pre-wrap italic">
                                {conclusaoAutomatica(
                                    comItens.map((f) => ({ setor: f.ghe.setor, cargo: f.ghe.cargo, conclusao: f.conclusao })),
                                    { insalubridade: l.apuraInsalubridade, periculosidade: l.apuraPericulosidade },
                                )}
                            </p>
                        </>
                    )}
                </section>

                {nObservacoes !== null && (
                    <section>
                        <h2 className="mb-2 text-sm font-bold uppercase">{nObservacoes}. Observações</h2>
                        <p className="whitespace-pre-wrap">{l.observacoes}</p>
                    </section>
                )}

                <section className="grid grid-cols-2 gap-8 pt-8">
                    <div className="border-t border-black pt-1 text-center text-[11px]">
                        {l.responsavel?.nome ?? "Responsável técnico"}
                        {l.habilitacao && <><br /><span className="text-[10px]">{ROTULO_HABILITACAO[l.habilitacao]}</span></>}
                        {l.registroConselho && <><br /><span className="text-[10px]">{l.registroConselho}</span></>}
                        {l.numeroArt && <><br /><span className="text-[10px]">ART {l.numeroArt}</span></>}
                    </div>
                    <div className="border-t border-black pt-1 text-center text-[11px]">
                        {l.empresa.nome}
                        <br />
                        <span className="text-[10px]">Representante da organização</span>
                    </div>
                </section>

                <footer className="border-t border-neutral-300 pt-2 text-[10px] text-neutral-600">
                    {l.codigo} · revisão {String(l.revisao).padStart(2, "0")} · documento emitido em {data(agora)}. {DEVER_DE_DISPONIBILIZAR}
                </footer>
            </article>
        </div>
    );
}
