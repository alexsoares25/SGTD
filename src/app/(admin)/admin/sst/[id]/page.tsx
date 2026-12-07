import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarPgr, responsaveisTecnicos } from "@/modules/sst/consultas";
import { acaoAtrasada, CLASSES, contagemPorClasse, exigeAcao, riscosPorCelula, ROTULO_CLASSE, situacaoVigencia } from "@/modules/sst/dominio";
import { enderecoEmTexto } from "@/modules/engenharia/dominio";
import { Cabecalho, Cartao, COR_CLASSE, data, FalhaDeCarga, MatrizDeRisco, paraCampoDeData, Selo, SeloStatusPgr } from "@/modules/sst/componentes/Pecas";
import { Inventario } from "@/modules/sst/componentes/Inventario";
import { PlanoDeAcao } from "@/modules/sst/componentes/PlanoDeAcao";
import { BotaoExcluir, BotaoRevisao } from "@/modules/sst/componentes/Botoes";
import { quadroDeTreinamentos, treinamentosFaltantes } from "@/modules/sst/documento/dominio";
import { Emergencia } from "@/modules/sst/documento/componentes/Emergencia";
import { Historico } from "@/modules/sst/documento/componentes/Historico";
import { Treinamentos } from "@/modules/sst/documento/componentes/Treinamentos";

export const dynamic = "force-dynamic";

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
    return (
        <div className="min-w-0">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-fg-faint">{rotulo}</dt>
            <dd className="mt-0.5 text-sm text-fg">{children || "—"}</dd>
        </div>
    );
}

