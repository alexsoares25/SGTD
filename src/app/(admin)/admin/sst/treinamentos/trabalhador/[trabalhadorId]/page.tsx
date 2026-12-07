import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { historicoDoTrabalhador, pendenciasDe, situacaoDoRegistro } from "@/modules/sst/treinamentos/consultas";
import { ROTULO_ESTADO_EXIGIDO, ROTULO_MODALIDADE, ROTULO_MOTIVO_EVENTUAL, ROTULO_SITUACAO, ROTULO_TIPO, type EstadoDoExigido } from "@/modules/sst/treinamentos/dominio";
import { BotaoExcluirTreinamento } from "@/modules/sst/treinamentos/componentes/Botoes";
import { FormularioTreinamento } from "@/modules/sst/treinamentos/componentes/FormularioTreinamento";
import { Cabecalho, Cartao, data, FalhaDeCarga, paraCampoDeData, Selo } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

const MIGRATION = "prisma/migrations_preparadas/20261206j_sst_treinamentos";
const TOM: Record<EstadoDoExigido, "sucesso" | "alerta" | "perigo"> = { EM_DIA: "sucesso", VENCE_LOGO: "alerta", VENCIDO: "perigo", SEM_REGISTRO: "perigo" };

export default async function TreinamentosDoTrabalhadorPage({ params }: { params: Promise<{ trabalhadorId: string }> }) {
    const papel = await exigirPapel(PAPEIS_TECNICOS, "ver os treinamentos do trabalhador");
    const { trabalhadorId } = await params;
    const tid = decodeURIComponent(trabalhadorId);
    const podeApagar = (PAPEIS_QUE_APAGAM as readonly string[]).includes(papel);

    let h: Awaited<ReturnType<typeof historicoDoTrabalhador>>;
    try {
        h = await historicoDoTrabalhador(tid);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="Treinamentos" raiz={{ href: "/admin/sst/treinamentos", rotulo: "SST — Treinamentos" }} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    if (!h) notFound();
    const t = h.trabalhador;

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={t.nome}
                descricao={`${t.empresa.nome} · ${[t.cargo, t.setor].filter(Boolean).join(" — ") || "sem cargo"} · treinamentos`}
                raiz={{ href: "/admin/sst/treinamentos", rotulo: "SST — Treinamentos" }}
                trilha={{ href: `/admin/sst/trabalhadores/${t.id}`, rotulo: "Trabalhador" }}
            />

            {t.ghe ? (
                <Cartao titulo={`Programa de treinamento do PGR — ${t.ghe.setor} / ${t.ghe.cargo}`}>
                    {h.conformidade.length ? (
                        <ul className="space-y-2">
                            {h.conformidade.map((l) => (
                                <li key={l.treinamentoId} className="flex flex-wrap items-center gap-2 text-sm text-fg-subtle">
                                    <span>{l.titulo}</span>
                                    <Selo tom={TOM[l.estado]}>{ROTULO_ESTADO_EXIGIDO[l.estado]}</Selo>
                                    {l.venceEm && <span className="text-xs text-fg-faint">válido até {data(l.venceEm)}</span>}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-fg-subtle">O programa de treinamento do PGR não tem item obrigatório para este grupo.</p>
                    )}
                </Cartao>
            ) : (
                <p className="rounded-xl border border-divider bg-surface-1 p-3 text-xs text-fg-subtle">
                    Trabalhador sem grupo do PGR: não há como cruzar com o programa de treinamento. Vincule-o ao grupo no cadastro.
                </p>
            )}

            <Cartao>
                <FormularioTreinamento
                    trabalhadorId={t.id}
                    programa={h.programa.map((p) => ({ id: p.id, titulo: p.titulo, norma: p.norma, cargaHoraria: p.cargaHoraria, reciclagemMeses: p.reciclagemMeses }))}
                    dataAdmissao={t.dataAdmissao ? paraCampoDeData(t.dataAdmissao) : null}
                />
            </Cartao>

            <Cartao titulo="Histórico">
                {h.registros.length === 0 ? (
                    <EmptyState icon="search" title="Nenhum treinamento" description="Registre acima cada treinamento realizado. A capacitação deve constar nos documentos funcionais do empregado (NR-01, 1.7.4)." />
                ) : (
                    <ul className="divide-y divide-divider-soft">
                        {h.registros.map((r) => {
                            const { situacao, venceEm } = situacaoDoRegistro(r, h.hoje);
                            const pend = pendenciasDe(r);
                            return (
                                <li key={r.id} className="space-y-2 py-4 first:pt-0 last:pb-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-medium text-fg">{r.titulo}</span>
                                        {r.norma && <span className="font-mono text-xs text-fg-subtle">{r.norma}</span>}
                                        <Selo tom="neutro">{ROTULO_TIPO[r.tipo]}</Selo>
                                        <Selo tom={situacao === "VENCIDO" ? "perigo" : situacao === "VENCE_LOGO" ? "alerta" : situacao === "EM_DIA" ? "sucesso" : "neutro"}>{ROTULO_SITUACAO[situacao]}</Selo>
                                    </div>
                                    <p className="text-xs text-fg-subtle">
                                        Realizado em {data(r.dataRealizacao)}
                                        {r.cargaHoraria ? ` · ${r.cargaHoraria} h` : ""}
                                        {r.modalidade ? ` · ${ROTULO_MODALIDADE[r.modalidade]}` : ""}
                                        {venceEm ? ` · válido até ${data(venceEm)}` : ""}
                                        {r.aproveitamentoData ? ` · aproveita conteúdo de ${data(r.aproveitamentoData)}` : ""}
                                    </p>
                                    {r.motivoEventual && <p className="text-xs text-fg-subtle">Motivo: {ROTULO_MOTIVO_EVENTUAL[r.motivoEventual]}</p>}
                                    {pend.length > 0 && (
                                        <details className="text-xs text-warning">
                                            <summary className="cursor-pointer">{pend.length} pendência(s) no certificado</summary>
                                            <ul className="mt-1 space-y-0.5">{pend.map((p) => <li key={p}>• {p}</li>)}</ul>
                                        </details>
                                    )}
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/treinamentos/certificado/${r.id}`}>Certificado</Link></Button>
                                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/treinamentos/trabalhador/${t.id}/${r.id}`}>Editar</Link></Button>
                                        {podeApagar && <BotaoExcluirTreinamento id={r.id} />}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </Cartao>
        </div>
    );
}
