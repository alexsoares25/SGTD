import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarPcmso, opcoesDoFormulario } from "@/modules/sst/pcmso/consultas";
import { FormularioPcmso } from "@/modules/sst/pcmso/componentes/FormularioPcmso";
import { Cabecalho, Cartao, paraCampoDeData } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function EditarPcmsoPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "editar PCMSO");
    const { id } = await params;
    const [p, opcoes] = await Promise.all([buscarPcmso(decodeURIComponent(id)), opcoesDoFormulario()]);
    if (!p) notFound();

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Editar ${p.codigo}`}
                descricao={`${p.empresa.nome} — ${p.estabelecimento}`}
                raiz={{ href: "/admin/sst/pcmso", rotulo: "SST — PCMSO" }}
                trilha={{ href: `/admin/sst/pcmso/${p.id}`, rotulo: p.codigo }}
            />
            <Cartao>
                <FormularioPcmso
                    opcoes={opcoes}
                    valores={{
                        id: p.id,
                        empresaId: p.empresaId,
                        pgrId: p.pgrId,
                        estabelecimento: p.estabelecimento,
                        numeroTrabalhadores: p.numeroTrabalhadores,
                        medicoCoordenador: p.medicoCoordenador,
                        crmCoordenador: p.crmCoordenador,
                        responsavelId: p.responsavelId,
                        status: p.status,
                        dataElaboracao: paraCampoDeData(p.dataElaboracao),
                        vigenciaAte: paraCampoDeData(p.vigenciaAte),
                        diretrizes: p.diretrizes,
                        criteriosConduta: p.criteriosConduta,
                        atividadesCriticas: p.atividadesCriticas,
                        observacoes: p.observacoes,
                    }}
                />
            </Cartao>
        </div>
    );
}
