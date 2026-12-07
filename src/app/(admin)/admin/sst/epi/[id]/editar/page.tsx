import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_QUE_APAGAM, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarEpi, empresasParaEpi } from "@/modules/sst/epi/consultas";
import { BotaoExcluirEpi } from "@/modules/sst/epi/componentes/Botoes";
import { FormularioEpi } from "@/modules/sst/epi/componentes/FormularioEpi";
import { Cabecalho, Cartao, paraCampoDeData } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function EditarEpiPage({ params }: { params: Promise<{ id: string }> }) {
    const papel = await exigirPapel(PAPEIS_TECNICOS, "editar EPI");
    const { id } = await params;
    const [e, empresas] = await Promise.all([buscarEpi(decodeURIComponent(id)), empresasParaEpi()]);
    if (!e) notFound();
    const podeApagar = (PAPEIS_QUE_APAGAM as readonly string[]).includes(papel);

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Editar ${e.descricao}`}
                descricao={`${e.empresa.nome} · CA ${e.certificadoAprovacao} · ${e._count.entregas} fornecimento(s)`}
                raiz={{ href: "/admin/sst/epi", rotulo: "SST — EPI" }}
                acoes={podeApagar ? <BotaoExcluirEpi id={e.id} descricao={e.descricao} /> : undefined}
            />
            <Cartao>
                <FormularioEpi
                    empresas={empresas}
                    valores={{
                        id: e.id,
                        empresaId: e.empresaId,
                        descricao: e.descricao,
                        categoria: e.categoria,
                        certificadoAprovacao: e.certificadoAprovacao,
                        caValidade: paraCampoDeData(e.caValidade),
                        fabricante: e.fabricante,
                        modelo: e.modelo,
                        descartavel: e.descartavel,
                        periodicidadeTrocaDias: e.periodicidadeTrocaDias,
                        exigeTreinamento: e.exigeTreinamento,
                        ativo: e.ativo,
                        observacoes: e.observacoes,
                        entregas: e._count.entregas,
                    }}
                />
            </Cartao>
        </div>
    );
}
