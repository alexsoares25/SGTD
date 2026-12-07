"use client";

import { useState } from "react";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { salvarEpc } from "../acoes";
import type { OpcoesDoEpc } from "../consultas";

export interface ValoresDoEpc {
    id?: string;
    empresaId?: string;
    pgrId?: string | null;
    gheId?: string | null;
    riscoId?: string | null;
    descricao?: string;
    localizacao?: string | null;
    implantadoEm?: string;
    periodicidadeVerificacaoDias?: number | null;
    trabalhadoresInformados?: boolean;
    trabalhadoresInformadosEm?: string;
    ativo?: boolean;
    observacoes?: string | null;
}

export function FormularioEpc({ opcoes, valores = {} }: { opcoes: OpcoesDoEpc; valores?: ValoresDoEpc }) {
    const novo = !valores.id;
    const [empresaId, setEmpresaId] = useState(valores.empresaId ?? "");
    const [pgrId, setPgrId] = useState(valores.pgrId ?? "");
    const [gheId, setGheId] = useState(valores.gheId ?? "");
    const [informados, setInformados] = useState(!!valores.trabalhadoresInformados);

    const pgrs = opcoes.pgrs.filter((p) => p.empresaId === empresaId);
    const ghes = opcoes.ghes.filter((g) => g.pgrId === pgrId);
    const riscos = opcoes.riscos.filter((r) => r.gheId === gheId);
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

    return (
        <FormularioDeAcao acao={salvarEpc} className="space-y-6">
            {valores.id && <input type="hidden" name="id" value={valores.id} />}

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Medida de proteção coletiva</legend>
                <label className="text-xs text-fg-subtle md:col-span-2">Cliente *
                    <select name="empresaId" required value={empresaId} onChange={(e) => { setEmpresaId(e.target.value); setPgrId(""); setGheId(""); }} className={`${campoClasse} mt-1`}>
                        <option value="">Selecione…</option>
                        {opcoes.empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Descrição *
                    <input name="descricao" required minLength={3} maxLength={200} defaultValue={valores.descricao} className={`${campoClasse} mt-1`} placeholder="Ex.: Enclausuramento acústico da prensa P-12" />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-4">Localização
                    <input name="localizacao" maxLength={200} defaultValue={valores.localizacao ?? ""} className={`${campoClasse} mt-1`} placeholder="Setor, linha ou equipamento" />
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
                <label className="text-xs text-fg-subtle">Risco que a medida controla
                    <select name="riscoId" defaultValue={valores.riscoId ?? ""} key={gheId} disabled={!gheId} className={`${campoClasse} mt-1`}>
                        <option value="">Nenhum</option>
                        {riscos.map((r) => <option key={r.id} value={r.id}>{r.rotulo}</option>)}
                    </select>
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Implantação e acompanhamento (1.5.5.3)</legend>
                <label className="text-xs text-fg-subtle">Implantada em
                    <input type="date" name="implantadoEm" max={hoje} defaultValue={valores.implantadoEm} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Em branco enquanto não implantada.</span>
                </label>
                <label className="text-xs text-fg-subtle">Verificar a cada (dias)
                    <input type="number" name="periodicidadeVerificacaoDias" min={1} max={3650} step={1} defaultValue={valores.periodicidadeVerificacaoDias ?? ""} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">A NR-01 manda acompanhar de forma planejada, mas não fixa o intervalo: é decisão sua. Em branco = sem plano.</span>
                </label>
                <label className="flex items-start gap-2 text-xs text-fg-subtle md:col-span-2">
                    <input type="checkbox" name="trabalhadoresInformados" checked={informados} onChange={(e) => setInformados(e.target.checked)} className="mt-0.5" />
                    <span><span className="block font-semibold text-fg">Trabalhadores informados</span>Dos procedimentos e das limitações da medida (NR-01, 1.5.5.1.3).</span>
                </label>
                {informados && (
                    <label className="text-xs text-fg-subtle">Informados em
                        <input type="date" name="trabalhadoresInformadosEm" max={hoje} defaultValue={valores.trabalhadoresInformadosEm} className={`${campoClasse} mt-1`} />
                    </label>
                )}
                {!novo && (
                    <label className="flex items-start gap-2 text-xs text-fg-subtle md:col-span-4">
                        <input type="checkbox" name="ativo" defaultChecked={valores.ativo ?? true} className="mt-0.5" />
                        <span><span className="block font-semibold text-fg">Ativa</span>Desative em vez de apagar: o histórico de verificação continua inteiro.</span>
                    </label>
                )}
                <label className="text-xs text-fg-subtle md:col-span-4">Observações
                    <textarea name="observacoes" rows={2} defaultValue={valores.observacoes ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            <div className="flex items-center gap-3">
                <BotaoEnviar>{novo ? "Cadastrar EPC" : "Salvar"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
