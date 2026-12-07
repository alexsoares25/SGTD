import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { enderecoEmTexto } from "@/modules/engenharia/dominio";
import { buscarLip } from "@/modules/sst/lip/consultas";
import {
    acharAnexoNr15,
    acharAnexoNr16,
    avaliarNeutralizacao,
    concluirFuncao,
    enquadrarItem,
    PERCENTUAL_DO_GRAU,
    pendenciasDoLaudo,
    ROTULO_GRAU,
    ROTULO_HABILITACAO,
    type ItemAvaliado,
} from "@/modules/sst/lip/dominio";
import { ROTULO_EXPOSICAO } from "@/modules/sst/dominio";
import { Cabecalho, Cartao, data, FalhaDeCarga, Indicador, Selo, SeloStatusPgr } from "@/modules/sst/componentes/Pecas";
import { BotaoConclusaoProposta, BotaoExcluir, BotaoRemoverItem, BotaoRevisao, BotaoTrazerRiscos } from "@/modules/sst/lip/componentes/Botoes";
import { FormularioItem } from "@/modules/sst/lip/componentes/FormularioItem";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/lip", rotulo: "SST — LIP" };
const MIGRATION = "prisma/migrations_preparadas/20261206f_sst_lip";

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
    return (
        <div className="min-w-0">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-fg-faint">{rotulo}</dt>
            <dd className="mt-0.5 text-sm text-fg">{children || "—"}</dd>
        </div>
    );
}

