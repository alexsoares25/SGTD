"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { TipoExameSst } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse, Selo } from "@/modules/qualidade/componentes/Selos";
import { ROTULO_TIPO_EXAME, TIPOS_EXAME } from "../../pcmso/dominio";
import { ROTULO_INDICADOR_RESULTADO } from "../../esocial/dominio";
import { salvarAudiometria } from "../acoes";
import {
    FREQUENCIAS_AEREA,
    FREQUENCIAS_OSSEA,
    interpretarAudiometria,
    ORELHAS,
    pendenciasDoRegistro,
    REPOUSO_MINIMO_HORAS,
    ROTULO_CLASSE_ORELHA,
    ROTULO_EVOLUCAO,
    ROTULO_ORELHA,
    validarLimiares,
    type Limiares,
    type Orelha,
} from "../dominio";
import { GraficoAudiograma } from "./GraficoAudiograma";

export interface ValoresDaAudiometria {
    id?: string;
    dataExame?: string;
    natureza?: TipoExameSst;
    repousoHoras?: number | null;
    cabinaConforme?: boolean | null;
    audiometroFabricante?: string | null;
    audiometroModelo?: string | null;
    afericaoAcusticaEm?: string;
    profissionalNome?: string | null;
    profissionalRegistro?: string | null;
    limiares?: Limiares | null;
    justificativaSemViaOssea?: string | null;
    conclusaoMedica?: string | null;
    observacoes?: string | null;
}

const rotuloFreq = (f: number) => `${f.toLocaleString("pt-BR")} Hz`;
const chave = (via: "aerea" | "ossea", o: Orelha, f: number) => `${via}.${o}.${f}`;

function valoresIniciais(l: Limiares | null | undefined) {
    const v: Record<string, string> = {};
    if (!l) return v;
    for (const via of ["aerea", "ossea"] as const)
        for (const o of ORELHAS) for (const [f, n] of Object.entries(l[via][o])) v[`${via}.${o}.${f}`] = String(n);
    return v;
}

const tom = (c: string) => (c === "NORMAL" ? "sucesso" : c === "SUGESTIVO_PAINPSE" ? "perigo" : "alerta");

/**
 * Lançamento do audiograma. A leitura abaixo da tabela é recalculada a cada
 * número digitado, com as mesmas funções que o servidor usa ao gravar: o que
 * aparece aqui é o que será guardado. É proposta — a conclusão é do médico.
 */
