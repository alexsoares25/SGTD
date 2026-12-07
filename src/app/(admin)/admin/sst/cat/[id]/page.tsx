import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, papelAtual } from "@/modules/auth/permissoes";
import { buscarCat, dadosParaS2210 } from "@/modules/sst/cat/consultas";
import {
    montarS2210,
    prazoDaCat,
    ROTULO_INICIATIVA,
    ROTULO_LATERALIDADE,
    ROTULO_SITUACAO_CAT,
    ROTULO_TIPO_ACIDENTE,
    ROTULO_TIPO_CAT,
    ROTULO_TIPO_LOCAL,
    type SituacaoDaCat,
} from "@/modules/sst/cat/dominio";
import { agenteCausador, naturezaDaLesao, parteDoCorpo, situacaoGeradora, tipoDeLogradouro } from "@/modules/sst/cat/tabelas";
import { BotaoExcluirCat, GerarEventoCat } from "@/modules/sst/cat/componentes/Botoes";
import { Cabecalho, Cartao, data, FalhaDeCarga, Selo } from "@/modules/sst/componentes/Pecas";
import { SeloPrazo, SeloStatusEvento } from "@/modules/sst/esocial/componentes/Pecas";

export const dynamic = "force-dynamic";

const MIGRATION = "prisma/migrations_preparadas/20261206l_sst_cat";
const TOM: Record<SituacaoDaCat, "neutro" | "alerta" | "info" | "sucesso" | "perigo"> = {
    SEM_EVENTO: "alerta",
    A_ASSINAR: "info",
    TRANSMITIDA: "info",
    ACEITA: "sucesso",
    REJEITADA: "perigo",
};

function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
    return (
        <div>
            <dt className="text-[11px] uppercase tracking-wider text-fg-faint">{rotulo}</dt>
            <dd className="mt-0.5 text-sm text-fg">{children ?? "—"}</dd>
        </div>
    );
}
const hhmm = (h: string | null) => (h && h.length === 4 ? `${h.slice(0, 2)}:${h.slice(2)}` : (h ?? "—"));
const simNao = (v: boolean | null) => (v === null ? "não informado" : v ? "Sim" : "Não");
const ITEM = (c: { codigo: string; descricao: string } | null | undefined, codigo: string | null) =>
    codigo ? (c ? `${c.descricao} (${codigo})` : `${codigo} — código fora das tabelas`) : null;

