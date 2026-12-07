"use client";

import { useState, type ReactNode } from "react";

import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";

import { salvarCat } from "../acoes";
import {
    CAT_INICIAL,
    CAT_OBITO,
    ROTULO_INICIATIVA,
    ROTULO_LATERALIDADE,
    ROTULO_ORGAO_EMITENTE,
    ROTULO_INSCRICAO_DO_LOCAL,
    ROTULO_TIPO_ACIDENTE,
    ROTULO_TIPO_CAT,
    ROTULO_TIPO_LOCAL,
    TIPO_ACIDENTE_DOENCA,
} from "../rotulos";
import { BuscaNaTabela } from "./BuscaNaTabela";

/** Valores como a tela os guarda: datas "AAAA-MM-DD" e sim/não como "1", "0" ou "". */
export interface ValoresDaCat {
    id?: string;
    tipoCat?: number;
    catOrigemId?: string | null;
    tipoAcidente?: number;
    dataAcidente?: string;
    horaAcidente?: string | null;
    horasTrabalhadasAntes?: string | null;
    obito?: boolean;
    dataObito?: string;
    comunicouPolicia?: boolean;
    situacaoGeradora?: string | null;
    iniciativa?: number;
    observacao?: string | null;
    ultimoDiaTrabalhado?: string;
    houveAfastamento?: string;
    tipoLocal?: number | null;
    descricaoLocal?: string | null;
    tipoLogradouro?: string | null;
    logradouro?: string | null;
    numeroLogradouro?: string | null;
    complementoLocal?: string | null;
    bairro?: string | null;
    cep?: string | null;
    codigoMunicipio?: string | null;
    uf?: string | null;
    pais?: string | null;
    codigoPostal?: string | null;
    localTipoInscricao?: number | null;
    localInscricao?: string | null;
    parteAtingida?: string | null;
    lateralidade?: number | null;
    agenteCausador?: string | null;
    dataAtendimento?: string;
    horaAtendimento?: string | null;
    internacao?: string;
    duracaoTratamento?: number | null;
    afastamento?: string;
    naturezaLesao?: string | null;
    complementoLesao?: string | null;
    diagnosticoProvavel?: string | null;
    cid?: string | null;
    observacaoMedica?: string | null;
    emitenteNome?: string | null;
    emitenteOrgao?: number | null;
    emitenteRegistro?: string | null;
    emitenteUf?: string | null;
}

/** Descrição dos códigos já gravados, para a pessoa ver o que está lá. */
export interface RotulosDaCat {
    situacaoGeradora?: string | null;
    parteAtingida?: string | null;
    agenteCausador?: string | null;
    naturezaLesao?: string | null;
    tipoLogradouro?: string | null;
}

export interface OpcaoDeOrigem {
    id: string;
    rotulo: string;
}

function Campo({ rotulo, children, ajuda, className }: { rotulo: string; children: ReactNode; ajuda?: string; className?: string }) {
    return (
        <label className={`text-xs text-fg-subtle ${className ?? ""}`}>
            {rotulo}
            <div className="mt-1">{children}</div>
            {ajuda ? <span className="mt-1 block text-[11px] text-fg-faint">{ajuda}</span> : null}
        </label>
    );
}

function Triestado({ nome, valor }: { nome: string; valor?: string }) {
    return (
        <select name={nome} defaultValue={valor ?? ""} className={campoClasse}>
            <option value="">Não informado</option>
            <option value="1">Sim</option>
            <option value="0">Não</option>
        </select>
    );
}

const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

function SelectDeUf({ nome, valor }: { nome: string; valor?: string | null }) {
    return (
        <select name={nome} defaultValue={valor ?? ""} className={campoClasse}>
            <option value="">—</option>
            {UFS.map((u) => (
                <option key={u} value={u}>
                    {u}
                </option>
            ))}
        </select>
    );
}

