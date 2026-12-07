"use client";

import { useState } from "react";
import type { SituacaoTrabalhadorSst } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { salvarTrabalhador } from "../acoes";
import { formatarCpf, ROTULO_SITUACAO, SITUACOES } from "../dominio";

export interface ValoresDoTrabalhador {
    id?: string;
    empresaId?: string;
    nome?: string;
    cpf?: string;
    matricula?: string | null;
    cargo?: string;
    setor?: string | null;
    gheId?: string | null;
    dataNascimento?: string;
    dataAdmissao?: string;
    dataDemissao?: string;
    situacao?: SituacaoTrabalhadorSst;
    observacoes?: string | null;
}

interface Opcoes {
    empresas: { id: string; nome: string }[];
    ghes: { id: string; empresaId: string; rotulo: string }[];
}

export function FormularioTrabalhador({ valores = {}, opcoes }: { valores?: ValoresDoTrabalhador; opcoes: Opcoes }) {
    const novo = !valores.id;
    // o grupo homogêneo só pode ser de um PGR do cliente escolhido, então a
    // lista de grupos acompanha o campo do cliente
    const [empresaId, setEmpresaId] = useState(valores.empresaId ?? "");
    const ghes = opcoes.ghes.filter((g) => g.empresaId === empresaId);

    return (
        <FormularioDeAcao acao={salvarTrabalhador} className="space-y-6">
            {valores.id && <input type="hidden" name="id" value={valores.id} />}

            <fieldset className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Identificação</legend>
                <label className="text-xs text-fg-subtle md:col-span-2">Cliente *
                    <select
                        name="empresaId"
                        required
                        value={empresaId}
                        onChange={(ev) => setEmpresaId(ev.target.value)}
                        className={`${campoClasse} mt-1`}
                    >
                        <option value="">Selecione…</option>
                        {opcoes.empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Nome completo *
                    <input name="nome" required minLength={3} maxLength={200} defaultValue={valores.nome} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">CPF *
                    <input
                        name="cpf"
                        required
                        inputMode="numeric"
                        defaultValue={valores.cpf ? formatarCpf(valores.cpf) : ""}
                        className={`${campoClasse} mt-1`}
                        placeholder="000.000.000-00"
                    />
                    <span className="mt-1 block text-[11px] text-fg-faint">O eSocial identifica o trabalhador por ele.</span>
                </label>
                <label className="text-xs text-fg-subtle">Matrícula
                    <input name="matricula" maxLength={60} defaultValue={valores.matricula ?? ""} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Data de nascimento
                    <input type="date" name="dataNascimento" defaultValue={valores.dataNascimento} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Situação
                    <select name="situacao" defaultValue={valores.situacao ?? "ATIVO"} className={`${campoClasse} mt-1`}>
                        {SITUACOES.map((s) => <option key={s} value={s}>{ROTULO_SITUACAO[s]}</option>)}
                    </select>
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Função e exposição</legend>
                <label className="text-xs text-fg-subtle">Cargo / função *
                    <input name="cargo" required minLength={2} maxLength={150} defaultValue={valores.cargo} className={`${campoClasse} mt-1`} placeholder="Ex.: Mecânico de manutenção" />
                </label>
                <label className="text-xs text-fg-subtle">Setor
                    <input name="setor" maxLength={150} defaultValue={valores.setor ?? ""} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Grupo homogêneo de exposição (GHE)
                    <select name="gheId" defaultValue={valores.gheId ?? ""} className={`${campoClasse} mt-1`} disabled={!empresaId}>
                        <option value="">— sem grupo —</option>
                        {ghes.map((g) => <option key={g.id} value={g.id}>{g.rotulo}</option>)}
                    </select>
                    <span className="mt-1 block text-[11px] text-fg-faint">
                        {!empresaId
                            ? "Escolha o cliente para ver os grupos."
                            : ghes.length
                              ? "É daqui que saem os exames do PCMSO."
                              : "Este cliente ainda não tem grupo cadastrado em nenhum PGR."}
                    </span>
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-3">
                <legend className="mb-2 text-sm font-semibold text-fg">Vínculo</legend>
                <label className="text-xs text-fg-subtle">Admissão
                    <input type="date" name="dataAdmissao" defaultValue={valores.dataAdmissao} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Demissão
                    <input type="date" name="dataDemissao" defaultValue={valores.dataDemissao} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Preenchida, a situação passa a demitido.</span>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-3">Observações
                    <textarea name="observacoes" rows={2} defaultValue={valores.observacoes ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            <div className="flex justify-end">
                <BotaoEnviar pendente="Salvando…">{novo ? "Cadastrar trabalhador" : "Salvar alterações"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
