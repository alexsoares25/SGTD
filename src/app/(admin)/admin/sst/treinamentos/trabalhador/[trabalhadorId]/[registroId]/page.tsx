import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarRegistro, programaDoTrabalhador } from "@/modules/sst/treinamentos/consultas";
import { FormularioTreinamento } from "@/modules/sst/treinamentos/componentes/FormularioTreinamento";
import { Cabecalho, Cartao, paraCampoDeData } from "@/modules/sst/componentes/Pecas";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function EditarTreinamentoPage({ params }: { params: Promise<{ trabalhadorId: string; registroId: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "editar treinamento");
    const { trabalhadorId, registroId } = await params;
    const tid = decodeURIComponent(trabalhadorId);
    const r = await buscarRegistro(decodeURIComponent(registroId));
    if (!r || r.trabalhadorId !== tid) notFound();
    const gheId = (await prisma.sstTrabalhador.findUnique({ where: { id: tid }, select: { gheId: true } }))?.gheId ?? null;
    const programa = await programaDoTrabalhador(gheId);

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Editar treinamento — ${r.trabalhador.nome}`}
                descricao={r.titulo}
                raiz={{ href: "/admin/sst/treinamentos", rotulo: "SST — Treinamentos" }}
                trilha={{ href: `/admin/sst/treinamentos/trabalhador/${tid}`, rotulo: "Ficha" }}
            />
            <Cartao>
                <FormularioTreinamento
                    trabalhadorId={tid}
                    programa={programa.map((p) => ({ id: p.id, titulo: p.titulo, norma: p.norma, cargaHoraria: p.cargaHoraria, reciclagemMeses: p.reciclagemMeses }))}
                    dataAdmissao={r.trabalhador.dataAdmissao ? paraCampoDeData(r.trabalhador.dataAdmissao) : null}
                    valores={{
                        id: r.id,
                        treinamentoId: r.treinamentoId,
                        titulo: r.titulo,
                        norma: r.norma,
                        tipo: r.tipo,
                        motivoEventual: r.motivoEventual,
                        modalidade: r.modalidade,
                        dataRealizacao: paraCampoDeData(r.dataRealizacao),
                        cargaHoraria: r.cargaHoraria,
                        local: r.local,
                        periodicidadeMeses: r.periodicidadeMeses,
                        conteudoProgramatico: r.conteudoProgramatico,
                        instrutorNome: r.instrutorNome,
                        instrutorQualificacao: r.instrutorQualificacao,
                        responsavelTecnicoNome: r.responsavelTecnicoNome,
                        aproveitamentoConteudo: r.aproveitamentoConteudo,
                        aproveitamentoData: paraCampoDeData(r.aproveitamentoData),
                        assinadoPeloTrabalhador: r.assinadoPeloTrabalhador,
                        assinadoPeloResponsavel: r.assinadoPeloResponsavel,
                        entregueAoTrabalhador: r.entregueAoTrabalhador,
                        copiaArquivada: r.copiaArquivada,
                        observacoes: r.observacoes,
                    }}
                />
            </Cartao>
        </div>
    );
}
