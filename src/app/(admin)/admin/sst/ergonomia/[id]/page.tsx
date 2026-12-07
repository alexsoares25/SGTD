import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { enderecoEmTexto } from "@/modules/engenharia/dominio";
import { ROTULO_CLASSE } from "@/modules/sst/dominio";
import { avaliarErgonomia } from "@/modules/sst/ergonomia/avaliacao";
import { buscarErgonomia, dadosDaSituacao } from "@/modules/sst/ergonomia/consultas";
import { ABORDAGENS, ROTULO_ABORDAGEM, ROTULO_GATILHO, ROTULO_PORTE, ROTULO_TIPO } from "@/modules/sst/ergonomia/dominio";
import { BotaoExcluir, BotaoLevarAoInventario, BotaoRemoverSituacao, BotaoRevisao, BotaoTrazerGrupos } from "@/modules/sst/ergonomia/componentes/Botoes";
import { FormularioSituacao, SITUACAO_NOVA, type ValoresDaSituacao } from "@/modules/sst/ergonomia/componentes/FormularioSituacao";
import { FormularioVerificacao } from "@/modules/sst/ergonomia/componentes/FormularioVerificacao";
import { Cabecalho, Cartao, data, FalhaDeCarga, Indicador, Selo, SeloStatusPgr } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/ergonomia", rotulo: "SST — Ergonomia" };
const MIGRATION = "prisma/migrations_preparadas/20261206g_sst_ergonomia";

const TOM_CLASSE = { TRIVIAL: "neutro", TOLERAVEL: "neutro", MODERADO: "alerta", SUBSTANCIAL: "perigo", INTOLERAVEL: "perigo" } as const;

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
    return (
        <div className="min-w-0">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-fg-faint">{rotulo}</dt>
            <dd className="mt-0.5 text-sm text-fg">{children || "—"}</dd>
        </div>
    );
}

