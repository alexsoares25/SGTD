import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/PrintButton";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { tituloDoDocumento } from "@/modules/documentos/sgdt/tituloDoDocumento";
import { enderecoEmTexto } from "@/modules/engenharia/dominio";
import { buscarPgr } from "@/modules/sst/consultas";
import {
    classeDoRisco,
    CLASSES,
    CRITERIO_CLASSE,
    HIERARQUIA,
    nivelDeRisco,
    PRIORIDADE_CLASSE,
    riscosPorCelula,
    ROTULO_CLASSE,
    ROTULO_EXPOSICAO,
    ROTULO_HIERARQUIA,
    ROTULO_STATUS_ACAO,
    ROTULO_TIPO_RISCO,
} from "@/modules/sst/dominio";
import { COR_CLASSE, data, MatrizDeRisco } from "@/modules/sst/componentes/Pecas";
import { ORGAOS_DE_CLASSE } from "@/modules/sst/esocial/dominio";
import {
    analiseGlobal,
    AVALIACAO_PERIODICA,
    CAPACITACAO,
    distribuicaoPorHierarquia,
    EMERGENCIA,
    episPorFuncao,
    linhasDoHistorico,
    programasAplicaveis,
    quadroDeTreinamentos,
    REGISTRO_DE_DADOS,
    RESPONSABILIDADES,
    ROTULO_MOTIVO_REVISAO,
    tecnicasDeMedicao,
    TERMOS_E_DEFINICOES,
} from "@/modules/sst/documento/dominio";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { id } = await params;
    const p = await buscarPgr(decodeURIComponent(id)).catch(() => null);
    if (!p) return { title: "PGR" };
    return { title: tituloDoDocumento(`${p.codigo} rev${String(p.revisao).padStart(2, "0")}`, "PGR", { tag: p.empresa.nome }) };
}

const th = "border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold";
const td = "border border-neutral-400 px-2 py-1 align-top";

/** Lista normativa: o que a norma manda, com o item que manda. */
function ListaNormativa({ titulo, base, itens }: { titulo: string; base: string; itens: string[] }) {
    return (
        <div className="mb-3 break-inside-avoid">
            <p className="font-semibold">
                {titulo} <span className="font-normal text-neutral-600">({base})</span>
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {itens.map((i) => (
                    <li key={i}>{i}</li>
                ))}
            </ul>
        </div>
    );
}