export default async function PgrPage({ params }: { params: Promise<{ id: string }> }) {
    const papel = await exigirPapel(PAPEIS_TECNICOS, "ver o PGR");
    const { id } = await params;

    let p: Awaited<ReturnType<typeof buscarPgr>>;
    let responsaveis: Awaited<ReturnType<typeof responsaveisTecnicos>> = [];
    try {
        [p, responsaveis] = await Promise.all([buscarPgr(decodeURIComponent(id)), responsaveisTecnicos()]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="PGR" />
                <FalhaDeCarga erro={e} />
            </div>
        );
    }
    if (!p) notFound();

    const agora = new Date();
    const riscos = p.ghes.flatMap((g) => g.riscos.map((r) => ({ ...r, ghe: g })));
    const contagem = contagemPorClasse(riscos);
    const semAcao = riscos.filter((r) => exigeAcao(r) && !p.acoes.some((a) => a.riscoId === r.id));
    // risco sem código da Tabela 24 não entra no S-2240: o leiaute exige
    // codAgNoc em cada agente da exposição (MOS 1.5)
    const semCodigoEsocial = riscos.filter((r) => !r.codigoAgenteNocivo).length;
    const vig = p.status === "VIGENTE" ? situacaoVigencia(p.vigenciaAte, agora) : null;
    const quadroTreinamentos = quadroDeTreinamentos(p.treinamentos);
    const faltantes = treinamentosFaltantes(riscos, p.treinamentos);

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`${p.empresa.nome} — ${p.estabelecimento}`}
                descricao={`${p.codigo} · revisão ${String(p.revisao).padStart(2, "0")}`}
                acoes={
                    <>
                        {vig === "vencido" && <Selo tom="perigo">Vigência vencida</Selo>}
                        {vig === "vence_logo" && <Selo tom="alerta">Vence em breve</Selo>}
                        <SeloStatusPgr s={p.status} />
                        <Button asChild size="sm"><Link href={`/admin/sst/${p.id}/documento`}>Documento PGR</Link></Button>
                        <BotaoRevisao id={p.id} revisao={p.revisao} />
                        <Button asChild size="sm" variant="outline">
                            <Link href={`/admin/sst/${p.id}/esocial`}>
                                eSocial{semCodigoEsocial > 0 ? ` (${semCodigoEsocial})` : ""}
                            </Link>
                        </Button>
                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/${p.id}/editar`}>Editar</Link></Button>
                        {papel === "ADMIN" && <BotaoExcluir id={p.id} codigo={p.codigo} />}
                    </>
                }
            />

            <div className="grid gap-6 xl:grid-cols-3">
                <Cartao titulo="Dados do programa" className="xl:col-span-2">
                    <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        <div className="col-span-2">
                            <Dado rotulo="Cliente">
                                <Link href={`/admin/parceiros/${p.empresa.id}`} className="hover:text-accent hover:underline">{p.empresa.nome}</Link>
                                {p.empresa.cpfCnpj && <span className="text-fg-subtle"> · {p.empresa.cpfCnpj}</span>}
                            </Dado>
                        </div>
                        <Dado rotulo="CNAE">{p.cnae}</Dado>
                        <Dado rotulo="Grau de risco">{p.grauRisco}</Dado>
                        <div className="col-span-2"><Dado rotulo="Endereço">{enderecoEmTexto(p.endereco)}</Dado></div>
                        <Dado rotulo="Trabalhadores">{p.numeroTrabalhadores}</Dado>
                        <Dado rotulo="Responsável técnico">{p.responsavel?.nome}</Dado>
                        <Dado rotulo="Elaboração">{p.dataElaboracao ? data(p.dataElaboracao) : ""}</Dado>
                        <Dado rotulo="Vigente até">{p.vigenciaAte ? data(p.vigenciaAte) : ""}</Dado>
                        <Dado rotulo="Grupos (GHE)">{p.ghes.length}</Dado>
                        <Dado rotulo="Riscos">{riscos.length}</Dado>
                    </dl>
                </Cartao>

                <Cartao titulo="Matriz de risco">
                    <MatrizDeRisco celulas={riscosPorCelula(riscos)} />
                    <ul className="mt-3 flex flex-wrap gap-2">
                        {CLASSES.map((c) => (
                            <li key={c} className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: COR_CLASSE[c].fundo, color: COR_CLASSE[c].texto }}>
                                {ROTULO_CLASSE[c]}: {contagem[c]}
                            </li>
                        ))}
                    </ul>
                    {semAcao.length > 0 && (
                        <p className="mt-3 rounded-lg border border-warning/30 bg-warning/10 p-2 text-xs text-warning">
                            {semAcao.length} risco(s) moderado(s) ou acima sem ação no plano.
                        </p>
                    )}
                </Cartao>
            </div>

            <Cartao titulo="Inventário de riscos">
                <Inventario
                    pgrId={p.id}
                    ghes={p.ghes.map((g) => ({
                        id: g.id,
                        setor: g.setor,
                        cargo: g.cargo,
                        descricaoAtividades: g.descricaoAtividades,
                        numeroTrabalhadores: g.numeroTrabalhadores,
                        riscos: g.riscos.map((r) => ({
                            id: r.id,
                            tipo: r.tipo,
                            perigo: r.perigo,
                            fonteGeradora: r.fonteGeradora,
                            possiveisDanos: r.possiveisDanos,
                            exposicao: r.exposicao,
                            probabilidade: r.probabilidade,
                            severidade: r.severidade,
                            avaliacaoQuantitativa: r.avaliacaoQuantitativa,
                            medidasExistentes: r.medidasExistentes,
                            episIndicados: r.episIndicados,
                        })),
                    }))}
                />
            </Cartao>

            <Cartao titulo="Matriz de treinamentos">
                <p className="mb-3 text-xs text-fg-subtle">
                    O que cada função precisa ter feito, com a norma que exige, a carga horária e a reciclagem (NR-01, item 1.7).
                </p>
                <Treinamentos
                    pgrId={p.id}
                    ghes={p.ghes.map((g) => ({ id: g.id, setor: g.setor, cargo: g.cargo }))}
                    linhas={quadroTreinamentos.map((t) => ({
                        id: t.id,
                        titulo: t.titulo,
                        norma: t.norma,
                        cargaHorariaInicial: t.cargaHorariaInicial,
                        cargaHorariaReciclagem: t.cargaHorariaReciclagem,
                        reciclagemMeses: t.reciclagemMeses,
                        obrigatorio: t.obrigatorio,
                        observacoes: t.observacoes,
                        gheId: p.treinamentos.find((o) => o.id === t.id)?.gheId ?? null,
                        publico: t.publico,
                    }))}
                    faltantes={faltantes.map(({ treinamento, motivo }) => ({
                        chave: `${treinamento.norma}|${treinamento.titulo}`,
                        norma: treinamento.norma,
                        titulo: treinamento.titulo,
                        base: treinamento.base,
                        motivo,
                    }))}
                />
            </Cartao>

            <div className="grid gap-6 xl:grid-cols-2">
                <Cartao titulo="Histórico de revisões">
                    <p className="mb-3 text-xs text-fg-subtle">O que mudou em cada revisão e por quê (NR-01, item 1.5.7.3.2).</p>
                    <Historico
                        pgrId={p.id}
                        revisao={p.revisao}
                        responsaveis={responsaveis}
                        linhas={p.revisoes.map((r) => ({
                            id: r.id,
                            numero: r.numero,
                            data: data(r.data),
                            dataCampo: paraCampoDeData(r.data),
                            descricao: r.descricao,
                            motivo: r.motivo,
                            responsavel: r.responsavel?.nome ?? r.responsavelNome ?? null,
                            responsavelId: r.responsavelId,
                            responsavelNome: r.responsavelNome,
                        }))}
                    />
                </Cartao>

                <Cartao titulo="Preparação para emergências">
                    <p className="mb-3 text-xs text-fg-subtle">
                        NR-01, item 1.5.6: procedimentos de resposta, primeiros socorros, encaminhamento de acidentados e abandono.
                    </p>
                    <Emergencia pgrId={p.id} planoEmergencia={p.planoEmergencia} recursosEmergencia={p.recursosEmergencia} />
                </Cartao>
            </div>

            <Cartao titulo="Plano de ação">
                <PlanoDeAcao
                    pgrId={p.id}
                    riscos={riscos.map((r) => ({ id: r.id, rotulo: `${r.ghe.cargo}: ${r.perigo} (nível ${r.probabilidade * r.severidade})` }))}
                    acoes={p.acoes.map((a) => ({
                        id: a.id,
                        descricao: a.descricao,
                        hierarquia: a.hierarquia,
                        responsavel: a.responsavel,
                        prazo: a.prazo ? data(a.prazo) : null,
                        status: a.status,
                        atrasada: acaoAtrasada(a, agora),
                        risco: a.risco ? `${a.risco.ghe.cargo} — ${a.risco.perigo}` : null,
                    }))}
                />
            </Cartao>
        </div>
    );
}
