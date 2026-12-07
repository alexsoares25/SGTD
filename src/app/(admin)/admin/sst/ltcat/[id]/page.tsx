import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { enderecoEmTexto } from "@/modules/engenharia/dominio";
import { buscarLtcat } from "@/modules/sst/ltcat/consultas";
import {
    enquadramentoDaFuncao,
    enquadramentoDoRisco,
    pendenciasDoLaudo,
    ROTULO_ENQUADRAMENTO,
    ROTULO_HABILITACAO,
    rotuloDoAgente,
    type SituacaoEnquadramento,
} from "@/modules/sst/ltcat/dominio";
import { ROTULO_EXPOSICAO } from "@/modules/sst/dominio";
import { Cabecalho, Cartao, data, FalhaDeCarga, Indicador, Selo, SeloStatusPgr } from "@/modules/sst/componentes/Pecas";
import { BotaoConclusaoProposta, BotaoExcluir, BotaoRevisao } from "@/modules/sst/ltcat/componentes/Botoes";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/ltcat", rotulo: "SST — LTCAT" };
const MIGRATION = "prisma/migrations_preparadas/20261206e_sst_ltcat";

const TOM: Record<SituacaoEnquadramento, "sucesso" | "neutro" | "alerta"> = {
    ENQUADRA: "sucesso",
    NAO_ENQUADRA: "neutro",
    DEPENDE_DE_AVALIACAO: "alerta",
};

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
    return (
        <div className="min-w-0">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-fg-faint">{rotulo}</dt>
            <dd className="mt-0.5 text-sm text-fg">{children || "—"}</dd>
        </div>
    );
}

