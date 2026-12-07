import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/PrintButton";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { tituloDoDocumento } from "@/modules/documentos/sgdt/tituloDoDocumento";
import { enderecoEmTexto } from "@/modules/engenharia/dominio";
import { buscarPca, painelDoPca } from "@/modules/sst/pca/consultas";
import { dosePorCento, ROTULO_EXPOSICAO_RUIDO } from "@/modules/sst/pca/dominio";
import { data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { id } = await params;
    const p = await buscarPca(decodeURIComponent(id)).catch(() => null);
    if (!p) return { title: "PCA" };
    return { title: tituloDoDocumento(`${p.codigo} rev${String(p.revisao).padStart(2, "0")}`, "PCA", { tag: p.empresa.nome }) };
}

const th = "border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold";
const td = "border border-neutral-400 px-2 py-1 align-top";
const Pendente = ({ children }: { children: React.ReactNode }) => <span className="font-semibold">PENDENTE — {children}</span>;
const Texto = ({ v, pendente }: { v: string | null; pendente: string }) =>
    v?.trim() ? <p className="whitespace-pre-wrap">{v}</p> : <p><Pendente>{pendente}</Pendente></p>;

/**
 * O PCA para imprimir ou salvar em PDF (fundo branco, A4).
 *
 * O documento é do programa, que o cliente recebe: traz números agregados
 * (quantos expostos, quantos em dia, quantos casos), e nunca o nome de quem
 * tem alteração auditiva. O resultado individual é sigilo médico e fica no
 * prontuário do trabalhador.
 */
