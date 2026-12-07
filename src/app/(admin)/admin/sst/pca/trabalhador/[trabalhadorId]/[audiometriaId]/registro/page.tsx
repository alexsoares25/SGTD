import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/PrintButton";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { ROTULO_INDICADOR_RESULTADO } from "@/modules/sst/esocial/dominio";
import { ROTULO_TIPO_EXAME } from "@/modules/sst/pcmso/dominio";
import { registroDoExame } from "@/modules/sst/pca/consultas";
import {
    FREQUENCIAS_AEREA,
    FREQUENCIAS_OSSEA,
    ORELHAS,
    pendenciasDoRegistro,
    ROTULO_CLASSE_ORELHA,
    ROTULO_EVOLUCAO,
    ROTULO_ORELHA,
} from "@/modules/sst/pca/dominio";
import { GraficoAudiograma } from "@/modules/sst/pca/componentes/GraficoAudiograma";
import { data } from "@/modules/sst/componentes/Pecas";
import { formatarCpf, idadeEm } from "@/modules/sst/trabalhadores/dominio";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Registro do exame audiométrico" };

const th = "border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold";
const td = "border border-neutral-400 px-2 py-1 align-top";
const Pendente = ({ children }: { children: React.ReactNode }) => <span className="font-semibold">PENDENTE — {children}</span>;

/**
 * Registro do exame audiométrico, para o prontuário do trabalhador. Traz os
 * itens que o 3.5 do Anexo II da NR-07 manda constar, o traçado e a leitura
 * proposta. A assinatura é de quem executou o exame (3.5 "f").
 */