export default async function LtcatPage({ params }: { params: Promise<{ id: string }> }) {
    const papel = await exigirPapel(PAPEIS_TECNICOS, "ver o LTCAT");
    const { id } = await params;

    let l: Awaited<ReturnType<typeof buscarLtcat>>;
    try {
        l = await buscarLtcat(decodeURIComponent(id));
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="LTCAT" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    if (!l) notFound();

    const ghes = l.pgr?.ghes ?? [];
    const riscos = ghes.flatMap((g) => g.riscos);
    const funcoes = ghes.map((g) => ({ ghe: g, enquadramento: enquadramentoDaFuncao(g.riscos) }));
    const enquadram = funcoes.filter((f) => f.enquadramento.situacao === "ENQUADRA").length;
    const dependem = funcoes.filter((f) => f.enquadramento.situacao === "DEPENDE_DE_AVALIACAO").length;
    const pendencias = pendenciasDoLaudo({ ...l, responsavelNome: l.responsavel?.nome }, riscos);

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`${l.empresa.nome} — ${l.estabelecimento}`}
                descricao={`${l.codigo} · revisão ${String(l.revisao).padStart(2, "0")}`}
                raiz={RAIZ}
                acoes={
                    <>
                        <SeloStatusPgr s={l.status} />
                        <Button asChild size="sm"><Link href={`/admin/sst/ltcat/${l.id}/documento`}>Documento LTCAT</Link></Button>
                        <BotaoConclusaoProposta id={l.id} jaTem={!!l.conclusao?.trim()} />
                        <BotaoRevisao id={l.id} revisao={l.revisao} />
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/ltcat/${l.id}/editar`}>Editar</Link></Button>
                        {papel === "ADMIN" && <BotaoExcluir id={l.id} codigo={l.codigo} />}
                    </>
                }
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="Funções avaliadas" valor={funcoes.length} />
                <Indicador rotulo="Enquadram" valor={enquadram} dica="exposição que enseja aposentadoria especial" tom={enquadram ? "sucesso" : "neutro"} />
                <Indicador rotulo="Dependem de avaliação" valor={dependem} tom={dependem ? "alerta" : "neutro"} />
                <Indicador rotulo="Pendências do laudo" valor={pendencias.length} tom={pendencias.length ? "perigo" : "sucesso"} />
            </div>

            {pendencias.length > 0 && (
                <Cartao titulo="Falta para emitir">
                    <ul className="space-y-1 text-sm text-warning">
                        {pendencias.map((p) => (
                            <li key={p.campo + p.mensagem}>• {p.mensagem}</li>
                        ))}
                    </ul>
                </Cartao>
            )}

            <div className="grid gap-6 xl:grid-cols-3">
                <Cartao titulo="Dados do laudo" className="xl:col-span-2">
                    <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        <div className="col-span-2">
                            <Dado rotulo="Cliente">
                                <Link href={`/admin/parceiros/${l.empresa.id}`} className="hover:text-accent hover:underline">{l.empresa.nome}</Link>
                                {l.empresa.cpfCnpj && <span className="text-fg-subtle"> · {l.empresa.cpfCnpj}</span>}
                            </Dado>
                        </div>
                        <div className="col-span-2">
                            <Dado rotulo="Endereço">{enderecoEmTexto(l.endereco ?? l.pgr?.endereco ?? l.empresa.endereco)}</Dado>
                        </div>
                        <Dado rotulo="Inventário avaliado">
                            {l.pgr ? (
                                <Link href={`/admin/sst/${l.pgr.id}`} className="font-mono text-xs hover:underline">
                                    {l.pgr.codigo} rev{String(l.pgr.revisao).padStart(2, "0")}
                                </Link>
                            ) : (
                                <Selo tom="perigo">sem PGR</Selo>
                            )}
                        </Dado>
                        <Dado rotulo="CNAE">{l.pgr?.cnae}</Dado>
                        <Dado rotulo="Grau de risco">{l.pgr?.grauRisco}</Dado>
                        <Dado rotulo="Riscos no inventário">{riscos.length}</Dado>
                        <div className="col-span-2">
                            <Dado rotulo="Assina">
                                {l.responsavel?.nome}
                                {l.habilitacao && <span className="block text-[11px] text-fg-faint">{ROTULO_HABILITACAO[l.habilitacao]}</span>}
                            </Dado>
                        </div>
                        <Dado rotulo="Registro">{l.registroConselho}</Dado>
                        <Dado rotulo="ART">{l.numeroArt}</Dado>
                        <div className="col-span-2">
                            <Dado rotulo="Período do levantamento">
                                {l.levantamentoInicio && l.levantamentoFim ? `${data(l.levantamentoInicio)} a ${data(l.levantamentoFim)}` : ""}
                            </Dado>
                        </div>
                        <Dado rotulo="Emissão">{l.dataEmissao ? data(l.dataEmissao) : ""}</Dado>
                        <Dado rotulo="Reavaliar até">{l.reavaliarAte ? data(l.reavaliarAte) : ""}</Dado>
                    </dl>
                    {l.conclusao && (
                        <div className="mt-4 border-t border-divider-soft pt-4">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-faint">Conclusão</p>
                            <p className="mt-1 whitespace-pre-wrap text-sm text-fg-subtle">{l.conclusao}</p>
                        </div>
                    )}
                </Cartao>

                <Cartao titulo="Enquadramento por função">
                    {funcoes.length ? (
                        <ul className="space-y-2">
                            {funcoes.map(({ ghe, enquadramento }) => (
                                <li key={ghe.id} className="border-b border-divider-soft pb-2 last:border-0 last:pb-0">
                                    <div className="flex items-start justify-between gap-2">
                                        <p className="min-w-0 text-sm text-fg">
                                            {ghe.setor} / {ghe.cargo}
                                        </p>
                                        <Selo tom={TOM[enquadramento.situacao]}>{ROTULO_ENQUADRAMENTO[enquadramento.situacao]}</Selo>
                                    </div>
                                    {enquadramento.agentes.length > 0 && (
                                        <p className="mt-0.5 text-[11px] text-fg-faint">por: {enquadramento.agentes.join("; ")}</p>
                                    )}
                                    {enquadramento.pendentes.length > 0 && (
                                        <p className="mt-0.5 text-[11px] text-warning">falta concluir: {enquadramento.pendentes.join("; ")}</p>
                                    )}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-fg-subtle">
                            Sem PGR ligado não há inventário para avaliar. Ligue um PGR na edição do laudo.
                        </p>
                    )}
                </Cartao>
            </div>

            <Cartao titulo="Caracterização da exposição, agente por agente">
                {ghes.length === 0 && <p className="text-sm text-fg-subtle">Nenhuma função no inventário.</p>}
                {ghes.map((g) => (
                    <div key={g.id} className="mb-4 last:mb-0">
                        <p className="mb-1 text-sm font-semibold text-fg">
                            {g.setor} / {g.cargo}
                            {g.numeroTrabalhadores !== null && <span className="font-normal text-fg-faint"> · {g.numeroTrabalhadores} trabalhador(es)</span>}
                        </p>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[820px] text-sm">
                                <thead>
                                    <tr className="border-b border-divider-soft text-left text-[11px] uppercase tracking-wider text-fg-faint">
                                        <th className="py-1.5 pr-3">Agente</th>
                                        <th className="py-1.5 pr-3">Exposição</th>
                                        <th className="py-1.5 pr-3">Avaliação</th>
                                        <th className="py-1.5 pr-3">Proteção</th>
                                        <th className="py-1.5 pr-3">Proposta</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-divider-soft">
                                    {g.riscos.map((r) => {
                                        const e = enquadramentoDoRisco(r);
                                        return (
                                            <tr key={r.id} className="align-top">
                                                <td className="py-2 pr-3">
                                                    {r.perigo}
                                                    <span className="block text-[11px] text-fg-faint">{rotuloDoAgente(r)}</span>
                                                </td>
                                                <td className="py-2 pr-3 text-xs text-fg-subtle">{ROTULO_EXPOSICAO[r.exposicao]}</td>
                                                <td className="py-2 pr-3 text-xs text-fg-subtle">
                                                    {r.tipoAvaliacaoAgente === "QUANTITATIVO"
                                                        ? `${r.intensidade ?? "—"}${r.limiteTolerancia !== null ? ` · LT ${r.limiteTolerancia}` : ""}`
                                                        : (r.tipoAvaliacaoAgente ?? "—")}
                                                    {r.tecnicaMedicao && <span className="block text-fg-faint">{r.tecnicaMedicao}</span>}
                                                </td>
                                                <td className="py-2 pr-3 text-xs text-fg-subtle">
                                                    {r.epcEficaz === true ? "EPC eficaz" : r.epcEficaz === false ? "EPC não eficaz" : "—"}
                                                    <span className="block">
                                                        {r.epiEficaz === true ? "EPI eficaz" : r.epiEficaz === false ? "EPI não eficaz" : "—"}
                                                    </span>
                                                </td>
                                                <td className="py-2 pr-3">
                                                    <Selo tom={TOM[e.situacao]}>{ROTULO_ENQUADRAMENTO[e.situacao]}</Selo>
                                                    <span className="mt-0.5 block text-[11px] text-fg-faint">{e.motivo}</span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {!g.riscos.length && (
                                        <tr>
                                            <td colSpan={5} className="py-2 text-sm text-fg-subtle">Nenhum risco nesta função.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ))}
            </Cartao>
        </div>
    );
}
