import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/PrintButton";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { tituloDoDocumento } from "@/modules/documentos/sgdt/tituloDoDocumento";
import { enderecoEmTexto } from "@/modules/engenharia/dominio";
import { ROTULO_EXPOSICAO, ROTULO_TIPO_RISCO } from "@/modules/sst/dominio";
import { buscarExameRealizado, examesDoMesmoAso } from "@/modules/sst/exames/consultas";
import { faltasDoAso, ROTULO_APTIDAO, ROTULO_ESPECIE, ROTULO_INTERPRETACAO } from "@/modules/sst/exames/dominio";
import { riscoPedeExameEspecifico, ROTULO_TIPO_EXAME } from "@/modules/sst/pcmso/dominio";
import { formatarCpf } from "@/modules/sst/trabalhadores/dominio";
import { data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { id } = await params;
    const e = await buscarExameRealizado(decodeURIComponent(id)).catch(() => null);
    if (!e) return { title: "ASO" };
    return { title: tituloDoDocumento(`ASO — ${e.trabalhador.nome}`, "PCMSO", { tag: e.trabalhador.empresa.nome }) };
}

const th = "border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold align-top";
const td = "border border-neutral-400 px-2 py-1 align-top";

/**
 * Atestado de Saúde Ocupacional — NR-07, item 7.5.19. O conteúdo mínimo das
 * alíneas "a" a "g" do 7.5.19.1 está no documento; o que não tem como ser
 * impresso é apontado em vez de sair em branco.
 */
