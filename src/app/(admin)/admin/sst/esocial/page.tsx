import Link from "next/link";

import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { Cabecalho, FalhaDeCarga, Indicador } from "@/modules/sst/componentes/Pecas";
import { Selo } from "@/modules/qualidade/componentes/Selos";
import { painelDoEsocial, type LinhaDoPainel } from "@/modules/sst/esocial/consultas";
import { AvisoDeAssinatura } from "@/modules/sst/esocial/componentes/Pecas";

export const dynamic = "force-dynamic";

const MIGRATION = "prisma/migrations_preparadas/20261206c_sst_esocial";

export default async function EsocialPage() {
    await exigirPapel(PAPEIS_TECNICOS, "ver os eventos de SST do eSocial");

    let linhas: LinhaDoPainel[];
    try {
        linhas = await painelDoEsocial();
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="SST — eSocial" raiz={{ href: "/admin/sst", rotulo: "SST" }} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }

    const soma = (campo: keyof LinhaDoPainel) => linhas.reduce((n, l) => n + (l[campo] as number), 0);

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="eSocial — eventos de SST"
                descricao="S-2220 (monitoramento da saúde) e S-2240 (agentes nocivos), no leiaute S-1.3. O prazo de cada evento é o dia 15 do mês seguinte ao fato, adiado para o primeiro dia útil."
                raiz={{ href: "/admin/sst", rotulo: "SST" }}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <Indicador rotulo="ASO sem evento" valor={soma("asosSemEvento")} dica="ASO emitido que o eSocial não recebeu" tom={soma("asosSemEvento") ? "alerta" : "sucesso"} />
                <Indicador rotulo="Sem S-2240" valor={soma("semS2240")} dica="trabalhador ativo sem evento de exposição" tom={soma("semS2240") ? "alerta" : "sucesso"} />
                <Indicador rotulo="Riscos sem código" valor={soma("riscosSemCodigo")} dica="falta o código da Tabela 24 no inventário" tom={soma("riscosSemCodigo") ? "alerta" : "neutro"} />
                <Indicador rotulo="A assinar" valor={soma("aguardandoEnvio")} dica="evento gerado e ainda não transmitido" />
                <Indicador rotulo="Fora do prazo" valor={soma("foraDoPrazo")} dica="dia 15 já passou e o evento não foi transmitido" tom={soma("foraDoPrazo") ? "perigo" : "sucesso"} />
            </div>

            <AvisoDeAssinatura />

            {linhas.length === 0 ? (
                <EmptyState
                    icon="info"
                    title="Nenhum cliente com trabalhador cadastrado"
                    description="Os eventos de SST partem do trabalhador: cadastre a equipe do cliente para que o S-2220 e o S-2240 tenham de quem falar."
                    action={
                        <Button asChild size="sm">
                            <Link href="/admin/sst/trabalhadores">Trabalhadores</Link>
                        </Button>
                    }
                />
            ) : (
                <div className="overflow-x-auto rounded-2xl border border-divider bg-surface-1">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-2 text-left text-xs uppercase text-fg-faint">
                            <tr>
                                <th className="px-4 py-2">Cliente</th>
                                <th className="px-4 py-2">Trabalhadores</th>
                                <th className="px-4 py-2">ASO sem evento</th>
                                <th className="px-4 py-2">Sem S-2240</th>
                                <th className="px-4 py-2">Riscos sem código</th>
                                <th className="px-4 py-2">A assinar</th>
                                <th className="px-4 py-2">Fora do prazo</th>
                                <th className="px-4 py-2">Rejeitados</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-divider">
                            {linhas.map((l) => (
                                <tr key={l.empresaId} className="hover:bg-surface-2">
                                    <td className="px-4 py-2">
                                        <Link href={`/admin/sst/esocial/cliente/${l.empresaId}`} className="font-medium text-fg hover:underline">
                                            {l.cliente}
                                        </Link>
                                        {l.cnpj ? <p className="text-xs text-fg-faint">{l.cnpj}</p> : <p className="text-xs text-danger">sem CNPJ no cadastro</p>}
                                    </td>
                                    <td className="px-4 py-2 text-fg-subtle">{l.trabalhadores}</td>
                                    <td className="px-4 py-2">{l.asosSemEvento ? <Selo tom="alerta">{l.asosSemEvento}</Selo> : <span className="text-fg-faint">0</span>}</td>
                                    <td className="px-4 py-2">{l.semS2240 ? <Selo tom="alerta">{l.semS2240}</Selo> : <span className="text-fg-faint">0</span>}</td>
                                    <td className="px-4 py-2">{l.riscosSemCodigo ? <Selo tom="alerta">{l.riscosSemCodigo}</Selo> : <span className="text-fg-faint">0</span>}</td>
                                    <td className="px-4 py-2 text-fg-subtle">{l.aguardandoEnvio}</td>
                                    <td className="px-4 py-2">{l.foraDoPrazo ? <Selo tom="perigo">{l.foraDoPrazo}</Selo> : <span className="text-fg-faint">0</span>}</td>
                                    <td className="px-4 py-2">{l.rejeitados ? <Selo tom="perigo">{l.rejeitados}</Selo> : <span className="text-fg-faint">0</span>}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
