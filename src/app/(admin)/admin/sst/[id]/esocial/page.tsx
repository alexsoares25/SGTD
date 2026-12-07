import Link from "next/link";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { Selo } from "@/modules/qualidade/componentes/Selos";
import { Cabecalho, Cartao, FalhaDeCarga, Indicador } from "@/modules/sst/componentes/Pecas";
import { CodificacaoDoRisco } from "@/modules/sst/esocial/componentes/CodificacaoDoRisco";
import { riscosParaCodificar } from "@/modules/sst/esocial/consultas";
import { AUSENCIA_DE_AGENTE } from "@/modules/sst/esocial/tabela24";
import { buscarPgr } from "@/modules/sst/consultas";

export const dynamic = "force-dynamic";

const MIGRATION = "prisma/migrations_preparadas/20261206c_sst_esocial";

export default async function CodificarRiscosPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "codificar riscos para o eSocial");
    const { id } = await params;

    let pgr: Awaited<ReturnType<typeof buscarPgr>>;
    let grupos: Awaited<ReturnType<typeof riscosParaCodificar>>;
    try {
        [pgr, grupos] = await Promise.all([buscarPgr(id), riscosParaCodificar(id)]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="Codificação do eSocial" raiz={{ href: "/admin/sst", rotulo: "SST" }} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    if (!pgr) notFound();

    const riscos = grupos.flatMap((g) => g.riscos);
    // risco marcado como fora do Anexo IV não entra no S-2240 e por isso não
    // conta como pendência de codificação
    const fora = riscos.filter((r) => r.foraDoAnexoIv).length;
    const semCodigo = riscos.filter((r) => !r.codigoAgenteNocivo && !r.foraDoAnexoIv).length;
    const semAtividades = grupos.filter((g) => !g.descricaoAtividades?.trim());

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`Codificação do eSocial — ${pgr.codigo}`}
                descricao="Cada risco do inventário precisa do código da Tabela 24 para entrar no S-2240. Sem ele, o evento daquele trabalhador não pode ser gerado."
                raiz={{ href: "/admin/sst", rotulo: "SST" }}
                trilha={{ href: `/admin/sst/${pgr.id}`, rotulo: pgr.codigo }}
                acoes={
                    <Button asChild variant="outline" size="sm">
                        <Link href={`/admin/sst/esocial/cliente/${pgr.empresaId}`}>Painel do eSocial</Link>
                    </Button>
                }
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="Grupos" valor={grupos.length} />
                <Indicador rotulo="Riscos" valor={riscos.length} dica={fora ? `${fora} fora do Anexo IV` : undefined} />
                <Indicador rotulo="Sem código" valor={semCodigo} tom={semCodigo ? "alerta" : "sucesso"} />
                <Indicador
                    rotulo="Grupos sem atividades"
                    valor={semAtividades.length}
                    dica="o campo dscAtivDes do S-2240 é obrigatório"
                    tom={semAtividades.length ? "alerta" : "sucesso"}
                />
            </div>

            <p className="rounded-lg border border-info/30 bg-info/10 p-3 text-xs text-fg-subtle">
                A Tabela 24 não lista produtos por nome comercial (MOS, item 6.1 do S-2240): o produto tem de ser decomposto
                nas substâncias da sua composição, e cada uma enquadrada no seu código. Quando não há exposição a agente do
                Anexo IV do Decreto 3.048/1999, o código é <span className="font-mono">{AUSENCIA_DE_AGENTE}</span>, informado
                sozinho.
            </p>

            {grupos.length === 0 ? (
                <Cartao titulo="Sem grupos homogêneos">
                    <p className="text-sm text-fg-subtle">
                        Este PGR não tem grupo homogêneo de exposição cadastrado. O S-2240 descreve setor, atividades e agentes
                        a partir do grupo do trabalhador.
                    </p>
                </Cartao>
            ) : (
                grupos.map((g) => (
                    <Cartao
                        key={g.id}
                        titulo={`${String(g.ordem).padStart(2, "0")} — ${g.setor} · ${g.cargo}`}
                        acao={
                            g.descricaoAtividades?.trim() ? null : (
                                <Selo tom="alerta">sem descrição de atividades</Selo>
                            )
                        }
                    >
                        {g.descricaoAtividades?.trim() ? (
                            <p className="mb-3 text-xs text-fg-subtle">{g.descricaoAtividades}</p>
                        ) : (
                            <p className="mb-3 text-xs text-warning">
                                O campo <code>dscAtivDes</code> do S-2240 é obrigatório. Preencha a descrição das atividades deste
                                grupo na edição do PGR, com verbos no infinitivo impessoal (&quot;operar prensa&quot;,
                                &quot;abastecer a linha&quot;).
                            </p>
                        )}
                        {g.riscos.length === 0 ? (
                            <p className="text-sm text-fg-subtle">
                                Grupo sem risco no inventário. Se não há exposição a agente do Anexo IV, o S-2240 vai com o código{" "}
                                <span className="font-mono">{AUSENCIA_DE_AGENTE}</span> — cadastre um risco com esse código para
                                declarar a ausência.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {g.riscos.map((r) => (
                                    <CodificacaoDoRisco key={r.id} risco={r} />
                                ))}
                            </div>
                        )}
                    </Cartao>
                ))
            )}
        </div>
    );
}
