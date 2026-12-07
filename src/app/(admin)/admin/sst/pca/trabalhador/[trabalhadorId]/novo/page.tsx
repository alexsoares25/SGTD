import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { contextoDoLancamento } from "@/modules/sst/pca/consultas";
import { FormularioAudiometria } from "@/modules/sst/pca/componentes/FormularioAudiometria";
import { Cabecalho, Cartao, data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function NovaAudiometriaPage({
    params,
    searchParams,
}: {
    params: Promise<{ trabalhadorId: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    await exigirPapel(PAPEIS_TECNICOS, "lançar audiometria");
    const { trabalhadorId } = await params;
    const sp = await searchParams;
    const pcaId = typeof sp.pca === "string" && sp.pca ? sp.pca : undefined;
    const ctx = await contextoDoLancamento(decodeURIComponent(trabalhadorId));
    if (!ctx) notFound();
    const t = ctx.trabalhador;

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Audiograma — ${t.nome}`}
                descricao={
                    ctx.referencia
                        ? `${t.empresa.nome} · será comparado com o exame de referência de ${data(ctx.referenciaEm!)}.`
                        : `${t.empresa.nome} · primeiro audiograma: ele será o exame de referência.`
                }
                raiz={pcaId ? { href: `/admin/sst/pca/${pcaId}`, rotulo: "PCA" } : { href: "/admin/sst/pca", rotulo: "SST — PCA" }}
                trilha={{ href: `/admin/sst/pca/trabalhador/${t.id}${pcaId ? `?pca=${pcaId}` : ""}`, rotulo: t.nome }}
            />
            <Cartao>
                <FormularioAudiometria trabalhadorId={t.id} pcaId={pcaId} referencia={ctx.referencia} referenciaEm={ctx.referenciaEm ? data(ctx.referenciaEm) : undefined} />
            </Cartao>
        </div>
    );
}
