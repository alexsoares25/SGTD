import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { opcoesDoFormulario } from "@/modules/sst/ltcat/consultas";
import { FormularioLtcat } from "@/modules/sst/ltcat/componentes/FormularioLtcat";
import { Cabecalho, Cartao } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function NovoLtcatPage() {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar LTCAT");
    const opcoes = await opcoesDoFormulario();
    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Novo LTCAT"
                descricao="Ligue ao PGR do cliente: o enquadramento por função sai do inventário de riscos já codificado para o eSocial."
                raiz={{ href: "/admin/sst/ltcat", rotulo: "SST — LTCAT" }}
            />
            <Cartao>
                <FormularioLtcat opcoes={opcoes} />
            </Cartao>
        </div>
    );
}
