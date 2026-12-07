import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarErgonomia, opcoesDoFormulario } from "@/modules/sst/ergonomia/consultas";
import { FormularioErgonomia } from "@/modules/sst/ergonomia/componentes/FormularioErgonomia";
import { Cabecalho, Cartao, paraCampoDeData } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function EditarErgonomiaPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "editar AEP/AET");
    const { id } = await params;
    const [e, opcoes] = await Promise.all([buscarErgonomia(decodeURIComponent(id)), opcoesDoFormulario()]);
    if (!e) notFound();

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Editar ${e.codigo}`}
                descricao={`${e.empresa.nome} — ${e.estabelecimento}`}
                raiz={{ href: "/admin/sst/ergonomia", rotulo: "SST — Ergonomia" }}
                trilha={{ href: `/admin/sst/ergonomia/${e.id}`, rotulo: e.codigo }}
            />
            <Cartao>
                <FormularioErgonomia
                    opcoes={opcoes}
                    valores={{
                        id: e.id,
                        tipo: e.tipo,
                        empresaId: e.empresaId,
                        pgrId: e.pgrId,
                        estabelecimento: e.estabelecimento,
                        porte: e.porte,
                        numeroEmpregados: e.numeroEmpregados,
                        responsavelId: e.responsavelId,
                        elaboradoPor: e.elaboradoPor,
                        formacao: e.formacao,
                        registroProfissional: e.registroProfissional,
                        status: e.status,
                        avaliacaoInicio: paraCampoDeData(e.avaliacaoInicio),
                        avaliacaoFim: paraCampoDeData(e.avaliacaoFim),
                        dataEmissao: paraCampoDeData(e.dataEmissao),
                        reavaliarAte: paraCampoDeData(e.reavaliarAte),
                        abordagens: e.abordagens,
                        gatilhos: e.gatilhos,
                        gatilhoDescricao: e.gatilhoDescricao,
                        trabalhadoresOuvidos: e.trabalhadoresOuvidos,
                        ouvidosDescricao: e.ouvidosDescricao,
                        objetivo: e.objetivo,
                        metodologia: e.metodologia,
                        etapaDemanda: e.etapaDemanda,
                        etapaFuncionamento: e.etapaFuncionamento,
                        diagnostico: e.diagnostico,
                        recomendacoes: e.recomendacoes,
                        restituicao: e.restituicao,
                        restituicaoEm: paraCampoDeData(e.restituicaoEm),
                        conclusao: e.conclusao,
                        observacoes: e.observacoes,
                    }}
                />
            </Cartao>
        </div>
    );
}
