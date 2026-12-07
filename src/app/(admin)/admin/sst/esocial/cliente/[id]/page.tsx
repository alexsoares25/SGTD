import Link from "next/link";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse, Selo } from "@/modules/qualidade/componentes/Selos";
import { Cabecalho, Cartao, data, FalhaDeCarga, Indicador } from "@/modules/sst/componentes/Pecas";
import { salvarDadosEsocialDoPgr, salvarNaturezaJuridica } from "@/modules/sst/esocial/acoes";
import { GerarS2220, GerarS2240 } from "@/modules/sst/esocial/componentes/Eventos";
import { AvisoDeAssinatura, SeloPrazo, SeloStatusEvento, SIGLA_EVENTO } from "@/modules/sst/esocial/componentes/Pecas";
import {
    asosDoCliente,
    clienteDoEsocial,
    eventosDoCliente,
    exposicaoDoCliente,
    pgrsDoCliente,
} from "@/modules/sst/esocial/consultas";
import { NATUREZAS_COM_CNPJ_COMPLETO, ORGAOS_DE_CLASSE } from "@/modules/sst/esocial/dominio";
import { ROTULO_TIPO_EXAME } from "@/modules/sst/pcmso/dominio";

export const dynamic = "force-dynamic";

const MIGRATION = "prisma/migrations_preparadas/20261206c_sst_esocial";
const paraCampo = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