export default async function CatPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver CAT");
    const { id } = await params;

    let c: Awaited<ReturnType<typeof buscarCat>>;
    try {
        c = await buscarCat(id);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="CAT" raiz={{ href: "/admin/sst/cat", rotulo: "SST — CAT" }} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    if (!c) notFound();

    const papel = await papelAtual();
    const podeApagar = !!papel && PAPEIS_QUE_APAGAM.includes(papel);
    const agora = new Date();

    // a conferência roda com os dados atuais: é a lista do que falta para gerar
    const dados = await dadosParaS2210(c.id);
    const conferencia = dados ? montarS2210(dados) : null;
    const prazo = prazoDaCat(c);
    const ultimoEvento = c.eventos[0] ?? null;
    const aceito = c.eventos.find((e) => e.status === "ACEITO" && e.reciboRetorno) ?? null;
    const evento_em_aberto = c.eventos.some((e) => e.status !== "REJEITADO" && e.status !== "ACEITO");
    const alteradaDepois = !!ultimoEvento && c.updatedAt.getTime() > ultimoEvento.createdAt.getTime() + 1000;
    const t = c.trabalhador;
    const precisaS2230 = c.houveAfastamento === true || c.afastamento === true;

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`CAT — ${t.nome}`}
                descricao={`${t.empresa.nome} · ${ROTULO_TIPO_ACIDENTE[c.tipoAcidente]} de ${data(c.dataAcidente)} · CAT ${ROTULO_TIPO_CAT[c.tipoCat].toLowerCase()}`}
                raiz={{ href: "/admin/sst/cat", rotulo: "SST — CAT" }}
                acoes={
                    <>
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/cat/${c.id}/documento`}>Documento da CAT</Link></Button>
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/cat/${c.id}/editar`}>Editar</Link></Button>
                        {podeApagar && <BotaoExcluirCat id={c.id} rotulo={t.nome} />}
                    </>
                }
            />

            <Cartao titulo="Situação no eSocial">
                <div className="flex flex-wrap items-center gap-3 text-sm">
                    <Selo tom={TOM[c.situacao]}>{ROTULO_SITUACAO_CAT[c.situacao]}</Selo>
                    <span className="text-fg-subtle">
                        Prazo do S-2210:{" "}
                        {prazo ? (
                            <SeloPrazo prazo={prazo} pendente={c.situacao === "SEM_EVENTO" || c.situacao === "A_ASSINAR"} agora={agora} />
                        ) : (
                            "a reabertura não tem prazo fixado no manual"
                        )}
                    </span>
                    {c.recibo ? (
                        <span className="text-fg-subtle">
                            Número da CAT (recibo): <span className="font-mono text-xs text-fg">{c.recibo}</span>
                        </span>
                    ) : (
                        <span className="text-fg-subtle">O número da CAT é o recibo do evento aceito; ainda não há.</span>
                    )}
                </div>
                {prazo && (
                    <p className="mt-2 text-xs text-fg-faint">
                        {c.obito
                            ? "Em caso de morte, a comunicação é de imediato."
                            : "A comunicação é registrada até o primeiro dia útil seguinte ao do acidente; feriado estadual e municipal não entra neste cálculo."}
                    </p>
                )}
                {precisaS2230 && (
                    <p className="mt-3 rounded-lg border border-info/30 bg-info/10 p-3 text-xs text-fg-subtle">
                        Houve afastamento: o declarante também tem de enviar o S-2230 (afastamento temporário) — MOS, item 7.1 do S-2210. O S-2230 ainda não é gerado por este sistema.
                    </p>
                )}
                {alteradaDepois && (
                    <p className="mt-3 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
                        Os dados da CAT foram alterados depois do último evento gerado. Gere o evento de novo (ou a retificação, se o anterior já foi aceito).
                    </p>
                )}

                {conferencia && conferencia.pendencias.length > 0 ? (
                    <div className="mt-4">
                        <p className="text-sm font-medium text-fg">Pendências para gerar o evento ({conferencia.pendencias.length})</p>
                        <ul className="mt-2 space-y-1 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
                            {conferencia.pendencias.map((p) => (
                                <li key={`${p.campo}-${p.mensagem}`}>
                                    <span className="font-mono">{p.campo}</span> — {p.mensagem}
                                </li>
                            ))}
                        </ul>
                        <p className="mt-2 text-xs text-fg-faint">
                            O evento incompleto não é gerado: o eSocial rejeitaria o arquivo inteiro. <Link href={`/admin/sst/cat/${c.id}/editar`} className="underline">Completar os dados</Link>.
                        </p>
                    </div>
                ) : (
                    <p className="mt-4 text-sm text-fg-subtle">Nenhuma pendência: os dados passam nas regras do leiaute S-1.3.</p>
                )}

                <div className="mt-4">
                    <GerarEventoCat
                        catId={c.id}
                        reciboParaRetificar={aceito?.reciboRetorno ?? null}
                        bloqueado={(conferencia?.pendencias.length ?? 1) > 0 || evento_em_aberto}
                    />
                    {evento_em_aberto && <p className="text-xs text-fg-faint">Há um evento gerado aguardando assinatura ou resposta. Atualize a situação dele antes de gerar outro.</p>}
                </div>
            </Cartao>

            {c.eventos.length > 0 && (
                <Cartao titulo="Eventos S-2210 desta CAT">
                    <ul className="divide-y divide-divider-soft">
                        {c.eventos.map((e) => (
                            <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
                                <Link href={`/admin/sst/esocial/${e.id}`} className="font-mono text-xs text-fg hover:underline">{e.idEvento}</Link>
                                {e.indicadorRetificacao === 2 && <Selo tom="alerta">retificação</Selo>}
                                <span className="text-fg-subtle">{data(e.createdAt)}</span>
                                {e.reciboRetorno && <span className="font-mono text-xs text-fg-subtle">recibo {e.reciboRetorno}</span>}
                                <span className="ml-auto flex items-center gap-2">
                                    <SeloPrazo prazo={e.prazoDeEnvio} pendente={e.status === "GERADO"} agora={agora} />
                                    <SeloStatusEvento s={e.status} />
                                </span>
                            </li>
                        ))}
                    </ul>
                </Cartao>
            )}

            {(c.catOrigem || c.derivadas.length > 0) && (
                <Cartao titulo="Cadeia da CAT">
                    <ul className="space-y-1 text-sm">
                        {c.catOrigem && (
                            <li>
                                Origem: <Link href={`/admin/sst/cat/${c.catOrigem.id}`} className="underline">{ROTULO_TIPO_CAT[c.catOrigem.tipoCat]} — acidente de {data(c.catOrigem.dataAcidente)}</Link>
                            </li>
                        )}
                        {c.derivadas.map((d) => (
                            <li key={d.id}>
                                Depois: <Link href={`/admin/sst/cat/${d.id}`} className="underline">{ROTULO_TIPO_CAT[d.tipoCat]}</Link>
                            </li>
                        ))}
                    </ul>
                </Cartao>
            )}

            <Cartao titulo="Acidente">
                <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Linha rotulo="Trabalhador"><Link href={`/admin/sst/trabalhadores/${t.id}`} className="underline">{t.nome}</Link></Linha>
                    <Linha rotulo="Cargo">{t.cargo}</Linha>
                    <Linha rotulo="Tipo">{ROTULO_TIPO_ACIDENTE[c.tipoAcidente]}</Linha>
                    <Linha rotulo="Data">{data(c.dataAcidente)}</Linha>
                    <Linha rotulo="Hora">{hhmm(c.horaAcidente)}</Linha>
                    <Linha rotulo="Horas trabalhadas antes">{hhmm(c.horasTrabalhadasAntes)}</Linha>
                    <Linha rotulo="Óbito">{c.obito ? `Sim${c.dataObito ? `, em ${data(c.dataObito)}` : ""}` : "Não"}</Linha>
                    <Linha rotulo="Comunicou à polícia">{simNao(c.comunicouPolicia)}</Linha>
                    <Linha rotulo="Iniciativa">{ROTULO_INICIATIVA[c.iniciativa]}</Linha>
                    <Linha rotulo="Último dia trabalhado">{c.ultimoDiaTrabalhado ? data(c.ultimoDiaTrabalhado) : null}</Linha>
                    <Linha rotulo="Houve afastamento">{simNao(c.houveAfastamento)}</Linha>
                    <Linha rotulo="Situação geradora">{ITEM(situacaoGeradora(c.situacaoGeradora), c.situacaoGeradora)}</Linha>
                </dl>
                {c.observacao && <p className="mt-4 whitespace-pre-wrap border-t border-divider-soft pt-4 text-sm text-fg-subtle">{c.observacao}</p>}
            </Cartao>

            <Cartao titulo="Local, parte atingida e agente">
                <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Linha rotulo="Tipo de local">{c.tipoLocal ? ROTULO_TIPO_LOCAL[c.tipoLocal] : null}</Linha>
                    <Linha rotulo="Endereço">
                        {[tipoDeLogradouro(c.tipoLogradouro)?.descricao ?? c.tipoLogradouro, c.logradouro, c.numeroLogradouro, c.complementoLocal, c.bairro].filter(Boolean).join(", ") || null}
                    </Linha>
                    <Linha rotulo="Município / UF / CEP">{[c.codigoMunicipio, c.uf, c.cep, c.pais && `país ${c.pais}`, c.codigoPostal].filter(Boolean).join(" · ") || null}</Linha>
                    <Linha rotulo="Parte atingida">{ITEM(parteDoCorpo(c.parteAtingida), c.parteAtingida)}</Linha>
                    <Linha rotulo="Lateralidade">{c.lateralidade !== null ? ROTULO_LATERALIDADE[c.lateralidade] : null}</Linha>
                    <Linha rotulo="Agente causador">{ITEM(agenteCausador(c.agenteCausador) ?? situacaoGeradora(c.agenteCausador), c.agenteCausador)}</Linha>
                </dl>
            </Cartao>

            <Cartao titulo="Atestado médico">
                <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Linha rotulo="Atendimento">{c.dataAtendimento ? `${data(c.dataAtendimento)} às ${hhmm(c.horaAtendimento)}` : null}</Linha>
                    <Linha rotulo="Internação">{simNao(c.internacao)}</Linha>
                    <Linha rotulo="Tratamento provável">{c.duracaoTratamento !== null ? `${c.duracaoTratamento} dia(s)` : null}</Linha>
                    <Linha rotulo="Afastamento no atestado">{simNao(c.afastamento)}</Linha>
                    <Linha rotulo="Natureza da lesão">{ITEM(naturezaDaLesao(c.naturezaLesao), c.naturezaLesao)}</Linha>
                    <Linha rotulo="CID-10"><span className="font-mono">{c.cid}</span></Linha>
                    <Linha rotulo="Diagnóstico provável">{c.diagnosticoProvavel}</Linha>
                    <Linha rotulo="Emitente">
                        {c.emitenteNome ? `${c.emitenteNome} — ${[c.emitenteOrgao === 1 ? "CRM" : c.emitenteOrgao === 2 ? "CRO" : c.emitenteOrgao === 3 ? "RMS" : null, c.emitenteRegistro, c.emitenteUf].filter(Boolean).join(" ")}` : null}
                    </Linha>
                </dl>
                {c.complementoLesao && <p className="mt-3 text-sm text-fg-subtle">{c.complementoLesao}</p>}
                {c.observacaoMedica && <p className="mt-2 whitespace-pre-wrap text-sm text-fg-subtle">{c.observacaoMedica}</p>}
                <p className="mt-3 text-[11px] text-fg-faint">Dado de saúde: visível só ao time técnico, pelo servidor da aplicação.</p>
            </Cartao>
        </div>
    );
}
