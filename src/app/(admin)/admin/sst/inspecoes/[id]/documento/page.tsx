import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/PrintButton";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { tituloDoDocumento } from "@/modules/documentos/sgdt/tituloDoDocumento";
import { ROTULO_RESULTADO } from "@/modules/sst/epc/dominio";
import { buscarInspecao } from "@/modules/sst/inspecoes/consultas";
import { ROTULO_CONCLUSAO } from "@/modules/sst/inspecoes/dominio";
import { data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { id } = await params;
    const i = await buscarInspecao(decodeURIComponent(id)).catch(() => null);
    if (!i) return { title: "Relatório de inspeção" };
    return { title: tituloDoDocumento(`Inspeção ${i.titulo}`, "Inspeção", { tag: i.empresa.nome }) };
}

const th = "border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold";
const td = "border border-neutral-400 px-2 py-1 align-top";
const Pendente = ({ children }: { children: React.ReactNode }) => <span className="font-semibold">PENDENTE — {children}</span>;

/** Relatório da inspeção para imprimir (fundo branco, A4), com a linha de assinatura do responsável. */
export default async function RelatorioInspecaoPage({ params }: Params) {
    await exigirPapel(PAPEIS_TECNICOS, "emitir o relatório de inspeção");
    const { id } = await params;
    const i = await buscarInspecao(decodeURIComponent(id));
    if (!i) notFound();

    return (
        <div className="min-h-screen bg-white p-6 text-[12px] leading-snug text-black print:p-0">
            <div className="mx-auto max-w-[210mm] space-y-4">
                <div className="flex items-center justify-between print:hidden">
                    <Link href={`/admin/sst/inspecoes/${i.id}`} className="text-sm text-blue-700 hover:underline">← Voltar</Link>
                    <PrintButton />
                </div>

                <header className="border-b-2 border-black pb-2">
                    <h1 className="text-lg font-bold uppercase">Relatório de inspeção</h1>
                    <p>NR-01, item 1.5.5.3.2 “b” — inspeção dos locais e equipamentos de trabalho</p>
                </header>

                <table className="w-full border-collapse">
                    <tbody>
                        <tr><th className={th} style={{ width: "22%" }}>Empresa</th><td className={td}>{i.empresa.nome}</td></tr>
                        <tr><th className={th}>Inspeção</th><td className={td}>{i.titulo}</td></tr>
                        <tr><th className={th}>Data</th><td className={td}>{data(i.dataInspecao)}</td></tr>
                        <tr><th className={th}>Local</th><td className={td}>{i.local?.trim() || <Pendente>informe o local</Pendente>}</td></tr>
                        {i.ghe && <tr><th className={th}>Grupo</th><td className={td}>{i.ghe.setor} — {i.ghe.cargo}</td></tr>}
                        {i.pgr && <tr><th className={th}>PGR</th><td className={td}>{i.pgr.codigo}</td></tr>}
                        <tr><th className={th}>Conclusão</th><td className={td}>{ROTULO_CONCLUSAO[i.conclusao]} ({i.resumo.conformes} conforme(s), {i.resumo.naoConformes} não conforme(s), {i.resumo.naoAplicaveis} não aplicável(is))</td></tr>
                    </tbody>
                </table>

                {i.itens.length === 0 ? (
                    <p><Pendente>nenhum item registrado</Pendente></p>
                ) : (
                    <table className="w-full border-collapse">
                        <thead>
                            <tr><th className={th}>Nº</th><th className={th}>Item</th><th className={th}>Resultado</th><th className={th}>Observação</th><th className={th}>Plano de ação</th></tr>
                        </thead>
                        <tbody>
                            {i.itens.map((it) => (
                                <tr key={it.id}>
                                    <td className={td}>{it.ordem}</td>
                                    <td className={td}>{it.descricao}</td>
                                    <td className={td}>{ROTULO_RESULTADO[it.resultado]}</td>
                                    <td className={td}>{it.observacao ?? ""}</td>
                                    <td className={td}>{it.resultado !== "NAO_CONFORME" ? "—" : it.acao ? "ação criada" : <Pendente>sem ação</Pendente>}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                {i.observacoes?.trim() && <p className="whitespace-pre-wrap">{i.observacoes}</p>}

                <div className="pt-14 text-center">
                    <div className="mx-auto w-72 border-t border-black pt-1">{i.responsavel?.trim() || <Pendente>responsável pela inspeção</Pendente>}</div>
                    <div className="text-[11px]">Responsável pela inspeção</div>
                </div>
            </div>
        </div>
    );
}
