"use client";

import { useState } from "react";
import type { StatusPgr } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { ROTULO_STATUS_PGR, STATUS_PGR } from "../../dominio";
import { salvarPcmso } from "../acoes";

export interface ValoresDoPcmso {
    id?: string;
    empresaId?: string;
    pgrId?: string | null;
    estabelecimento?: string;
    numeroTrabalhadores?: number | null;
    medicoCoordenador?: string | null;
    crmCoordenador?: string | null;
    responsavelId?: string | null;
    status?: StatusPgr;
    dataElaboracao?: string;
    vigenciaAte?: string;
    diretrizes?: string | null;
    criteriosConduta?: string | null;
    atividadesCriticas?: string | null;
    observacoes?: string | null;
}

interface Opcoes {
    empresas: { id: string; nome: string }[];
    responsaveis: { id: string; nome: string }[];
    /** PGRs de todos os clientes, para a tela filtrar pelo cliente escolhido */
    pgrs: { id: string; empresaId: string; rotulo: string }[];
}

const DIRETRIZES_PADRAO =
    "O PCMSO parte da avaliação de riscos do PGR (NR-07, item 7.1.1) e tem caráter de prevenção, rastreamento e diagnóstico precoce dos agravos à saúde relacionados ao trabalho. Os exames e a periodicidade previstos são definidos pelo médico responsável pelo PCMSO conforme a NR-07 e seus anexos, podendo ter intervalos reduzidos a seu critério e exames ampliados em função da avaliação clínica individual, desde que relacionados aos riscos classificados no PGR e tecnicamente justificados (item 7.5.18). Para cada exame clínico ocupacional é emitido ASO, comprovadamente disponibilizado ao empregado (item 7.5.19).";

/** 7.5.4 "c": o documento tem de dizer o que fazer diante do achado. */
const CRITERIOS_PADRAO =
    "Exame alterado: o médico examinador compara o achado com os exames anteriores do prontuário, repete o exame quando a técnica o exigir e, confirmada a alteração, encaminha o trabalhador para avaliação complementar. Havendo nexo com o trabalho, o médico coordenador comunica a empresa para reavaliação do risco no PGR, afasta o trabalhador da exposição quando indicado, emite a CAT e notifica o agravo conforme a Portaria GM/MS 1.061/2020. Indicador biológico acima do IBMP ou do IBE: afastamento da exposição e investigação do controle coletivo, com retorno condicionado à normalização. O resultado é sempre informado ao trabalhador e registrado em prontuário médico individual (7.6.1), mantido por no mínimo 20 anos após o desligamento (7.6.1.1). Verificada a possibilidade de exposição excessiva a agente do Quadro 1 do Anexo I, o fato é informado aos responsáveis pelo PGR para reavaliação dos riscos e das medidas de prevenção (7.5.19.4).";

/** 7.5.3: avaliação específica para definir a aptidão em atividade crítica. */
const ATIVIDADES_CRITICAS_PADRAO =
    "Nas atividades críticas, o exame clínico ocupacional investiga especificamente as patologias que possam impedir o exercício da atividade com segurança, conforme o quadro deste programa, e a conclusão de aptidão é consignada no ASO com a indicação expressa da atividade avaliada. Constatada condição que comprometa a segurança, o trabalhador é considerado inapto para a atividade crítica — não necessariamente para a função —, a organização é comunicada para realocação ou adequação da tarefa, e a reavaliação é feita no prazo definido pelo médico examinador. A avaliação é refeita no retorno ao trabalho após afastamento por agravo que possa comprometer a aptidão, independentemente do prazo do exame periódico.";

export function FormularioPcmso({ valores = {}, opcoes }: { valores?: ValoresDoPcmso; opcoes: Opcoes }) {
    const novo = !valores.id;
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    // o PGR tem de ser do mesmo cliente: é dele que sai o inventário de riscos
    const [empresaId, setEmpresaId] = useState(valores.empresaId ?? "");
    const pgrs = opcoes.pgrs.filter((p) => p.empresaId === empresaId);

    return (
        <FormularioDeAcao acao={salvarPcmso} className="space-y-6">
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
                <label className="text-xs text-fg-subtle md:col-span-2">PGR de origem
                    <select name="pgrId" defaultValue={valores.pgrId ?? ""} className={`${campoClasse} mt-1`} disabled={!empresaId}>
                        <option value="">— nenhum —</option>
                        {pgrs.map((p) => <option key={p.id} value={p.id}>{p.rotulo}</option>)}
                    </select>
                    <span className="mt-1 block text-[11px] text-fg-faint">
                        {!empresaId
                            ? "Escolha o cliente para ver os PGRs."
                            : pgrs.length
                              ? "A NR-07 manda o PCMSO partir do inventário de riscos do PGR."
                              : "Este cliente não tem PGR ativo. Sem PGR, os exames têm de ser lançados à mão."}
                    </span>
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

            <fieldset className="grid gap-4 md:grid-cols-3">
                <legend className="mb-2 text-sm font-semibold text-fg">Médico coordenador</legend>
                <label className="text-xs text-fg-subtle md:col-span-2">Nome
                    <input name="medicoCoordenador" maxLength={200} defaultValue={valores.medicoCoordenador ?? ""} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">A NR-07 pede nome e CRM no documento. Quem define exame e periodicidade é ele.</span>
                </label>
                <label className="text-xs text-fg-subtle">CRM
                    <input name="crmCoordenador" maxLength={40} defaultValue={valores.crmCoordenador ?? ""} className={`${campoClasse} mt-1`} placeholder="CRM/MG 00000" />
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
                    <span className="mt-1 block text-[11px] text-fg-faint">Em branco: 1 ano da elaboração. A NR-07 não fixa validade para o PCMSO — é controle nosso; o que é anual é o relatório do item 7.6.2.</span>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-3">Diretrizes do programa
                    <textarea name="diretrizes" rows={4} defaultValue={valores.diretrizes ?? (novo ? DIRETRIZES_PADRAO : "")} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-3">Critérios de interpretação e de conduta diante dos achados *
                    <textarea name="criteriosConduta" rows={6} defaultValue={valores.criteriosConduta ?? (novo ? CRITERIOS_PADRAO : "")} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Conteúdo obrigatório do documento (NR-07, 7.5.4 &quot;c&quot;). Sem isto o PCMSO está incompleto.</span>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-3">Avaliação dos trabalhadores em atividades críticas
                    <textarea name="atividadesCriticas" rows={4} defaultValue={valores.atividadesCriticas ?? (novo ? ATIVIDADES_CRITICAS_PADRAO : "")} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">
                        NR-07, item 7.5.3. O documento já lista as atividades críticas que o inventário do PGR revela, com o que
                        investigar em cada uma; aqui entra o que é próprio deste estabelecimento.
                    </span>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-3">Observações
                    <textarea name="observacoes" rows={2} defaultValue={valores.observacoes ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            <div className="flex justify-end">
                <BotaoEnviar pendente="Salvando…">{novo ? "Criar PCMSO" : "Salvar alterações"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
