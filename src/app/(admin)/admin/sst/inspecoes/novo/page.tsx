import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { opcoesDoEpc } from "@/modules/sst/epc/consultas";
import { FormularioInspecao } from "@/modules/sst/inspecoes/componentes/FormularioInspecao";
import { Cabecalho, Cartao } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function NovaInspecaoPage() {
    await exigirPapel(PAPEIS_TECNICOS, "registrar inspeção");
    const opcoes = await opcoesDoEpc();
    return (
        <div className="space-y-6">
            <Cabecalho titulo="Nova inspeção" descricao="Cabeçalho da inspeção; os itens verificados entram em seguida." raiz={{ href: "/admin/sst/inspecoes", rotulo: "SST — Inspeções" }} />
            <Cartao>
                <FormularioInspecao opcoes={opcoes} />
            </Cartao>
        </div>
    );
}
