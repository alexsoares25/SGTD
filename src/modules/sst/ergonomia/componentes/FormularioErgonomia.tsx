"use client";

import { useState } from "react";
import type { AbordagemErgonomicaSst, GatilhoAetSst, PorteEmpresaSst, StatusPgr, TipoErgonomiaSst } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { ROTULO_STATUS_PGR, STATUS_PGR } from "../../dominio";
import { salvarErgonomia } from "../acoes";
import { ABORDAGENS, ETAPAS_AET, GATILHOS, PORTES, ROTULO_ABORDAGEM, ROTULO_GATILHO, ROTULO_PORTE, ROTULO_TIPO, TIPOS } from "../dominio";

export interface ValoresDaErgonomia {
    id?: string;
    tipo?: TipoErgonomiaSst;
    empresaId?: string;
    pgrId?: string | null;
    estabelecimento?: string;
    porte?: PorteEmpresaSst;
    numeroEmpregados?: number | null;
    responsavelId?: string | null;
    elaboradoPor?: string | null;
    formacao?: string | null;
    registroProfissional?: string | null;
    status?: StatusPgr;
    avaliacaoInicio?: string;
    avaliacaoFim?: string;
    dataEmissao?: string;
    reavaliarAte?: string;
    abordagens?: AbordagemErgonomicaSst[];
    gatilhos?: GatilhoAetSst[];
    gatilhoDescricao?: string | null;
    trabalhadoresOuvidos?: boolean;
    ouvidosDescricao?: string | null;
    objetivo?: string | null;
    metodologia?: string | null;
    etapaDemanda?: string | null;
    etapaFuncionamento?: string | null;
    diagnostico?: string | null;
    recomendacoes?: string | null;
    restituicao?: string | null;
    restituicaoEm?: string;
    conclusao?: string | null;
    observacoes?: string | null;
}

interface Opcoes {
    empresas: { id: string; nome: string }[];
    responsaveis: { id: string; nome: string }[];
    pgrs: { id: string; empresaId: string; rotulo: string }[];
}

const OBJETIVO_PADRAO: Record<TipoErgonomiaSst, string> = {
    AEP: "Avaliar as situações de trabalho que, pela natureza e conteúdo das atividades, demandam adaptação às características psicofisiológicas dos trabalhadores, a fim de subsidiar as medidas de prevenção e as adequações previstas na NR-17 (item 17.3.1), com resultado integrado ao inventário de riscos do PGR.",
    AET: "Analisar, de forma aprofundada, as situações de trabalho indicadas, nos termos do item 17.3.2 da NR-17, para diagnosticar as inadequações em relação às características psicofisiológicas dos trabalhadores e recomendar as adequações necessárias.",
};

const area = (rotulo: string, nome: string, valor: string | null | undefined, linhas: number, dica?: string, placeholder?: string) => (
    <label className="text-xs text-fg-subtle">
        {rotulo}
        <textarea name={nome} rows={linhas} defaultValue={valor ?? ""} placeholder={placeholder} className={`${campoClasse} mt-1`} />
        {dica && <span className="mt-1 block text-[11px] text-fg-faint">{dica}</span>}
    </label>
);

