import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/PrintButton";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { tituloDoDocumento } from "@/modules/documentos/sgdt/tituloDoDocumento";
import { enderecoEmTexto } from "@/modules/engenharia/dominio";
import { classeDoRisco, nivelDeRisco, ROTULO_CLASSE, ROTULO_EXPOSICAO, ROTULO_TIPO_RISCO } from "@/modules/sst/dominio";
import { buscarPcmso } from "@/modules/sst/pcmso/consultas";
import {
    agravosPossiveis,
    atividadesCriticasDoInventario,
    CODIGO_ESOCIAL_EXAME,
    EXAMES_OBRIGATORIOS_NR07,
    gradeDeExames,
    periodicidadeEmTexto,
    ROTULO_TIPO_EXAME,
    SIGLA_TIPO_EXAME,
    TIPOS_EXAME,
} from "@/modules/sst/pcmso/dominio";
import { COR_CLASSE, data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { id } = await params;
    const p = await buscarPcmso(decodeURIComponent(id)).catch(() => null);
    if (!p) return { title: "PCMSO" };
    return { title: tituloDoDocumento(`${p.codigo} rev${String(p.revisao).padStart(2, "0")}`, "PCMSO", { tag: p.empresa.nome }) };
}

const th = "border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold";
const td = "border border-neutral-400 px-2 py-1 align-top";