export default async function EsocialDoClientePage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver os eventos de SST do eSocial");
    const { id } = await params;

    let cliente: Awaited<ReturnType<typeof clienteDoEsocial>>;
    let asos: Awaited<ReturnType<typeof asosDoCliente>>;
    let exposicao: Awaited<ReturnType<typeof exposicaoDoCliente>>;
    let eventos: Awaited<ReturnType<typeof eventosDoCliente>>;
    let pgrs: Awaited<ReturnType<typeof pgrsDoCliente>>;
    try {
        [cliente, asos, exposicao, eventos, pgrs] = await Promise.all([
            clienteDoEsocial(id),
            asosDoCliente(id),
            exposicaoDoCliente(id),
            eventosDoCliente(id),
            pgrsDoCliente(id),
        ]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="eSocial" raiz={{ href: "/admin/sst", rotulo: "SST" }} />
                <FalhaDeCarga erro={e} migration={MIGRATION} />
            </div>
        );
    }
    if (!cliente) notFound();

    const agora = new Date();
    const hoje = paraCampo(agora);
    const semEvento = asos.filter((a) => !a.evento);
    const semS2240 = exposicao.filter((e) => !e.evento);

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo={`eSocial — ${cliente.nome}`}
                descricao={cliente.cpfCnpj ? `Inscrição do empregador: ${cliente.cpfCnpj}` : "Cliente sem CNPJ no cadastro: nenhum evento pode ser gerado."}
                raiz={{ href: "/admin/sst", rotulo: "SST" }}
                trilha={{ href: "/admin/sst/esocial", rotulo: "eSocial" }}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador rotulo="ASO sem evento" valor={semEvento.length} tom={semEvento.length ? "alerta" : "sucesso"} />
                <Indicador rotulo="Sem S-2240" valor={semS2240.length} tom={semS2240.length ? "alerta" : "sucesso"} />
                <Indicador rotulo="Eventos gerados" valor={eventos.length} />
                <Indicador
                    rotulo="Fora do prazo"
                    valor={eventos.filter((e) => e.status === "GERADO" && e.prazoDeEnvio && e.prazoDeEnvio < agora).length}
                    tom="perigo"
                />
            </div>

            <AvisoDeAssinatura />

            {/* ── Dados do empregador ─────────────────────────────────────── */}
            <Cartao titulo="Natureza jurídica do empregador">
                <p className="mb-3 text-xs text-fg-subtle">
                    O <code>Id</code> do evento usa o CNPJ completo nas naturezas {NATUREZAS_COM_CNPJ_COMPLETO.join(", ")} e a raiz
                    de oito posições nas demais (Manual de Orientação do Desenvolvedor, item 8.3). Em branco, vale a raiz.
                </p>
                <FormularioDeAcao acao={salvarNaturezaJuridica} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="empresaId" value={cliente.id} />
                    <label className="text-xs text-fg-subtle">
                        Natureza jurídica
                        <input
                            name="naturezaJuridica"
                            defaultValue={cliente.naturezaJuridica ?? ""}
                            className={`${campoClasse} mt-1 w-32`}
                            placeholder="2062"
                        />
                    </label>
                    <BotaoEnviar size="sm" pendente="Salvando…">
                        Salvar
                    </BotaoEnviar>
                </FormularioDeAcao>
            </Cartao>

            {/* ── Estabelecimento e responsável pelos registros ───────────── */}
            {pgrs.map((p) => (
                <Cartao
                    key={p.id}
                    titulo={`${p.codigo} — ${p.estabelecimento}`}
                    acao={
                        <Button asChild variant="outline" size="sm">
                            <Link href={`/admin/sst/${p.id}/esocial`}>Codificar riscos ({p._count.ghes} grupos)</Link>
                        </Button>
                    }
                >
                    <p className="mb-3 text-xs text-fg-subtle">
                        Dados que o S-2240 exige deste PGR: a inscrição do estabelecimento onde fica o ambiente (grupo
                        [infoAmb]) e o responsável pelos registros ambientais, que é quem assina o LTCAT ou o documento que
                        o substitui (grupo [respReg], MOS item 11.1).
                    </p>
                    <FormularioDeAcao acao={salvarDadosEsocialDoPgr}>
                        <input type="hidden" name="pgrId" value={p.id} />
                        <div className="grid gap-3 sm:grid-cols-3">
                            <label className="block text-xs text-fg-subtle">
                                Tipo de inscrição
                                <select name="tipoInscricaoEstabelecimento" defaultValue={p.tipoInscricaoEstabelecimento ?? ""} className={`${campoClasse} mt-1`}>
                                    <option value="">Escolha</option>
                                    <option value="1">1 — CNPJ (14 dígitos)</option>
                                    <option value="3">3 — CAEPF (12 dígitos)</option>
                                    <option value="4">4 — CNO (12 dígitos)</option>
                                </select>
                            </label>
                            <label className="block text-xs text-fg-subtle">
                                Inscrição do estabelecimento
                                <input name="inscricaoEstabelecimento" defaultValue={p.inscricaoEstabelecimento ?? ""} className={`${campoClasse} mt-1`} />
                            </label>
                            <label className="block text-xs text-fg-subtle">
                                Local do ambiente
                                <select name="localEstabelecimento" defaultValue={String(p.localEstabelecimento ?? 1)} className={`${campoClasse} mt-1`}>
                                    <option value="1">1 — estabelecimento do próprio empregador</option>
                                    <option value="2">2 — de terceiros (cessão de mão de obra)</option>
                                </select>
                            </label>
                            <label className="block text-xs text-fg-subtle">
                                CPF do responsável pelos registros
                                <input name="respRegistrosCpf" defaultValue={p.respRegistrosCpf ?? ""} className={`${campoClasse} mt-1`} />
                            </label>
                            <label className="block text-xs text-fg-subtle">
                                Órgão de classe
                                <select name="respRegistrosOrgao" defaultValue={p.respRegistrosOrgao ?? ""} className={`${campoClasse} mt-1`}>
                                    <option value="">Escolha</option>
                                    {Object.entries(ORGAOS_DE_CLASSE).map(([c, r]) => (
                                        <option key={c} value={c}>
                                            {c} — {r}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="block text-xs text-fg-subtle">
                                Sigla do órgão (só em &quot;outros&quot;)
                                <input name="respRegistrosDescricaoOrgao" defaultValue={p.respRegistrosDescricaoOrgao ?? ""} maxLength={20} className={`${campoClasse} mt-1`} />
                            </label>
                            <label className="block text-xs text-fg-subtle">
                                Número no órgão de classe
                                <input name="respRegistrosNumero" defaultValue={p.respRegistrosNumero ?? ""} maxLength={14} className={`${campoClasse} mt-1`} />
                            </label>
                            <label className="block text-xs text-fg-subtle">
                                UF do órgão
                                <input name="respRegistrosUf" defaultValue={p.respRegistrosUf ?? ""} maxLength={2} className={`${campoClasse} mt-1 w-20 uppercase`} />
                            </label>
                        </div>
                        <BotaoEnviar size="sm" pendente="Salvando…">
                            Salvar dados do eSocial
                        </BotaoEnviar>
                    </FormularioDeAcao>
                </Cartao>
            ))}

            {/* ── S-2220 ──────────────────────────────────────────────────── */}
            <Cartao titulo="S-2220 — ASO emitido por trabalhador">
                {asos.length === 0 ? (
                    <p className="text-sm text-fg-subtle">
                        Nenhum ASO emitido. O S-2220 só existe quando há ASO (MOS, item 1.8): registre o exame clínico e a data
                        de emissão do atestado.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="text-left text-xs uppercase text-fg-faint">
                                <tr>
                                    <th className="py-2 pr-3">Trabalhador</th>
                                    <th className="py-2 pr-3">ASO</th>
                                    <th className="py-2 pr-3">Natureza</th>
                                    <th className="py-2 pr-3">Exames</th>
                                    <th className="py-2 pr-3">Prazo</th>
                                    <th className="py-2 pr-3">Evento</th>
                                    <th className="py-2" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-divider">
                                {asos.map((a) => (
                                    <tr key={`${a.trabalhadorId}-${a.asoEmitidoEm.toISOString()}`} className="align-top">
                                        <td className="py-2 pr-3">
                                            <Link href={`/admin/sst/trabalhadores/${a.trabalhadorId}`} className="font-medium text-fg hover:underline">
                                                {a.trabalhador}
                                            </Link>
                                            <p className="text-xs text-fg-faint">{a.cargo}</p>
                                        </td>
                                        <td className="py-2 pr-3 text-fg-subtle">{data(a.asoEmitidoEm)}</td>
                                        <td className="py-2 pr-3 text-xs text-fg-subtle">{ROTULO_TIPO_EXAME[a.natureza]}</td>
                                        <td className="py-2 pr-3 text-xs">
                                            {a.exames}
                                            {a.semCodigo > 0 ? (
                                                <Selo tom="alerta" className="ml-1">
                                                    {a.semCodigo} sem código
                                                </Selo>
                                            ) : null}
                                        </td>
                                        <td className="py-2 pr-3 text-xs">
                                            <SeloPrazo prazo={a.prazo} pendente={!a.evento || a.evento.status === "GERADO"} agora={agora} />
                                        </td>
                                        <td className="py-2 pr-3 text-xs">
                                            {a.evento ? (
                                                <Link href={`/admin/sst/esocial/${a.evento.id}`} className="hover:underline">
                                                    <SeloStatusEvento s={a.evento.status} />
                                                </Link>
                                            ) : (
                                                <Selo tom="alerta">Não gerado</Selo>
                                            )}
                                        </td>
                                        <td className="py-2">
                                            <GerarS2220
                                                trabalhadorId={a.trabalhadorId}
                                                asoEmitidoEm={paraCampo(a.asoEmitidoEm)}
                                                rotulo={a.evento ? "Gerar de novo" : undefined}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Cartao>

            {/* ── S-2240 ──────────────────────────────────────────────────── */}
            <Cartao titulo="S-2240 — exposição a agentes nocivos por trabalhador">
                {exposicao.length === 0 ? (
                    <p className="text-sm text-fg-subtle">Nenhum trabalhador ativo cadastrado neste cliente.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="text-left text-xs uppercase text-fg-faint">
                                <tr>
                                    <th className="py-2 pr-3">Trabalhador</th>
                                    <th className="py-2 pr-3">Setor</th>
                                    <th className="py-2 pr-3">Riscos</th>
                                    <th className="py-2 pr-3">Última condição</th>
                                    <th className="py-2 pr-3">Evento</th>
                                    <th className="py-2" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-divider">
                                {exposicao.map((t) => (
                                    <tr key={t.trabalhadorId} className="align-top">
                                        <td className="py-2 pr-3">
                                            <Link href={`/admin/sst/trabalhadores/${t.trabalhadorId}`} className="font-medium text-fg hover:underline">
                                                {t.trabalhador}
                                            </Link>
                                            <p className="text-xs text-fg-faint">{t.cargo}</p>
                                        </td>
                                        <td className="py-2 pr-3 text-xs text-fg-subtle">
                                            {t.temGrupo ? t.setor : <Selo tom="alerta">sem grupo no PGR</Selo>}
                                        </td>
                                        <td className="py-2 pr-3 text-xs">
                                            {t.riscos}
                                            {t.riscosSemCodigo > 0 ? (
                                                <Selo tom="alerta" className="ml-1">
                                                    {t.riscosSemCodigo} sem código
                                                </Selo>
                                            ) : null}
                                        </td>
                                        <td className="py-2 pr-3 text-xs text-fg-subtle">
                                            {t.evento?.inicioDaCondicao ? data(t.evento.inicioDaCondicao) : "—"}
                                        </td>
                                        <td className="py-2 pr-3 text-xs">
                                            {t.evento ? (
                                                <Link href={`/admin/sst/esocial/${t.evento.id}`} className="hover:underline">
                                                    <SeloStatusEvento s={t.evento.status} />
                                                </Link>
                                            ) : (
                                                <Selo tom="alerta">Não gerado</Selo>
                                            )}
                                        </td>
                                        <td className="py-2">
                                            <GerarS2240 trabalhadorId={t.trabalhadorId} inicioSugerido={hoje} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Cartao>

            {/* ── Eventos guardados ───────────────────────────────────────── */}
            <Cartao titulo="Eventos gerados">
                {eventos.length === 0 ? (
                    <p className="text-sm text-fg-subtle">Nenhum evento gerado para este cliente.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="text-left text-xs uppercase text-fg-faint">
                                <tr>
                                    <th className="py-2 pr-3">Evento</th>
                                    <th className="py-2 pr-3">Trabalhador</th>
                                    <th className="py-2 pr-3">Fato</th>
                                    <th className="py-2 pr-3">Prazo</th>
                                    <th className="py-2 pr-3">Situação</th>
                                    <th className="py-2 pr-3">Id</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-divider">
                                {eventos.map((e) => (
                                    <tr key={e.id}>
                                        <td className="py-2 pr-3">
                                            <Link href={`/admin/sst/esocial/${e.id}`} className="font-medium text-fg hover:underline">
                                                {SIGLA_EVENTO[e.tipo]}
                                            </Link>
                                            {e.indicadorRetificacao === 2 ? <Selo tom="info" className="ml-1">retificação</Selo> : null}
                                            {e.ambiente === 2 ? <Selo tom="neutro" className="ml-1">restrita</Selo> : null}
                                        </td>
                                        <td className="py-2 pr-3 text-fg-subtle">{e.trabalhador.nome}</td>
                                        <td className="py-2 pr-3 text-xs text-fg-subtle">
                                            {data(e.asoEmitidoEm ?? e.inicioDaCondicao ?? e.cat?.dataAcidente ?? null)}
                                        </td>
                                        <td className="py-2 pr-3 text-xs">
                                            <SeloPrazo prazo={e.prazoDeEnvio} pendente={e.status === "GERADO"} agora={agora} />
                                        </td>
                                        <td className="py-2 pr-3">
                                            <SeloStatusEvento s={e.status} />
                                        </td>
                                        <td className="py-2 pr-3 font-mono text-[11px] text-fg-faint">{e.idEvento}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Cartao>
        </div>
    );
}
