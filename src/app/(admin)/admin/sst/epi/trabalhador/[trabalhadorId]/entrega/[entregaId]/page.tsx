import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarEntrega, episParaEntrega, fichaDoTrabalhador } from "@/modules/sst/epi/consultas";
import { FormularioEntrega } from "@/modules/sst/epi/componentes/FormularioEntrega";
import { Cabecalho, Cartao, paraCampoDeData } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function EditarEntregaPage({ params }: { params: Promise<{ trabalhadorId: string; entregaId: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "editar fornecimento de EPI");
    const { trabalhadorId, entregaId } = await params;
    const tid = decodeURIComponent(trabalhadorId);
    const [e, f] = await Promise.all([buscarEntrega(decodeURIComponent(entregaId)), fichaDoTrabalhador(tid)]);
    if (!e || !f || e.trabalhadorId !== tid) notFound();
    const t = f.trabalhador;
    const ativos = await episParaEntrega(t.empresa.id);
    // o EPI do registro pode ter sido desativado: continua selecionável na edição
    const epis = ativos.some((x) => x.id === e.epiId)
        ? ativos
        : [...ativos, { id: e.epi.id, descricao: e.epi.descricao, certificadoAprovacao: e.caNaEntrega, caValidade: e.epi.caValidade, descartavel: e.epi.descartavel, exigeTreinamento: e.epi.exigeTreinamento, periodicidadeTrocaDias: e.epi.periodicidadeTrocaDias }];

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Editar fornecimento — ${t.nome}`}
                descricao={`${e.epi.descricao} · CA ${e.caNaEntrega}`}
                raiz={{ href: "/admin/sst/epi", rotulo: "SST — EPI" }}
                trilha={{ href: `/admin/sst/epi/trabalhador/${t.id}`, rotulo: "Ficha" }}
            />
            <Cartao>
                <FormularioEntrega
                    trabalhadorId={t.id}
                    epis={epis.map((x) => ({ ...x, caValidade: x.caValidade ? paraCampoDeData(x.caValidade) : null }))}
                    dataAdmissao={t.dataAdmissao ? paraCampoDeData(t.dataAdmissao) : null}
                    valores={{
                        id: e.id,
                        epiId: e.epiId,
                        dataEntrega: paraCampoDeData(e.dataEntrega),
                        quantidade: e.quantidade,
                        motivo: e.motivo,
                        lote: e.lote,
                        tamanho: e.tamanho,
                        validadeProduto: paraCampoDeData(e.validadeProduto),
                        informacoesRepassadas: e.informacoesRepassadas,
                        treinamentoRealizado: e.treinamentoRealizado,
                        formaConfirmacao: e.formaConfirmacao,
                        confirmadoEm: paraCampoDeData(e.confirmadoEm),
                        devolvidoEm: paraCampoDeData(e.devolvidoEm),
                        observacoes: e.observacoes,
                        caValidadeNaEntrega: e.caValidadeNaEntrega ? paraCampoDeData(e.caValidadeNaEntrega) : null,
                    }}
                />
            </Cartao>
        </div>
    );
}
