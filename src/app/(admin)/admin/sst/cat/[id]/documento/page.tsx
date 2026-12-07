import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/PrintButton";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { tituloDoDocumento } from "@/modules/documentos/sgdt/tituloDoDocumento";
import { buscarCat, dadosParaS2210 } from "@/modules/sst/cat/consultas";
import {
    conferirCat,
    ROTULO_INICIATIVA,
    ROTULO_LATERALIDADE,
    ROTULO_TIPO_ACIDENTE,
    ROTULO_TIPO_CAT,
    ROTULO_TIPO_LOCAL,
} from "@/modules/sst/cat/dominio";
import { agenteCausador, naturezaDaLesao, parteDoCorpo, situacaoGeradora } from "@/modules/sst/cat/tabelas";
import { data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { id } = await params;
    const c = await buscarCat(id).catch(() => null);
    if (!c) return { title: "CAT" };
    return { title: tituloDoDocumento(`CAT ${c.trabalhador.nome}`, "CAT", { tag: c.trabalhador.empresa.nome }) };
}

const th = "border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold";
const td = "border border-neutral-400 px-2 py-1 align-top";
const hhmm = (h: string | null) => (h && h.length === 4 ? `${h.slice(0, 2)}:${h.slice(2)}` : null);
const sn = (v: boolean | null) => (v === null ? null : v ? "Sim" : "Não");
const item = (i: { codigo: string; descricao: string } | null | undefined, c: string | null) => (c ? `${i?.descricao ?? "código fora das tabelas"} (${c})` : null);

function Pendente({ v }: { v: React.ReactNode }) {
    return v ? <>{v}</> : <strong>PENDENTE</strong>;
}

/**
 * Relatório da CAT para guardar e entregar ao trabalhador. Reproduz os dados
 * do evento S-2210; não substitui o formulário da Portaria SEPRT/ME 4.334,
 * que o eSocial emite a partir do recibo (MOS, item 1.9). Tem CPF e dado de
 * saúde: é documento individual, não circula em relatório agregado.
 */
