import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { opcoesDoEpc } from "@/modules/sst/epc/consultas";
import { FormularioEpc } from "@/modules/sst/epc/componentes/FormularioEpc";
import { Cabecalho, Cartao } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function NovoEpcPage() {
    await exigirPapel(PAPEIS_TECNICOS, "cadastrar EPC");
    const opcoes = await opcoesDoEpc();
    return (
        <div className="space-y-6">
            <Cabecalho titulo="Novo EPC" descricao="Medida de proteção coletiva tem prioridade sobre administrativa e EPI (NR-01, 1.5.5.1.2)." raiz={{ href: "/admin/sst/epc", rotulo: "SST — EPC" }} />
            <Cartao>
                <FormularioEpc opcoes={opcoes} />
            </Cartao>
        </div>
    );
}
