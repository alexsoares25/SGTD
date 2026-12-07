"use client";

import type { StatusPgr } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { salvarPgr } from "../acoes";
import { ROTULO_STATUS_PGR, STATUS_PGR } from "../dominio";

export interface ValoresDoPgr {
    id?: string;
    empresaId?: string;
    estabelecimento?: string;
    endereco?: { logradouro?: string; numero?: string; bairro?: string; cidade?: string; uf?: string; cep?: string } | null;
    cnae?: string | null;
    grauRisco?: number | null;
    numeroTrabalhadores?: number | null;
    responsavelId?: string | null;
    status?: StatusPgr;
    dataElaboracao?: string;
    vigenciaAte?: string;
    metodologia?: string | null;
    observacoes?: string | null;
}

interface Opcoes {
    empresas: { id: string; nome: string }[];
    responsaveis: { id: string; nome: string }[];
}

const METODOLOGIA_PADRAO =
    "Identificação dos perigos por inspeção dos locais de trabalho e entrevista com os trabalhadores; avaliação qualitativa pela matriz probabilidade × severidade (5 × 5) e, quando aplicável, avaliação quantitativa conforme NR-09 e NHO da Fundacentro. Medidas de prevenção pela hierarquia de controle da NR-01.";

export function FormularioPgr({ valores = {}, opcoes }: { valores?: ValoresDoPgr; opcoes: Opcoes }) {
    const e = valores.endereco ?? {};
    const novo = !valores.id;
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

    return (
        <FormularioDeAcao acao={salvarPgr} className="space-y-6">
            {valores.id && <input type="hidden" name="id" value={valores.id} />}

            <fieldset className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Empresa e estabelecimento</legend>
                <label className="text-xs text-fg-subtle md:col-span-2">Cliente *
                    <select name="empresaId" required defaultValue={valores.empresaId ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Selecione…</option>
                        {opcoes.empresas.map((emp) => <option key={emp.id} value={emp.id}>{emp.nome}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Estabelecimento *
                    <input name="estabelecimento" required minLength={2} maxLength={200} defaultValue={valores.estabelecimento} className={`${campoClasse} mt-1`} placeholder="Ex.: Matriz — Unidade Itabira" />
                </label>
                <label className="text-xs text-fg-subtle">CNAE
                    <input name="cnae" defaultValue={valores.cnae ?? ""} className={`${campoClasse} mt-1`} placeholder="0000-0/00" />
                </label>
                <label className="text-xs text-fg-subtle">Grau de risco (NR-04)
                    <select name="grauRisco" defaultValue={valores.grauRisco ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">—</option>
                        {[1, 2, 3, 4].map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle">Nº de trabalhadores
                    <input name="numeroTrabalhadores" type="number" min={0} defaultValue={valores.numeroTrabalhadores ?? ""} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Responsável técnico
                    <select name="responsavelId" defaultValue={valores.responsavelId ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">—</option>
                        {opcoes.responsaveis.map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}
                    </select>
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
                <legend className="mb-2 text-sm font-semibold text-fg">Endereço do estabelecimento</legend>
                <label className="text-xs text-fg-subtle md:col-span-2 xl:col-span-3">Logradouro
                    <input name="logradouro" defaultValue={e.logradouro} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Número
                    <input name="numero" defaultValue={e.numero} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Bairro
                    <input name="bairro" defaultValue={e.bairro} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2 xl:col-span-3">Cidade
                    <input name="cidade" defaultValue={e.cidade} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">UF
                    <input name="uf" maxLength={2} defaultValue={e.uf} className={`${campoClasse} mt-1 uppercase`} />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">CEP
                    <input name="cep" inputMode="numeric" defaultValue={e.cep} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-3">
                <legend className="mb-2 text-sm font-semibold text-fg">Vigência</legend>
                <label className="text-xs text-fg-subtle">Situação
                    <select name="status" defaultValue={valores.status ?? "RASCUNHO"} className={`${campoClasse} mt-1`}>
                        {STATUS_PGR.map((s) => <option key={s} value={s}>{ROTULO_STATUS_PGR[s]}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle">Data de elaboração
                    <input type="date" name="dataElaboracao" defaultValue={valores.dataElaboracao ?? (novo ? hoje : "")} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Vigente até
                    <input type="date" name="vigenciaAte" defaultValue={valores.vigenciaAte} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Em branco: 2 anos da elaboração (NR-01).</span>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-3">Metodologia de avaliação
                    <textarea name="metodologia" rows={3} defaultValue={valores.metodologia ?? (novo ? METODOLOGIA_PADRAO : "")} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-3">Observações
                    <textarea name="observacoes" rows={2} defaultValue={valores.observacoes ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            <div className="flex justify-end">
                <BotaoEnviar pendente="Salvando…">{novo ? "Criar PGR" : "Salvar alterações"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
