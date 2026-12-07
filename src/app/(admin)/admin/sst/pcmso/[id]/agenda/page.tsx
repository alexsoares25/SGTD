import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { agendaDoPcmso } from "@/modules/sst/exames/consultas";
import { periodicidadeEmTexto } from "@/modules/sst/pcmso/dominio";
import { buscarPcmso } from "@/modules/sst/pcmso/consultas";
import { Cabecalho, Cartao, data, FalhaDeCarga, Indicador, Selo } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

const RAIZ = { href: "/admin/sst/pcmso", rotulo: "SST — PCMSO" };

const TOM = {
    vencido: "perigo",
    vence_logo: "alerta",
    em_dia: "sucesso",
    nunca_feito: "neutro",
    sem_data: "neutro",
} as const;
const ROTULO = {
    vencido: "Vencido",
    vence_logo: "Vence em breve",
    em_dia: "Em dia",
    nunca_feito: "Nunca feito",
    sem_data: "Sem data",
} as const;
const ORDEM = { vencido: 0, nunca_feito: 1, vence_logo: 2, em_dia: 3, sem_data: 4 } as const;

/**
 * Agenda de exames: para cada trabalhador do grupo e cada exame previsto com
 * periodicidade, quando cai o próximo. É o controle que evita o exame
 * periódico vencer sem ninguém ver — a NR-07 fixa o intervalo (7.5.8-II), e
 * quem precisa lembrar é o escritório.
 */
export default async function AgendaPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "ver a agenda de exames");
    const { id } = await params;

    let agenda: Awaited<ReturnType<typeof agendaDoPcmso>>;
    let pcmso: Awaited<ReturnType<typeof buscarPcmso>>;
    try {
        [agenda, pcmso] = await Promise.all([agendaDoPcmso(decodeURIComponent(id)), buscarPcmso(decodeURIComponent(id))]);
    } catch (e) {
        return (
            <div className="space-y-6">
                <Cabecalho titulo="Agenda de exames" raiz={RAIZ} />
                <FalhaDeCarga erro={e} migration="prisma/migrations_preparadas/20261206b_sst_exames_realizados" />
            </div>
        );
    }
    if (!agenda || !pcmso) notFound();

    const linhas = [...agenda.linhas].sort(
        (a, b) =>
            ORDEM[a.situacao] - ORDEM[b.situacao] ||
            (a.vencimento?.getTime() ?? 0) - (b.vencimento?.getTime() ?? 0) ||
            a.trabalhador.localeCompare(b.trabalhador, "pt-BR"),
    );

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Agenda de exames"
                descricao={`${pcmso.codigo} · ${pcmso.empresa.nome} — ${pcmso.estabelecimento}`}
                raiz={RAIZ}
                trilha={{ href: `/admin/sst/pcmso/${pcmso.id}`, rotulo: pcmso.codigo }}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <Indicador rotulo="Trabalhadores" valor={agenda.resumo.trabalhadores} />
                <Indicador rotulo="Exames a controlar" valor={agenda.resumo.total} dica="só os que têm periodicidade" />
                <Indicador rotulo="Vencidos" valor={agenda.resumo.vencidos} tom={agenda.resumo.vencidos ? "perigo" : "sucesso"} />
                <Indicador rotulo="Vencem em 30 dias" valor={agenda.resumo.venceLogo} tom={agenda.resumo.venceLogo ? "alerta" : "sucesso"} />
                <Indicador rotulo="Nunca feitos" valor={agenda.resumo.nuncaFeito} tom={agenda.resumo.nuncaFeito ? "alerta" : "sucesso"} />
            </div>

            <Cartao>
                {!linhas.length ? (
                    <p className="text-sm text-fg-subtle">
                        Nada a controlar ainda: ou não há trabalhador vinculado aos grupos do PGR, ou nenhum exame previsto
                        tem periodicidade. Exame por evento (admissional, demissional, retorno) não entra na agenda.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b border-divider-soft text-left text-[11px] uppercase tracking-wider text-fg-faint">
                                <tr>
                                    <th className="px-3 py-2">Trabalhador</th>
                                    <th className="px-3 py-2">Exame</th>
                                    <th className="px-3 py-2">Periodicidade</th>
                                    <th className="px-3 py-2">Último</th>
                                    <th className="px-3 py-2">Próximo</th>
                                    <th className="px-3 py-2">Situação</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-divider-soft">
                                {linhas.map((l) => (
                                    <tr key={`${l.trabalhadorId}-${l.exameId}`}>
                                        <td className="px-3 py-2">
                                            <Link href={`/admin/sst/trabalhadores/${l.trabalhadorId}`} className="text-fg hover:text-accent hover:underline">
                                                {l.trabalhador}
                                            </Link>
                                            <span className="block text-[11px] text-fg-faint">{l.cargo}</span>
                                        </td>
                                        <td className="px-3 py-2 text-fg-subtle">{l.exame}</td>
                                        <td className="px-3 py-2 text-fg-subtle">{periodicidadeEmTexto(l.periodicidadeMeses)}</td>
                                        <td className="px-3 py-2 tabular-nums text-fg-subtle">{l.ultimoEm ? data(l.ultimoEm) : "—"}</td>
                                        <td className="px-3 py-2 tabular-nums text-fg-subtle">{l.vencimento ? data(l.vencimento) : "—"}</td>
                                        <td className="px-3 py-2"><Selo tom={TOM[l.situacao]}>{ROTULO[l.situacao]}</Selo></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <p className="mt-3 text-[11px] text-fg-faint">
                    O vencimento sai da periodicidade do quadro do PCMSO contada do último exame registrado. Exame nunca
                    feito aparece como pendência, não como vencido: a data de início depende da admissão ou da entrada no
                    grupo.
                </p>
            </Cartao>
        </div>
    );
}