export function FormularioErgonomia({ valores = {}, opcoes }: { valores?: ValoresDaErgonomia; opcoes: Opcoes }) {
    const novo = !valores.id;
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const [tipo, setTipo] = useState<TipoErgonomiaSst>(valores.tipo ?? "AEP");
    const [empresaId, setEmpresaId] = useState(valores.empresaId ?? "");
    const pgrs = opcoes.pgrs.filter((p) => p.empresaId === empresaId);

    return (
        <FormularioDeAcao acao={salvarErgonomia} className="space-y-6">
            {valores.id && <input type="hidden" name="id" value={valores.id} />}

            {novo ? (
                <fieldset className="grid gap-3 md:grid-cols-2">
                    <legend className="mb-2 text-sm font-semibold text-fg">O que será elaborado</legend>
                    {TIPOS.map((t) => (
                        <label key={t} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-xs text-fg-subtle ${tipo === t ? "border-accent" : "border-divider-soft"}`}>
                            <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} className="mt-0.5" />
                            <span>
                                <span className="block font-semibold text-fg">{ROTULO_TIPO[t]}</span>
                                {t === "AEP"
                                    ? "Item 17.3.1: de toda situação de trabalho que exija adaptação ao trabalhador. Registrada, com os trabalhadores ouvidos, e integrada ao inventário do PGR."
                                    : "Itens 17.3.2 e 17.3.3: só quando há gatilho (necessidade de aprofundar, ações insuficientes, indicação do PCMSO ou acidente/doença). Seis etapas e guarda de 20 anos."}
                            </span>
                        </label>
                    ))}
                </fieldset>
            ) : (
                <p className="text-xs text-fg-subtle">Tipo: <strong className="text-fg">{ROTULO_TIPO[tipo]}</strong> (não muda depois de criado: faz parte do código).</p>
            )}

            <fieldset className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Empresa e estabelecimento</legend>
                <label className="text-xs text-fg-subtle md:col-span-2">Cliente *
                    <select name="empresaId" required value={empresaId} onChange={(e) => setEmpresaId(e.target.value)} className={`${campoClasse} mt-1`}>
                        <option value="">Selecione…</option>
                        {opcoes.empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Estabelecimento *
                    <input name="estabelecimento" required minLength={2} maxLength={200} defaultValue={valores.estabelecimento} className={`${campoClasse} mt-1`} placeholder="Ex.: Matriz — Unidade Itabira" />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">PGR do cliente
                    <select name="pgrId" defaultValue={valores.pgrId ?? ""} className={`${campoClasse} mt-1`} disabled={!empresaId}>
                        <option value="">— nenhum —</option>
                        {pgrs.map((p) => <option key={p.id} value={p.id}>{p.rotulo}</option>)}
                    </select>
                    <span className="mt-1 block text-[11px] text-fg-faint">
                        {!empresaId
                            ? "Escolha o cliente para ver os PGRs."
                            : pgrs.length
                              ? "Os grupos do PGR viram situações de trabalho; o resultado volta para o inventário e o plano de ação (17.3.5 e 17.3.6)."
                              : "Este cliente não tem PGR ativo."}
                    </span>
                </label>
                <label className="text-xs text-fg-subtle">Porte da empresa
                    <select name="porte" defaultValue={valores.porte ?? "DEMAIS"} className={`${campoClasse} mt-1`}>
                        {PORTES.map((p) => <option key={p} value={p}>{ROTULO_PORTE[p]}</option>)}
                    </select>
                    <span className="mt-1 block text-[11px] text-fg-faint">Decide a dispensa da AET (17.3.4).</span>
                </label>
                <label className="text-xs text-fg-subtle">Nº de empregados
                    <input type="number" name="numeroEmpregados" min={0} defaultValue={valores.numeroEmpregados ?? ""} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Até 10: dispensa o item 17.4.7.1.</span>
                </label>
                <label className="text-xs text-fg-subtle">Situação
                    <select name="status" defaultValue={valores.status ?? "RASCUNHO"} className={`${campoClasse} mt-1`}>
                        {STATUS_PGR.map((s) => <option key={s} value={s}>{ROTULO_STATUS_PGR[s]}</option>)}
                    </select>
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Quem elaborou</legend>
                <label className="text-xs text-fg-subtle md:col-span-2">Profissional
                    <input name="elaboradoPor" maxLength={160} defaultValue={valores.elaboradoPor ?? ""} className={`${campoClasse} mt-1`} placeholder="Nome de quem assina" />
                </label>
                <label className="text-xs text-fg-subtle">Formação
                    <input name="formacao" maxLength={120} defaultValue={valores.formacao ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: Fisioterapeuta, esp. em ergonomia" />
                </label>
                <label className="text-xs text-fg-subtle">Registro profissional
                    <input name="registroProfissional" maxLength={60} defaultValue={valores.registroProfissional ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: CREFITO-4 12345-F" />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Usuário responsável no sistema
                    <select name="responsavelId" defaultValue={valores.responsavelId ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">—</option>
                        {opcoes.responsaveis.map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}
                    </select>
                    <span className="mt-1 block text-[11px] text-fg-faint">A NR-17 não reserva a AEP/AET a uma profissão; o documento diz quem a fez, com que formação e registro.</span>
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Datas</legend>
                <label className="text-xs text-fg-subtle">Avaliação — início
                    <input type="date" name="avaliacaoInicio" defaultValue={valores.avaliacaoInicio} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Avaliação — fim
                    <input type="date" name="avaliacaoFim" defaultValue={valores.avaliacaoFim} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Emissão
                    <input type="date" name="dataEmissao" defaultValue={valores.dataEmissao ?? (novo ? hoje : "")} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Reavaliar até
                    <input type="date" name="reavaliarAte" defaultValue={valores.reavaliarAte} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Lembrete nosso. A NR-17 não fixa validade: reavalie quando a situação de trabalho mudar.</span>
                </label>
            </fieldset>

            <fieldset className="grid gap-3">
                <legend className="mb-2 text-sm font-semibold text-fg">Como foi avaliado (17.3.1.1)</legend>
                <div className="flex flex-wrap gap-4">
                    {ABORDAGENS.map((a) => (
                        <label key={a} className="flex items-center gap-2 text-xs text-fg-subtle">
                            <input type="checkbox" name="abordagens" value={a} defaultChecked={valores.abordagens?.includes(a)} /> {ROTULO_ABORDAGEM[a]}
                        </label>
                    ))}
                </div>
                <label className="flex items-start gap-2 rounded-lg border border-divider-soft p-3 text-xs text-fg-subtle">
                    <input type="checkbox" name="trabalhadoresOuvidos" defaultChecked={valores.trabalhadoresOuvidos} className="mt-0.5" />
                    <span>
                        <span className="block font-semibold text-fg">Os trabalhadores foram ouvidos — item 17.3.8</span>
                        A norma obriga a ouvir os empregados na avaliação preliminar e na AET.
                    </span>
                </label>
                {area("Como foram ouvidos", "ouvidosDescricao", valores.ouvidosDescricao, 2, undefined, "Ex.: entrevistas individuais com 8 operadores em 12 e 13/03; reunião com a CIPA em 14/03.")}
            </fieldset>

            {tipo === "AET" && (
                <fieldset className="grid gap-4">
                    <legend className="mb-2 text-sm font-semibold text-fg">Por que fazer a AET (17.3.2)</legend>
                    <div className="grid gap-2 md:grid-cols-2">
                        {GATILHOS.map((g) => (
                            <label key={g} className="flex items-start gap-2 text-xs text-fg-subtle">
                                <input type="checkbox" name="gatilhos" value={g} defaultChecked={valores.gatilhos?.includes(g)} className="mt-0.5" /> {ROTULO_GATILHO[g]}
                            </label>
                        ))}
                    </div>
                    {area("Descrição do gatilho", "gatilhoDescricao", valores.gatilhoDescricao, 2, undefined, "Ex.: PCMSO 2025 apontou 6 casos de dor lombar no setor de expedição.")}
                </fieldset>
            )}

            <fieldset className="grid gap-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Conteúdo</legend>
                {area("Objetivo", "objetivo", valores.objetivo ?? (novo ? OBJETIVO_PADRAO[tipo] : ""), 3)}
                {tipo === "AET" ? (
                    <>
                        {area(`Etapa "a" — ${ETAPAS_AET[0].titulo}`, "etapaDemanda", valores.etapaDemanda, 4, "17.3.3, alínea “a”")}
                        {area(`Etapa "b" — ${ETAPAS_AET[1].titulo}`, "etapaFuncionamento", valores.etapaFuncionamento, 4, "17.3.3, alínea “b”")}
                        {area(`Etapa "c" — ${ETAPAS_AET[2].titulo}`, "metodologia", valores.metodologia, 4, "A norma não prende a método específico, mas exige descrever e justificar o que foi usado (alínea “c”).")}
                        {area(`Etapa "d" — ${ETAPAS_AET[3].titulo}`, "diagnostico", valores.diagnostico, 4, "17.3.3, alínea “d”")}
                        {area(`Etapa "e" — ${ETAPAS_AET[4].titulo}`, "recomendacoes", valores.recomendacoes, 4, "Entram no plano de ação do PGR (17.3.6, alínea “b”).")}
                        {area(`Etapa "f" — ${ETAPAS_AET[5].titulo}`, "restituicao", valores.restituicao, 3, "17.3.3, alínea “f”")}
                        <label className="text-xs text-fg-subtle md:max-w-xs">Data da restituição aos trabalhadores
                            <input type="date" name="restituicaoEm" defaultValue={valores.restituicaoEm} className={`${campoClasse} mt-1`} />
                        </label>
                    </>
                ) : (
                    area("Método e instrumentos", "metodologia", valores.metodologia, 3, "Descreva como a avaliação foi feita: observação do posto, checklist, medições, entrevistas.")
                )}
                {area("Conclusão", "conclusao", valores.conclusao, 4)}
                {area("Observações", "observacoes", valores.observacoes, 2)}
            </fieldset>

            <div className="flex justify-end">
                <BotaoEnviar pendente="Salvando…">{novo ? `Criar ${tipo}` : "Salvar alterações"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
