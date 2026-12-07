import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { opcoesDoFormulario } from "@/modules/sst/pcmso/consultas";
import { FormularioPcmso } from "@/modules/sst/pcmso/componentes/FormularioPcmso";
import { Cabecalho, Cartao } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

export default async function NovoPcmsoPage() {
    await exigirPapel(PAPEIS_TECNICOS, "elaborar PCMSO");
    const opcoes = await opcoesDoFormulario();
    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Novo PCMSO"
                descricao="Ligue ao PGR do cliente: depois de criar, os exames podem ser gerados a partir do inventário de riscos."
                raiz={{ href: "/admin/sst/pcmso", rotulo: "SST — PCMSO" }}
            />
            <Cartao>
                <FormularioPcmso opcoes={opcoes} />
            </Cartao>
        </div>
    );
}