/** O PGR para imprimir ou salvar em PDF (fundo branco, cabe em A4 deitado ou em pé). */
export default async function DocumentoPgrPage({ params }: Params) {
    await exigirPapel(PAPEIS_TECNICOS, "emitir o PGR");
    const { id } = await params;
    const p = await buscarPgr(decodeURIComponent(id));
    if (!p) notFound();

    const riscos = p.ghes.flatMap((g) => g.riscos);
    const totalTrab = p.ghes.reduce((s, g) => s + (g.numeroTrabalhadores ?? 0), 0);
    const agora = new Date();
    const programas = programasAplicaveis(riscos);
    const quadroEpi = episPorFuncao(p.ghes);
    const tecnicas = tecnicasDeMedicao(riscos);
    const analise = analiseGlobal(p.acoes, riscos, agora);
    const porHierarquia = distribuicaoPorHierarquia(p.acoes);
    const historico = linhasDoHistorico(p, p.revisoes);
    const treinamentos = quadroDeTreinamentos(p.treinamentos);
    // quem assina o levantamento ambiental, com o registro no conselho: é o
    // que o S-2240 leva em [respReg] e o que a fiscalização procura na capa
    const registroProfissional =
        [
            p.respRegistrosOrgao ? ORGAOS_DE_CLASSE[p.respRegistrosOrgao] : null,
            p.respRegistrosDescricaoOrgao,
            p.respRegistrosNumero,
            p.respRegistrosUf,
        ]
            .filter(Boolean)
            .join(" ") || "—";

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                <Link href={`/admin/sst/${p.id}`} className="text-sm text-fg-subtle hover:text-fg hover:underline">← Voltar ao PGR</Link>
                <PrintButton label="Imprimir / salvar PDF" />
            </div>

            <article className="mx-auto max-w-[1100px] space-y-6 rounded-lg bg-white p-8 text-[12px] leading-relaxed text-black shadow-lg print:max-w-none print:rounded-none print:p-0 print:shadow-none">
                <header className="border-b-2 border-black pb-3 text-center">
                    <p className="text-[11px] uppercase tracking-widest">Programa de Gerenciamento de Riscos</p>
                    <h1 className="text-xl font-bold">PGR — NR-01</h1>
                    <p className="mt-1 font-mono text-[11px]">
                        {p.codigo} · Revisão {String(p.revisao).padStart(2, "0")} · Elaboração {p.dataElaboracao ? data(p.dataElaboracao) : "—"} · Vigente até {p.vigenciaAte ? data(p.vigenciaAte) : "—"}
                    </p>
                </header>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">1. Identificação</h2>
                    <table className="w-full border-collapse">
                        <tbody>
                            <tr><th className={th}>Empresa</th><td className={td} colSpan={3}>{p.empresa.nome}</td></tr>
                            <tr>
                                <th className={th}>CNPJ / CPF</th><td className={td}>{p.empresa.cpfCnpj ?? "—"}</td>
                                <th className={th}>CNAE</th><td className={td}>{p.cnae ?? "—"}</td>
                            </tr>
                            <tr><th className={th}>Estabelecimento</th><td className={td} colSpan={3}>{p.estabelecimento}</td></tr>
                            <tr><th className={th}>Endereço</th><td className={td} colSpan={3}>{enderecoEmTexto(p.endereco) || "—"}</td></tr>
                            <tr>
                                <th className={th}>Grau de risco (NR-04)</th><td className={td}>{p.grauRisco ?? "—"}</td>
                                <th className={th}>Nº de trabalhadores</th><td className={td}>{p.numeroTrabalhadores ?? (totalTrab || "—")}</td>
                            </tr>
                            <tr><th className={th}>Responsável técnico</th><td className={td} colSpan={3}>{p.responsavel?.nome ?? "—"}</td></tr>
                            <tr>
                                <th className={th}>Responsável pelos registros ambientais</th>
                                <td className={td} colSpan={3}>{registroProfissional}</td>
                            </tr>
                        </tbody>
                    </table>
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">2. Histórico de revisões</h2>
                    <p className="mb-2 text-[11px]">
                        Rastro das alterações do programa, com a data e o responsável por cada revisão (NR-01, item 1.5.7.3.2).
                    </p>
                    <table className="w-full border-collapse text-[11px]">
                        <thead>
                            <tr>
                                <th className={th}>Revisão</th>
                                <th className={th}>Data</th>
                                <th className={th}>Alteração</th>
                                <th className={th}>Motivo</th>
                                <th className={th}>Responsável</th>
                            </tr>
                        </thead>
                        <tbody>
                            {historico.map((h) => (
                                <tr key={h.numero}>
                                    <td className={`${td} text-center font-mono`}>{String(h.numero).padStart(2, "0")}</td>
                                    <td className={`${td} whitespace-nowrap`}>{h.data ? data(h.data) : "—"}</td>
                                    <td className={td}>{h.descricao}</td>
                                    <td className={td}>{ROTULO_MOTIVO_REVISAO[h.motivo]}</td>
                                    <td className={td}>{h.responsavel ?? "—"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">3. Responsabilidades</h2>
                    {RESPONSABILIDADES.map((r) => (
                        <ListaNormativa key={r.titulo} titulo={r.titulo} base={r.base} itens={r.itens} />
                    ))}
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">4. Termos e definições</h2>
                    <table className="w-full border-collapse text-[11px]">
                        <tbody>
                            {TERMOS_E_DEFINICOES.map((t) => (
                                <tr key={t.termo}>
                                    <th className={`${th} w-48`}>{t.termo}</th>
                                    <td className={td}>{t.definicao}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">5. Metodologia</h2>
                    <p className="whitespace-pre-line">{p.metodologia || "—"}</p>
                    <div className="mt-3 grid gap-4 md:grid-cols-[auto_1fr] print:grid-cols-[auto_1fr]">
                        <MatrizDeRisco celulas={riscosPorCelula(riscos)} impressao />
                        <table className="h-fit w-full border-collapse">
                            <thead><tr><th className={th}>Nível de risco</th><th className={th}>Critério</th></tr></thead>
                            <tbody>
                                {CLASSES.map((c) => (
                                    <tr key={c}>
                                        <td className={td}>
                                            <span className="rounded px-1.5 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: COR_CLASSE[c].fundo, color: COR_CLASSE[c].texto }}>
                                                {ROTULO_CLASSE[c]}
                                            </span>{" "}
                                            prioridade {PRIORIDADE_CLASSE[c]}
                                        </td>
                                        <td className={td}>{CRITERIO_CLASSE[c]}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className="mt-2 text-[11px]">
                        Hierarquia das medidas de prevenção (NR-01): {HIERARQUIA.map((h) => ROTULO_HIERARQUIA[h]).join(" → ")}.
                    </p>
                    <p className="mt-2 text-[11px]">
                        <span className="font-semibold">Técnicas e aparelhagem utilizadas:</span>{" "}
                        {tecnicas.length
                            ? tecnicas.join("; ")
                            : "a avaliação deste programa é qualitativa; nenhuma medição quantitativa foi registrada no inventário."}
                    </p>
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">6. Inventário de riscos</h2>
                    {p.ghes.length === 0 && <p>Nenhum grupo homogêneo cadastrado.</p>}
                    {p.ghes.map((g, i) => (
                        <div key={g.id} className="mb-4 break-inside-avoid">
                            <p className="mb-1 font-semibold">
                                GHE {String(i + 1).padStart(2, "0")} — {g.setor} / {g.cargo}
                                {g.numeroTrabalhadores !== null && <span className="font-normal"> · {g.numeroTrabalhadores} trabalhador(es)</span>}
                            </p>
                            {g.descricaoAtividades && <p className="mb-1 text-[11px]">Atividades: {g.descricaoAtividades}</p>}
                            <table className="w-full border-collapse text-[11px]">
                                <thead>
                                    <tr>
                                        <th className={th}>Tipo</th>
                                        <th className={th}>Perigo / agente</th>
                                        <th className={th}>Fonte</th>
                                        <th className={th}>Possíveis danos</th>
                                        <th className={th}>Exposição</th>
                                        <th className={th}>Avaliação</th>
                                        <th className={th}>P</th>
                                        <th className={th}>S</th>
                                        <th className={th}>Nível</th>
                                        <th className={th}>Controles existentes / EPI</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {g.riscos.map((r) => {
                                        const c = classeDoRisco(r);
                                        return (
                                            <tr key={r.id}>
                                                <td className={td}>{ROTULO_TIPO_RISCO[r.tipo]}</td>
                                                <td className={td}>{r.perigo}</td>
                                                <td className={td}>{r.fonteGeradora ?? "—"}</td>
                                                <td className={td}>{r.possiveisDanos ?? "—"}</td>
                                                <td className={td}>{ROTULO_EXPOSICAO[r.exposicao]}</td>
                                                <td className={td}>{r.avaliacaoQuantitativa ?? "Qualitativa"}</td>
                                                <td className={`${td} text-center`}>{r.probabilidade}</td>
                                                <td className={`${td} text-center`}>{r.severidade}</td>
                                                <td className={`${td} whitespace-nowrap font-semibold`} style={{ backgroundColor: COR_CLASSE[c].fundo, color: COR_CLASSE[c].texto }}>
                                                    {nivelDeRisco(r.probabilidade, r.severidade)} — {ROTULO_CLASSE[c]}
                                                </td>
                                                <td className={td}>{[r.medidasExistentes, r.episIndicados && `EPI: ${r.episIndicados}`].filter(Boolean).join(" · ") || "—"}</td>
                                            </tr>
                                        );
                                    })}
                                    {!g.riscos.length && <tr><td className={td} colSpan={10}>Nenhum risco identificado neste grupo.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    ))}
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">7. Equipamentos de proteção individual por função</h2>
                    <p className="mb-2 text-[11px]">
                        Uso obrigatório nas funções abaixo. A entrega é registrada em ficha individual, com o número do CA, a data e a
                        assinatura do trabalhador (NR-06, item 6.6.1 &quot;h&quot;); o EPI é substituído quando danificado ou vencido.
                    </p>
                    <table className="w-full border-collapse text-[11px]">
                        <thead>
                            <tr>
                                <th className={th}>Setor</th>
                                <th className={th}>Função</th>
                                <th className={th}>EPI de uso obrigatório</th>
                                <th className={th}>CA registrado</th>
                            </tr>
                        </thead>
                        <tbody>
                            {quadroEpi.map((q) => (
                                <tr key={`${q.setor}-${q.cargo}`}>
                                    <td className={td}>{q.setor}</td>
                                    <td className={td}>{q.cargo}</td>
                                    <td className={td}>{q.epis.length ? q.epis.join("; ") : "—"}</td>
                                    <td className={td}>{q.cas.length ? q.cas.join("; ") : "—"}</td>
                                </tr>
                            ))}
                            {!quadroEpi.length && <tr><td className={td} colSpan={4}>Nenhum grupo homogêneo cadastrado.</td></tr>}
                        </tbody>
                    </table>
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">8. Matriz de treinamentos</h2>
                    <p className="mb-2 text-[11px]">
                        Treinamentos exigidos para as funções deste estabelecimento. A carga horária indicada é a mínima da norma
                        que exige o treinamento; onde a norma não fixa carga, ela é definida pela organização conforme o risco da
                        atividade.
                    </p>
                    <table className="mb-3 w-full border-collapse text-[11px]">
                        <thead>
                            <tr>
                                <th className={th}>Público</th>
                                <th className={th}>Treinamento</th>
                                <th className={th}>Norma</th>
                                <th className={th}>Carga inicial</th>
                                <th className={th}>Reciclagem</th>
                                <th className={th}>Observações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {treinamentos.map((t) => (
                                <tr key={t.id}>
                                    <td className={td}>{t.publico}</td>
                                    <td className={td}>
                                        {t.titulo}
                                        {!t.obrigatorio && " (facultativo)"}
                                    </td>
                                    <td className={`${td} whitespace-nowrap`}>{t.norma ?? "—"}</td>
                                    <td className={td}>{t.cargaHorariaInicial ? `${t.cargaHorariaInicial} h` : "definida pela organização"}</td>
                                    <td className={td}>
                                        {t.periodicidade}
                                        {t.reciclagemMeses && t.cargaHorariaReciclagem ? ` · ${t.cargaHorariaReciclagem} h` : ""}
                                    </td>
                                    <td className={td}>{t.observacoes ?? "—"}</td>
                                </tr>
                            ))}
                            {!treinamentos.length && (
                                <tr><td className={td} colSpan={6}>Nenhum treinamento previsto na matriz deste programa.</td></tr>
                            )}
                        </tbody>
                    </table>
                    <ListaNormativa titulo={CAPACITACAO.titulo} base={CAPACITACAO.base} itens={CAPACITACAO.itens} />
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">9. Preparação para emergências</h2>
                    <ListaNormativa titulo={EMERGENCIA.titulo} base={EMERGENCIA.base} itens={EMERGENCIA.itens} />
                    <p className="font-semibold">Procedimentos de resposta aos cenários de emergência</p>
                    {p.planoEmergencia ? (
                        <p className="whitespace-pre-line">{p.planoEmergencia}</p>
                    ) : (
                        <p className="font-semibold">
                            PENDENTE — conteúdo obrigatório do PGR pela NR-01, item 1.5.6.1. O documento não deve ser emitido sem
                            esta seção.
                        </p>
                    )}
                    <p className="mt-2 font-semibold">Meios e recursos para primeiros socorros, encaminhamento e abandono</p>
                    {p.recursosEmergencia ? (
                        <p className="whitespace-pre-line">{p.recursosEmergencia}</p>
                    ) : (
                        <p className="font-semibold">PENDENTE — exigido pela NR-01, item 1.5.6.2 &quot;a&quot;.</p>
                    )}
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">10. Plano de ação</h2>
                    <table className="w-full border-collapse text-[11px]">
                        <thead>
                            <tr>
                                <th className={th}>Ação</th>
                                <th className={th}>Controle</th>
                                <th className={th}>Risco tratado</th>
                                <th className={th}>Responsável</th>
                                <th className={th}>Prazo</th>
                                <th className={th}>Situação</th>
                            </tr>
                        </thead>
                        <tbody>
                            {p.acoes.map((a) => (
                                <tr key={a.id}>
                                    <td className={td}>{a.descricao}</td>
                                    <td className={td}>{ROTULO_HIERARQUIA[a.hierarquia]}</td>
                                    <td className={td}>{a.risco ? `${a.risco.ghe.cargo} — ${a.risco.perigo}` : "Geral"}</td>
                                    <td className={td}>{a.responsavel ?? "—"}</td>
                                    <td className={td}>{a.prazo ? data(a.prazo) : "—"}</td>
                                    <td className={td}>{ROTULO_STATUS_ACAO[a.status]}</td>
                                </tr>
                            ))}
                            {!p.acoes.length && <tr><td className={td} colSpan={6}>Nenhuma ação registrada.</td></tr>}
                        </tbody>
                    </table>
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">11. Análise global do plano de ação</h2>
                    <p className="mb-2 text-[11px]">
                        Avaliação do cumprimento das medidas planejadas, exigida pela NR-01, item 1.5.4.4.5. Os números saem do próprio
                        plano desta revisão, na data de emissão deste documento.
                    </p>
                    <table className="mb-2 w-full border-collapse text-[11px]">
                        <thead>
                            <tr>
                                <th className={th}>Ações no plano</th>
                                <th className={th}>Concluídas</th>
                                <th className={th}>Em andamento</th>
                                <th className={th}>Não iniciadas</th>
                                <th className={th}>Canceladas</th>
                                <th className={th}>Com prazo vencido</th>
                                <th className={th}>Implementação</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td className={`${td} text-center`}>{analise.total}</td>
                                <td className={`${td} text-center`}>{analise.concluidas}</td>
                                <td className={`${td} text-center`}>{analise.emAndamento}</td>
                                <td className={`${td} text-center`}>{analise.pendentes}</td>
                                <td className={`${td} text-center`}>{analise.canceladas}</td>
                                <td className={`${td} text-center font-semibold`}>{analise.atrasadas}</td>
                                <td className={`${td} text-center font-semibold`}>{analise.percentual}%</td>
                            </tr>
                        </tbody>
                    </table>
                    <table className="mb-2 w-full border-collapse text-[11px]">
                        <thead>
                            <tr>
                                <th className={th} colSpan={HIERARQUIA.length}>
                                    Ações por nível da hierarquia de controle (NR-01, item 1.4.1 &quot;g&quot;)
                                </th>
                            </tr>
                            <tr>
                                {HIERARQUIA.map((h) => (
                                    <th key={h} className={th}>{ROTULO_HIERARQUIA[h]}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                {HIERARQUIA.map((h) => (
                                    <td key={h} className={`${td} text-center`}>{porHierarquia[h]}</td>
                                ))}
                            </tr>
                        </tbody>
                    </table>
                    <p>
                        <span className="font-semibold">Conclusão:</span> {analise.conclusao}
                    </p>
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">12. Programas e normas aplicáveis a este estabelecimento</h2>
                    <p className="mb-2 text-[11px]">
                        Relação obtida dos perigos efetivamente levantados no inventário: cada norma abaixo entrou porque há, neste
                        programa, um perigo que a torna exigível.
                    </p>
                    <table className="w-full border-collapse text-[11px]">
                        <thead>
                            <tr>
                                <th className={th}>Norma</th>
                                <th className={th}>Assunto</th>
                                <th className={th}>O que a organização deve manter</th>
                                <th className={th}>Por que se aplica</th>
                            </tr>
                        </thead>
                        <tbody>
                            {programas.map(({ programa, motivo }) => (
                                <tr key={programa.norma}>
                                    <td className={`${td} whitespace-nowrap font-semibold`}>{programa.norma}</td>
                                    <td className={td}>{programa.titulo}</td>
                                    <td className={td}>{programa.exigencia}</td>
                                    <td className={td}>{motivo}</td>
                                </tr>
                            ))}
                            {!programas.length && (
                                <tr><td className={td} colSpan={4}>Sem risco inventariado, nenhum programa específico foi identificado.</td></tr>
                            )}
                        </tbody>
                    </table>
                </section>

                <section className="break-inside-avoid">
                    <h2 className="mb-2 text-sm font-bold uppercase">13. Vigência, revisão e guarda dos registros</h2>
                    <ListaNormativa titulo={AVALIACAO_PERIODICA.titulo} base={AVALIACAO_PERIODICA.base} itens={AVALIACAO_PERIODICA.itens} />
                    <ListaNormativa titulo={REGISTRO_DE_DADOS.titulo} base={REGISTRO_DE_DADOS.base} itens={REGISTRO_DE_DADOS.itens} />
                </section>

                {p.observacoes && (
                    <section>
                        <h2 className="mb-2 text-sm font-bold uppercase">14. Observações</h2>
                        <p className="whitespace-pre-line">{p.observacoes}</p>
                    </section>
                )}

                <section className="grid grid-cols-2 gap-10 pt-12 text-center text-[11px] break-inside-avoid">
                    <div className="border-t border-black pt-1">
                        {p.responsavel?.nome ?? "Responsável técnico"}
                        <br />Responsável pela elaboração
                        {registroProfissional !== "—" && <><br /><span className="text-[10px]">{registroProfissional}</span></>}
                    </div>
                    <div className="border-t border-black pt-1">
                        {p.empresa.nome}
                        <br />Representante da organização
                    </div>
                </section>
                <p className="text-[10px] text-neutral-600">
                    {p.codigo} · revisão {String(p.revisao).padStart(2, "0")} · documento emitido em {data(agora)}. O conteúdo reflete o
                    inventário e o plano de ação desta revisão na data da emissão.
                </p>
            </article>
        </div>
    );
}
