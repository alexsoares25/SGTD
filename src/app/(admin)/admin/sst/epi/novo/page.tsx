import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { empresasParaEpi } from "@/modules/sst/epi/consultas";
import { FormularioEpi } from "@/modules/sst/epi/componentes/FormularioEpi";
import { Cabecalho, Cartao } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function NovoEpiPage() {
    await exigirPapel(PAPEIS_TECNICOS, "cadastrar EPI");
    const empresas = await empresasParaEpi();
    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Novo EPI"
                descricao="O EPI só pode ser fornecido com Certificado de Aprovação (NR-06, item 6.4.1)."
                raiz={{ href: "/admin/sst/epi", rotulo: "SST — EPI" }}
            />
            <Cartao>
                <FormularioEpi empresas={empresas} />
            </Cartao>
        </div>
    );
}
