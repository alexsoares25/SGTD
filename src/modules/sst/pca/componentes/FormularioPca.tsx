"use client";

import { useState } from "react";
import type { StatusPgr } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { ROTULO_STATUS_PGR, STATUS_PGR } from "../../dominio";
import { salvarPca } from "../acoes";

export interface ValoresDoPca {
    id?: string;
    empresaId?: string;
    pgrId?: string | null;
    estabelecimento?: string;
    responsavelId?: string | null;
    coordenadorNome?: string | null;
    coordenadorRegistro?: string | null;
    status?: StatusPgr;
    dataElaboracao?: string;
    reavaliarAte?: string;
    objetivo?: string | null;
    medidasColetivas?: string | null;
    protetorAuditivo?: string | null;
    treinamento?: string | null;
    eficacia?: string | null;
    observacoes?: string | null;
}

interface Opcoes {
    empresas: { id: string; nome: string }[];
    responsaveis: { id: string; nome: string }[];
    pgrs: { id: string; empresaId: string; rotulo: string }[];
}

const OBJETIVO_PADRAO =
    "Prevenir a perda auditiva induzida por níveis de pressão sonora elevados (PAINPSE) dos trabalhadores expostos a ruído acima do nível de ação, por meio do reconhecimento da exposição, do controle do ruído na fonte e no ambiente, da proteção individual quando necessária, da vigilância audiológica e da educação dos trabalhadores.";

const area = (rotulo: string, nome: string, valor: string | null | undefined, linhas: number, dica?: string, placeholder?: string) => (
    <label className="text-xs text-fg-subtle">
        {rotulo}
        <textarea name={nome} rows={linhas} defaultValue={valor ?? ""} placeholder={placeholder} className={`${campoClasse} mt-1`} />
        {dica && <span className="mt-1 block text-[11px] text-fg-faint">{dica}</span>}
    </label>
);

export function FormularioPca({ valores = {}, opcoes }: { valores?: ValoresDoPca; opcoes: Opcoes }) {
    const novo = !valores.id;
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const [empresaId, setEmpresaId] = useState(valores.empresaId ?? "");
    const pgrs = opcoes.pgrs.filter((p) => p.empresaId === empresaId);

    return (
        <FormularioDeAcao acao={salvarPca} className="space-y-6">
            {valores.id && <input type="hidden" name="id" value={valores.id} />}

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
                              ? "É do inventário do PGR que sai quem entra no programa: os grupos com ruído acima do nível de ação (metade da dose)."
                              : "Este cliente não tem PGR ativo."}
                    </span>
                </label>
                <label className="text-xs text-fg-subtle">Situação
                    <select name="status" defaultValue={valores.status ?? "RASCUNHO"} className={`${campoClasse} mt-1`}>
                        {STATUS_PGR.map((s) => <option key={s} value={s}>{ROTULO_STATUS_PGR[s]}</option>)}
                    </select>
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Quem coordena</legend>
                <label className="text-xs text-fg-subtle md:col-span-2">Coordenação médico-audiológica
                    <input name="coordenadorNome" maxLength={160} defaultValue={valores.coordenadorNome ?? ""} className={`${campoClasse} mt-1`} placeholder="Médico do trabalho ou fonoaudiólogo responsável" />
                </label>
                <label className="text-xs text-fg-subtle">Registro no conselho
                    <input name="coordenadorRegistro" maxLength={60} defaultValue={valores.coordenadorRegistro ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: CRM-MG 12345" />
                </label>
                <label className="text-xs text-fg-subtle">Usuário responsável no sistema
                    <select name="responsavelId" defaultValue={valores.responsavelId ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">—</option>
                        {opcoes.responsaveis.map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}
                    </select>
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-2">
                <legend className="mb-2 text-sm font-semibold text-fg">Datas</legend>
                <label className="text-xs text-fg-subtle">Elaboração
                    <input type="date" name="dataElaboracao" defaultValue={valores.dataElaboracao ?? (novo ? hoje : "")} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Revisar até
                    <input type="date" name="reavaliarAte" defaultValue={valores.reavaliarAte} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Lembrete nosso. O Anexo II não fixa validade ao programa; revise quando a exposição mudar.</span>
                </label>
            </fieldset>

            <fieldset className="grid gap-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Conteúdo do programa</legend>
                {area("Objetivo", "objetivo", valores.objetivo ?? (novo ? OBJETIVO_PADRAO : ""), 3)}
                {area("Medidas de controle coletivas", "medidasColetivas", valores.medidasColetivas, 4, "Em ordem de prioridade: eliminar a fonte, reduzir o ruído na fonte, isolar, enclausurar, reduzir o tempo de exposição.", "Ex.: enclausuramento da prensa P-12; manutenção preventiva trimestral; revezamento no setor de jateamento.")}
                {area("Protetor auditivo", "protetorAuditivo", valores.protetorAuditivo, 3, "Modelo, CA, atenuação e como se faz a seleção, o ajuste e a troca. O protetor complementa o controle coletivo; não o substitui.")}
                {area("Treinamento e educação", "treinamento", valores.treinamento, 3, undefined, "Ex.: orientação anual sobre efeitos do ruído, uso e conservação do protetor; integração na admissão.")}
                {area("Acompanhamento da eficácia", "eficacia", valores.eficacia, 3, "O que se mede para saber se o programa funciona, e com que frequência.", "Ex.: casos novos de desencadeamento por setor a cada ano; adesão ao protetor; audiometrias em dia.")}
                {area("Observações", "observacoes", valores.observacoes, 3)}
            </fieldset>

            <div className="flex items-center gap-3">
                <BotaoEnviar>{novo ? "Criar PCA" : "Salvar"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
