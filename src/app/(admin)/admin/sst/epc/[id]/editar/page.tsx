import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarEpc, opcoesDoEpc } from "@/modules/sst/epc/consultas";
import { BotaoExcluirEpc } from "@/modules/sst/epc/componentes/Botoes";
import { FormularioEpc } from "@/modules/sst/epc/componentes/FormularioEpc";
import { Cabecalho, Cartao, paraCampoDeData } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function EditarEpcPage({ params }: { params: Promise<{ id: string }> }) {
    const papel = await exigirPapel(PAPEIS_TECNICOS, "editar EPC");
    const { id } = await params;
    const [e, opcoes] = await Promise.all([buscarEpc(decodeURIComponent(id)), opcoesDoEpc()]);
    if (!e) notFound();
    const podeApagar = (PAPEIS_QUE_APAGAM as readonly string[]).includes(papel);
    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Editar ${e.descricao}`}
                descricao={e.empresa.nome}
                raiz={{ href: "/admin/sst/epc", rotulo: "SST — EPC" }}
                trilha={{ href: `/admin/sst/epc/${e.id}`, rotulo: "Medida" }}
                acoes={podeApagar ? <BotaoExcluirEpc id={e.id} descricao={e.descricao} /> : undefined}
            />
            <Cartao>
                <FormularioEpc
                    opcoes={opcoes}
                    valores={{
                        id: e.id,
                        empresaId: e.empresaId,
                        pgrId: e.pgrId,
                        gheId: e.gheId,
                        riscoId: e.riscoId,
                        descricao: e.descricao,
                        localizacao: e.localizacao,
                        implantadoEm: paraCampoDeData(e.implantadoEm),
                        periodicidadeVerificacaoDias: e.periodicidadeVerificacaoDias,
                        trabalhadoresInformados: e.trabalhadoresInformados,
                        trabalhadoresInformadosEm: paraCampoDeData(e.trabalhadoresInformadosEm),
                        ativo: e.ativo,
                        observacoes: e.observacoes,
                    }}
                />
            </Cartao>
        </div>
    );
}