export default async function ErgonomiaPage({ params }: { params: Promise<{ id: string }> }) {
    const papel = await exigirPapel(PAPEIS_TECNICOS, "ver a AEP/AET");
    const { id } = await params;

    let e: Awaited<ReturnType<typeof buscarErgonomia>>;
    try {
        e = await buscarErgonomia(decodeURIComponent(id));
    } catch (erro) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="AEP / AET" raiz={RAIZ} />
                <FalhaDeCarga erro={erro} migration={MIGRATION} />
            </div>
        );
    }
    if (!e) notFound();

    const av = avaliarErgonomia(e);
    const aet = e.tipo === "AET";
    const grupos = (e.pgr?.ghes ?? []).map((g) => ({ id: g.id, rotulo: `${g.setor} / ${g.cargo}` }));
    const obrigatorias = av.pendencias.filter((p) => p.gravidade === "obrigatoria");
    const recomendadas = av.pendencias.filter((p) => p.gravidade === "recomendada");

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`${e.empresa.nome} — ${e.estabelecimento}`}
                descricao={`${e.codigo} · ${ROTULO_TIPO[e.tipo]} · revisão ${String(e.revisao).padStart(2, "0")}`}
                raiz={RAIZ}
                acoes={
                    <>
                        <SeloStatusPgr s={e.status} />
                        <Button asChild size="sm"><Link href={`/admin/sst/ergonomia/${e.id}/documento`}>Documento {e.tipo}</Link></Button>
                        <BotaoTrazerGrupos id={e.id} jaTem={e.situacoes.length} />
                        <BotaoRevisao id={e.id} revisao={e.revisao} />
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/ergonomia/${e.id}/editar`}>Editar</Link></Button>
                        {papel === "ADMIN" && <BotaoExcluir id={e.id} codigo={e.codigo} aet={aet} />}
                    </>
                }
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="Situações avaliadas" valor={e.situacoes.length} />
                <Indicador rotulo="Requisitos não atendidos" valor={av.totais.naoAtende} tom={av.totais.naoAtende ? "alerta" : "neutro"} dica="viram ações no plano do PGR" />
                <Indicador rotulo="Requisitos a avaliar" valor={av.totais.naoAvaliado} tom={av.totais.naoAvaliado ? "perigo" : "sucesso"} />
                <Indicador rotulo="Pendências obrigatórias" valor={obrigatorias.length} tom={obrigatorias.length ? "perigo" : "sucesso"} />
            </div>

            {(obrigatorias.length > 0 || recomendadas.length > 0) && (
                <Cartao titulo="Falta para emitir">
                    {obrigatorias.length > 0 && (
                        <ul className="space-y-1 text-sm text-warning">
                            {obrigatorias.map((p) => <li key={p.texto}>• {p.texto}</li>)}
                        </ul>
                    )}
                    {recomendadas.length > 0 && (
                        <>
                            <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-fg-faint">Recomendado (não é exigência da norma)</p>
                            <ul className="mt-1 space-y-1 text-sm text-fg-subtle">
                                {recomendadas.map((p) => <li key={p.texto}>• {p.texto}</li>)}
                            </ul>
                        </>
                    )}
                </Cartao>
            )}

            <div className="grid gap-6 xl:grid-cols-3">
                <Cartao titulo="Dados do documento" className="xl:col-span-2">
                    <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        <div className="col-span-2">
                            <Dado rotulo="Cliente">
                                <Link href={`/admin/parceiros/${e.empresa.id}`} className="hover:text-accent hover:underline">{e.empresa.nome}</Link>
                                {e.empresa.cpfCnpj && <span className="text-fg-subtle"> · {e.empresa.cpfCnpj}</span>}
                            </Dado>
                        </div>
                        <div className="col-span-2">
                            <Dado rotulo="Endereço">{enderecoEmTexto(e.pgr?.endereco ?? e.empresa.endereco)}</Dado>
                        </div>
                        <Dado rotulo="PGR">
                            {e.pgr ? (
                                <Link href={`/admin/sst/${e.pgr.id}`} className="font-mono text-xs hover:underline">{e.pgr.codigo} rev{String(e.pgr.revisao).padStart(2, "0")}</Link>
                            ) : (
                                <Selo tom="alerta">sem PGR</Selo>
                            )}
                        </Dado>
                        <Dado rotulo="Porte">{ROTULO_PORTE[e.porte]}</Dado>
                        <Dado rotulo="Grau de risco">{e.pgr?.grauRisco}</Dado>
                        <Dado rotulo="Empregados">{e.numeroEmpregados}</Dado>
                        <div className="col-span-2">
                            <Dado rotulo="Elaborado por">
                                {e.elaboradoPor}
                                {e.formacao && <span className="block text-[11px] text-fg-faint">{e.formacao}</span>}
                            </Dado>
                        </div>
                        <Dado rotulo="Registro">{e.registroProfissional}</Dado>
                        <Dado rotulo="Emissão">{e.dataEmissao ? data(e.dataEmissao) : ""}</Dado>
                        <div className="col-span-2">
                            <Dado rotulo="Período da avaliação">
                                {e.avaliacaoInicio && e.avaliacaoFim ? `${data(e.avaliacaoInicio)} a ${data(e.avaliacaoFim)}` : ""}
                            </Dado>
                        </div>
                        <Dado rotulo="Reavaliar até">{e.reavaliarAte ? data(e.reavaliarAte) : ""}</Dado>
                        <Dado rotulo="Abordagem">{ABORDAGENS.filter((a) => e.abordagens.includes(a)).map((a) => ROTULO_ABORDAGEM[a]).join(", ")}</Dado>
                        <div className="col-span-2">
                            <Dado rotulo="Trabalhadores ouvidos (17.3.8)">
                                {e.trabalhadoresOuvidos ? <Selo tom="sucesso">sim</Selo> : <Selo tom="alerta">não registrado</Selo>}
                                {e.ouvidosDescricao && <span className="mt-1 block text-[11px] text-fg-subtle">{e.ouvidosDescricao}</span>}
                            </Dado>
                        </div>
                        {av.guardarAte && <Dado rotulo="Guardar até (17.3.7)">{data(av.guardarAte)}</Dado>}
                    </dl>
                    {e.conclusao && (
                        <div className="mt-4 border-t border-divider-soft pt-4">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-faint">Conclusão</p>
                            <p className="mt-1 whitespace-pre-wrap text-sm text-fg-subtle">{e.conclusao}</p>
                        </div>
                    )}
                </Cartao>

                <Cartao titulo={aet ? "A AET é exigida?" : "AEP e AET"}>
                    {aet ? (
                        <div className="space-y-2 text-sm">
                            <Selo tom={av.exigencia.situacao === "EXIGIDA" ? "alerta" : av.exigencia.situacao === "DISPENSADA" ? "neutro" : "info"}>
                                {av.exigencia.situacao === "EXIGIDA" ? "Exigida" : av.exigencia.situacao === "DISPENSADA" ? "Dispensada" : "Sem gatilho"}
                            </Selo>
                            <p className="text-fg-subtle">{av.exigencia.motivo}</p>
                            {e.gatilhos.length > 0 && (
                                <ul className="space-y-0.5 text-[11px] text-fg-faint">
                                    {e.gatilhos.map((g) => <li key={g}>• {ROTULO_GATILHO[g]}</li>)}
                                </ul>
                            )}
                            {e.gatilhoDescricao && <p className="text-[11px] text-fg-subtle">{e.gatilhoDescricao}</p>}
                        </div>
                    ) : (
                        <p className="text-sm text-fg-subtle">
                            A AEP vale para toda situação de trabalho que exija adaptação ao trabalhador. Se uma situação mostrar inadequação,
                            se o PCMSO sugerir ou se um acidente/doença apontar causa no trabalho, a norma manda aprofundar com uma AET
                            (item 17.3.2) — crie uma AET para o mesmo cliente.
                        </p>
                    )}
                </Cartao>
            </div>

            <Cartao titulo="Situações de trabalho">
                <p className="mb-3 text-xs text-fg-subtle">
                    Cada situação reúne as medições, a verificação dos requisitos da NR-17 e a classificação de risco. Onde a norma fixa número
                    (60 cm, 65 dB(A), 18 a 25 °C, jornada e pausas do teleatendimento) o resultado sai da medição.
                </p>

                {!e.situacoes.length ? (
                    <p className="text-sm text-fg-subtle">
                        Nenhuma situação ainda. {e.pgr ? "Use “Trazer grupos do PGR” ou crie uma abaixo." : "Crie uma abaixo ou ligue um PGR na edição."}
                    </p>
                ) : (
                    <ul className="space-y-4">
                        {av.situacoes.map(({ situacao: s, linhas, resumo, classe }) => {
                            const valores: ValoresDaSituacao = { ...SITUACAO_NOVA, ...dadosDaSituacao(s), situacaoId: s.id, gheId: s.gheId, nome: s.nome, descricao: s.descricao, trabalhadoresExpostos: s.trabalhadoresExpostos, medidasDescricao: s.medidasDescricao, probabilidade: s.probabilidade, severidade: s.severidade, diagnostico: s.diagnostico, recomendacoes: s.recomendacoes };
                            return (
                                <li key={s.id} className="rounded-xl border border-divider-soft p-4">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-fg">{s.nome}</p>
                                            <p className="text-[11px] text-fg-faint">
                                                {s.ghe ? `${s.ghe.setor} / ${s.ghe.cargo}` : "sem grupo do PGR"}
                                                {s.trabalhadoresExpostos !== null && ` · ${s.trabalhadoresExpostos} trabalhador(es)`}
                                                {s.teleatendimento && " · teleatendimento"}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 flex-wrap justify-end gap-1">
                                            <Selo tom="sucesso">{resumo.atende} atende</Selo>
                                            <Selo tom={resumo.naoAtende ? "perigo" : "neutro"}>{resumo.naoAtende} não atende</Selo>
                                            <Selo tom={resumo.naoAvaliado ? "alerta" : "neutro"}>{resumo.naoAvaliado} a avaliar</Selo>
                                            {classe && <Selo tom={TOM_CLASSE[classe]}>Risco {ROTULO_CLASSE[classe].toLowerCase()}</Selo>}
                                            {s.riscoId && <Selo tom="info">no inventário</Selo>}
                                        </div>
                                    </div>

                                    {resumo.naoAtende > 0 && (
                                        <ul className="mt-2 space-y-0.5 text-[11px] text-danger">
                                            {linhas.filter((l) => l.resultado.resultado === "NAO_ATENDE").map((l) => (
                                                <li key={l.item.chave}>• {l.item.norma}{l.resultado.motivo ? ` — ${l.resultado.motivo}` : ""}</li>
                                            ))}
                                        </ul>
                                    )}

                                    <div className="mt-3 flex flex-wrap items-center gap-3">
                                        {e.pgr && <BotaoLevarAoInventario situacaoId={s.id} jaLevada={!!s.riscoId} />}
                                        <BotaoRemoverSituacao situacaoId={s.id} nome={s.nome} />
                                    </div>

                                    <details className="mt-3">
                                        <summary className="cursor-pointer text-[11px] text-accent">Dados e medições da situação</summary>
                                        <div className="mt-3 border-t border-divider-soft pt-3">
                                            <FormularioSituacao key={s.updatedAt.toISOString()} ergonomiaId={e.id} valores={valores} grupos={grupos} comPgr={!!e.pgr} />
                                        </div>
                                    </details>
                                    <details className="mt-2">
                                        <summary className="cursor-pointer text-[11px] text-accent">Verificar os requisitos da NR-17 ({resumo.aplicaveis} aplicáveis)</summary>
                                        <div className="mt-3 border-t border-divider-soft pt-3">
                                            <FormularioVerificacao key={linhas.map((l) => l.resultado.resultado[0]).join("")} situacaoId={s.id} linhas={linhas} />
                                        </div>
                                    </details>
                                </li>
                            );
                        })}
                    </ul>
                )}

                <details className="mt-4 rounded-xl border border-dashed border-divider p-3">
                    <summary className="cursor-pointer text-sm font-medium text-accent">Nova situação de trabalho</summary>
                    <div className="mt-3 border-t border-divider-soft pt-3">
                        <FormularioSituacao ergonomiaId={e.id} valores={SITUACAO_NOVA} grupos={grupos} comPgr={!!e.pgr} />
                    </div>
                </details>
            </Cartao>
        </div>
    );
}