export function FormularioAudiometria({
    trabalhadorId,
    pcaId,
    valores = {},
    referencia,
    referenciaEm,
}: {
    trabalhadorId: string;
    pcaId?: string | null;
    valores?: ValoresDaAudiometria;
    /** exame de referência vigente na data do exame; null = este será o de referência */
    referencia: Limiares | null;
    referenciaEm?: string;
}) {
    const router = useRouter();
    const novo = !valores.id;
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const [v, setV] = useState<Record<string, string>>(() => valoresIniciais(valores.limiares));
    const [dataExame, setDataExame] = useState(valores.dataExame ?? hoje);
    const [repouso, setRepouso] = useState(valores.repousoHoras?.toString() ?? "");
    const [cabina, setCabina] = useState(valores.cabinaConforme === true ? "sim" : valores.cabinaConforme === false ? "nao" : "");
    const [fabricante, setFabricante] = useState(valores.audiometroFabricante ?? "");
    const [modelo, setModelo] = useState(valores.audiometroModelo ?? "");
    const [afericao, setAfericao] = useState(valores.afericaoAcusticaEm ?? "");
    const [profissional, setProfissional] = useState(valores.profissionalNome ?? "");
    const [registro, setRegistro] = useState(valores.profissionalRegistro ?? "");
    const [semOssea, setSemOssea] = useState(valores.justificativaSemViaOssea ?? "");

    const bruto = useMemo(() => {
        const b: Record<string, Record<string, Record<string, string>>> = { aerea: { OD: {}, OE: {} }, ossea: { OD: {}, OE: {} } };
        for (const via of ["aerea", "ossea"] as const)
            for (const o of ORELHAS) for (const f of via === "aerea" ? FREQUENCIAS_AEREA : FREQUENCIAS_OSSEA) {
                const x = v[chave(via, o, f)];
                if (x !== undefined && x !== "") b[via][o][String(f)] = x;
            }
        return b;
    }, [v]);

    const validado = useMemo(() => validarLimiares(bruto), [bruto]);
    const leitura = useMemo(() => (validado.ok ? interpretarAudiometria(validado.limiares, referencia) : null), [validado, referencia]);
    const pendencias = useMemo(() => {
        if (!validado.ok) return [];
        const d = /^\d{4}-\d{2}-\d{2}$/.test(dataExame) ? new Date(`${dataExame}T12:00:00-03:00`) : null;
        if (!d) return [];
        const a = /^\d{4}-\d{2}-\d{2}$/.test(afericao) ? new Date(`${afericao}T12:00:00-03:00`) : null;
        return pendenciasDoRegistro({
            dataExame: d,
            repousoHoras: repouso === "" || Number.isNaN(Number(repouso)) ? null : Number(repouso),
            cabinaConforme: cabina === "sim" ? true : cabina === "nao" ? false : null,
            audiometroFabricante: fabricante,
            audiometroModelo: modelo,
            afericaoAcusticaEm: a,
            profissionalNome: profissional,
            profissionalRegistro: registro,
            limiares: validado.limiares,
            justificativaSemViaOssea: semOssea,
        });
    }, [validado, dataExame, repouso, cabina, fabricante, modelo, afericao, profissional, registro, semOssea]);

    const alterada = leitura ? ORELHAS.some((o) => leitura.orelhas[o].classificacao.classe !== "NORMAL") : false;
    const volta = `/admin/sst/pca/trabalhador/${trabalhadorId}${pcaId ? `?pca=${pcaId}` : ""}`;

    return (
        <FormularioDeAcao acao={salvarAudiometria} className="space-y-6" aoConcluir={() => router.push(volta)}>
            <input type="hidden" name="trabalhadorId" value={trabalhadorId} />
            {valores.id && <input type="hidden" name="id" value={valores.id} />}
            {pcaId && <input type="hidden" name="pcaId" value={pcaId} />}

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">O exame</legend>
                <label className="text-xs text-fg-subtle">Data do exame *
                    <input type="date" name="dataExame" required max={hoje} value={dataExame} onChange={(e) => setDataExame(e.target.value)} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Natureza *
                    <select name="natureza" required defaultValue={valores.natureza ?? "PERIODICO"} className={`${campoClasse} mt-1`}>
                        {TIPOS_EXAME.map((t) => <option key={t} value={t}>{ROTULO_TIPO_EXAME[t]}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle">Repouso auditivo (horas)
                    <input type="number" name="repousoHoras" min={0} max={240} step={1} value={repouso} onChange={(e) => setRepouso(e.target.value)} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Mínimo de {REPOUSO_MINIMO_HORAS} h sem exposição ao ruído (item 3.4).</span>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Cabina / ambiente conforme a ISO 8253-1
                    <select name="cabinaConforme" value={cabina} onChange={(e) => setCabina(e.target.value)} className={`${campoClasse} mt-1`}>
                        <option value="">Não informado</option>
                        <option value="sim">Sim</option>
                        <option value="nao">Não</option>
                    </select>
                </label>
                <label className="text-xs text-fg-subtle">Fabricante do audiômetro
                    <input name="audiometroFabricante" maxLength={80} value={fabricante} onChange={(e) => setFabricante(e.target.value)} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Modelo
                    <input name="audiometroModelo" maxLength={80} value={modelo} onChange={(e) => setModelo(e.target.value)} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Última aferição acústica
                    <input type="date" name="afericaoAcusticaEm" max={dataExame || hoje} value={afericao} onChange={(e) => setAfericao(e.target.value)} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Anual (item 3.2).</span>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Quem executou o exame
                    <input name="profissionalNome" maxLength={160} value={profissional} onChange={(e) => setProfissional(e.target.value)} className={`${campoClasse} mt-1`} placeholder="Médico ou fonoaudiólogo" />
                </label>
                <label className="text-xs text-fg-subtle">Registro no conselho
                    <input name="profissionalRegistro" maxLength={60} value={registro} onChange={(e) => setRegistro(e.target.value)} className={`${campoClasse} mt-1`} placeholder="Ex.: CRFa 2-12345" />
                </label>
            </fieldset>

            <fieldset>
                <legend className="mb-2 text-sm font-semibold text-fg">Limiares tonais (dB, nível de audição)</legend>
                <p className="mb-2 text-[11px] text-fg-faint">Via aérea nas sete frequências, nas duas orelhas (item 3.6). A via óssea é obrigatória quando a via aérea está alterada, salvo avaliação do profissional que a dispense (item 3.6.1).</p>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-xs">
                        <thead>
                            <tr className="text-left text-[11px] uppercase tracking-wider text-fg-faint">
                                <th className="px-2 py-2">Frequência</th>
                                <th className="px-2 py-2">Aérea — OD</th>
                                <th className="px-2 py-2">Aérea — OE</th>
                                <th className="px-2 py-2">Óssea — OD</th>
                                <th className="px-2 py-2">Óssea — OE</th>
                            </tr>
                        </thead>
                        <tbody>
                            {FREQUENCIAS_AEREA.map((f) => (
                                <tr key={f} className="border-t border-divider-soft">
                                    <th scope="row" className="px-2 py-1.5 text-left font-medium text-fg-subtle">{rotuloFreq(f)}</th>
                                    {(["aerea", "ossea"] as const).flatMap((via) =>
                                        ORELHAS.map((o) => {
                                            const existe = via === "aerea" || (FREQUENCIAS_OSSEA as readonly number[]).includes(f);
                                            const nome = chave(via, o, f);
                                            return (
                                                <td key={nome} className="px-2 py-1.5">
                                                    {existe ? (
                                                        <input
                                                            type="number"
                                                            name={nome}
                                                            aria-label={`${via === "aerea" ? "Via aérea" : "Via óssea"}, ${ROTULO_ORELHA[o].toLowerCase()}, ${rotuloFreq(f)}`}
                                                            required={via === "aerea"}
                                                            min={-10}
                                                            max={via === "aerea" ? 120 : 90}
                                                            step={1}
                                                            inputMode="numeric"
                                                            value={v[nome] ?? ""}
                                                            onChange={(e) => setV((p) => ({ ...p, [nome]: e.target.value }))}
                                                            className={`${campoClasse} w-24`}
                                                        />
                                                    ) : (
                                                        <span className="text-fg-faint">—</span>
                                                    )}
                                                </td>
                                            );
                                        }),
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {alterada && (
                    <label className="mt-3 block text-xs text-fg-subtle">Avaliação do profissional que dispensa a via óssea (item 3.6.1)
                        <textarea name="justificativaSemViaOssea" rows={2} value={semOssea} onChange={(e) => setSemOssea(e.target.value)} className={`${campoClasse} mt-1`} placeholder="Preencha só se a via óssea não foi feita; senão, complete a tabela." />
                    </label>
                )}
            </fieldset>

            <section aria-live="polite" className="space-y-3 rounded-2xl border border-divider bg-surface-1 p-4">
                <h3 className="text-sm font-semibold text-fg">Leitura pelos critérios do Anexo II (proposta; a conclusão é do médico)</h3>
                {!validado.ok || !leitura ? (
                    <p className="text-xs text-fg-subtle">Preencha as 14 frequências da via aérea para ver a classificação.</p>
                ) : (
                    <>
                        <GraficoAudiograma limiares={validado.limiares} referencia={referencia} />
                        <p className="text-[11px] text-fg-faint">
                            {referencia
                                ? `Linha tracejada: exame de referência${referenciaEm ? ` de ${referenciaEm}` : ""}.`
                                : "Sem exame anterior: este será o exame de referência (item 4.3.1 “a”)."}
                        </p>
                        <ul className="space-y-2 text-sm">
                            {ORELHAS.map((o) => {
                                const l = leitura.orelhas[o];
                                return (
                                    <li key={o}>
                                        <strong className="text-fg">{ROTULO_ORELHA[o]}:</strong>{" "}
                                        <Selo tom={tom(l.classificacao.classe)}>{ROTULO_CLASSE_ORELHA[l.classificacao.classe]}</Selo>
                                        <span className="mt-0.5 block text-xs text-fg-subtle">{l.classificacao.motivo}</span>
                                        {l.comparacao && (
                                            <span className="mt-0.5 block text-xs text-fg-subtle">
                                                Comparação com a referência: <strong>{ROTULO_EVOLUCAO[l.comparacao.evolucao]}</strong>
                                                {l.comparacao.criterios.length > 0 && ` — ${l.comparacao.criterios.join("; ")}`}.
                                            </span>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                        <p className="text-xs text-fg-subtle">
                            Resultado proposto para o S-2220: <strong>{ROTULO_INDICADOR_RESULTADO[leitura.resultadoEsocial]}</strong>.
                            {leitura.viraReferencia && " Este exame mostra desencadeamento ou agravamento e passa a ser a nova referência (item 5.5.1)."}
                            {leitura.casoParaRelatorio && " Entra como caso no relatório analítico do PCMSO."}
                        </p>
                        {pendencias.length > 0 && (
                            <div className="rounded-lg border border-warning/30 bg-warning/10 p-3">
                                <p className="text-xs font-semibold text-warning">O registro ainda não atende o item 3.5 do Anexo II:</p>
                                <ul className="mt-1 space-y-0.5 text-xs text-warning">{pendencias.map((p) => <li key={p}>• {p}</li>)}</ul>
                                <p className="mt-1 text-[11px] text-fg-subtle">Dá para gravar assim; o documento do PCA marca cada pendência.</p>
                            </div>
                        )}
                    </>
                )}
            </section>

            <fieldset className="grid gap-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Conclusão</legend>
                <label className="text-xs text-fg-subtle">Conclusão do médico
                    <textarea name="conclusaoMedica" rows={3} defaultValue={valores.conclusaoMedica ?? ""} className={`${campoClasse} mt-1`} placeholder="Diagnóstico, nexo e conduta são do médico do trabalho (item 6). O sistema só propõe a leitura numérica." />
                </label>
                <label className="text-xs text-fg-subtle">Observações
                    <textarea name="observacoes" rows={2} defaultValue={valores.observacoes ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            <div className="flex items-center gap-3">
                <BotaoEnviar>{novo ? "Lançar audiograma" : "Salvar"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
