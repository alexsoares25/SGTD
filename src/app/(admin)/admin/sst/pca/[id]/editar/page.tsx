import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarPca, opcoesDoFormulario } from "@/modules/sst/pca/consultas";
import { FormularioPca } from "@/modules/sst/pca/componentes/FormularioPca";
import { Cabecalho, Cartao, paraCampoDeData } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function EditarPcaPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "editar PCA");
    const { id } = await params;
    const [p, opcoes] = await Promise.all([buscarPca(decodeURIComponent(id)), opcoesDoFormulario()]);
    if (!p) notFound();

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Editar ${p.codigo}`}
                descricao={`${p.empresa.nome} — ${p.estabelecimento}`}
                raiz={{ href: "/admin/sst/pca", rotulo: "SST — PCA" }}
                trilha={{ href: `/admin/sst/pca/${p.id}`, rotulo: p.codigo }}
            />
            <Cartao>
                <FormularioPca
                    opcoes={opcoes}
                    valores={{
                        id: p.id,
                        empresaId: p.empresaId,
                        pgrId: p.pgrId,
                        estabelecimento: p.estabelecimento,
                        responsavelId: p.responsavelId,
                        coordenadorNome: p.coordenadorNome,
                        coordenadorRegistro: p.coordenadorRegistro,
                        status: p.status,
                        dataElaboracao: paraCampoDeData(p.dataElaboracao),
                        reavaliarAte: paraCampoDeData(p.reavaliarAte),
                        objetivo: p.objetivo,
                        medidasColetivas: p.medidasColetivas,
                        protetorAuditivo: p.protetorAuditivo,
                        treinamento: p.treinamento,
                        eficacia: p.eficacia,
                        observacoes: p.observacoes,
                    }}
                />
            </Cartao>
        </div>
    );
}
