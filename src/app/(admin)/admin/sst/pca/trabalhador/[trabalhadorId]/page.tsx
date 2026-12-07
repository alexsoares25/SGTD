import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { contextoDoLancamento, historicoDoTrabalhador } from "@/modules/sst/pca/consultas";
import { ROTULO_CLASSE_ORELHA, ROTULO_EVOLUCAO, ROTULO_ORELHA, ORELHAS, pendenciasDoRegistro } from "@/modules/sst/pca/dominio";
import { ROTULO_INDICADOR_RESULTADO } from "@/modules/sst/esocial/dominio";
import { ROTULO_TIPO_EXAME } from "@/modules/sst/pcmso/dominio";
import { BotaoExcluirAudiometria } from "@/modules/sst/pca/componentes/Botoes";
import { GraficoAudiograma } from "@/modules/sst/pca/componentes/GraficoAudiograma";
import { Cabecalho, Cartao, data, FalhaDeCarga, Selo } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

const MIGRATION = "prisma/migrations_preparadas/20261206h_sst_pca";
const tom = (c: string) => (c === "NORMAL" ? "sucesso" : c === "SUGESTIVO_PAINPSE" ? "perigo" : "alerta");

export default async function AudiometriasDoTrabalhadorPage({
    params,
    searchParams,
}: {
    params: Promise<{ trabalhadorId: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const papel = await exigirPapel(PAPEIS_TECNICOS, "ver audiometrias");
    const { trabalhadorId } = await params;
    const sp = await searchParams;
    const pcaId = typeof sp.pca === "string" && sp.pca ? sp.pca : undefined;
    const tid = decodeURIComponent(trabalhadorId);

    const raiz = pcaId ? { href: `/admin/sst/pca/${pcaId}`, rotulo: "PCA" } : { href: "/admin/sst/pca", rotulo: "SST — PCA" };
    const sufixo = pcaId ? `?pca=${pcaId}` : "";

    let ctx: Awaited<ReturnType<typeof contextoDoLancamento>>;
    let h: Awaited<ReturnType<typeof historicoDoTrabalhador>>;
    try {
        [ctx, h] = await Promise.all([contextoDoLancamento(tid), historicoDoTrabalhador(tid)]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="Audiometrias" raiz={raiz} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    if (!ctx) notFound();
    const t = ctx.trabalhador;

    // do mais novo para o mais antigo: é o que interessa na tela
    const itens = [...h.itens].reverse();
    const refId = h.referencia?.id;

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={t.nome}
                descricao={`${t.empresa.nome} · ${[t.cargo, t.setor].filter(Boolean).join(" — ") || "sem cargo"} · audiometrias ocupacionais`}
                raiz={raiz}
                acoes={<Button asChild size="sm"><Link href={`/admin/sst/pca/trabalhador/${t.id}/novo${sufixo}`}>Lançar audiograma</Link></Button>}
            />

            {itens.length === 0 ? (
                <EmptyState
                    icon="search"
                    title="Nenhum audiograma"
                    description="O primeiro audiograma lançado vira o exame de referência (NR-07, Anexo II, item 4.3.1). Os seguintes são comparados com ele."
                />
            ) : (
                <div className="space-y-5">
                    {itens.map((a) => {
                        const l = a.leitura;
                        const pend = a.limiares
                            ? pendenciasDoRegistro({
                                  dataExame: a.dataExame,
                                  repousoHoras: a.repousoHoras,
                                  cabinaConforme: a.cabinaConforme,
                                  audiometroFabricante: a.audiometroFabricante,
                                  audiometroModelo: a.audiometroModelo,
                                  afericaoAcusticaEm: a.afericaoAcusticaEm,
                                  profissionalNome: a.profissionalNome,
                                  profissionalRegistro: a.profissionalRegistro,
                                  limiares: a.limiares,
                                  justificativaSemViaOssea: a.justificativaSemViaOssea,
                              })
                            : [];
                        const referenciaDeste = l?.referenciaId ? h.itens.find((x) => x.id === l.referenciaId)?.limiares ?? null : null;
                        return (
                            <Cartao key={a.id}>
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-base font-semibold text-fg">{data(a.dataExame)}</h2>
                                    <Selo tom="neutro">{ROTULO_TIPO_EXAME[a.natureza]}</Selo>
                                    <Selo tom="info">{a.ordem === "INICIAL" ? "Inicial" : "Sequencial"}</Selo>
                                    {a.id === refId && <Selo tom="sucesso">referência vigente</Selo>}
                                    <span className="ml-auto flex gap-2">
                                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/pca/trabalhador/${t.id}/${a.id}/registro${sufixo}`}>Registro (item 3.5)</Link></Button>
                                        <Button asChild size="sm" variant="outline"><Link href={`/admin/sst/pca/trabalhador/${t.id}/${a.id}${sufixo}`}>Editar</Link></Button>
                                        {papel === "ADMIN" && <BotaoExcluirAudiometria id={a.id} data={data(a.dataExame)} />}
                                    </span>
                                </div>

                                {a.limiares && l ? (
                                    <div className="mt-3 grid gap-4 lg:grid-cols-[auto_1fr]">
                                        <GraficoAudiograma limiares={a.limiares} referencia={referenciaDeste} className="flex flex-wrap gap-3" />
                                        <div className="space-y-2 text-sm">
                                            {ORELHAS.map((o) => {
                                                const x = l.interpretacao.orelhas[o];
                                                return (
                                                    <p key={o}>
                                                        <strong className="text-fg">{ROTULO_ORELHA[o]}:</strong>{" "}
                                                        <Selo tom={tom(x.classificacao.classe)}>{ROTULO_CLASSE_ORELHA[x.classificacao.classe]}</Selo>
                                                        <span className="mt-0.5 block text-xs text-fg-subtle">{x.classificacao.motivo}</span>
                                                        {x.comparacao && (
                                                            <span className="mt-0.5 block text-xs text-fg-subtle">
                                                                Frente à referência: <strong>{ROTULO_EVOLUCAO[x.comparacao.evolucao]}</strong>
                                                                {x.comparacao.criterios.length > 0 && ` — ${x.comparacao.criterios.join("; ")}`}
                                                            </span>
                                                        )}
                                                    </p>
                                                );
                                            })}
                                            <p className="text-xs text-fg-subtle">
                                                Proposta para o S-2220: <strong>{ROTULO_INDICADOR_RESULTADO[l.interpretacao.resultadoEsocial]}</strong> · exame 0281, {a.ordem === "INICIAL" ? "inicial" : "sequencial"}
                                                {l.interpretacao.viraReferencia && " · passa a ser a nova referência (item 5.5.1)"}
                                            </p>
                                            {a.conclusaoMedica && <p className="whitespace-pre-wrap text-xs text-fg-subtle"><strong>Conclusão do médico:</strong> {a.conclusaoMedica}</p>}
                                        </div>
                                    </div>
                                ) : (
                                    <p className="mt-3 text-sm text-warning">Os limiares gravados neste exame não passam na validação. Edite o exame e digite de novo.</p>
                                )}

                                {pend.length > 0 && (
                                    <ul className="mt-3 space-y-0.5 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
                                        {pend.map((p) => <li key={p}>• {p}</li>)}
                                    </ul>
                                )}
                            </Cartao>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