export default async function DocumentoPcaPage({ params }: Params) {
    await exigirPapel(PAPEIS_TECNICOS, "emitir o PCA");
    const { id } = await params;
    const pid = decodeURIComponent(id);
    const [p, painel] = await Promise.all([buscarPca(pid), painelDoPca(pid)]);
    if (!p || !painel) notFound();

    const { grupos, trabalhadores, semGrupo, semPgr } = painel;
    const entram = grupos.filter((g) => g.enquadramento.tipo === "ENTRA");
    const semNivel = grupos.filter((g) => g.enquadramento.tipo === "RUIDO_SEM_NIVEL");
    const emDia = trabalhadores.filter((t) => t.periodicidade === "EM_DIA" || t.periodicidade === "VENCE_LOGO").length;
    const atrasados = trabalhadores.length - emDia;
    const sugestivos = trabalhadores.filter((t) => t.resultado === "SUGESTIVO_PAINPSE").length;
    const evoluiram = trabalhadores.filter((t) => t.evolucao !== null).length;

    const pendencias: string[] = [];
    if (semPgr) pendencias.push("ligue o PGR do cliente: sem ele não há como dizer quem está exposto");
    if (semNivel.length) pendencias.push("informe o nível de ruído dos grupos sem nível no inventário");
    if (!p.coordenadorNome?.trim() || !p.coordenadorRegistro?.trim()) pendencias.push("indique a coordenação médico-audiológica, com o registro no conselho");
    if (semGrupo > 0) pendencias.push(`vincule ao grupo do PGR os ${semGrupo} trabalhador(es) ativo(s) sem grupo`);

    let n = 0;
    const num = () => ++n;
    const nIdent = num();
    const nObjetivo = num();
    const nBase = num();
    const nExposicao = num();
    const nPopulacao = num();
    const nColetivas = num();
    const nProtetor = num();
    const nVigilancia = num();
    const nTreino = num();
    const nEficacia = num();
    const nObs = p.observacoes?.trim() ? num() : null;
    const nAssina = num();

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                <Link href={`/admin/sst/pca/${p.id}`} className="text-sm text-fg-subtle hover:text-fg hover:underline">← Voltar ao PCA</Link>
                <PrintButton label="Imprimir / salvar PDF" />
            </div>

            {pendencias.length > 0 && (
                <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 print:hidden">
                    <p className="text-xs font-semibold text-warning">Antes de emitir:</p>
                    <ul className="mt-1 space-y-0.5 text-xs text-warning">{pendencias.map((x) => <li key={x}>• {x}</li>)}</ul>
                </div>
            )}

            <article className="mx-auto max-w-[1100px] space-y-6 rounded-lg bg-white p-8 text-[12px] leading-relaxed text-black shadow-lg print:max-w-none print:rounded-none print:p-0 print:shadow-none">
                <header className="border-b-2 border-black pb-3 text-center">
                    <p className="text-[11px] uppercase tracking-widest">Programa de Conservação Auditiva</p>
                    <h1 className="text-xl font-bold">PCA</h1>
                    <p className="mt-1 font-mono text-[11px]">
                        {p.codigo} · Revisão {String(p.revisao).padStart(2, "0")} · Elaboração {p.dataElaboracao ? data(p.dataElaboracao) : "—"}
                    </p>
                    <p className="text-[10px]">NR-07, Anexo II · NR-15, Anexo 1 · NR-09, item 9.6.1</p>
                </header>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nIdent}. Identificação</h2>
                    <table className="w-full border-collapse">
                        <tbody>
                            <tr><th className={th}>Empresa</th><td className={td} colSpan={3}>{p.empresa.nome}</td></tr>
                            <tr><th className={th}>CNPJ / CPF</th><td className={td} colSpan={3}>{p.empresa.cpfCnpj ?? "—"}</td></tr>
                            <tr><th className={th}>Estabelecimento</th><td className={td} colSpan={3}>{p.estabelecimento}</td></tr>
                            <tr><th className={th}>Endereço</th><td className={td} colSpan={3}>{enderecoEmTexto(p.empresa.endereco) || "—"}</td></tr>
                            <tr>
                                <th className={th}>Inventário (PGR)</th>
                                <td className={td}>{p.pgr ? `${p.pgr.codigo} rev${String(p.pgr.revisao).padStart(2, "0")}` : <Pendente>ligue o PGR</Pendente>}</td>
                                <th className={th}>Coordenação</th>
                                <td className={td}>
                                    {p.coordenadorNome ? `${p.coordenadorNome}${p.coordenadorRegistro ? ` — ${p.coordenadorRegistro}` : ""}` : <Pendente>indique o médico ou fonoaudiólogo coordenador</Pendente>}
                                    {p.coordenadorNome && !p.coordenadorRegistro && <> <Pendente>registro no conselho</Pendente></>}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nObjetivo}. Objetivo</h2>
                    <Texto v={p.objetivo} pendente="descreva o objetivo do programa" />
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nBase}. Base normativa</h2>
                    <ul className="list-disc space-y-0.5 pl-5">
                        <li><strong>NR-07, Anexo II</strong> — controle médico ocupacional da exposição a níveis de pressão sonora elevados: exames audiométricos de referência e sequenciais, periodicidade e interpretação.</li>
                        <li><strong>NR-15, Anexo 1</strong> — limites de tolerância para ruído contínuo ou intermitente: 85 dB(A) para 8 h, com a metade do tempo a cada 5 dB(A) a mais.</li>
                        <li><strong>NR-09, item 9.6.1 “c”</strong> — o nível de ação para ruído é a metade da dose: acima dele, o empregado entra no programa.</li>
                    </ul>
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nExposicao}. Reconhecimento da exposição</h2>
                    {semPgr ? (
                        <p><Pendente>ligue o PGR do cliente para trazer os grupos expostos</Pendente></p>
                    ) : (
                        <>
                            <p>Os grupos abaixo vêm do inventário do PGR {p.pgr?.codigo}. Entram no programa os que têm nível de exposição acima do nível de ação (dose maior que 50%).</p>
                            <table className="mt-2 w-full border-collapse">
                                <thead>
                                    <tr>
                                        <th className={th}>Grupo homogêneo</th>
                                        <th className={th} style={{ width: "16%" }}>Nível (dB(A))</th>
                                        <th className={th} style={{ width: "12%" }}>Dose</th>
                                        <th className={th} style={{ width: "32%" }}>Enquadramento</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {grupos.map((g) => (
                                        <tr key={g.id}>
                                            <td className={td}>{g.setor} — {g.cargo}</td>
                                            {g.enquadramento.tipo === "ENTRA" || g.enquadramento.tipo === "ABAIXO" ? (
                                                <>
                                                    <td className={td}>{g.enquadramento.nivel.toLocaleString("pt-BR")}</td>
                                                    <td className={td}>{dosePorCento(g.enquadramento.dose)}</td>
                                                    <td className={td}>{g.enquadramento.tipo === "ENTRA" ? ROTULO_EXPOSICAO_RUIDO[g.enquadramento.situacao] : ROTULO_EXPOSICAO_RUIDO.ABAIXO_DO_NIVEL_DE_ACAO}</td>
                                                </>
                                            ) : (
                                                <>
                                                    <td className={td}>—</td>
                                                    <td className={td}>—</td>
                                                    <td className={td}>{g.enquadramento.tipo === "RUIDO_SEM_NIVEL" ? <Pendente>informe o nível de ruído no inventário</Pendente> : "Sem risco de ruído no inventário"}</td>
                                                </>
                                            )}
                                        </tr>
                                    ))}
                                    {!grupos.length && <tr><td className={td} colSpan={4}><Pendente>o PGR ligado não tem grupos homogêneos</Pendente></td></tr>}
                                </tbody>
                            </table>
                            <p className="mt-1 text-[11px]">Dose a partir do nível de exposição normalizado, pelo quadro do Anexo 1 da NR-15 (nível intermediário usa o tempo do nível imediatamente mais elevado).</p>
                        </>
                    )}
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nPopulacao}. População do programa</h2>
                    {semPgr ? (
                        <p><Pendente>sem PGR não há população</Pendente></p>
                    ) : (
                        <>
                            <table className="w-full border-collapse">
                                <tbody>
                                    <tr><th className={th}>Grupos acima do nível de ação</th><td className={td}>{entram.length}</td></tr>
                                    <tr><th className={th}>Trabalhadores ativos nesses grupos</th><td className={td}>{trabalhadores.length}</td></tr>
                                    <tr><th className={th}>Com audiometria em dia (periodicidade anual)</th><td className={td}>{emDia}</td></tr>
                                    <tr><th className={th}>Sem audiometria ou com exame vencido</th><td className={td}>{atrasados}</td></tr>
                                    <tr><th className={th}>Com o último exame sugestivo de PAINPSE (item 5.2)</th><td className={td}>{sugestivos}</td></tr>
                                    <tr><th className={th}>Com desencadeamento ou agravamento no último exame (itens 5.3 e 5.4)</th><td className={td}>{evoluiram}</td></tr>
                                </tbody>
                            </table>
                            {semGrupo > 0 && <p className="mt-1"><Pendente>{semGrupo} trabalhador(es) ativo(s) sem grupo do PGR não foram contados</Pendente></p>}
                            <p className="mt-1 text-[11px]">Posição em {data(painel.agora)}. Os resultados individuais são sigilo médico e ficam no prontuário; este documento traz só os totais.</p>
                        </>
                    )}
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nColetivas}. Medidas de controle coletivas</h2>
                    <Texto v={p.medidasColetivas} pendente="descreva as medidas de controle do ruído na fonte e no ambiente" />
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nProtetor}. Protetor auditivo</h2>
                    <Texto v={p.protetorAuditivo} pendente="descreva a seleção, o ajuste e a troca do protetor auditivo" />
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nVigilancia}. Vigilância audiológica</h2>
                    <ul className="list-disc space-y-1 pl-5">
                        <li><strong>Quem:</strong> todo empregado que exerça ou exercerá atividade em ambiente acima do nível de ação, conforme o PGR, independentemente do uso de protetor auditivo (item 2).</li>
                        <li><strong>Quando:</strong> na admissão, anualmente e na demissão; na demissão pode ser aceito exame feito até 120 dias antes do fim do contrato. O médico do trabalho pode reduzir o intervalo (itens 4.1 a 4.2).</li>
                        <li><strong>Como:</strong> em cabina audiométrica ou ambiente que atenda a ISO 8253-1, com repouso auditivo de no mínimo 14 horas, por médico ou fonoaudiólogo, em audiômetro com aferição acústica anual (itens 3.1 a 3.4). Via aérea de 500 a 8.000 Hz; via óssea de 500 a 4.000 Hz quando a via aérea estiver alterada (itens 3.6 e 3.6.1).</li>
                        <li><strong>Referência e sequenciais:</strong> o primeiro exame é o de referência; os seguintes são comparados com ele, e o sequencial que mostrar desencadeamento ou agravamento passa a ser a nova referência (itens 4.3 e 5.5).</li>
                        <li><strong>Interpretação:</strong> normal até 25 dB (NA) em todas as frequências; sugestivo de PAINPSE quando 3.000, 4.000 e/ou 6.000 Hz passam de 25 dB e superam as demais; desencadeamento e agravamento pelos critérios numéricos dos itens 5.3 e 5.4. O sistema propõe a leitura; o diagnóstico conclusivo, o diferencial e a aptidão são do médico do trabalho responsável pelo PCMSO (itens 6 e 9).</li>
                        <li><strong>Atenção especial:</strong> empregados expostos também a substâncias ototóxicas e/ou vibração (item 7).</li>
                        <li><strong>Casos:</strong> desencadeamento ou agravamento entram no Relatório Analítico do PCMSO (item 9 “b”), e o resultado dos exames segue para o eSocial no evento S-2220 (código 0281).</li>
                    </ul>
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nTreino}. Treinamento e educação</h2>
                    <Texto v={p.treinamento} pendente="descreva o treinamento dos trabalhadores expostos" />
                </section>

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">{nEficacia}. Acompanhamento da eficácia</h2>
                    <Texto v={p.eficacia} pendente="diga o que se mede para saber se o programa funciona e com que frequência" />
                </section>

                {nObs && (
                    <section>
                        <h2 className="mb-2 text-sm font-bold uppercase">{nObs}. Observações</h2>
                        <p className="whitespace-pre-wrap">{p.observacoes}</p>
                    </section>
                )}

                <section className="break-inside-avoid">
                    <h2 className="mb-6 text-sm font-bold uppercase">{nAssina}. Responsáveis</h2>
                    <div className="grid grid-cols-2 gap-12 pt-8 text-center">
                        <div className="border-t border-black pt-1">
                            {p.coordenadorNome ?? <Pendente>coordenação</Pendente>}
                            <span className="block text-[11px]">{p.coordenadorRegistro ?? ""}</span>
                            <span className="block text-[11px]">Coordenação médico-audiológica</span>
                        </div>
                        <div className="border-t border-black pt-1">
                            {p.empresa.nome}
                            <span className="block text-[11px]">Representante da organização</span>
                        </div>
                    </div>
                </section>
            </article>
        </div>
    );
}