export default async function RegistroDoExamePage({
    params,
    searchParams,
}: {
    params: Promise<{ trabalhadorId: string; audiometriaId: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    await exigirPapel(PAPEIS_TECNICOS, "emitir o registro do exame audiométrico");
    const { trabalhadorId, audiometriaId } = await params;
    const sp = await searchParams;
    const pcaId = typeof sp.pca === "string" && sp.pca ? sp.pca : undefined;
    const a = await registroDoExame(decodeURIComponent(audiometriaId));
    if (!a || a.trabalhador.id !== decodeURIComponent(trabalhadorId)) notFound();

    const t = a.trabalhador;
    const idade = idadeEm(t.dataNascimento, a.dataExame);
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
    const volta = `/admin/sst/pca/trabalhador/${t.id}${pcaId ? `?pca=${pcaId}` : ""}`;

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                <Link href={volta} className="text-sm text-fg-subtle hover:text-fg hover:underline">← Voltar às audiometrias</Link>
                <PrintButton label="Imprimir / salvar PDF" />
            </div>

            {pend.length > 0 && (
                <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 print:hidden">
                    <p className="text-xs font-semibold text-warning">O registro ainda não atende o item 3.5 do Anexo II; o documento sai marcando cada falta.</p>
                </div>
            )}

            <article className="mx-auto max-w-[900px] space-y-5 rounded-lg bg-white p-8 text-[12px] leading-relaxed text-black shadow-lg print:max-w-none print:rounded-none print:p-0 print:shadow-none">
                <header className="border-b-2 border-black pb-3 text-center">
                    <p className="text-[11px] uppercase tracking-widest">Exame audiométrico ocupacional</p>
                    <h1 className="text-xl font-bold">Registro do exame</h1>
                    <p className="text-[10px]">NR-07, Anexo II, item 3.5 · {ROTULO_TIPO_EXAME[a.natureza]} · {a.ordem === "INICIAL" ? "exame de referência" : "exame sequencial"}</p>
                </header>

                <table className="w-full border-collapse">
                    <tbody>
                        <tr><th className={th}>Empregado</th><td className={td}>{t.nome}</td><th className={th}>Idade</th><td className={td}>{idade !== null ? `${idade} anos` : <Pendente>data de nascimento</Pendente>}</td></tr>
                        <tr><th className={th}>CPF</th><td className={td}>{formatarCpf(t.cpf)}</td><th className={th}>Função</th><td className={td}>{t.cargo}{t.setor ? ` — ${t.setor}` : ""}</td></tr>
                        <tr><th className={th}>Organização</th><td className={td}>{t.empresa.nome}</td><th className={th}>CNPJ / CPF</th><td className={td}>{t.empresa.cpfCnpj ?? <Pendente>CNPJ</Pendente>}</td></tr>
                        <tr><th className={th}>Data do exame</th><td className={td}>{data(a.dataExame)}</td><th className={th}>Repouso auditivo</th><td className={td}>{a.repousoHoras !== null ? `${a.repousoHoras} h (mínimo de 14 h)` : <Pendente>tempo de repouso</Pendente>}</td></tr>
                        <tr>
                            <th className={th}>Audiômetro</th>
                            <td className={td}>{a.audiometroFabricante && a.audiometroModelo ? `${a.audiometroFabricante} — ${a.audiometroModelo}` : <Pendente>fabricante e modelo</Pendente>}</td>
                            <th className={th}>Última aferição acústica</th>
                            <td className={td}>{a.afericaoAcusticaEm ? data(a.afericaoAcusticaEm) : <Pendente>data da aferição</Pendente>}</td>
                        </tr>
                        <tr>
                            <th className={th}>Ambiente</th>
                            <td className={td} colSpan={3}>
                                {a.cabinaConforme === null ? <Pendente>cabina ou ambiente conforme a ISO 8253-1</Pendente> : a.cabinaConforme ? "Cabina audiométrica ou ambiente acusticamente tratado, conforme a ISO 8253-1." : "Fora de cabina ou ambiente conforme a ISO 8253-1 (item 3.2.1.1)."}
                            </td>
                        </tr>
                    </tbody>
                </table>

                {a.limiares ? (
                    <>
                        <section className="break-inside-avoid">
                            <h2 className="mb-2 text-sm font-bold uppercase">Traçado audiométrico</h2>
                            <GraficoAudiograma limiares={a.limiares} referencia={a.referencia} className="flex flex-wrap items-start gap-4" />
                            <p className="mt-1 text-[11px]">
                                Orelha direita: círculo vermelho (via aérea) e “&lt;” (via óssea). Orelha esquerda: X azul (via aérea) e “&gt;” (via óssea). Faixa cinza: até 25 dB (NA), o limite do item 5.1.
                                {a.referencia && " Linha tracejada: exame de referência."}
                            </p>
                        </section>

                        <section className="break-inside-avoid">
                            <h2 className="mb-2 text-sm font-bold uppercase">Limiares (dB, NA)</h2>
                            <table className="w-full border-collapse text-center">
                                <thead>
                                    <tr>
                                        <th className={th} rowSpan={2}>Via / orelha</th>
                                        {FREQUENCIAS_AEREA.map((f) => <th key={f} className={`${th} text-center`}>{f.toLocaleString("pt-BR")}</th>)}
                                    </tr>
                                    <tr><th className={`${th} text-center`} colSpan={FREQUENCIAS_AEREA.length}>Hz</th></tr>
                                </thead>
                                <tbody>
                                    {(["aerea", "ossea"] as const).flatMap((via) =>
                                        ORELHAS.map((o) => (
                                            <tr key={`${via}${o}`}>
                                                <th className={th}>{via === "aerea" ? "Aérea" : "Óssea"} — {o}</th>
                                                {FREQUENCIAS_AEREA.map((f) => {
                                                    const fora = via === "ossea" && !(FREQUENCIAS_OSSEA as readonly number[]).includes(f);
                                                    const v = a.limiares![via][o][String(f)];
                                                    return <td key={f} className={td}>{fora || v === undefined ? "—" : v}</td>;
                                                })}
                                            </tr>
                                        )),
                                    )}
                                </tbody>
                            </table>
                            {a.justificativaSemViaOssea && <p className="mt-1"><strong>Via óssea dispensada (item 3.6.1):</strong> {a.justificativaSemViaOssea}</p>}
                        </section>

                        {a.leitura && (
                            <section className="break-inside-avoid">
                                <h2 className="mb-2 text-sm font-bold uppercase">Leitura pelos critérios do Anexo II</h2>
                                <ul className="space-y-1">
                                    {ORELHAS.map((o) => {
                                        const x = a.leitura!.interpretacao.orelhas[o];
                                        return (
                                            <li key={o}>
                                                <strong>{ROTULO_ORELHA[o]}:</strong> {ROTULO_CLASSE_ORELHA[x.classificacao.classe]}. {x.classificacao.motivo}
                                                {x.comparacao && <> Frente à referência: {ROTULO_EVOLUCAO[x.comparacao.evolucao]}{x.comparacao.criterios.length > 0 && ` — ${x.comparacao.criterios.join("; ")}`}.</>}
                                            </li>
                                        );
                                    })}
                                </ul>
                                <p className="mt-1">Resultado para o eSocial (proposta): {ROTULO_INDICADOR_RESULTADO[a.leitura.interpretacao.resultadoEsocial]}. A leitura é numérica; o diagnóstico conclusivo, o diferencial e a aptidão são do médico do trabalho responsável pelo PCMSO (item 6).</p>
                            </section>
                        )}
                    </>
                ) : (
                    <p><Pendente>os limiares gravados não passam na validação; edite o exame</Pendente></p>
                )}

                {pend.length > 0 && (
                    <section className="break-inside-avoid">
                        <h2 className="mb-2 text-sm font-bold uppercase">Pendências do registro</h2>
                        <ul className="list-disc space-y-0.5 pl-5">
                            {pend.map((x) => <li key={x}><Pendente>{x}</Pendente></li>)}
                        </ul>
                    </section>
                )}

                <section>
                    <h2 className="mb-2 text-sm font-bold uppercase">Conclusão do médico</h2>
                    {a.conclusaoMedica?.trim() ? <p className="whitespace-pre-wrap">{a.conclusaoMedica}</p> : <p><Pendente>conclusão do médico do trabalho</Pendente></p>}
                    {a.observacoes && <p className="mt-2 whitespace-pre-wrap"><strong>Observações:</strong> {a.observacoes}</p>}
                </section>

                <section className="break-inside-avoid">
                    <div className="pt-10 text-center">
                        <div className="mx-auto w-80 border-t border-black pt-1">
                            {a.profissionalNome ?? <Pendente>nome de quem executou o exame</Pendente>}
                            <span className="block text-[11px]">{a.profissionalRegistro ?? <Pendente>registro no conselho</Pendente>}</span>
                            <span className="block text-[11px]">Profissional responsável pelo exame (item 3.5 “f”)</span>
                        </div>
                    </div>
                </section>
            </article>
        </div>
    );
}
