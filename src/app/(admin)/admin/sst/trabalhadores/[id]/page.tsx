import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS, papelAtual } from "@/modules/auth/permissoes";
import { buscarTrabalhador } from "@/modules/sst/trabalhadores/consultas";
import { formatarCpf, idadeEm, ROTULO_SITUACAO } from "@/modules/sst/trabalhadores/dominio";
import { BotaoExcluirTrabalhador } from "@/modules/sst/trabalhadores/componentes/Botoes";
import { Cabecalho, Cartao, data, Selo, SeloClasse } from "@/modules/sst/componentes/Pecas";
import { ROTULO_TIPO_RISCO } from "@/modules/sst/dominio";
import { examesDoTrabalhador, opcoesDeExame } from "@/modules/sst/exames/consultas";
import { dispensaDoDemissional, proximoExame, situacaoDoVencimento } from "@/modules/sst/exames/dominio";
import { ExamesRealizados } from "@/modules/sst/exames/componentes/ExamesRealizados";
import { eventosDoTrabalhador } from "@/modules/sst/esocial/consultas";
import { ROTULO_TIPO_EVENTO, SeloPrazo, SeloStatusEvento } from "@/modules/sst/esocial/componentes/Pecas";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/trabalhadores", rotulo: "SST — Trabalhadores" };

function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
    return (
        <div>
            <dt className="text-[11px] uppercase tracking-wider text-fg-faint">{rotulo}</dt>
            <dd className="mt-0.5 text-sm text-fg">{children}</dd>
        </div>
    );
}

