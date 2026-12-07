import Link from "next/link";
import { notFound } from "next/navigation";

import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { Selo } from "@/modules/qualidade/componentes/Selos";
import { Cabecalho, Cartao, data, FalhaDeCarga } from "@/modules/sst/componentes/Pecas";
import { BotaoApagarEvento, BotaoBaixarXml, SituacaoDoEvento } from "@/modules/sst/esocial/componentes/Eventos";
import { AvisoDeAssinatura, ROTULO_AMBIENTE_EVENTO, ROTULO_TIPO_EVENTO, SeloPrazo, SeloStatusEvento } from "@/modules/sst/esocial/componentes/Pecas";
import { buscarEvento } from "@/modules/sst/esocial/consultas";

export const dynamic = "force-dynamic";

const MIGRATION = "prisma/migrations_preparadas/20261206c_sst_esocial";

export default async function EventoEsocialPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver evento do eSocial");
    const { id } = await params;

    let evento: Awaited<ReturnType<typeof buscarEvento>>;
    try {
        evento = await buscarEvento(id);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="Evento do eSocial" raiz={{ href: "/admin/sst", rotulo: "SST" }} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    if (!evento) notFound();

    const agora = new Date();
    const arquivo = `${evento.tipo.replace("_", "-")}-${evento.idEvento}.xml`;

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={ROTULO_TIPO_EVENTO[evento.tipo]}
                descricao={`${evento.trabalhador.nome} — ${evento.empresa.nome}`}
                raiz={{ href: "/admin/sst", rotulo: "SST" }}
                trilha={{ href: `/admin/sst/esocial/cliente/${evento.empresa.id}`, rotulo: evento.empresa.nome }}
                acoes={
                    <>
                        <BotaoBaixarXml xml={evento.xml} nome={arquivo} />
                        <BotaoApagarEvento id={evento.id} idEvento={evento.idEvento} voltarPara={`/admin/sst/esocial/cliente/${evento.empresa.id}`} />
                    </>
                }
            />

            <div className="grid gap-4 lg:grid-cols-3">
                <Cartao titulo="Identificação" className="lg:col-span-2">
                    <dl className="grid gap-3 text-sm sm:grid-cols-2">
                        <div>
                            <dt className="text-xs text-fg-faint">Id do evento</dt>
                            <dd className="break-all font-mono text-xs text-fg">{evento.idEvento}</dd>
                        </div>
                        <div>
                            <dt className="text-xs text-fg-faint">Ambiente</dt>
                            <dd className="text-fg-subtle">{ROTULO_AMBIENTE_EVENTO[evento.ambiente] ?? evento.ambiente}</dd>
                        </div>
                        <div>
                            <dt className="text-xs text-fg-faint">Tipo de arquivo</dt>
                            <dd className="text-fg-subtle">
                                {evento.indicadorRetificacao === 2 ? (
                                    <>
                                        Retificação do recibo <span className="font-mono text-xs">{evento.numeroRecibo}</span>
                                    </>
                                ) : (
                                    "Original"
                                )}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs text-fg-faint">{evento.tipo === "S_2220" ? "ASO emitido em" : evento.tipo === "S_2210" ? "Data do acidente" : "Início da condição"}</dt>
                            <dd className="text-fg-subtle">{data(evento.asoEmitidoEm ?? evento.inicioDaCondicao ?? evento.cat?.dataAcidente ?? null)}</dd>
                        </div>
                        <div>
                            <dt className="text-xs text-fg-faint">Prazo de envio</dt>
                            <dd>
                                <SeloPrazo prazo={evento.prazoDeEnvio} pendente={evento.status === "GERADO"} agora={agora} />
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs text-fg-faint">Situação</dt>
                            <dd>
                                <SeloStatusEvento s={evento.status} />
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs text-fg-faint">Gerado em</dt>
                            <dd className="text-fg-subtle">
                                {data(evento.createdAt)}
                                {evento.geradoPor?.nome ? ` por ${evento.geradoPor.nome}` : ""}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs text-fg-faint">Versão do emissor</dt>
                            <dd className="text-fg-subtle">{evento.versaoProcesso}</dd>
                        </div>
                        {evento.pcmso ? (
                            <div>
                                <dt className="text-xs text-fg-faint">PCMSO</dt>
                                <dd>
                                    <Link href={`/admin/sst/pcmso/${evento.pcmso.id}`} className="text-fg hover:underline">
                                        {evento.pcmso.codigo}
                                    </Link>
                                </dd>
                            </div>
                        ) : null}
                        {evento.cat ? (
                            <div>
                                <dt className="text-xs text-fg-faint">CAT</dt>
                                <dd>
                                    <Link href={`/admin/sst/cat/${evento.cat.id}`} className="text-fg hover:underline">
                                        Abrir a CAT
                                    </Link>
                                </dd>
                            </div>
                        ) : null}
                        {evento.pgr ? (
                            <div>
                                <dt className="text-xs text-fg-faint">PGR</dt>
                                <dd>
                                    <Link href={`/admin/sst/${evento.pgr.id}`} className="text-fg hover:underline">
                                        {evento.pgr.codigo}
                                    </Link>
                                </dd>
                            </div>
                        ) : null}
                    </dl>
                    {evento.mensagemRetorno ? (
                        <p className="mt-3 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
                            {evento.mensagemRetorno}
                        </p>
                    ) : null}
                    {evento.reciboRetorno ? (
                        <p className="mt-3 text-xs text-fg-subtle">
                            Recibo devolvido pelo eSocial: <span className="font-mono">{evento.reciboRetorno}</span>. É ele que uma
                            retificação deste evento tem de informar em <code>nrRecibo</code>.
                        </p>
                    ) : null}
                </Cartao>

                <Cartao titulo="Situação do envio">
                    <SituacaoDoEvento
                        id={evento.id}
                        status={evento.status}
                        recibo={evento.reciboRetorno}
                        mensagem={evento.mensagemRetorno}
                    />
                </Cartao>
            </div>

            <AvisoDeAssinatura />

            <Cartao
                titulo="XML do evento"
                acao={<Selo tom="neutro">{evento.xml.length.toLocaleString("pt-BR")} caracteres</Selo>}
            >
                <pre className="max-h-[32rem] overflow-auto rounded-lg border border-divider bg-surface-2 p-3 text-[11px] leading-relaxed text-fg-subtle">
                    {evento.xml}
                </pre>
            </Cartao>
        </div>
    );
}
