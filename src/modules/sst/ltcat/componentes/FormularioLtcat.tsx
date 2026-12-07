"use client";

import { useState } from "react";
import type { HabilitacaoLtcat, StatusPgr } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { ROTULO_STATUS_PGR, STATUS_PGR } from "../../dominio";
import { salvarLtcat } from "../acoes";
import { exigeArt, HABILITACOES, ROTULO_HABILITACAO } from "../dominio";

export interface ValoresDoLtcat {
    id?: string;
    empresaId?: string;
    pgrId?: string | null;
    estabelecimento?: string;
    responsavelId?: string | null;
    habilitacao?: HabilitacaoLtcat | null;
    registroConselho?: string | null;
    numeroArt?: string | null;
    status?: StatusPgr;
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
    /** PGRs de todos os clientes, para a tela filtrar pelo cliente escolhido */
    pgrs: { id: string; empresaId: string; rotulo: string }[];
}

const OBJETIVO_PADRAO =
    "Caracterizar as condições ambientais de trabalho do estabelecimento, por função, para fins de comprovação da exposição a agentes nocivos relacionados no Anexo IV do Decreto 3.048/1999, nos termos do art. 58, § 1º, do mesmo decreto, subsidiando a emissão do Perfil Profissiográfico Previdenciário (PPP) e o preenchimento do evento S-2240 do eSocial.";

const METODOLOGIA_PADRAO =
    "O levantamento compreendeu visita técnica ao estabelecimento, entrevista com trabalhadores e com a supervisão, observação direta das tarefas de cada grupo homogêneo de exposição e análise da documentação de segurança existente. Os agentes físicos e químicos de avaliação quantitativa foram medidos conforme as Normas de Higiene Ocupacional da Fundacentro e os anexos da NR-15, com os resultados comparados aos limites de tolerância aplicáveis. Os agentes de avaliação qualitativa foram caracterizados pela presença no ambiente e pela forma de contato com o trabalhador. A eficácia do EPC e do EPI foi apreciada segundo os requisitos da NR-06 e da NR-09.";

export function FormularioLtcat({ valores = {}, opcoes }: { valores?: ValoresDoLtcat; opcoes: Opcoes }) {
    const novo = !valores.id;
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    // o PGR tem de ser do mesmo cliente: é dele que sai o inventário de riscos
    const [empresaId, setEmpresaId] = useState(valores.empresaId ?? "");
    const [habilitacao, setHabilitacao] = useState<string>(valores.habilitacao ?? "");
    const pgrs = opcoes.pgrs.filter((p) => p.empresaId === empresaId);

    return (
        <FormularioDeAcao acao={salvarLtcat} className="space-y-6">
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
                <label className="text-xs text-fg-subtle md:col-span-2">PGR avaliado
                    <select name="pgrId" defaultValue={valores.pgrId ?? ""} className={`${campoClasse} mt-1`} disabled={!empresaId}>
                        <option value="">— nenhum —</option>
                        {pgrs.map((p) => <option key={p.id} value={p.id}>{p.rotulo}</option>)}
                    </select>
                    <span className="mt-1 block text-[11px] text-fg-faint">
                        {!empresaId
                            ? "Escolha o cliente para ver os PGRs."
                            : pgrs.length
                              ? "O laudo avalia o inventário deste PGR: funções, agentes, medições e proteção saem de lá."
                              : "Este cliente não tem PGR ativo. Sem inventário, o laudo teria de ser digitado por inteiro."}
                    </span>
                </label>
                <label className="text-xs text-fg-subtle">Situação
                    <select name="status" defaultValue={valores.status ?? "RASCUNHO"} className={`${campoClasse} mt-1`}>
                        {STATUS_PGR.map((s) => <option key={s} value={s}>{ROTULO_STATUS_PGR[s]}</option>)}
                    </select>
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
                    <span className="mt-1 block text-[11px] text-fg-faint">
                        O art. 58, § 1º, do Decreto 3.048/1999 só admite estas duas.
                    </span>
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
                    <span className="mt-1 block text-[11px] text-fg-faint">É o período que o INSS confere contra o tempo trabalhado.</span>
                </label>
                <label className="text-xs text-fg-subtle">Emissão
                    <input type="date" name="dataEmissao" defaultValue={valores.dataEmissao ?? (novo ? hoje : "")} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Reavaliar até
                    <input type="date" name="reavaliarAte" defaultValue={valores.reavaliarAte} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Lembrete nosso. O decreto não fixa validade: o laudo vale enquanto o ambiente não mudar.</span>
                </label>
            </fieldset>

            <fieldset className="grid gap-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Conteúdo</legend>
                <label className="text-xs text-fg-subtle">Objetivo
                    <textarea name="objetivo" rows={3} defaultValue={valores.objetivo ?? (novo ? OBJETIVO_PADRAO : "")} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Metodologia
                    <textarea name="metodologia" rows={5} defaultValue={valores.metodologia ?? (novo ? METODOLOGIA_PADRAO : "")} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Aparelhagem utilizada
                    <textarea name="equipamentos" rows={3} defaultValue={valores.equipamentos ?? ""} className={`${campoClasse} mt-1`} placeholder="Ex.: dosímetro de ruído marca X, modelo Y, série 0000, calibrado em 10/01/2026 pelo laboratório Z (certificado 1234/2026)." />
                    <span className="mt-1 block text-[11px] text-fg-faint">Obrigatória quando há avaliação quantitativa: série e calibração são o que sustenta a medição.</span>
                </label>
                <label className="text-xs text-fg-subtle">Conclusão
                    <textarea name="conclusao" rows={5} defaultValue={valores.conclusao ?? ""} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">
                        Na tela do laudo há um botão que traz a conclusão proposta a partir do inventário, para você revisar e assinar.
                    </span>
                </label>
                <label className="text-xs text-fg-subtle">Observações
                    <textarea name="observacoes" rows={2} defaultValue={valores.observacoes ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            <div className="flex justify-end">
                <BotaoEnviar pendente="Salvando…">{novo ? "Criar LTCAT" : "Salvar alterações"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
