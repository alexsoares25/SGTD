import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { opcoesDoFormulario } from "@/modules/sst/lip/consultas";
import { FormularioLip } from "@/modules/sst/lip/componentes/FormularioLip";
import { Cabecalho, Cartao } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function NovoLipPage() {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar LIP");
    const opcoes = await opcoesDoFormulario();
    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Novo LIP"
                descricao="Ligue ao PGR do cliente: depois de criado, um clique traz os riscos do inventário já com o anexo da NR-15 ou da NR-16 proposto."
                raiz={{ href: "/admin/sst/lip", rotulo: "SST — LIP" }}
            />
            <Cartao>
                <FormularioLip opcoes={opcoes} />
            </Cartao>
        </div>
    );
}
