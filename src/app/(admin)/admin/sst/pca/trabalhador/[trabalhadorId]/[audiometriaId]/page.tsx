import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarAudiometria, contextoDoLancamento } from "@/modules/sst/pca/consultas";
import { FormularioAudiometria } from "@/modules/sst/pca/componentes/FormularioAudiometria";
import { Cabecalho, Cartao, data, paraCampoDeData } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function EditarAudiometriaPage({
    params,
    searchParams,
}: {
    params: Promise<{ trabalhadorId: string; audiometriaId: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    await exigirPapel(PAPEIS_TECNICOS, "editar audiometria");
    const { trabalhadorId, audiometriaId } = await params;
    const sp = await searchParams;
    const pcaId = typeof sp.pca === "string" && sp.pca ? sp.pca : undefined;
    const tid = decodeURIComponent(trabalhadorId);
    const aid = decodeURIComponent(audiometriaId);

    const [a, ctx] = await Promise.all([buscarAudiometria(aid), contextoDoLancamento(tid, aid)]);
    if (!a || !ctx || a.trabalhador.id !== tid) notFound();
    const t = ctx.trabalhador;

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Editar audiograma de ${data(a.dataExame)}`}
                descricao={`${t.nome} · ${t.empresa.nome}`}
                raiz={pcaId ? { href: `/admin/sst/pca/${pcaId}`, rotulo: "PCA" } : { href: "/admin/sst/pca", rotulo: "SST — PCA" }}
                trilha={{ href: `/admin/sst/pca/trabalhador/${t.id}${pcaId ? `?pca=${pcaId}` : ""}`, rotulo: t.nome }}
            />
            <Cartao>
                <FormularioAudiometria
                    trabalhadorId={t.id}
                    pcaId={pcaId ?? a.pcaId}
                    referencia={ctx.referencia}
                    referenciaEm={ctx.referenciaEm ? data(ctx.referenciaEm) : undefined}
                    valores={{
                        id: a.id,
                        dataExame: paraCampoDeData(a.dataExame),
                        natureza: a.natureza,
                        repousoHoras: a.repousoHoras,
                        cabinaConforme: a.cabinaConforme,
                        audiometroFabricante: a.audiometroFabricante,
                        audiometroModelo: a.audiometroModelo,
                        afericaoAcusticaEm: paraCampoDeData(a.afericaoAcusticaEm),
                        profissionalNome: a.profissionalNome,
                        profissionalRegistro: a.profissionalRegistro,
                        limiares: a.limiares,
                        justificativaSemViaOssea: a.justificativaSemViaOssea,
                        conclusaoMedica: a.conclusaoMedica,
                        observacoes: a.observacoes,
                    }}
                />
            </Cartao>
        </div>
    );
}
