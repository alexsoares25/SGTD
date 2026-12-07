import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { opcoesDoFormulario } from "@/modules/sst/pca/consultas";
import { FormularioPca } from "@/modules/sst/pca/componentes/FormularioPca";
import { Cabecalho, Cartao } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function NovoPcaPage() {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar PCA");
    const opcoes = await opcoesDoFormulario();
    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Novo PCA"
                descricao="Ligue ao PGR do cliente: é do inventário que sai quem está exposto a ruído acima do nível de ação."
                raiz={{ href: "/admin/sst/pca", rotulo: "SST — PCA" }}
            />
            <Cartao>
                <FormularioPca opcoes={opcoes} />
            </Cartao>
        </div>
    );
}
