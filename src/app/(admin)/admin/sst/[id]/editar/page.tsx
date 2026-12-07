import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarPgr, opcoesDoFormulario } from "@/modules/sst/consultas";
import { FormularioPgr, type ValoresDoPgr } from "@/modules/sst/componentes/FormularioPgr";
import { Cabecalho, Cartao, paraCampoDeData } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function EditarPgrPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "editar PGR");
    const { id } = await params;
    const [p, opcoes] = await Promise.all([buscarPgr(decodeURIComponent(id)), opcoesDoFormulario()]);
    if (!p) notFound();

    return (
        <div className="space-y-6">
            <Cabecalho titulo={`Editar ${p.codigo}`} descricao={`${p.empresa.nome} — ${p.estabelecimento}`} trilha={{ href: `/admin/sst/${p.id}`, rotulo: p.codigo }} />
            <Cartao>
                <FormularioPgr
                    opcoes={opcoes}
                    valores={{
                        id: p.id,
                        empresaId: p.empresaId,
                        estabelecimento: p.estabelecimento,
                        endereco: (p.endereco as ValoresDoPgr["endereco"]) ?? null,
                        cnae: p.cnae,
                        grauRisco: p.grauRisco,
                        numeroTrabalhadores: p.numeroTrabalhadores,
                        responsavelId: p.responsavelId,
                        status: p.status,
                        dataElaboracao: paraCampoDeData(p.dataElaboracao),
                        vigenciaAte: paraCampoDeData(p.vigenciaAte),
                        metodologia: p.metodologia,
                        observacoes: p.observacoes,
                    }}
                />
            </Cartao>
        </div>
    );
}
