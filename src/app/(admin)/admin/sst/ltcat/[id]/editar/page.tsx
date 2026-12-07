import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarLtcat, opcoesDoFormulario } from "@/modules/sst/ltcat/consultas";
import { FormularioLtcat } from "@/modules/sst/ltcat/componentes/FormularioLtcat";
import { Cabecalho, Cartao, paraCampoDeData } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function EditarLtcatPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "editar LTCAT");
    const { id } = await params;
    const [l, opcoes] = await Promise.all([buscarLtcat(decodeURIComponent(id)), opcoesDoFormulario()]);
    if (!l) notFound();

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Editar ${l.codigo}`}
                descricao={`${l.empresa.nome} — ${l.estabelecimento}`}
                raiz={{ href: "/admin/sst/ltcat", rotulo: "SST — LTCAT" }}
                trilha={{ href: `/admin/sst/ltcat/${l.id}`, rotulo: l.codigo }}
            />
            <Cartao>
                <FormularioLtcat
                    opcoes={opcoes}
                    valores={{
                        id: l.id,
                        empresaId: l.empresaId,
                        pgrId: l.pgrId,
                        estabelecimento: l.estabelecimento,
                        responsavelId: l.responsavelId,
                        habilitacao: l.habilitacao,
                        registroConselho: l.registroConselho,
                        numeroArt: l.numeroArt,
                        status: l.status,
                        levantamentoInicio: paraCampoDeData(l.levantamentoInicio),
                        levantamentoFim: paraCampoDeData(l.levantamentoFim),
                        dataEmissao: paraCampoDeData(l.dataEmissao),
                        reavaliarAte: paraCampoDeData(l.reavaliarAte),
                        objetivo: l.objetivo,
                        metodologia: l.metodologia,
                        equipamentos: l.equipamentos,
                        conclusao: l.conclusao,
                        observacoes: l.observacoes,
                    }}
                />
            </Cartao>
        </div>
    );
}
