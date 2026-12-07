import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { opcoesDoFormulario } from "@/modules/sst/consultas";
import { FormularioPgr } from "@/modules/sst/componentes/FormularioPgr";
import { Cabecalho, Cartao } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function NovoPgrPage() {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar PGR");
    const opcoes = await opcoesDoFormulario();
    return (
        <div className="space-y-6">
            <Cabecalho titulo="Novo PGR" descricao="Dados do estabelecimento. Depois de criar, cadastre os setores e cargos e o inventário de riscos de cada um." />
            <Cartao>
                <FormularioPgr opcoes={opcoes} />
            </Cartao>
        </div>
    );
}
