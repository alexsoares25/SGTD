"use client";

import { useState } from "react";
import type { HabilitacaoLtcat, StatusPgr } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { ROTULO_STATUS_PGR, STATUS_PGR } from "../../dominio";
import { salvarLip } from "../acoes";
import { exigeArt, HABILITACOES, ROTULO_HABILITACAO } from "../dominio";

export interface ValoresDoLip {
    id?: string;
    empresaId?: string;
    pgrId?: string | null;
    estabelecimento?: string;
    responsavelId?: string | null;
    habilitacao?: HabilitacaoLtcat | null;
    registroConselho?: string | null;
    numeroArt?: string | null;
    status?: StatusPgr;
    apuraInsalubridade?: boolean;
    apuraPericulosidade?: boolean;
    levantamentoInicio?: string;
    levantamentoFim?: string;
    dataEmissao?: string;
    reavaliarAte?: string;
    objetivo?: string | null;
    metodologia?: string | null;
    equipamentos?: string | null;
    conclusao?: string | null;
    observacoes?: string | null;
}

interface Opcoes {
    empresas: { id: string; nome: string }[];
    responsaveis: { id: string; nome: string }[];
    pgrs: { id: string; empresaId: string; rotulo: string }[];
}

const OBJETIVO_PADRAO =
    "Verificar, por função, se as atividades desenvolvidas no estabelecimento são insalubres nos termos da NR-15 ou perigosas nos termos da NR-16, caracterizando ou descaracterizando o direito aos adicionais previstos nos arts. 189 a 193 da CLT, por laudo técnico elaborado na forma do art. 195 da CLT.";

const METODOLOGIA_PADRAO =
    "O levantamento compreendeu visita técnica ao estabelecimento, entrevista com trabalhadores e com a supervisão, observação direta das tarefas de cada grupo homogêneo de exposição e análise da documentação de segurança existente. Os agentes de avaliação quantitativa foram medidos conforme as Normas de Higiene Ocupacional da Fundacentro e os anexos da NR-15, com os resultados comparados aos limites de tolerância do anexo aplicável. Os agentes de avaliação qualitativa foram caracterizados pela atividade descrita nos Anexos 13 e 14 da NR-15. A eliminação ou neutralização da exposição foi apreciada segundo o item 15.4.1 da NR-15 e os requisitos da NR-06.";

