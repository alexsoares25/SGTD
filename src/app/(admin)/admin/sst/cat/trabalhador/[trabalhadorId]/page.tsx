import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { catsDoTrabalhadorComSituacao, contextoDoTrabalhador } from "@/modules/sst/cat/consultas";
import { ROTULO_SITUACAO_CAT, ROTULO_TIPO_ACIDENTE, ROTULO_TIPO_CAT } from "@/modules/sst/cat/dominio";
import { Cabecalho, Cartao, data, FalhaDeCarga, Selo } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

const MIGRATION = "prisma/migrations_preparadas/20261206l_sst_cat";

export default async function CatsDoTrabalhadorPage({ params }: { params: Promise<{ trabalhadorId: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver as CAT do trabalhador");
    const { trabalhadorId } = await params;
    const tid = decodeURIComponent(trabalhadorId);
    const raiz = { href: "/admin/sst/cat", rotulo: "SST — CAT" };

    let t: Awaited<ReturnType<typeof contextoDoTrabalhador>>;
    let cats: Awaited<ReturnType<typeof catsDoTrabalhadorComSituacao>>;
    try {
        [t, cats] = await Promise.all([contextoDoTrabalhador(tid), catsDoTrabalhadorComSituacao(tid)]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="CAT do trabalhador" raiz={raiz} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    if (!t) notFound();

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={t.nome}
                descricao={`${t.empresa.nome} · comunicações de acidente de trabalho`}
                raiz={raiz}
                trilha={{ href: `/admin/sst/trabalhadores/${t.id}`, rotulo: "Trabalhador" }}
                acoes={<Button asChild size="sm"><Link href={`/admin/sst/cat/novo?trabalhador=${t.id}`}>Registrar CAT</Link></Button>}
            />
            {cats.length === 0 ? (
                <EmptyState icon="search" title="Nenhuma CAT" description="Este trabalhador não tem comunicação de acidente registrada." />
            ) : (
                <Cartao>
                    <ul className="divide-y divide-divider-soft">
                        {cats.map((c) => (
                            <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
                                <Link href={`/admin/sst/cat/${c.id}`} className="font-medium text-fg hover:underline">{data(c.dataAcidente)}</Link>
                                <span className="text-fg-subtle">{ROTULO_TIPO_ACIDENTE[c.tipoAcidente]} · {ROTULO_TIPO_CAT[c.tipoCat]}</span>
                                {c.obito && <Selo tom="perigo">óbito</Selo>}
                                <span className="ml-auto flex items-center gap-2">
                                    {c.recibo && <span className="font-mono text-xs text-fg-subtle">{c.recibo}</span>}
                                    <Selo tom="neutro">{ROTULO_SITUACAO_CAT[c.situacao]}</Selo>
                                </span>
                            </li>
                        ))}
                    </ul>
                </Cartao>
            )}
        </div>
    );
}
