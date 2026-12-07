import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/PrintButton";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { tituloDoDocumento } from "@/modules/documentos/sgdt/tituloDoDocumento";
import { buscarRegistro } from "@/modules/sst/treinamentos/consultas";
import { ROTULO_MODALIDADE, ROTULO_MOTIVO_EVENTUAL, ROTULO_TIPO, validoAte } from "@/modules/sst/treinamentos/dominio";
import { data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ registroId: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { registroId } = await params;
    const r = await buscarRegistro(decodeURIComponent(registroId)).catch(() => null);
    if (!r) return { title: "Certificado de treinamento" };
    return { title: tituloDoDocumento(`Certificado ${r.titulo} ${r.trabalhador.nome}`, "Treinamento", { tag: r.trabalhador.empresa.nome }) };
}

const th = "border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold";
const td = "border border-neutral-400 px-2 py-1 align-top";
const Pendente = ({ children }: { children: React.ReactNode }) => <span className="font-semibold">PENDENTE — {children}</span>;

/**
 * Certificado de treinamento para imprimir (fundo branco, A4), com os campos
 * que a NR-01 exige no item 1.7.1.1. O que falta no registro sai como
 * PENDENTE, nunca preenchido por suposição. Assinaturas ficam em branco para
 * o trabalhador e o responsável técnico assinarem no papel.
 */
export default async function CertificadoPage({ params }: Params) {
    await exigirPapel(PAPEIS_TECNICOS, "emitir o certificado de treinamento");
    const { registroId } = await params;
    const r = await buscarRegistro(decodeURIComponent(registroId));
    if (!r) notFound();
    const t = r.trabalhador;
    const vence = validoAte(r.dataRealizacao, r.aproveitamentoData, r.periodicidadeMeses);

    return (
        <div className="min-h-screen bg-white p-6 text-[12px] leading-snug text-black print:p-0">
            <div className="mx-auto max-w-[210mm] space-y-4">
                <div className="flex items-center justify-between print:hidden">
                    <Link href={`/admin/sst/treinamentos/trabalhador/${t.id}`} className="text-sm text-blue-700 hover:underline">← Voltar</Link>
                    <PrintButton />
                </div>

                <header className="border-b-2 border-black pb-2 text-center">
                    <h1 className="text-lg font-bold uppercase">Certificado de treinamento</h1>
                    <p>NR-01, item 1.7 — treinamento {ROTULO_TIPO[r.tipo].toLowerCase()}{r.norma ? ` · ${r.norma}` : ""}</p>
                </header>

                <p>
                    Certificamos que <strong>{t.nome}</strong>, da empresa <strong>{t.empresa.nome}</strong>
                    {t.cargo ? <>, função de {t.cargo}</> : null}, concluiu o treinamento <strong>{r.titulo}</strong>.
                </p>

                <table className="w-full border-collapse">
                    <tbody>
                        <tr><th className={th} style={{ width: "28%" }}>Data de realização</th><td className={td}>{data(r.dataRealizacao)}</td></tr>
                        <tr><th className={th}>Carga horária</th><td className={td}>{r.cargaHoraria ? `${r.cargaHoraria} horas` : <Pendente>informe a carga horária</Pendente>}</td></tr>
                        <tr><th className={th}>Local</th><td className={td}>{r.local?.trim() || <Pendente>informe o local</Pendente>}</td></tr>
                        {r.modalidade && <tr><th className={th}>Modalidade</th><td className={td}>{ROTULO_MODALIDADE[r.modalidade]}</td></tr>}
                        {r.motivoEventual && <tr><th className={th}>Motivo</th><td className={td}>{ROTULO_MOTIVO_EVENTUAL[r.motivoEventual]}</td></tr>}
                        <tr><th className={th}>Instrutor</th><td className={td}>{r.instrutorNome?.trim() ? <>{r.instrutorNome}{r.instrutorQualificacao?.trim() ? ` — ${r.instrutorQualificacao}` : <> — <Pendente>informe a qualificação</Pendente></>}</> : <Pendente>informe nome e qualificação do instrutor</Pendente>}</td></tr>
                        <tr><th className={th}>Validade</th><td className={td}>{vence ? `até ${data(vence)} (reciclagem a cada ${r.periodicidadeMeses} meses)` : "sem reciclagem periódica definida"}</td></tr>
                    </tbody>
                </table>

                <div>
                    <h2 className="mb-1 font-semibold uppercase">Conteúdo programático</h2>
                    {r.conteudoProgramatico?.trim() ? <p className="whitespace-pre-wrap">{r.conteudoProgramatico}</p> : <p><Pendente>informe o conteúdo programático</Pendente></p>}
                </div>

                {r.aproveitamentoData && (
                    <div>
                        <h2 className="mb-1 font-semibold uppercase">Aproveitamento de conteúdo</h2>
                        <p>
                            Foi aproveitado o conteúdo de treinamento anterior: {r.aproveitamentoConteudo}, realizado em {data(r.aproveitamentoData)} (NR-01, 1.7.6.1 e 1.7.8). A validade conta da data do treinamento mais antigo.
                        </p>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-10 pt-14 text-center">
                    <div>
                        <div className="border-t border-black pt-1">{t.nome}</div>
                        <div className="text-[11px]">Trabalhador</div>
                    </div>
                    <div>
                        <div className="border-t border-black pt-1">{r.responsavelTecnicoNome?.trim() || <Pendente>responsável técnico</Pendente>}</div>
                        <div className="text-[11px]">Responsável técnico do treinamento</div>
                    </div>
                </div>

                <p className="pt-4 text-[11px]">O certificado deve ser disponibilizado ao trabalhador e uma cópia arquivada na organização (NR-01, 1.7.3).</p>
            </div>
        </div>
    );
}
