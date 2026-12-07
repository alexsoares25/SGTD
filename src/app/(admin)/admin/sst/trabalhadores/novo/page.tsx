import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { opcoesDoFormulario } from "@/modules/sst/trabalhadores/consultas";
import { FormularioTrabalhador } from "@/modules/sst/trabalhadores/componentes/Formulario";
import { Cabecalho, Cartao } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function NovoTrabalhadorPage() {
    await exigirPapel(PAPEIS_TECNICOS, "cadastrar trabalhador");
    const opcoes = await opcoesDoFormulario();
    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Novo trabalhador"
                descricao="Ligue o trabalhador ao grupo homogêneo do PGR: é o grupo que define os exames do PCMSO."
                raiz={{ href: "/admin/sst/trabalhadores", rotulo: "SST — Trabalhadores" }}
            />
            <Cartao>
                <FormularioTrabalhador opcoes={opcoes} />
            </Cartao>
        </div>
    );
}
