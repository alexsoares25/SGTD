import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { opcoesDoFormulario } from "@/modules/sst/ergonomia/consultas";
import { FormularioErgonomia } from "@/modules/sst/ergonomia/componentes/FormularioErgonomia";
import { Cabecalho, Cartao } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function NovaErgonomiaPage() {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar AEP/AET");
    const opcoes = await opcoesDoFormulario();
    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Nova AEP / AET"
                descricao="Ligue ao PGR do cliente: depois de criado, um clique traz os grupos do PGR como situações de trabalho, e o resultado volta para o inventário e o plano de ação."
                raiz={{ href: "/admin/sst/ergonomia", rotulo: "SST — Ergonomia" }}
            />
            <Cartao>
                <FormularioErgonomia opcoes={opcoes} />
            </Cartao>
        </div>
    );
}