export function FormularioLip({ valores = {}, opcoes }: { valores?: ValoresDoLip; opcoes: Opcoes }) {
    const novo = !valores.id;
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const [empresaId, setEmpresaId] = useState(valores.empresaId ?? "");
    const [habilitacao, setHabilitacao] = useState<string>(valores.habilitacao ?? "");
    const pgrs = opcoes.pgrs.filter((p) => p.empresaId === empresaId);

    return (
        <FormularioDeAcao acao={salvarLip} className="space-y-6">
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
                <label className="text-xs text-fg-subtle md:col-span-2">PGR periciado
                    <select name="pgrId" defaultValue={valores.pgrId ?? ""} className={`${campoClasse} mt-1`} disabled={!empresaId}>
                        <option value="">— nenhum —</option>
                        {pgrs.map((p) => <option key={p.id} value={p.id}>{p.rotulo}</option>)}
                    </select>
                    <span className="mt-1 block text-[11px] text-fg-faint">
                        {!empresaId
                            ? "Escolha o cliente para ver os PGRs."
                            : pgrs.length
                              ? "A perícia parte do inventário deste PGR: funções, agentes, medições e proteção saem de lá."
                              : "Este cliente não tem PGR ativo. Sem inventário, não há o que periciar."}
                    </span>
                </label>
                <label className="text-xs text-fg-subtle">Situação
                    <select name="status" defaultValue={valores.status ?? "RASCUNHO"} className={`${campoClasse} mt-1`}>
                        {STATUS_PGR.map((s) => <option key={s} value={s}>{ROTULO_STATUS_PGR[s]}</option>)}
                    </select>
                </label>
            </fieldset>

            <fieldset className="grid gap-3 md:grid-cols-2">
                <legend className="mb-2 text-sm font-semibold text-fg">O que este laudo apura</legend>
                <label className="flex items-start gap-2 rounded-lg border border-divider-soft p-3 text-xs text-fg-subtle">
                    <input type="checkbox" name="apuraInsalubridade" defaultChecked={valores.apuraInsalubridade ?? true} className="mt-0.5" />
                    <span>
                        <span className="block font-semibold text-fg">Insalubridade — NR-15</span>
                        Adicional de 40%, 20% ou 10% sobre o salário mínimo, conforme o grau. Vale o grau mais elevado, sem cumulação (item 15.3).
                    </span>
                </label>
                <label className="flex items-start gap-2 rounded-lg border border-divider-soft p-3 text-xs text-fg-subtle">
                    <input type="checkbox" name="apuraPericulosidade" defaultChecked={valores.apuraPericulosidade ?? true} className="mt-0.5" />
                    <span>
                        <span className="block font-semibold text-fg">Periculosidade — NR-16</span>
                        Adicional de 30% sobre o salário, sem gratificações, prêmios ou PLR. Havendo os dois, o empregado opta por um (item 16.2.1).
                    </span>
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Responsável pelo laudo</legend>
                <label className="text-xs text-fg-subtle md:col-span-2">Quem assina
                    <select name="responsavelId" defaultValue={valores.responsavelId ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">—</option>
                        {opcoes.responsaveis.map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle">Habilitação
                    <select name="habilitacao" value={habilitacao} onChange={(e) => setHabilitacao(e.target.value)} className={`${campoClasse} mt-1`}>
                        <option value="">—</option>
                        {HABILITACOES.map((h) => <option key={h} value={h}>{ROTULO_HABILITACAO[h]}</option>)}
                    </select>
                    <span className="mt-1 block text-[11px] text-fg-faint">O art. 195 da CLT só admite estas duas.</span>
                </label>
                <label className="text-xs text-fg-subtle">Registro no conselho
                    <input name="registroConselho" maxLength={60} defaultValue={valores.registroConselho ?? ""} className={`${campoClasse} mt-1`} placeholder="CREA-MG 182340" />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">
                    ART do laudo{exigeArt(habilitacao as HabilitacaoLtcat) ? " *" : ""}
                    <input name="numeroArt" maxLength={60} defaultValue={valores.numeroArt ?? ""} className={`${campoClasse} mt-1`} placeholder="Número da anotação de responsabilidade técnica" />
                    <span className="mt-1 block text-[11px] text-fg-faint">
                        {exigeArt(habilitacao as HabilitacaoLtcat)
                            ? "Laudo de engenheiro: o CREA exige ART."
                            : "Só o engenheiro recolhe ART; o médico do trabalho não tem documento equivalente."}
                    </span>
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Datas</legend>
                <label className="text-xs text-fg-subtle">Levantamento — início
                    <input type="date" name="levantamentoInicio" defaultValue={valores.levantamentoInicio} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Levantamento — fim
                    <input type="date" name="levantamentoFim" defaultValue={valores.levantamentoFim} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Emissão
                    <input type="date" name="dataEmissao" defaultValue={valores.dataEmissao ?? (novo ? hoje : "")} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Reavaliar até
                    <input type="date" name="reavaliarAte" defaultValue={valores.reavaliarAte} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Lembrete nosso. A NR-15 não fixa validade: o laudo vale enquanto a condição não mudar.</span>
                </label>
            </fieldset>

            <fieldset className="grid gap-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Conteúdo</legend>
                <label className="text-xs text-fg-subtle">Objetivo
                    <textarea name="objetivo" rows={3} defaultValue={valores.objetivo ?? (novo ? OBJETIVO_PADRAO : "")} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Técnica utilizada
                    <textarea name="metodologia" rows={5} defaultValue={valores.metodologia ?? (novo ? METODOLOGIA_PADRAO : "")} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">NR-15, item 15.6: o perito descreve no laudo a técnica e a aparelhagem utilizadas.</span>
                </label>
                <label className="text-xs text-fg-subtle">Aparelhagem utilizada
                    <textarea name="equipamentos" rows={3} defaultValue={valores.equipamentos ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: dosímetro de ruído marca X, modelo Y, série 0000, calibrado em 10/01/2026 pelo laboratório Z (certificado 1234/2026)." />
                </label>
                <label className="text-xs text-fg-subtle">Conclusão
                    <textarea name="conclusao" rows={5} defaultValue={valores.conclusao ?? ""} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">
                        Na tela do laudo há um botão que traz a conclusão proposta a partir dos agentes periciados, para você revisar e assinar.
                    </span>
                </label>
                <label className="text-xs text-fg-subtle">Observações
                    <textarea name="observacoes" rows={2} defaultValue={valores.observacoes ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            <div className="flex justify-end">
                <BotaoEnviar pendente="Salvando…">{novo ? "Criar LIP" : "Salvar alterações"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