/** O PCMSO para imprimir ou salvar em PDF (fundo branco, A4). */
export default async function DocumentoPcmsoPage({ params }: Params) {
    await exigirPapel(PAPEIS_TECNICOS, "emitir o PCMSO");
    const { id } = await params;
    const p = await buscarPcmso(decodeURIComponent(id));
    if (!p) notFound();

    const grupos = p.pgr?.ghes ?? [];
    const gerais = p.exames.filter((e) => !e.gheId);
    const riscos = grupos.flatMap((g) => g.riscos);
    const criticas = atividadesCriticasDoInventario(riscos);
    const grade = gradeDeExames(p.exames);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                <Link href={`/admin/sst/pcmso/${p.id}`} className="text-sm text-fg-subtle hover:text-fg hover:underline">← Voltar ao PCMSO</Link>
                <PrintButton label="Imprimir / salvar PDF" />
            </div>

            <article className="mx-auto max-w-[1100px] space-y-6 rounded-lg bg-white p-8 text-[12px] leading-relaxed text-black shadow-lg print:max-w-none print:rounded-none print:p-0 print:shadow-none">
                <header className="border-b-2 border-black pb-3 text-center">
                    <p className="text-[11px] uppercase tracking-widest">Programa de Controle Médico de Saúde Ocupacional</p>
                    <h1 className="text-xl font-bold">PCMSO — NR-07</h1>
                    <p className="mt-1 font-mono text-[11px]">
                        {p.codigo} · Revisão {String(p.revisao).padStart(2, "0")} · Elaboração {p.dataElaboracao ? data(p.dataElaboracao) : "—"} · Revisão prevista {p.vigenciaAte ? data(p.vigenciaAte) : "—"}
                    </p>
                </header>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">1. Identificação</h2>
                    <table className="w-full border-collapse">
                        <tbody>
                            <tr><th className={th}>Empresa</th><td className={td} colSpan={3}>{p.empresa.nome}</td></tr>
                            <tr>
                                <th className={th}>CNPJ / CPF</th><td className={td}>{p.empresa.cpfCnpj ?? "—"}</td>
                                <th className={th}>CNAE</th><td className={td}>{p.pgr?.cnae ?? "—"}</td>
                            </tr>
                            <tr><th className={th}>Estabelecimento</th><td className={td} colSpan={3}>{p.estabelecimento}</td></tr>
                            <tr><th className={th}>Endereço</th><td className={td} colSpan={3}>{enderecoEmTexto(p.empresa.endereco) || "—"}</td></tr>
                            <tr>
                                <th className={th}>Grau de risco (NR-04)</th><td className={td}>{p.pgr?.grauRisco ?? "—"}</td>
                                <th className={th}>Nº de trabalhadores</th><td className={td}>{p.numeroTrabalhadores ?? "—"}</td>
                            </tr>
                            <tr>
                                <th className={th}>Médico coordenador</th><td className={td}>{p.medicoCoordenador ?? "—"}</td>
                                <th className={th}>CRM</th><td className={td}>{p.crmCoordenador ?? "—"}</td>
                            </tr>
                            <tr><th className={th}>PGR de origem</th><td className={td} colSpan={3}>{p.pgr ? `${p.pgr.codigo} — ${p.pgr.estabelecimento}` : "—"}</td></tr>
                            <tr><th className={th}>Responsável técnico</th><td className={td} colSpan={3}>{p.responsavel?.nome ?? "—"}</td></tr>
                        </tbody>
                    </table>
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">2. Diretrizes</h2>
                    <p className="whitespace-pre-line">{p.diretrizes || "—"}</p>
                    <p className="mt-2 text-[11px]">
                        Exames obrigatórios (NR-07, item 7.5.6):{" "}
                        {EXAMES_OBRIGATORIOS_NR07.map((t) => `${SIGLA_TIPO_EXAME[t]} = ${ROTULO_TIPO_EXAME[t]}`).join(" · ")}.
                    </p>
                    <p className="text-[11px]">
                        Demais naturezas em uso neste programa:{" "}
                        {TIPOS_EXAME.filter((t) => !EXAMES_OBRIGATORIOS_NR07.includes(t))
                            .map((t) => `${SIGLA_TIPO_EXAME[t]} = ${ROTULO_TIPO_EXAME[t]} (código ${CODIGO_ESOCIAL_EXAME[t]} do campo tpExameOcup do eSocial S-2220)`)
                            .join(" · ")}.
                    </p>
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">3. Exames por grupo homogêneo</h2>

                    {gerais.length > 0 && (
                        <div className="mb-4 break-inside-avoid">
                            <p className="mb-1 font-semibold">Todos os trabalhadores</p>
                            <table className="w-full border-collapse text-[11px]">
                                <thead>
                                    <tr>
                                        <th className={th}>Exame</th>
                                        <th className={th}>Naturezas</th>
                                        <th className={th}>Periodicidade</th>
                                        <th className={th}>Base legal</th>
                                        <th className={th}>Observações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {gerais.map((e) => (
                                        <tr key={e.id}>
                                            <td className={td}>{e.exame}{!e.obrigatorio && " (facultativo)"}</td>
                                            <td className={td}>{e.naturezas.map((n) => SIGLA_TIPO_EXAME[n]).join(" · ") || "—"}</td>
                                            <td className={td}>{periodicidadeEmTexto(e.periodicidadeMeses, e.periodicidadeTexto)}</td>
                                            <td className={td}>{e.baseLegal ?? "—"}</td>
                                            <td className={td}>{e.observacoes ?? "—"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {grupos.length === 0 && gerais.length === 0 && <p>Nenhum exame previsto.</p>}

                    {grupos.map((g, i) => {
                        const exames = p.exames.filter((e) => e.gheId === g.id);
                        return (
                            <div key={g.id} className="mb-4 break-inside-avoid">
                                <p className="mb-1 font-semibold">
                                    GHE {String(i + 1).padStart(2, "0")} — {g.setor} / {g.cargo}
                                    {g.numeroTrabalhadores !== null && <span className="font-normal"> · {g.numeroTrabalhadores} trabalhador(es)</span>}
                                </p>

                                <table className="mb-2 w-full border-collapse text-[11px]">
                                    <thead>
                                        <tr>
                                            <th className={th}>Risco do inventário</th>
                                            <th className={th}>Tipo</th>
                                            <th className={th}>Exposição</th>
                                            <th className={th}>Nível</th>
                                            <th className={th}>Possíveis agravos à saúde (7.5.4 &quot;a&quot;)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {g.riscos.map((r) => {
                                            const c = classeDoRisco(r);
                                            return (
                                                <tr key={r.id}>
                                                    <td className={td}>{r.perigo}</td>
                                                    <td className={td}>{ROTULO_TIPO_RISCO[r.tipo]}</td>
                                                    <td className={td}>{ROTULO_EXPOSICAO[r.exposicao]}</td>
                                                    <td className={`${td} whitespace-nowrap font-semibold`} style={{ backgroundColor: COR_CLASSE[c].fundo, color: COR_CLASSE[c].texto }}>
                                                        {nivelDeRisco(r.probabilidade, r.severidade)} — {ROTULO_CLASSE[c]}
                                                    </td>
                                                    <td className={td}>{agravosPossiveis(r)}</td>
                                                </tr>
                                            );
                                        })}
                                        {!g.riscos.length && <tr><td className={td} colSpan={5}>Nenhum risco identificado neste grupo.</td></tr>}
                                    </tbody>
                                </table>

                                <table className="w-full border-collapse text-[11px]">
                                    <thead>
                                        <tr>
                                            <th className={th}>Exame</th>
                                            <th className={th}>Risco que o exige</th>
                                            <th className={th}>Naturezas</th>
                                            <th className={th}>Periodicidade</th>
                                            <th className={th}>Base legal</th>
                                            <th className={th}>Observações</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {exames.map((e) => (
                                            <tr key={e.id}>
                                                <td className={td}>{e.exame}{!e.obrigatorio && " (facultativo)"}</td>
                                                <td className={td}>{e.risco ? e.risco.perigo : "Clínico geral"}</td>
                                                <td className={td}>{e.naturezas.map((n) => SIGLA_TIPO_EXAME[n]).join(" · ") || "—"}</td>
                                                <td className={td}>{periodicidadeEmTexto(e.periodicidadeMeses, e.periodicidadeTexto)}</td>
                                                <td className={td}>{e.baseLegal ?? "—"}</td>
                                                <td className={td}>{e.observacoes ?? "—"}</td>
                                            </tr>
                                        ))}
                                        {!exames.length && <tr><td className={td} colSpan={6}>Nenhum exame previsto para este grupo.</td></tr>}
                                    </tbody>
                                </table>
                            </div>
                        );
                    })}
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">4. Quadro geral de exames por função</h2>
                    <p className="mb-2 text-[11px]">
                        Resumo do planejamento do item 7.5.4 &quot;b&quot;: em que momento cada exame é realizado.
                        {" "}{EXAMES_OBRIGATORIOS_NR07.map((t) => `${SIGLA_TIPO_EXAME[t]} = ${ROTULO_TIPO_EXAME[t]}`).join(" · ")}.
                    </p>
                    <table className="w-full border-collapse text-[11px]">
                        <thead>
                            <tr>
                                <th className={th}>Função</th>
                                <th className={th}>Exame</th>
                                {TIPOS_EXAME.map((t) => (
                                    <th key={t} className={`${th} text-center`} title={ROTULO_TIPO_EXAME[t]}>{SIGLA_TIPO_EXAME[t]}</th>
                                ))}
                                <th className={th}>Periodicidade</th>
                                <th className={th}>Base legal</th>
                            </tr>
                        </thead>
                        <tbody>
                            {grade.map((l, i) => (
                                <tr key={`${l.publico}-${l.exame}-${i}`}>
                                    <td className={td}>{l.publico}</td>
                                    <td className={td}>{l.exame}{!l.obrigatorio && " (facultativo)"}</td>
                                    {TIPOS_EXAME.map((t) => (
                                        <td key={t} className={`${td} text-center font-semibold`}>{l.naturezas.includes(t) ? "X" : ""}</td>
                                    ))}
                                    <td className={td}>{l.periodicidade}</td>
                                    <td className={td}>{l.baseLegal ?? "—"}</td>
                                </tr>
                            ))}
                            {!grade.length && (
                                <tr><td className={td} colSpan={TIPOS_EXAME.length + 4}>Nenhum exame previsto neste programa.</td></tr>
                            )}
                        </tbody>
                    </table>
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">5. Avaliação dos trabalhadores em atividades críticas</h2>
                    <p className="mb-2 text-[11px]">
                        Atividades críticas são as que exigem avaliação médica específica para definir a aptidão do empregado
                        (glossário da NR-07), e o item 7.5.3 manda o PCMSO incluir essa avaliação. As atividades abaixo saem dos
                        perigos levantados no inventário deste estabelecimento.
                    </p>
                    <table className="mb-2 w-full border-collapse text-[11px]">
                        <thead>
                            <tr>
                                <th className={th}>Atividade crítica</th>
                                <th className={th}>Base</th>
                                <th className={th}>O que a avaliação investiga para definir a aptidão</th>
                                <th className={th}>Por que se aplica</th>
                            </tr>
                        </thead>
                        <tbody>
                            {criticas.map(({ atividade, motivo }) => (
                                <tr key={atividade.rotulo}>
                                    <td className={td}>{atividade.rotulo}</td>
                                    <td className={`${td} whitespace-nowrap`}>{atividade.base}</td>
                                    <td className={td}>{atividade.investigar}</td>
                                    <td className={td}>{motivo}</td>
                                </tr>
                            ))}
                            {!criticas.length && (
                                <tr>
                                    <td className={td} colSpan={4}>
                                        O inventário de riscos deste estabelecimento não registra atividade que exija avaliação
                                        médica específica de aptidão.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                    {p.atividadesCriticas ? (
                        <p className="whitespace-pre-line">{p.atividadesCriticas}</p>
                    ) : (
                        criticas.length > 0 && (
                            <p className="font-semibold">
                                PENDENTE — com atividade crítica no inventário, o PCMSO tem de trazer o critério de avaliação da
                                aptidão (NR-07, item 7.5.3).
                            </p>
                        )
                    )}
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">6. Critérios de interpretação e de conduta diante dos achados</h2>
                    {p.criteriosConduta ? (
                        <p className="whitespace-pre-line">{p.criteriosConduta}</p>
                    ) : (
                        <p className="font-semibold">
                            PENDENTE — conteúdo obrigatório do PCMSO pela NR-07, item 7.5.4 &quot;c&quot;. O documento não deve
                            ser emitido sem esta seção.
                        </p>
                    )}
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">7. Registros e relatório</h2>
                    <p>
                        Os dados dos exames clínicos e complementares são registrados em prontuário médico individual, sob a
                        responsabilidade do médico responsável pelo PCMSO (item 7.6.1), e o prontuário é mantido pela
                        organização por no mínimo 20 anos após o desligamento do empregado (item 7.6.1.1). Para cada exame
                        clínico ocupacional é emitido Atestado de Saúde Ocupacional — ASO, comprovadamente disponibilizado
                        ao empregado e fornecido em meio físico quando solicitado (item 7.5.19).
                    </p>
                    <p className="mt-2">
                        O relatório analítico do programa é elaborado anualmente, contando da data do último relatório (item
                        7.6.2), e apresentado e discutido com os responsáveis por segurança e saúde no trabalho da
                        organização, incluída a CIPA quando existente (item 7.6.5). Verificada a possibilidade de exposição
                        excessiva a agente do Quadro 1 do Anexo I, o médico responsável informa o fato aos responsáveis pelo
                        PGR para reavaliação dos riscos e das medidas de prevenção (item 7.5.19.4).
                    </p>
                </section>

                {p.observacoes && (
                    <section>
                        <h2 className="mb-2 text-sm font-bold uppercase">8. Observações</h2>
                        <p className="whitespace-pre-line">{p.observacoes}</p>
                    </section>
                )}

                <section className="grid grid-cols-2 gap-10 pt-12 text-center text-[11px] break-inside-avoid">
                    <div className="border-t border-black pt-1">
                        {p.medicoCoordenador ?? "Médico coordenador"}
                        <br />Médico coordenador do PCMSO{p.crmCoordenador ? ` — ${p.crmCoordenador}` : ""}
                    </div>
                    <div className="border-t border-black pt-1">
                        {p.empresa.nome}
                        <br />Representante da organização
                    </div>
                </section>
                <p className="text-[10px] text-neutral-600">
                    NR-07: o PCMSO parte da avaliação de riscos do PGR (item 7.1.1) e é coordenado por médico do trabalho
                    (item 7.3.1). A norma não fixa prazo de validade para o programa — ele é revisto quando o inventário de
                    riscos muda; o que é anual é o relatório analítico do item 7.6.2. Os exames e a periodicidade aqui
                    previstos são definidos pelo médico coordenador, que pode reduzir intervalos a seu critério.
                </p>
            </article>
        </div>
    );
}
