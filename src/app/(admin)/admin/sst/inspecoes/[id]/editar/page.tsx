import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { opcoesDoEpc } from "@/modules/sst/epc/consultas";
import { BotaoExcluirInspecao } from "@/modules/sst/inspecoes/componentes/Botoes";
import { FormularioInspecao } from "@/modules/sst/inspecoes/componentes/FormularioInspecao";
import { buscarInspecao } from "@/modules/sst/inspecoes/consultas";
import { Cabecalho, Cartao, paraCampoDeData } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function EditarInspecaoPage({ params }: { params: Promise<{ id: string }> }) {
    const papel = await exigirPapel(PAPEIS_TECNICOS, "editar inspeção");
    const { id } = await params;
    const [i, opcoes] = await Promise.all([buscarInspecao(decodeURIComponent(id)), opcoesDoEpc()]);
    if (!i) notFound();
    const podeApagar = (PAPEIS_QUE_APAGAM as readonly string[]).includes(papel);
    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Editar ${i.titulo}`}
                descricao={i.empresa.nome}
                raiz={{ href: "/admin/sst/inspecoes", rotulo: "SST — Inspeções" }}
                trilha={{ href: `/admin/sst/inspecoes/${i.id}`, rotulo: "Inspeção" }}
                acoes={podeApagar ? <BotaoExcluirInspecao id={i.id} titulo={i.titulo} /> : undefined}
            />
            <Cartao>
                <FormularioInspecao
                    opcoes={opcoes}
                    valores={{ id: i.id, empresaId: i.empresaId, pgrId: i.pgrId, gheId: i.gheId, titulo: i.titulo, local: i.local, dataInspecao: paraCampoDeData(i.dataInspecao), responsavel: i.responsavel, observacoes: i.observacoes }}
                />
            </Cartao>
        </div>
    );
}