export default async function AsoPage({ params }: Params) {
    await exigirPapel(PAPEIS_TECNICOS, "emitir ASO");
    const { id } = await params;
    const e = await buscarExameRealizado(decodeURIComponent(id));
    if (!e) notFound();

    const doMesmoDia = await examesDoMesmoAso(e.id);
    const t = e.trabalhador;
    /**
     * 7.5.19.1 "c": vão no ASO os perigos do PGR "que necessitem de controle
     * médico previsto no PCMSO" — não todo o inventário do grupo. Risco que
     * não gera exame (queda de mesmo nível, por exemplo) se trata por plano
     * de ação do PGR e não entra aqui. Com programa ligado, quem decide é o
     * quadro de exames; sem ele, a regra geral do risco.
     */
    const comExame = new Set((e.pcmso?.exames ?? []).map((x) => x.riscoId).filter((x): x is string => !!x));
    const todosDoGrupo = t.ghe?.riscos ?? [];
    const riscos = e.pcmso
        ? todosDoGrupo.filter((r) => comExame.has(r.id))
        : todosDoGrupo.filter((r) => riscoPedeExameEspecifico(r));
    const semControle = todosDoGrupo.length - riscos.length;
    const complementares = doMesmoDia.filter((x) => x.especie === "COMPLEMENTAR");
    const clinico = doMesmoDia.find((x) => x.especie === "CLINICO") ?? (e.especie === "CLINICO" ? e : null);

    const faltas = faltasDoAso({
        organizacao: !!t.empresa.nome && !!t.empresa.cpfCnpj,
        empregado: !!t.nome && !!t.cpf && !!t.cargo,
        riscos: !!t.ghe,
        exames: doMesmoDia.length > 0,
        aptidao: !!(clinico && "aptidao" in clinico && clinico.aptidao),
        medicoPcmso: !!e.pcmso?.medicoCoordenador,
        medicoExaminador: !!e.medicoExaminador && !!e.crmExaminador,
    });

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                <Link href={`/admin/sst/trabalhadores/${t.id}`} className="text-sm text-fg-subtle hover:text-fg hover:underline">← Voltar ao trabalhador</Link>
                <PrintButton label="Imprimir / salvar PDF" />
            </div>

            {faltas.length > 0 && (
                <div className="mx-auto max-w-[900px] rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-fg print:hidden">
                    <p className="font-semibold">Falta conteúdo obrigatório do ASO (NR-07, item 7.5.19.1):</p>
                    <ul className="mt-1 list-disc pl-5 text-fg-subtle">
                        {faltas.map((f) => <li key={f.alinea}>{f.alinea}) {f.texto}</li>)}
                    </ul>
                </div>
            )}

            <article className="mx-auto max-w-[900px] space-y-5 rounded-lg bg-white p-8 text-[12px] leading-relaxed text-black shadow-lg print:max-w-none print:rounded-none print:p-0 print:shadow-none">
                <header className="border-b-2 border-black pb-3 text-center">
                    <p className="text-[11px] uppercase tracking-widest">Atestado de Saúde Ocupacional</p>
                    <h1 className="text-xl font-bold">ASO — NR-07, item 7.5.19</h1>
                    <p className="mt-1 font-mono text-[11px]">
                        {ROTULO_TIPO_EXAME[e.natureza]} · Exame em {data(e.dataRealizacao)}
                        {e.asoEmitidoEm ? ` · ASO emitido em ${data(e.asoEmitidoEm)}` : ""}
                    </p>
                </header>

                <section>
                    <h2 className="mb-1 text-sm font-bold uppercase">a) Organização</h2>
                    <table className="w-full border-collapse">
                        <tbody>
                            <tr><th className={th}>Razão social</th><td className={td} colSpan={3}>{t.empresa.nome}</td></tr>
                            <tr>
                                <th className={th}>CNPJ / CAEPF</th><td className={td}>{t.empresa.cpfCnpj ?? "—"}</td>
                                <th className={th}>Programa</th><td className={td}>{e.pcmso?.codigo ?? "—"}</td>
                            </tr>
                            <tr><th className={th}>Endereço</th><td className={td} colSpan={3}>{enderecoEmTexto(t.empresa.endereco) || "—"}</td></tr>
                        </tbody>
                    </table>
                </section>

                <section>
                    <h2 className="mb-1 text-sm font-bold uppercase">b) Empregado</h2>
                    <table className="w-full border-collapse">
                        <tbody>
                            <tr>
                                <th className={th}>Nome</th><td className={td}>{t.nome}</td>
                                <th className={th}>CPF</th><td className={td}>{formatarCpf(t.cpf)}</td>
                            </tr>
                            <tr>
                                <th className={th}>Função</th><td className={td}>{t.cargo}</td>
                                <th className={th}>Setor</th><td className={td}>{t.ghe ? `${t.ghe.setor} — ${t.ghe.cargo}` : (t.setor ?? "—")}</td>
                            </tr>
                            <tr>
                                <th className={th}>Nascimento</th><td className={td}>{data(t.dataNascimento)}</td>
                                <th className={th}>Admissão</th><td className={td}>{data(t.dataAdmissao)}</td>
                            </tr>
                        </tbody>
                    </table>
                </section>

                <section>
                    <h2 className="mb-1 text-sm font-bold uppercase">c) Riscos do PGR que exigem controle médico</h2>
                    {!t.ghe ? (
                        <p className="font-semibold">
                            PENDENTE — o trabalhador não está vinculado a grupo homogêneo, e sem isso não há como declarar os
                            riscos nem a sua inexistência.
                        </p>
                    ) : riscos.length ? (
                        <table className="w-full border-collapse text-[11px]">
                            <thead>
                                <tr>
                                    <th className={th}>Perigo / fator de risco</th>
                                    <th className={th}>Tipo</th>
                                    <th className={th}>Exposição</th>
                                </tr>
                            </thead>
                            <tbody>
                                {riscos.map((r) => (
                                    <tr key={r.id}>
                                        <td className={td}>{r.perigo}</td>
                                        <td className={td}>{ROTULO_TIPO_RISCO[r.tipo]}</td>
                                        <td className={td}>{ROTULO_EXPOSICAO[r.exposicao]}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p>
                            Não foram identificados, no inventário de riscos do PGR, perigos ou fatores de risco que
                            necessitem de controle médico para esta função.
                        </p>
                    )}
                    {semControle > 0 && (
                        <p className="mt-1 text-[11px]">
                            O grupo tem ainda {semControle} risco(s) no inventário sem exame previsto no PCMSO: são tratados
                            por medida de prevenção no PGR e, por isso, não constam deste atestado (NR-07, item 7.5.19.1
                            &quot;c&quot;).
                        </p>
                    )}
                </section>

                <section>
                    <h2 className="mb-1 text-sm font-bold uppercase">d) Exames realizados</h2>
                    <table className="w-full border-collapse text-[11px]">
                        <thead>
                            <tr>
                                <th className={th}>Exame</th>
                                <th className={th}>Espécie</th>
                                <th className={th}>Data</th>
                                <th className={th}>Resultado</th>
                            </tr>
                        </thead>
                        <tbody>
                            {doMesmoDia.map((x) => (
                                <tr key={x.id}>
                                    <td className={td}>{x.exame}</td>
                                    <td className={td}>{ROTULO_ESPECIE[x.especie]}</td>
                                    <td className={td}>{data(x.dataRealizacao)}</td>
                                    <td className={td}>
                                        {x.especie === "CLINICO"
                                            ? x.aptidao ? ROTULO_APTIDAO[x.aptidao] : "—"
                                            : x.interpretacao ? ROTULO_INTERPRETACAO[x.interpretacao] : "—"}
                                    </td>
                                </tr>
                            ))}
                            {!doMesmoDia.length && <tr><td className={td} colSpan={4}>Nenhum exame registrado nesta data.</td></tr>}
                        </tbody>
                    </table>
                    {complementares.length === 0 && (
                        <p className="mt-1 text-[11px]">
                            Sem exames complementares nesta avaliação. Quando houver exame complementar sem exame clínico, a
                            organização emite recibo de entrega do resultado ao empregado (NR-07, item 7.5.19.3).
                        </p>
                    )}
                </section>

                <section>
                    <h2 className="mb-1 text-sm font-bold uppercase">e) Conclusão</h2>
                    <table className="w-full border-collapse">
                        <tbody>
                            <tr>
                                <th className={th}>Definição</th>
                                <td className={`${td} text-base font-bold`}>
                                    {e.especie === "CLINICO" && e.aptidao ? ROTULO_APTIDAO[e.aptidao].toUpperCase() : "PENDENTE"}
                                    {" para a função de "}{t.cargo}
                                </td>
                            </tr>
                            {e.observacoes && <tr><th className={th}>Observações</th><td className={td}>{e.observacoes}</td></tr>}
                        </tbody>
                    </table>
                    <p className="mt-1 text-[11px]">
                        A aptidão para atividades específicas exigidas em outras Normas Regulamentadoras é consignada neste
                        atestado (NR-07, item 7.5.19.2).
                    </p>
                </section>

                <section className="grid grid-cols-2 gap-10 pt-10 text-center text-[11px] break-inside-avoid">
                    <div className="border-t border-black pt-1">
                        {e.pcmso?.medicoCoordenador ?? "Médico responsável pelo PCMSO"}
                        <br />f) Médico responsável pelo PCMSO{e.pcmso?.crmCoordenador ? ` — ${e.pcmso.crmCoordenador}` : ""}
                    </div>
                    <div className="border-t border-black pt-1">
                        {e.medicoExaminador ?? "Médico examinador"}
                        <br />g) Médico que realizou o exame{e.crmExaminador ? ` — ${e.crmExaminador}` : ""} · {data(e.dataRealizacao)}
                    </div>
                </section>

                <section className="break-inside-avoid border-t border-black pt-3">
                    <p className="text-[11px]">
                        Recebi uma via deste atestado. Nome e assinatura do empregado:
                    </p>
                    <div className="mt-8 grid grid-cols-2 gap-10 text-center text-[11px]">
                        <div className="border-t border-black pt-1">{t.nome}</div>
                        <div className="border-t border-black pt-1">Data</div>
                    </div>
                    <p className="mt-2 text-[10px] text-neutral-600">
                        O ASO deve ser comprovadamente disponibilizado ao empregado e fornecido em meio físico quando
                        solicitado (NR-07, item 7.5.19). Os dados deste exame são registrados em prontuário médico individual
                        sob responsabilidade do médico responsável pelo PCMSO (item 7.6.1), mantido por no mínimo 20 anos após
                        o desligamento (item 7.6.1.1).
                    </p>
                </section>
            </article>
        </div>
    );
}
