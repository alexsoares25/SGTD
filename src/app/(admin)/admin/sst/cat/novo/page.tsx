import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { catsDoTrabalhador, contextoDoTrabalhador, trabalhadoresParaCat } from "@/modules/sst/cat/consultas";
import { FormularioCat } from "@/modules/sst/cat/componentes/FormularioCat";
import { ROTULO_TIPO_CAT } from "@/modules/sst/cat/dominio";
import { Button } from "@/components/ui/Button";
import { Cabecalho, campoClasse, Cartao, data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/cat", rotulo: "SST — CAT" };

export default async function NovaCatPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    await exigirPapel(PAPEIS_TECNICOS, "registrar CAT");
    const sp = await searchParams;
    const trabalhadorId = typeof sp.trabalhador === "string" && sp.trabalhador ? sp.trabalhador : undefined;

    if (!trabalhadorId) {
        const trabalhadores = await trabalhadoresParaCat();
        return (
            <div className="space-y-6">
                <Cabecalho titulo="Nova CAT" descricao="Escolha o trabalhador acidentado." raiz={RAIZ} />
                <Cartao>
                    <form method="get" className="flex flex-wrap items-end gap-3">
                        <label className="min-w-[18rem] flex-1 text-xs text-fg-subtle">Trabalhador
                            <select name="trabalhador" required className={`${campoClasse} mt-1`}>
                                <option value="">Selecione…</option>
                                {trabalhadores.map((t) => (
                                    <option key={t.id} value={t.id}>{t.nome} — {t.empresa.nome}{t.matricula ? ` (mat. ${t.matricula})` : ""}</option>
                                ))}
                            </select>
                        </label>
                        <Button type="submit" size="sm">Continuar</Button>
                    </form>
                    {trabalhadores.length === 0 && <p className="mt-3 text-sm text-fg-subtle">Nenhum trabalhador cadastrado. Cadastre o trabalhador antes de registrar a CAT.</p>}
                </Cartao>
            </div>
        );
    }

    const t = await contextoDoTrabalhador(trabalhadorId);
    if (!t) notFound();
    const origens = (await catsDoTrabalhador(t.id)).map((c) => ({ id: c.id, rotulo: `${ROTULO_TIPO_CAT[c.tipoCat]} — acidente de ${data(c.dataAcidente)}` }));
    return (
        <div className="space-y-6">
            <Cabecalho titulo="Nova CAT" descricao={`${t.nome} — ${t.empresa.nome}`} raiz={RAIZ} />
            <Cartao>
                <FormularioCat trabalhadorId={t.id} nomeDoTrabalhador={t.nome} origens={origens} />
            </Cartao>
        </div>
    );
}
