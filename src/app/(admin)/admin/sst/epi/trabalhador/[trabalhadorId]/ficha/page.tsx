import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/PrintButton";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { tituloDoDocumento } from "@/modules/documentos/sgdt/tituloDoDocumento";
import { fichaDoTrabalhador } from "@/modules/sst/epi/consultas";
import { pendenciasDaEntrega, ROTULO_FORMA, ROTULO_MOTIVO } from "@/modules/sst/epi/dominio";
import { data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ trabalhadorId: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { trabalhadorId } = await params;
    const f = await fichaDoTrabalhador(decodeURIComponent(trabalhadorId)).catch(() => null);
    if (!f) return { title: "Ficha de EPI" };
    return { title: tituloDoDocumento(`Ficha de EPI ${f.trabalhador.nome}`, "EPI", { tag: f.trabalhador.empresa.nome }) };
}

const th = "border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold";
const td = "border border-neutral-400 px-2 py-1 align-top";

/**
 * Ficha de controle de EPI para imprimir (fundo branco, A4), com a linha de
 * assinatura do empregado. Não traz CPF: a ficha circula no posto de trabalho.
 */
export default async function FichaImpressaPage({ params }: Params) {
    await exigirPapel(PAPEIS_TECNICOS, "emitir a ficha de EPI");
    const { trabalhadorId } = await params;
    const f = await fichaDoTrabalhador(decodeURIComponent(trabalhadorId));
    if (!f) notFound();
    const t = f.trabalhador;

    return (
        <div className="min-h-screen bg-white p-6 text-[12px] leading-snug text-black print:p-0">
            <div className="mx-auto max-w-[210mm] space-y-4">
                <div className="flex items-center justify-between print:hidden">
                    <Link href={`/admin/sst/epi/trabalhador/${t.id}`} className="text-sm text-blue-700 hover:underline">← Voltar à ficha</Link>
                    <PrintButton />
                </div>

                <header className="border-b-2 border-black pb-2">
                    <h1 className="text-lg font-bold uppercase">Ficha de controle de fornecimento de EPI</h1>
                    <p>NR-06 — Equipamentos de Proteção Individual, itens 6.5.1 e 6.7.2</p>
                </header>

                <table className="w-full border-collapse">
                    <tbody>
                        <tr><th className={th} style={{ width: "22%" }}>Empresa</th><td className={td}>{t.empresa.nome}</td></tr>
                        <tr><th className={th}>Empregado</th><td className={td}>{t.nome}{t.matricula && <> · matrícula {t.matricula}</>}</td></tr>
                        <tr><th className={th}>Função / setor</th><td className={td}>{[t.cargo, t.setor].filter(Boolean).join(" — ") || "—"}</td></tr>
                        <tr><th className={th}>Admissão</th><td className={td}>{t.dataAdmissao ? data(t.dataAdmissao) : "—"}</td></tr>
                    </tbody>
                </table>

                <p>
                    Declaro ter recebido os equipamentos de proteção individual listados abaixo, em perfeito estado de conservação, e ter sido informado sobre a descrição e componentes, o risco contra o
                    qual protegem, as restrições e limitações, o uso, ajuste, manutenção, substituição, limpeza, higienização e guarda, comprometendo-me a utilizá-los apenas para a finalidade a que se
                    destinam e a comunicar qualquer alteração que os torne impróprios ao uso.
                </p>

                {f.entregas.length === 0 ? (
                    <p className="font-semibold">PENDENTE — nenhum fornecimento registrado.</p>
                ) : (
                    <table className="w-full border-collapse">
                        <thead>
                            <tr>
                                <th className={th}>Data</th>
                                <th className={th}>EPI</th>
                                <th className={th}>CA</th>
                                <th className={th}>Qtd.</th>
                                <th className={th}>Motivo</th>
                                <th className={th}>Recebimento</th>
                                <th className={th}>Assinatura</th>
                            </tr>
                        </thead>
                        <tbody>
                            {f.entregas.map((e) => (
                                <tr key={e.id}>
                                    <td className={td}>{data(e.dataEntrega)}</td>
                                    <td className={td}>
                                        {e.epi.descricao}
                                        {(e.lote || e.tamanho) && <span className="block text-[10px]">{[e.tamanho && `tam. ${e.tamanho}`, e.lote && `lote ${e.lote}`].filter(Boolean).join(" · ")}</span>}
                                        {e.devolvidoEm && <span className="block text-[10px]">devolvido em {data(e.devolvidoEm)}</span>}
                                    </td>
                                    <td className={td}>{e.caNaEntrega}</td>
                                    <td className={td}>{e.quantidade}</td>
                                    <td className={td}>{ROTULO_MOTIVO[e.motivo]}</td>
                                    <td className={td}>
                                        {e.confirmadoEm && e.formaConfirmacao
                                            ? `${data(e.confirmadoEm)} — ${ROTULO_FORMA[e.formaConfirmacao]}`
                                            : e.epi.descartavel
                                              ? "descartável"
                                              : "PENDENTE"}
                                        {pendenciasDaEntrega(e, e.epi).length > 0 && <span className="block text-[10px] font-semibold">há pendência no registro</span>}
                                    </td>
                                    <td className={td} style={{ minWidth: "32mm", height: "10mm" }} />
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                <p className="pt-6 text-[11px]">Emitida em {data(new Date())}. O registro eletrônico do fornecimento é mantido pelo SGDT.</p>
            </div>
        </div>
    );
}