export default async function LipPage({ params }: { params: Promise<{ id: string }> }) {
    const papel = await exigirPapel(PAPEIS_TECNICOS, "ver o LIP");
    const { id } = await params;

    let l: Awaited<ReturnType<typeof buscarLip>>;
    try {
        l = await buscarLip(decodeURIComponent(id));
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="LIP" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    if (!l) notFound();

    const apura = { insalubridade: l.apuraInsalubridade, periculosidade: l.apuraPericulosidade };
    const ghes = l.pgr?.ghes ?? [];

    // cada item periciado, já enquadrado, e o grupo homogêneo a que pertence
    const avaliados = l.itens.map((i) => ({
        item: i,
        gheId: i.risco.gheId,
        avaliado: {
            riscoId: i.riscoId,
            perigo: i.risco.perigo,
            enquadramento: enquadrarItem(i.risco, i),
        } satisfies ItemAvaliado,
        neutralizacao: avaliarNeutralizacao(i.risco),
    }));

    const funcoes = ghes.map((g) => ({
        ghe: g,
        itens: avaliados.filter((a) => a.gheId === g.id),
        conclusao: concluirFuncao(avaliados.filter((a) => a.gheId === g.id).map((a) => a.avaliado)),
    }));
    // item cujo risco não está em nenhum grupo do PGR ligado (PGR trocado depois)
    const orfaos = avaliados.filter((a) => !ghes.some((g) => g.id === a.gheId));

    const temMedicao = l.itens.some((i) => i.risco.tipoAvaliacaoAgente === "QUANTITATIVO");
    const pendencias = pendenciasDoLaudo(
        l,
        avaliados.map((a) => a.avaliado),
        temMedicao,
    );
    const insalubres = funcoes.filter((f) => (f.conclusao.percentual ?? 0) > 0).length;
    const perigosas = funcoes.filter((f) => f.conclusao.perigosa).length;

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`${l.empresa.nome} — ${l.estabelecimento}`}
                descricao={`${l.codigo} · revisão ${String(l.revisao).padStart(2, "0")}`}
                raiz={RAIZ}
                acoes={
                    <>
                        <SeloStatusPgr s={l.status} />
                        <Button asChild size="sm"><Link href={`/admin/sst/lip/${l.id}/documento`}>Documento LIP</Link></Button>
                        <BotaoTrazerRiscos id={l.id} jaTem={l.itens.length} />
                        <BotaoConclusaoProposta id={l.id} jaTem={!!l.conclusao?.trim()} />
                        <BotaoRevisao id={l.id} revisao={l.revisao} />
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/lip/${l.id}/editar`}>Editar</Link></Button>
                        {papel === "ADMIN" && <BotaoExcluir id={l.id} codigo={l.codigo} />}
                    </>
                }
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="Funções periciadas" valor={funcoes.length} />
                <Indicador rotulo="Insalubres" valor={insalubres} dica="adicional pela NR-15" tom={insalubres ? "alerta" : "neutro"} />
                <Indicador rotulo="Perigosas" valor={perigosas} dica="adicional de 30% pela NR-16" tom={perigosas ? "alerta" : "neutro"} />
                <Indicador rotulo="Pendências do laudo" valor={pendencias.length} tom={pendencias.length ? "perigo" : "sucesso"} />
            </div>

            {pendencias.length > 0 && (
                <Cartao titulo="Falta para emitir">
                    <ul className="space-y-1 text-sm text-warning">
                        {pendencias.map((p) => (
                            <li key={p}>• {p}</li>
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
                        <Dado rotulo="Inventário periciado">
                            {l.pgr ? (
                                <Link href={`/admin/sst/${l.pgr.id}`} className="font-mono text-xs hover:underline">
                                    {l.pgr.codigo} rev{String(l.pgr.revisao).padStart(2, "0")}
                                </Link>
                            ) : (
                                <Selo tom="perigo">sem PGR</Selo>
                            )}
                        </Dado>
                        <Dado rotulo="Apura">
                            <div className="flex flex-wrap gap-1">
                                {l.apuraInsalubridade && <Selo tom="neutro">NR-15</Selo>}
                                {l.apuraPericulosidade && <Selo tom="neutro">NR-16</Selo>}
                            </div>
                        </Dado>
                        <Dado rotulo="Agentes periciados">{l.itens.length}</Dado>
                        <Dado rotulo="Grau de risco">{l.pgr?.grauRisco}</Dado>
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

                <Cartao titulo="Adicional por função">
                    {funcoes.length ? (
                        <ul className="space-y-3">
                            {funcoes.map(({ ghe, conclusao }) => (
                                <li key={ghe.id} className="border-b border-divider-soft pb-3 last:border-0 last:pb-0">
                                    <div className="flex items-start justify-between gap-2">
                                        <p className="min-w-0 text-sm text-fg">
                                            {ghe.setor} / {ghe.cargo}
                                        </p>
                                        <div className="flex shrink-0 flex-wrap justify-end gap-1">
                                            {l.apuraInsalubridade && (
                                                <Selo tom={(conclusao.percentual ?? 0) > 0 ? "alerta" : "neutro"}>
                                                    {(conclusao.percentual ?? 0) > 0 ? `Insalubre ${conclusao.percentual}%` : "Não insalubre"}
                                                </Selo>
                                            )}
                                            {l.apuraPericulosidade && conclusao.perigosa && <Selo tom="alerta">Perigosa 30%</Selo>}
                                        </div>
                                    </div>
                                    {conclusao.porInsalubridade.length > 0 && (
                                        <p className="mt-0.5 text-[11px] text-fg-faint">
                                            grau {ROTULO_GRAU[conclusao.grau].toLowerCase()} por: {conclusao.porInsalubridade.join("; ")}
                                        </p>
                                    )}
                                    {conclusao.porPericulosidade.length > 0 && (
                                        <p className="mt-0.5 text-[11px] text-fg-faint">perigosa por: {conclusao.porPericulosidade.join("; ")}</p>
                                    )}
                                    {conclusao.haOpcao && (
                                        <p className="mt-0.5 text-[11px] text-fg-faint">
                                            Tem direito aos dois: o empregado opta por um (NR-16, item 16.2.1).
                                        </p>
                                    )}
                                    {conclusao.pendentes.length > 0 && (
                                        <p className="mt-0.5 text-[11px] text-warning">falta concluir: {conclusao.pendentes.join("; ")}</p>
                                    )}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-fg-subtle">
                            Sem PGR ligado não há inventário para periciar. Ligue um PGR na edição do laudo.
                        </p>
                    )}
                </Cartao>
            </div>

            <Cartao titulo="Perícia, agente por agente">
                <p className="mb-3 text-xs text-fg-subtle">
                    O anexo e o grau sugeridos vêm da norma — do quadro Graus de Insalubridade da NR-15 e, nos Anexos 13 e 14, da atividade
                    apontada. Quem assina confirma ou troca cada um.
                </p>
                {!l.itens.length ? (
                    <p className="text-sm text-fg-subtle">
                        Nenhum agente trazido ainda. Use “Trazer riscos do inventário”: o sistema cria um item por risco do PGR, já com a
                        proposta de enquadramento.
                    </p>
                ) : (
                    <div className="space-y-6">
                        {funcoes
                            .filter((f) => f.itens.length)
                            .map((f) => (
                                <section key={f.ghe.id}>
                                    <h3 className="mb-2 text-sm font-semibold text-fg">
                                        {f.ghe.setor} / {f.ghe.cargo}
                                        <span className="ml-2 text-[11px] font-normal text-fg-faint">{f.ghe.numeroTrabalhadores} trabalhador(es)</span>
                                    </h3>
                                    <ul className="space-y-3">
                                        {f.itens.map(({ item, avaliado, neutralizacao }) => {
                                            const a15 = acharAnexoNr15(item.anexoNr15);
                                            const a16 = acharAnexoNr16(item.anexoNr16);
                                            const ins = avaliado.enquadramento.insalubridade;
                                            const per = avaliado.enquadramento.periculosidade;
                                            return (
                                                <li key={item.id} className="rounded-xl border border-divider-soft p-3">
                                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="text-sm text-fg">{item.risco.perigo}</p>
                                                            <p className="text-[11px] text-fg-faint">
                                                                {ROTULO_EXPOSICAO[item.risco.exposicao]}
                                                                {item.risco.intensidade !== null && ` · medido ${item.risco.intensidade}`}
                                                                {item.risco.limiteTolerancia !== null && ` · LT ${item.risco.limiteTolerancia}`}
                                                                {a15 && ` · NR-15, Anexo ${a15.numero}`}
                                                                {a16 && ` · NR-16, Anexo ${a16.codigo}`}
                                                            </p>
                                                        </div>
                                                        <div className="flex shrink-0 flex-wrap justify-end gap-1">
                                                            {l.apuraInsalubridade && (
                                                                <Selo tom={ins.situacao === "INSALUBRE" ? "alerta" : ins.situacao === "PENDENTE" ? "perigo" : "neutro"}>
                                                                    {ins.situacao === "INSALUBRE"
                                                                        ? `Insalubre ${PERCENTUAL_DO_GRAU[ins.grau]}%`
                                                                        : ins.situacao === "PENDENTE"
                                                                          ? "Pendente"
                                                                          : "Não insalubre"}
                                                                </Selo>
                                                            )}
                                                            {l.apuraPericulosidade && <Selo tom={per.perigosa ? "alerta" : "neutro"}>{per.perigosa ? "Perigosa" : "Não perigosa"}</Selo>}
                                                        </div>
                                                    </div>
                                                    {l.apuraInsalubridade && <p className="mt-1 text-[11px] text-fg-subtle">{ins.motivo}</p>}
                                                    {l.apuraPericulosidade && per.motivo !== "Não enquadrado em anexo da NR-16." && (
                                                        <p className="mt-1 text-[11px] text-fg-subtle">{per.motivo}</p>
                                                    )}
                                                    {neutralizacao.faltam.length > 0 && !item.neutralizado && (
                                                        <p className="mt-1 text-[11px] text-warning">
                                                            Há EPI registrado como eficaz, mas a Súmula 289 do TST não aceita o simples
                                                            fornecimento: para neutralizar, falta comprovar {neutralizacao.faltam.join("; ")}.
                                                        </p>
                                                    )}
                                                    <details className="mt-2">
                                                        <summary className="cursor-pointer text-[11px] text-accent">Ajustar enquadramento</summary>
                                                        <div className="mt-3 border-t border-divider-soft pt-3">
                                                            <FormularioItem
                                                                apura={apura}
                                                                valores={{
                                                                    itemId: item.id,
                                                                    anexoNr15: item.anexoNr15,
                                                                    atividadeAnexo: item.atividadeAnexo,
                                                                    grau: item.grau,
                                                                    neutralizado: item.neutralizado,
                                                                    justificativaNeutra: item.justificativaNeutra,
                                                                    anexoNr16: item.anexoNr16,
                                                                    perigosa: item.perigosa,
                                                                    fundamentacao: item.fundamentacao,
                                                                }}
                                                            />
                                                            <div className="mt-2 flex justify-end">
                                                                <BotaoRemoverItem itemId={item.id} perigo={item.risco.perigo} />
                                                            </div>
                                                        </div>
                                                    </details>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </section>
                            ))}
                        {orfaos.length > 0 && (
                            <section>
                                <h3 className="mb-2 text-sm font-semibold text-warning">Agentes de outro inventário</h3>
                                <p className="mb-2 text-[11px] text-fg-subtle">
                                    Estes itens vieram de riscos que não estão no PGR ligado agora. Confira o PGR do laudo ou retire-os da
                                    perícia.
                                </p>
                                <ul className="space-y-1 text-sm text-fg-subtle">
                                    {orfaos.map((o) => (
                                        <li key={o.item.id} className="flex items-center justify-between gap-2">
                                            <span>{o.item.risco.perigo}</span>
                                            <BotaoRemoverItem itemId={o.item.id} perigo={o.item.risco.perigo} />
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}
                    </div>
                )}
            </Cartao>
        </div>
    );
}