export default async function TrabalhadorPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver o trabalhador");
    const { id } = await params;
    const t = await buscarTrabalhador(decodeURIComponent(id));
    if (!t) notFound();

    const papel = await papelAtual();
    const podeApagar = !!papel && PAPEIS_QUE_APAGAM.includes(papel);
    const idade = idadeEm(t.dataNascimento);
    const riscos = t.ghe?.riscos ?? [];

    const [exames, opcoes, eventos] = await Promise.all([examesDoTrabalhador(t.id), opcoesDeExame(t.id), eventosDoTrabalhador(t.id)]);
    const agora = new Date();
    const clinicos = exames.filter((e) => e.especie === "CLINICO");
    const ultimoClinico = clinicos[0] ?? null;
    // o clínico vence pela periodicidade do exame previsto que ele atende; sem
    // previsto ligado não se afirma vencimento nenhum
    const periodicidadeClinico = ultimoClinico?.examePrevisto?.periodicidadeMeses ?? null;
    const vencimentoClinico = proximoExame(ultimoClinico?.dataRealizacao ?? null, periodicidadeClinico);
    const situacaoClinico = situacaoDoVencimento(vencimentoClinico, agora);
    // 7.5.11: quando há demissão, dizer se o demissional pode ser dispensado
    const grauRisco = t.ghe?.pgr?.grauRisco ?? null;
    const dispensa = t.dataDemissao
        ? dispensaDoDemissional(grauRisco, ultimoClinico?.dataRealizacao ?? null, t.dataDemissao)
        : null;

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={t.nome}
                descricao={`${t.empresa.nome} — ${t.cargo}`}
                raiz={RAIZ}
                acoes={
                    <>
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/trabalhadores/${t.id}/editar`}>Editar</Link></Button>
                        {podeApagar && <BotaoExcluirTrabalhador id={t.id} nome={t.nome} />}
                    </>
                }
            />

            <Cartao>
                <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Linha rotulo="CPF"><span className="tabular-nums">{formatarCpf(t.cpf)}</span></Linha>
                    <Linha rotulo="Matrícula">{t.matricula ?? "—"}</Linha>
                    <Linha rotulo="Situação"><Selo tom={t.situacao === "ATIVO" ? "sucesso" : t.situacao === "AFASTADO" ? "alerta" : "neutro"}>{ROTULO_SITUACAO[t.situacao]}</Selo></Linha>
                    <Linha rotulo="Idade">{idade !== null ? `${idade} anos` : "—"}</Linha>
                    <Linha rotulo="Setor">{t.setor ?? "—"}</Linha>
                    <Linha rotulo="Admissão">{data(t.dataAdmissao)}</Linha>
                    <Linha rotulo="Demissão">{data(t.dataDemissao)}</Linha>
                    <Linha rotulo="Nascimento">{data(t.dataNascimento)}</Linha>
                </dl>
                {t.observacoes && <p className="mt-4 whitespace-pre-wrap border-t border-divider-soft pt-4 text-sm text-fg-subtle">{t.observacoes}</p>}

                <div className="mt-4 grid gap-3 border-t border-divider-soft pt-4 sm:grid-cols-3">
                    <Linha rotulo="Último exame clínico">
                        {ultimoClinico ? data(ultimoClinico.dataRealizacao) : <span className="text-fg-subtle">nenhum registrado</span>}
                    </Linha>
                    <Linha rotulo="Próximo clínico">
                        {vencimentoClinico ? (
                            <>
                                {data(vencimentoClinico)}{" "}
                                {situacaoClinico === "vencido" && <Selo tom="perigo">vencido</Selo>}
                                {situacaoClinico === "vence_logo" && <Selo tom="alerta">vence em breve</Selo>}
                            </>
                        ) : (
                            <span className="text-fg-subtle">sem periodicidade ligada</span>
                        )}
                    </Linha>
                    <Linha rotulo="Exames registrados">{exames.length}</Linha>
                </div>

                {dispensa && (
                    <p className={`mt-3 text-sm ${dispensa.dispensavel ? "text-fg-subtle" : "text-warning"}`}>
                        <strong>Exame demissional:</strong>{" "}
                        {dispensa.dispensavel
                            ? "pode ser dispensado. "
                            : "é devido, e o clínico tem de sair em até 10 dias do término do contrato. "}
                        {dispensa.motivo} ({dispensa.baseLegal})
                    </p>
                )}
            </Cartao>

            <Cartao>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-sm font-semibold text-fg">Exposição pelo grupo homogêneo</h2>
                    {t.ghe && (
                        <Button asChild size="sm" variant="ghost">
                            <Link href={`/admin/sst/${t.ghe.pgr.id}`}>Ver {t.ghe.pgr.codigo}</Link>
                        </Button>
                    )}
                </div>

                {!t.ghe ? (
                    <p className="mt-3 text-sm text-fg-subtle">
                        Sem grupo homogêneo. Enquanto ficar assim, este trabalhador não entra no PCMSO nem no S-2240 —
                        é o grupo que carrega os riscos e, por eles, os exames.{" "}
                        <Link href={`/admin/sst/trabalhadores/${t.id}/editar`} className="underline">Vincular agora</Link>.
                    </p>
                ) : (
                    <>
                        <p className="mt-2 text-sm text-fg-subtle">{t.ghe.setor} — {t.ghe.cargo}</p>
                        {riscos.length ? (
                            <ul className="mt-3 divide-y divide-divider-soft">
                                {riscos.map((r) => (
                                    <li key={r.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                                        <Selo tom="info">{ROTULO_TIPO_RISCO[r.tipo]}</Selo>
                                        <span className="text-fg">{r.perigo}</span>
                                        <SeloClasse p={r.probabilidade} s={r.severidade} className="ml-auto" />
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-3 text-sm text-fg-subtle">O grupo ainda não tem risco no inventário.</p>
                        )}
                    </>
                )}
            </Cartao>

            <Cartao>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-fg-subtle">
                        <strong className="text-fg">Audiometrias ocupacionais.</strong> Audiogramas de referência e sequenciais, com a leitura pelo Anexo II da NR-07.
                    </p>
                    <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/pca/trabalhador/${t.id}`}>Abrir audiometrias</Link></Button>
                </div>
            </Cartao>

            <Cartao>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-fg-subtle">
                        <strong className="text-fg">Ficha de EPI.</strong> Fornecimentos com Certificado de Aprovação, troca e confirmação de recebimento (NR-06).
                    </p>
                    <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/epi/trabalhador/${t.id}`}>Abrir ficha de EPI</Link></Button>
                </div>
            </Cartao>

            <Cartao>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-fg-subtle">
                        <strong className="text-fg">Treinamentos.</strong> Capacitação inicial, periódica e eventual, com certificado e vencimento (NR-01, 1.7).
                    </p>
                    <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/treinamentos/trabalhador/${t.id}`}>Abrir treinamentos</Link></Button>
                </div>
            </Cartao>

            <Cartao>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-fg-subtle">
                        <strong className="text-fg">CAT — acidentes de trabalho.</strong> Comunicação de acidente ou doença do trabalho, com o evento S-2210 do eSocial.
                    </p>
                    <span className="flex gap-2">
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/cat/trabalhador/${t.id}`}>Abrir CATs</Link></Button>
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/cat/novo?trabalhador=${t.id}`}>Registrar CAT</Link></Button>
                    </span>
                </div>
            </Cartao>

            <Cartao>
                <ExamesRealizados trabalhadorId={t.id} exames={exames} opcoes={opcoes} podeApagar={podeApagar} />
            </Cartao>

            <Cartao>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-sm font-semibold text-fg">eSocial</h2>
                    <Button asChild size="sm" variant="ghost">
                        <Link href={`/admin/sst/esocial/cliente/${t.empresa.id}`}>Fila do cliente</Link>
                    </Button>
                </div>

                {eventos.length === 0 ? (
                    <p className="mt-3 text-sm text-fg-subtle">
                        Nenhum evento gerado para este trabalhador. O S-2220 sai de um ASO registrado; o S-2240, do
                        grupo homogêneo com os agentes nocivos codificados —{" "}
                        <Link href={`/admin/sst/esocial/cliente/${t.empresa.id}`} className="underline">gerar na fila do cliente</Link>.
                    </p>
                ) : (
                    <ul className="mt-3 divide-y divide-divider-soft">
                        {eventos.map((e) => (
                            <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
                                <Link href={`/admin/sst/esocial/${e.id}`} className="font-medium text-fg hover:text-accent hover:underline">
                                    {ROTULO_TIPO_EVENTO[e.tipo]}
                                </Link>
                                {e.indicadorRetificacao === 2 && <Selo tom="alerta">retificação</Selo>}
                                <span className="text-fg-subtle">
                                    {e.tipo === "S_2220" ? `ASO de ${data(e.asoEmitidoEm)}` : e.tipo === "S_2210" ? `acidente de ${data(e.cat?.dataAcidente ?? null)}` : `desde ${data(e.inicioDaCondicao)}`}
                                </span>
                                <span className="ml-auto flex items-center gap-2">
                                    <SeloPrazo prazo={e.prazoDeEnvio} pendente={e.status === "GERADO"} agora={agora} />
                                    <SeloStatusEvento s={e.status} />
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </Cartao>
        </div>
    );
}