export default async function DocumentoDaCatPage({ params }: Params) {
    await exigirPapel(PAPEIS_TECNICOS, "emitir o documento da CAT");
    const { id } = await params;
    const c = await buscarCat(id);
    if (!c) notFound();
    const t = c.trabalhador;
    const dados = await dadosParaS2210(c.id);
    const pendencias = dados ? conferirCat(dados) : [];

    return (
        <div className="min-h-screen bg-white p-6 text-[12px] leading-snug text-black print:p-0">
            <div className="mx-auto max-w-[210mm] space-y-4">
                <div className="flex items-center justify-between print:hidden">
                    <Link href={`/admin/sst/cat/${c.id}`} className="text-sm text-blue-700 hover:underline">← Voltar à CAT</Link>
                    <PrintButton />
                </div>

                <header className="border-b-2 border-black pb-2">
                    <h1 className="text-lg font-bold uppercase">Comunicação de Acidente de Trabalho — CAT</h1>
                    <p>
                        {ROTULO_TIPO_CAT[c.tipoCat]} · {ROTULO_TIPO_ACIDENTE[c.tipoAcidente]} · evento S-2210 do eSocial
                    </p>
                </header>

                {pendencias.length > 0 && (
                    <p className="border border-black p-2 font-semibold">
                        PENDENTE — este registro ainda tem {pendencias.length} pendência(s) para o evento S-2210; o documento está incompleto.
                    </p>
                )}

                <table className="w-full border-collapse">
                    <tbody>
                        <tr><th className={th} style={{ width: "26%" }}>Empregador</th><td className={td}>{t.empresa.nome}{t.empresa.cpfCnpj && <> · {t.empresa.cpfCnpj}</>}</td></tr>
                        <tr><th className={th}>Trabalhador</th><td className={td}>{t.nome}</td></tr>
                        <tr><th className={th}>CPF / matrícula</th><td className={td}>{t.cpf}{t.matricula && <> · matrícula {t.matricula}</>}</td></tr>
                        <tr><th className={th}>Cargo / setor</th><td className={td}>{[t.cargo, t.setor].filter(Boolean).join(" — ") || "—"}</td></tr>
                        <tr><th className={th}>Número da CAT (recibo)</th><td className={td}>{c.recibo ?? <strong>PENDENTE — aguardando aceite do eSocial</strong>}</td></tr>
                    </tbody>
                </table>

                <h2 className="pt-2 text-sm font-bold uppercase">Acidente</h2>
                <table className="w-full border-collapse">
                    <tbody>
                        <tr><th className={th} style={{ width: "26%" }}>Data e hora</th><td className={td}>{data(c.dataAcidente)}{hhmm(c.horaAcidente) && <> às {hhmm(c.horaAcidente)}</>}</td></tr>
                        {c.tipoAcidente !== 2 && <tr><th className={th}>Horas trabalhadas antes</th><td className={td}>{hhmm(c.horasTrabalhadasAntes) ?? "—"}</td></tr>}
                        <tr><th className={th}>Óbito</th><td className={td}>{c.obito ? `Sim${c.dataObito ? `, em ${data(c.dataObito)}` : ""}` : "Não"}</td></tr>
                        <tr><th className={th}>Comunicou à polícia</th><td className={td}>{c.comunicouPolicia ? "Sim" : "Não"}</td></tr>
                        <tr><th className={th}>Iniciativa</th><td className={td}>{ROTULO_INICIATIVA[c.iniciativa]}</td></tr>
                        <tr><th className={th}>Último dia trabalhado</th><td className={td}>{c.ultimoDiaTrabalhado ? data(c.ultimoDiaTrabalhado) : "—"}</td></tr>
                        <tr><th className={th}>Houve afastamento</th><td className={td}>{sn(c.houveAfastamento) ?? "—"}</td></tr>
                        <tr><th className={th}>Situação geradora</th><td className={td}><Pendente v={item(situacaoGeradora(c.situacaoGeradora), c.situacaoGeradora)} /></td></tr>
                        <tr><th className={th}>Observação</th><td className={`${td} whitespace-pre-wrap`}>{c.observacao ?? "—"}</td></tr>
                    </tbody>
                </table>

                <h2 className="pt-2 text-sm font-bold uppercase">Local do acidente</h2>
                <table className="w-full border-collapse">
                    <tbody>
                        <tr><th className={th} style={{ width: "26%" }}>Tipo de local</th><td className={td}>{c.tipoLocal ? ROTULO_TIPO_LOCAL[c.tipoLocal] : <strong>PENDENTE</strong>}</td></tr>
                        <tr><th className={th}>Endereço</th><td className={td}>{[c.tipoLogradouro, c.logradouro, c.numeroLogradouro, c.complementoLocal, c.bairro].filter(Boolean).join(", ") || <strong>PENDENTE</strong>}</td></tr>
                        <tr><th className={th}>Município / UF / CEP</th><td className={td}>{[c.codigoMunicipio, c.uf, c.cep, c.pais && `país ${c.pais}`, c.codigoPostal].filter(Boolean).join(" · ") || "—"}</td></tr>
                        {c.descricaoLocal && <tr><th className={th}>Especificação</th><td className={td}>{c.descricaoLocal}</td></tr>}
                    </tbody>
                </table>

                <h2 className="pt-2 text-sm font-bold uppercase">Parte atingida e agente causador</h2>
                <table className="w-full border-collapse">
                    <tbody>
                        <tr><th className={th} style={{ width: "26%" }}>Parte do corpo atingida</th><td className={td}><Pendente v={item(parteDoCorpo(c.parteAtingida), c.parteAtingida)} />{c.lateralidade !== null && <> · {ROTULO_LATERALIDADE[c.lateralidade]}</>}</td></tr>
                        <tr><th className={th}>Agente causador</th><td className={td}><Pendente v={item(agenteCausador(c.agenteCausador) ?? situacaoGeradora(c.agenteCausador), c.agenteCausador)} /></td></tr>
                    </tbody>
                </table>

                <h2 className="pt-2 text-sm font-bold uppercase">Atestado médico</h2>
                <table className="w-full border-collapse">
                    <tbody>
                        <tr><th className={th} style={{ width: "26%" }}>Atendimento</th><td className={td}>{c.dataAtendimento ? `${data(c.dataAtendimento)} às ${hhmm(c.horaAtendimento) ?? "—"}` : <strong>PENDENTE</strong>}</td></tr>
                        <tr><th className={th}>Internação</th><td className={td}>{sn(c.internacao) ?? <strong>PENDENTE</strong>}</td></tr>
                        <tr><th className={th}>Duração provável do tratamento</th><td className={td}>{c.duracaoTratamento !== null ? `${c.duracaoTratamento} dia(s)` : <strong>PENDENTE</strong>}</td></tr>
                        <tr><th className={th}>Afastamento</th><td className={td}>{sn(c.afastamento) ?? <strong>PENDENTE</strong>}</td></tr>
                        <tr><th className={th}>Natureza da lesão</th><td className={td}><Pendente v={item(naturezaDaLesao(c.naturezaLesao), c.naturezaLesao)} /></td></tr>
                        <tr><th className={th}>CID-10</th><td className={td}><Pendente v={c.cid} /></td></tr>
                        {c.diagnosticoProvavel && <tr><th className={th}>Diagnóstico provável</th><td className={td}>{c.diagnosticoProvavel}</td></tr>}
                        {c.complementoLesao && <tr><th className={th}>Complemento da lesão</th><td className={td}>{c.complementoLesao}</td></tr>}
                        {c.observacaoMedica && <tr><th className={th}>Observação</th><td className={td}>{c.observacaoMedica}</td></tr>}
                        <tr><th className={th}>Médico emitente</th><td className={td}>{c.emitenteNome ? `${c.emitenteNome} — ${[c.emitenteOrgao === 1 ? "CRM" : c.emitenteOrgao === 2 ? "CRO" : c.emitenteOrgao === 3 ? "RMS" : null, c.emitenteRegistro, c.emitenteUf].filter(Boolean).join(" ")}` : <strong>PENDENTE</strong>}</td></tr>
                    </tbody>
                </table>

                <div className="grid grid-cols-2 gap-8 pt-10 text-center text-[11px]">
                    <div className="border-t border-black pt-1">Empregador ou representante</div>
                    <div className="border-t border-black pt-1">Recebi uma cópia — trabalhador</div>
                </div>

                <p className="pt-4 text-[11px]">
                    Emitido em {data(new Date())}. Este relatório reproduz os dados do evento S-2210; o formulário oficial da CAT (Portaria SEPRT/ME nº 4.334/2021) é emitido
                    pelo eSocial a partir do recibo. Retificado o evento, entregue ao trabalhador uma nova cópia.
                </p>
            </div>
        </div>
    );
}
