"use client";

import { useState } from "react";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import type { OpcoesDoEpc } from "@/modules/sst/epc/consultas";
import { salvarInspecao } from "../acoes";

export interface ValoresDaInspecao {
    id?: string;
    empresaId?: string;
    pgrId?: string | null;
    gheId?: string | null;
    titulo?: string;
    local?: string | null;
    dataInspecao?: string;
    responsavel?: string | null;
    observacoes?: string | null;
}

export function FormularioInspecao({ opcoes, valores = {} }: { opcoes: OpcoesDoEpc; valores?: ValoresDaInspecao }) {
    const novo = !valores.id;
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const [empresaId, setEmpresaId] = useState(valores.empresaId ?? "");
    const [pgrId, setPgrId] = useState(valores.pgrId ?? "");
    const [gheId, setGheId] = useState(valores.gheId ?? "");
    const pgrs = opcoes.pgrs.filter((p) => p.empresaId === empresaId);
    const ghes = opcoes.ghes.filter((g) => g.pgrId === pgrId);

    return (
        <FormularioDeAcao acao={salvarInspecao} className="space-y-6">
            {valores.id && <input type="hidden" name="id" value={valores.id} />}
            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Inspeção</legend>
                <label className="text-xs text-fg-subtle md:col-span-2">Cliente *
                    <select name="empresaId" required value={empresaId} onChange={(e) => { setEmpresaId(e.target.value); setPgrId(""); setGheId(""); }} className={`${campoClasse} mt-1`}>
                        <option value="">Selecione…</option>
                        {opcoes.empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle">Data da inspeção *
                    <input type="date" name="dataInspecao" required max={hoje} defaultValue={valores.dataInspecao ?? hoje} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Responsável
                    <input name="responsavel" maxLength={120} defaultValue={valores.responsavel ?? ""} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Título *
                    <input name="titulo" required minLength={3} maxLength={200} defaultValue={valores.titulo} className={`${campoClasse} mt-1`} placeholder="Ex.: Inspeção da linha de prensas" />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Local inspecionado
                    <input name="local" maxLength={200} defaultValue={valores.local ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>
            <fieldset className="grid gap-4 md:grid-cols-3">
                <legend className="mb-2 text-sm font-semibold text-fg">Ligação com o PGR (opcional)</legend>
                <label className="text-xs text-fg-subtle">PGR
                    <select name="pgrId" value={pgrId} onChange={(e) => { setPgrId(e.target.value); setGheId(""); }} disabled={!empresaId} className={`${campoClasse} mt-1`}>
                        <option value="">Sem PGR</option>
                        {pgrs.map((p) => <option key={p.id} value={p.id}>{p.rotulo}</option>)}
                    </select>
                    <span className="mt-1 block text-[11px] text-fg-faint">Necessário para levar uma não conformidade ao plano de ação.</span>
                </label>
                <label className="text-xs text-fg-subtle">Grupo homogêneo
                    <select name="gheId" value={gheId} onChange={(e) => setGheId(e.target.value)} disabled={!pgrId} className={`${campoClasse} mt-1`}>
                        <option value="">Nenhum</option>
                        {ghes.map((g) => <option key={g.id} value={g.id}>{g.rotulo}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-3">Observações
                    <textarea name="observacoes" rows={2} defaultValue={valores.observacoes ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>
            <BotaoEnviar>{novo ? "Registrar inspeção" : "Salvar"}</BotaoEnviar>
        </FormularioDeAcao>
    );
}
