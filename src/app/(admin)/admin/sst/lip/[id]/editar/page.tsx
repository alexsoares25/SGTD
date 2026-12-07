import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarLip, opcoesDoFormulario } from "@/modules/sst/lip/consultas";
import { FormularioLip } from "@/modules/sst/lip/componentes/FormularioLip";
import { Cabecalho, Cartao, paraCampoDeData } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function EditarLipPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "editar LIP");
    const { id } = await params;
    const [l, opcoes] = await Promise.all([buscarLip(decodeURIComponent(id)), opcoesDoFormulario()]);
    if (!l) notFound();

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Editar ${l.codigo}`}
                descricao={`${l.empresa.nome} — ${l.estabelecimento}`}
                raiz={{ href: "/admin/sst/lip", rotulo: "SST — LIP" }}
                trilha={{ href: `/admin/sst/lip/${l.id}`, rotulo: l.codigo }}
            />
            <Cartao>
                <FormularioLip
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
                        apuraInsalubridade: l.apuraInsalubridade,
                        apuraPericulosidade: l.apuraPericulosidade,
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
