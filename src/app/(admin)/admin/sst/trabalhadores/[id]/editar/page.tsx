import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarTrabalhador, opcoesDoFormulario } from "@/modules/sst/trabalhadores/consultas";
import { FormularioTrabalhador } from "@/modules/sst/trabalhadores/componentes/Formulario";
import { Cabecalho, Cartao, paraCampoDeData } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function EditarTrabalhadorPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "editar trabalhador");
    const { id } = await params;
    const [t, opcoes] = await Promise.all([buscarTrabalhador(decodeURIComponent(id)), opcoesDoFormulario()]);
    if (!t) notFound();

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Editar ${t.nome}`}
                descricao={t.empresa.nome}
                raiz={{ href: "/admin/sst/trabalhadores", rotulo: "SST — Trabalhadores" }}
                trilha={{ href: `/admin/sst/trabalhadores/${t.id}`, rotulo: t.nome }}
            />
            <Cartao>
                <FormularioTrabalhador
                    opcoes={opcoes}
                    valores={{
                        id: t.id,
                        empresaId: t.empresaId,
                        nome: t.nome,
                        cpf: t.cpf,
                        matricula: t.matricula,
                        cargo: t.cargo,
                        setor: t.setor,
                        gheId: t.gheId,
                        dataNascimento: paraCampoDeData(t.dataNascimento),
                        dataAdmissao: paraCampoDeData(t.dataAdmissao),
                        dataDemissao: paraCampoDeData(t.dataDemissao),
                        situacao: t.situacao,
                        observacoes: t.observacoes,
                    }}
                />
            </Cartao>
        </div>
    );
}