export function FormularioCat(props: {
    trabalhadorId: string;
    nomeDoTrabalhador: string;
    origens: OpcaoDeOrigem[];
    valores?: ValoresDaCat;
    rotulos?: RotulosDaCat;
}) {
    return (
        <Interno {...props} />
    );
}

function Interno({
    trabalhadorId,
    nomeDoTrabalhador,
    origens,
    valores = {},
    rotulos = {},
}: {
    trabalhadorId: string;
    nomeDoTrabalhador: string;
    origens: OpcaoDeOrigem[];
    valores?: ValoresDaCat;
    rotulos?: RotulosDaCat;
}) {
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const novo = !valores.id;
    const [tipoAcidente, setTipoAcidente] = useState<number>(valores.tipoAcidente ?? 1);
    const [tipoCat, setTipoCat] = useState<number>(valores.tipoCat ?? CAT_INICIAL);
    const [obito, setObito] = useState<boolean>(valores.obito ?? false);
    const [tipoLocal, setTipoLocal] = useState<number | "">(valores.tipoLocal ?? "");

    const doenca = tipoAcidente === TIPO_ACIDENTE_DOENCA;
    const comObito = obito || tipoCat === CAT_OBITO;
    const exterior = tipoLocal === 2;

    return (
        <FormularioDeAcao acao={salvarCat} className="space-y-6">
            <input type="hidden" name="trabalhadorId" value={trabalhadorId} />
            {valores.id && <input type="hidden" name="id" value={valores.id} />}

            <p className="text-sm text-fg-subtle">
                {novo ? "Nova CAT" : "Editando a CAT"} de <strong className="text-fg">{nomeDoTrabalhador}</strong>. Salve o que já se sabe:
                o que faltar aparece como pendência na hora de gerar o evento, e o atestado médico pode ser completado depois.
            </p>

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Acidente ou doença</legend>
                <Campo rotulo="Tipo de acidente *">
                    <select name="tipoAcidente" required value={tipoAcidente} onChange={(e) => setTipoAcidente(Number(e.target.value))} className={campoClasse}>
                        {Object.entries(ROTULO_TIPO_ACIDENTE).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>
                </Campo>
                <Campo
                    rotulo="Data do acidente *"
                    ajuda={doenca ? "Na doença: a do diagnóstico ou a do início da incapacidade, a que vier primeiro." : undefined}
                    className={doenca ? "md:col-span-2" : undefined}
                >
                    <input type="date" name="dataAcidente" required max={hoje} defaultValue={valores.dataAcidente ?? ""} className={campoClasse} />
                </Campo>
                {!doenca && (
                    <>
                        <Campo rotulo="Hora do acidente (HHMM)" ajuda="Obrigatória no acidente típico e no de trajeto.">
                            <input name="horaAcidente" inputMode="numeric" maxLength={4} pattern="\d{4}" defaultValue={valores.horaAcidente ?? ""} className={`${campoClasse} font-mono`} placeholder="1430" />
                        </Campo>
                        <Campo rotulo="Horas trabalhadas antes (HHMM)" ajuda="0000 se a jornada ainda não tinha começado.">
                            <input name="horasTrabalhadasAntes" inputMode="numeric" maxLength={4} pattern="\d{4}" defaultValue={valores.horasTrabalhadasAntes ?? ""} className={`${campoClasse} font-mono`} placeholder="0530" />
                        </Campo>
                    </>
                )}
                <Campo rotulo="Tipo de CAT *">
                    <select name="tipoCat" required value={tipoCat} onChange={(e) => setTipoCat(Number(e.target.value))} className={campoClasse}>
                        {Object.entries(ROTULO_TIPO_CAT).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>
                </Campo>
                {tipoCat !== CAT_INICIAL && (
                    <Campo rotulo="CAT de origem *" className="md:col-span-3" ajuda="A reabertura e o óbito citam o recibo da CAT anterior do mesmo acidente (MOS, itens 3 e 13).">
                        <select name="catOrigemId" required defaultValue={valores.catOrigemId ?? ""} className={campoClasse}>
                            <option value="">Selecione…</option>
                            {origens.map((o) => (
                                <option key={o.id} value={o.id}>
                                    {o.rotulo}
                                </option>
                            ))}
                        </select>
                        {origens.length === 0 && <span className="mt-1 block text-[11px] text-warning">Este trabalhador não tem outra CAT registrada. Registre a CAT inicial antes.</span>}
                    </Campo>
                )}
                <Campo rotulo="Houve óbito?">
                    <select
                        name="obito"
                        value={comObito ? "1" : "0"}
                        disabled={tipoCat === CAT_OBITO}
                        onChange={(e) => setObito(e.target.value === "1")}
                        className={campoClasse}
                    >
                        <option value="0">Não</option>
                        <option value="1">Sim</option>
                    </select>
                    {tipoCat === CAT_OBITO && <input type="hidden" name="obito" value="1" />}
                </Campo>
                {comObito && (
                    <Campo rotulo="Data do óbito *">
                        <input type="date" name="dataObito" required max={hoje} defaultValue={valores.dataObito ?? ""} className={campoClasse} />
                    </Campo>
                )}
                <Campo rotulo="Comunicou à polícia?">
                    <select name="comunicouPolicia" defaultValue={valores.comunicouPolicia ? "1" : "0"} className={campoClasse}>
                        <option value="0">Não</option>
                        <option value="1">Sim</option>
                    </select>
                </Campo>
                <Campo rotulo="Iniciativa da CAT *">
                    <select name="iniciativa" required defaultValue={valores.iniciativa ?? 1} className={campoClasse}>
                        {Object.entries(ROTULO_INICIATIVA).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>
                </Campo>
                <Campo rotulo="Último dia trabalhado" ajuda="Obrigatório para acidentes a partir de 16/01/2023.">
                    <input type="date" name="ultimoDiaTrabalhado" max={hoje} defaultValue={valores.ultimoDiaTrabalhado ?? ""} className={campoClasse} />
                </Campo>
                <Campo rotulo="Houve afastamento?" ajuda="Se sim, o S-2230 também é obrigatório (MOS 7.1).">
                    <Triestado nome="houveAfastamento" valor={valores.houveAfastamento} />
                </Campo>
                <div className="md:col-span-4">
                    <span className="text-xs text-fg-subtle">Situação geradora * (Tabela 15)</span>
                    <div className="mt-1">
                        <BuscaNaTabela tabela="situacao" nome="situacaoGeradora" valorInicial={valores.situacaoGeradora} rotuloInicial={rotulos.situacaoGeradora} />
                    </div>
                </div>
                <Campo
                    rotulo={tipoAcidente === 3 ? "Observação * (descreva o deslocamento)" : "Observação"}
                    className="md:col-span-4"
                    ajuda={tipoAcidente === 3 ? "Acidente de trajeto: descreva o deslocamento e diga se o percurso foi alterado ou interrompido por motivo alheio ao trabalho." : undefined}
                >
                    <textarea name="observacao" rows={3} maxLength={999} defaultValue={valores.observacao ?? ""} className={campoClasse} />
                </Campo>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Local do acidente</legend>
                <Campo rotulo="Tipo de local *" className="md:col-span-2">
                    <select name="tipoLocal" value={tipoLocal} onChange={(e) => setTipoLocal(e.target.value === "" ? "" : Number(e.target.value))} className={campoClasse}>
                        <option value="">Selecione…</option>
                        {Object.entries(ROTULO_TIPO_LOCAL).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>
                </Campo>
                <Campo rotulo="Especificação do local" className="md:col-span-2">
                    <input name="descricaoLocal" maxLength={255} defaultValue={valores.descricaoLocal ?? ""} className={campoClasse} placeholder="Ex.: pátio de carga, setor de prensas" />
                </Campo>
                <div className="md:col-span-2">
                    <span className="text-xs text-fg-subtle">Tipo de logradouro (Tabela 20)</span>
                    <div className="mt-1">
                        <BuscaNaTabela tabela="logradouro" nome="tipoLogradouro" valorInicial={valores.tipoLogradouro} rotuloInicial={rotulos.tipoLogradouro} />
                    </div>
                </div>
                <Campo rotulo="Logradouro *" className="md:col-span-2">
                    <input name="logradouro" maxLength={100} defaultValue={valores.logradouro ?? ""} className={campoClasse} />
                </Campo>
                <Campo rotulo="Número *" ajuda='"S/N" se não houver.'>
                    <input name="numeroLogradouro" maxLength={10} defaultValue={valores.numeroLogradouro ?? ""} className={campoClasse} />
                </Campo>
                <Campo rotulo="Complemento">
                    <input name="complementoLocal" maxLength={30} defaultValue={valores.complementoLocal ?? ""} className={campoClasse} />
                </Campo>
                <Campo rotulo="Bairro" className="md:col-span-2">
                    <input name="bairro" maxLength={90} defaultValue={valores.bairro ?? ""} className={campoClasse} />
                </Campo>
                {exterior ? (
                    <>
                        <Campo rotulo="País * (código, Tabela 06)">
                            <input name="pais" inputMode="numeric" maxLength={3} defaultValue={valores.pais ?? ""} className={`${campoClasse} font-mono`} />
                        </Campo>
                        <Campo rotulo="Código postal *">
                            <input name="codigoPostal" maxLength={12} defaultValue={valores.codigoPostal ?? ""} className={campoClasse} />
                        </Campo>
                    </>
                ) : (
                    <>
                        <Campo rotulo="CEP" ajuda="Obrigatório em estabelecimento e área rural.">
                            <input name="cep" inputMode="numeric" maxLength={9} defaultValue={valores.cep ?? ""} className={`${campoClasse} font-mono`} placeholder="00000000" />
                        </Campo>
                        <Campo rotulo="Município (código IBGE)" ajuda="7 dígitos.">
                            <input name="codigoMunicipio" inputMode="numeric" maxLength={7} defaultValue={valores.codigoMunicipio ?? ""} className={`${campoClasse} font-mono`} />
                        </Campo>
                        <Campo rotulo="UF">
                            <SelectDeUf nome="uf" valor={valores.uf} />
                        </Campo>
                    </>
                )}
                <Campo rotulo="Inscrição do local" ajuda="Local de terceiros: a do contratante. Em branco no estabelecimento do próprio cliente.">
                    <select name="localTipoInscricao" defaultValue={valores.localTipoInscricao ?? ""} className={campoClasse}>
                        <option value="">Sem inscrição</option>
                        {Object.entries(ROTULO_INSCRICAO_DO_LOCAL).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>
                </Campo>
                <Campo rotulo="Número da inscrição" className="md:col-span-2">
                    <input name="localInscricao" inputMode="numeric" maxLength={18} defaultValue={valores.localInscricao ?? ""} className={`${campoClasse} font-mono`} placeholder="CNPJ (14) ou CAEPF/CNO (12)" />
                </Campo>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Parte atingida e agente causador</legend>
                <div className="md:col-span-3">
                    <span className="text-xs text-fg-subtle">Parte do corpo atingida * (Tabela 13)</span>
                    <div className="mt-1">
                        <BuscaNaTabela tabela="parte" nome="parteAtingida" valorInicial={valores.parteAtingida} rotuloInicial={rotulos.parteAtingida} />
                    </div>
                    <span className="mt-1 block text-[11px] text-fg-faint">Um só código: há códigos próprios para mais de uma parte atingida (MOS 9.2).</span>
                </div>
                <Campo rotulo="Lateralidade *">
                    <select name="lateralidade" defaultValue={valores.lateralidade ?? ""} className={campoClasse}>
                        <option value="">Selecione…</option>
                        {Object.entries(ROTULO_LATERALIDADE).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>
                </Campo>
                <div className="md:col-span-4">
                    <span className="text-xs text-fg-subtle">Agente causador * (Tabela 14; a 15 só em doença ou acidente anterior a 22/01/2024)</span>
                    <div className="mt-1">
                        <BuscaNaTabela tabela="agente" nome="agenteCausador" valorInicial={valores.agenteCausador} rotuloInicial={rotulos.agenteCausador} />
                    </div>
                </div>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Atestado médico</legend>
                <Campo rotulo="Data do atendimento *">
                    <input type="date" name="dataAtendimento" max={hoje} defaultValue={valores.dataAtendimento ?? ""} className={campoClasse} />
                </Campo>
                <Campo rotulo="Hora do atendimento * (HHMM)">
                    <input name="horaAtendimento" inputMode="numeric" maxLength={4} pattern="\d{4}" defaultValue={valores.horaAtendimento ?? ""} className={`${campoClasse} font-mono`} />
                </Campo>
                <Campo rotulo="Houve internação? *">
                    <Triestado nome="internacao" valor={valores.internacao} />
                </Campo>
                <Campo rotulo="Duração do tratamento (dias) *" ajuda={comObito ? "Em caso de óbito: 0." : "Estimativa do médico."}>
                    <input type="number" name="duracaoTratamento" min={0} max={9999} step={1} defaultValue={valores.duracaoTratamento ?? ""} className={campoClasse} />
                </Campo>
                <Campo rotulo="Atestado indica afastamento? *" ajuda={comObito ? "Em caso de óbito: não." : undefined}>
                    <Triestado nome="afastamento" valor={valores.afastamento} />
                </Campo>
                <div className="md:col-span-3">
                    <span className="text-xs text-fg-subtle">Natureza da lesão * (Tabela 17)</span>
                    <div className="mt-1">
                        <BuscaNaTabela tabela="lesao" nome="naturezaLesao" valorInicial={valores.naturezaLesao} rotuloInicial={rotulos.naturezaLesao} />
                    </div>
                </div>
                <Campo rotulo="CID-10 *" ajuda="Obrigatória na CAT. Com ou sem ponto: S61.0 ou S610.">
                    <input name="cid" maxLength={5} defaultValue={valores.cid ?? ""} className={`${campoClasse} font-mono uppercase`} />
                </Campo>
                <Campo rotulo="Complemento da lesão" className="md:col-span-2">
                    <input name="complementoLesao" maxLength={200} defaultValue={valores.complementoLesao ?? ""} className={campoClasse} />
                </Campo>
                <Campo rotulo="Diagnóstico provável" className="md:col-span-2">
                    <input name="diagnosticoProvavel" maxLength={100} defaultValue={valores.diagnosticoProvavel ?? ""} className={campoClasse} />
                </Campo>
                <Campo rotulo="Observação do atestado" className="md:col-span-4">
                    <textarea name="observacaoMedica" rows={2} maxLength={255} defaultValue={valores.observacaoMedica ?? ""} className={campoClasse} />
                </Campo>
                <Campo rotulo="Médico ou dentista emitente *" className="md:col-span-2">
                    <input name="emitenteNome" maxLength={70} defaultValue={valores.emitenteNome ?? ""} className={campoClasse} />
                </Campo>
                <Campo rotulo="Órgão de classe *">
                    <select name="emitenteOrgao" defaultValue={valores.emitenteOrgao ?? ""} className={campoClasse}>
                        <option value="">Selecione…</option>
                        {Object.entries(ROTULO_ORGAO_EMITENTE).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>
                </Campo>
                <Campo rotulo="Número no órgão *">
                    <input name="emitenteRegistro" maxLength={14} defaultValue={valores.emitenteRegistro ?? ""} className={campoClasse} />
                </Campo>
                <Campo rotulo="UF do conselho" ajuda="Obrigatória para CRM e CRO.">
                    <SelectDeUf nome="emitenteUf" valor={valores.emitenteUf} />
                </Campo>
            </fieldset>

            <div className="flex gap-2">
                <BotaoEnviar pendente="Salvando…">{novo ? "Registrar CAT" : "Salvar alterações"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
