"use client";

import { useState } from "react";
import type { SstRiscoEpi, TipoAvaliacaoAgenteSst, TipoRiscoSst, UsoProtecaoSst } from "@prisma/client";

import { Button } from "@/components/ui/Button";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse, Selo } from "@/modules/qualidade/componentes/Selos";

import { adicionarEpiDoRisco, removerEpiDoRisco, salvarCodificacaoDoRisco } from "../acoes";
import { ROTULO_USO_EPC, ROTULO_USO_EPI, UNIDADES_DE_MEDIDA } from "../dominio";
import { AUSENCIA_DE_AGENTE, EXIGEM_DESCRICAO, EXIGEM_LIMITE_TOLERANCIA, EXIGE_PROCESSO_JUDICIAL, agenteNocivo } from "../tabela24";
import { BuscaDeCodigo } from "./BuscaDeCodigo";

/**
 * Codificação de um risco do inventário para o S-2240.
 *
 * O formulário mostra só os campos que o código escolhido exige: o leiaute
 * não é um conjunto de campos opcionais, é um conjunto de regras ("limTol
 * só para sílica e calor", "tecMedicao só na avaliação quantitativa"), e
 * campo exibido fora da sua regra convida ao preenchimento que o eSocial
 * rejeita. A conferência de verdade está na server action; aqui é a tela
 * ajudando a acertar de primeira.
 */

type RiscoCodificavel = {
    id: string;
    tipo: TipoRiscoSst;
    perigo: string;
    avaliacaoQuantitativa: string | null;
    codigoAgenteNocivo: string | null;
    descricaoAgenteNocivo: string | null;
    tipoAvaliacaoAgente: TipoAvaliacaoAgenteSst | null;
    foraDoAnexoIv: boolean;
    intensidade: number | null;
    limiteTolerancia: number | null;
    unidadeMedida: number | null;
    tecnicaMedicao: string | null;
    processoJudicial: string | null;
    usoEpc: UsoProtecaoSst | null;
    epcEficaz: boolean | null;
    usoEpi: UsoProtecaoSst | null;
    epiEficaz: boolean | null;
    epiMedidaProtecao: boolean | null;
    epiCondicoesFuncionamento: boolean | null;
    epiUsoIninterrupto: boolean | null;
    epiPrazoValidade: boolean | null;
    epiPeriodicidadeTroca: boolean | null;
    epiHigienizacao: boolean | null;
    epis: Pick<SstRiscoEpi, "id" | "certificadoAprovacao" | "descricao">[];
};

const texto = (v: string | number | null | undefined) => (v === null || v === undefined ? "" : String(v));
const triestado = (v: boolean | null) => (v === null ? "" : v ? "1" : "0");

const REQUISITOS_EPI = [
    {
        campo: "epiMedidaProtecao",
        texto: "Tentou-se proteção coletiva antes, e o EPI veio por inviabilidade técnica, insuficiência, interinidade ou em caráter complementar?",
    },
    {
        campo: "epiCondicoesFuncionamento",
        texto: "As condições de funcionamento do EPI são observadas ao longo do tempo?",
    },
    {
        campo: "epiUsoIninterrupto",
        texto: "O uso ininterrupto do EPI é observado ao longo do tempo?",
    },
    {
        campo: "epiPrazoValidade",
        texto: "O prazo de validade do CA foi observado na compra?",
    },
    {
        campo: "epiPeriodicidadeTroca",
        texto: "A periodicidade de troca é observada, com recibo assinado pelo usuário?",
    },
    {
        campo: "epiHigienizacao",
        texto: "A higienização segue a orientação do fabricante ou importador?",
    },
] as const;

function SimNao({ nome, valor, rotulo }: { nome: string; valor: boolean | null; rotulo: string }) {
    return (
        <label className="block text-xs text-fg-subtle">
            {rotulo}
            <select name={nome} defaultValue={triestado(valor)} className={`${campoClasse} mt-1`}>
                <option value="">Não respondido</option>
                <option value="1">Sim</option>
                <option value="0">Não</option>
            </select>
        </label>
    );
}

export function CodificacaoDoRisco({ risco }: { risco: RiscoCodificavel }) {
    const [codigo, setCodigo] = useState(risco.codigoAgenteNocivo ?? "");
    const [avaliacao, setAvaliacao] = useState<string>(risco.tipoAvaliacaoAgente ?? "");
    const [usoEpi, setUsoEpi] = useState<string>(risco.usoEpi ?? "");
    const [usoEpc, setUsoEpc] = useState<string>(risco.usoEpc ?? "");
    const [novoEpi, setNovoEpi] = useState(false);
    const [fora, setFora] = useState(risco.foraDoAnexoIv);

    const ausencia = codigo === AUSENCIA_DE_AGENTE;
    const quantitativo = avaliacao === "QUANTITATIVO" && !ausencia;
    const agente = agenteNocivo(codigo);

    return (
        <div className="space-y-3 rounded-xl border border-divider bg-surface-1 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                    <p className="font-medium text-fg">{risco.perigo}</p>
                    <p className="text-xs text-fg-faint">
                        {risco.tipo}
                        {risco.avaliacaoQuantitativa ? ` · medição no inventário: ${risco.avaliacaoQuantitativa}` : ""}
                    </p>
                </div>
                {risco.foraDoAnexoIv ? (
                    <Selo tom="neutro">Fora do Anexo IV</Selo>
                ) : risco.codigoAgenteNocivo ? (
                    <Selo tom="sucesso">{risco.codigoAgenteNocivo}</Selo>
                ) : (
                    <Selo tom="alerta">Sem código da Tabela 24</Selo>
                )}
            </div>

            <FormularioDeAcao acao={salvarCodificacaoDoRisco}>
                <input type="hidden" name="riscoId" value={risco.id} />

                {/*
                 * Nem todo risco do PGR é agente nocivo do Anexo IV do Decreto
                 * 3.048/1999: ergonômicos, de acidente e psicossociais, em
                 * regra, não são. Eles continuam no inventário e no plano de
                 * ação; o que esta marca diz é que não existe código da Tabela
                 * 24 para eles, e que por isso não travam o S-2240.
                 */}
                <label className="flex items-start gap-2 rounded-lg border border-divider-soft bg-surface-2 p-3 text-xs text-fg-subtle">
                    <input
                        type="checkbox"
                        name="foraDoAnexoIv"
                        value="1"
                        checked={fora}
                        onChange={(e) => setFora(e.target.checked)}
                        className="mt-0.5"
                    />
                    <span>
                        <strong className="text-fg">Não é agente nocivo do Anexo IV</strong> — risco gerenciado no PGR que o S-2240 não
                        informa (ergonômico, de acidente, psicossocial). Marcado, o risco sai do evento e a codificação guardada é apagada.
                    </span>
                </label>

                {!fora ? (
                    <>
                        <div className="space-y-1">
                            <span className="text-xs text-fg-subtle">Agente nocivo (Tabela 24 do eSocial)</span>
                            <BuscaDeCodigo
                                tabela="agente"
                                nome="codigoAgenteNocivo"
                                valorInicial={risco.codigoAgenteNocivo}
                                rotuloInicial={agente?.agente ?? null}
                                aoMudar={setCodigo}
                            />
                            {ausencia ? (
                                <p className="text-xs text-fg-faint">
                                    Ausência de agente nocivo: o evento não leva tipo de avaliação nem EPC/EPI, e nenhum outro agente pode
                                    vir no mesmo evento.
                                </p>
                            ) : null}
                        </div>

                        {EXIGEM_DESCRICAO.includes(codigo) ? (
                            <label className="block text-xs text-fg-subtle">
                                Descrição do agente <span className="text-danger">obrigatória neste código</span>
                                <input
                                    name="descricaoAgenteNocivo"
                                    defaultValue={risco.descricaoAgenteNocivo ?? ""}
                                    maxLength={100}
                                    className={`${campoClasse} mt-1`}
                                    placeholder="Ex.: óxido de chumbo II"
                                />
                            </label>
                        ) : (
                            <input type="hidden" name="descricaoAgenteNocivo" value={risco.descricaoAgenteNocivo ?? ""} />
                        )}

                        {!ausencia ? (
                            <div className="grid gap-3 sm:grid-cols-2">
                                <label className="block text-xs text-fg-subtle">
                                    Tipo de avaliação
                                    <select
                                        name="tipoAvaliacaoAgente"
                                        value={avaliacao}
                                        onChange={(e) => setAvaliacao(e.target.value)}
                                        className={`${campoClasse} mt-1`}
                                    >
                                        <option value="">Escolha</option>
                                        <option value="QUANTITATIVO">Critério quantitativo</option>
                                        <option value="QUALITATIVO">Critério qualitativo</option>
                                    </select>
                                </label>
                                {codigo === EXIGE_PROCESSO_JUDICIAL ? (
                                    <label className="block text-xs text-fg-subtle">
                                        Processo administrativo ou judicial
                                        <input
                                            name="processoJudicial"
                                            defaultValue={risco.processoJudicial ?? ""}
                                            className={`${campoClasse} mt-1`}
                                            placeholder="0001234-56.2024.5.03.0001"
                                        />
                                    </label>
                                ) : null}
                            </div>
                        ) : null}

                        {quantitativo ? (
                            <div className="grid gap-3 sm:grid-cols-2">
                                <label className="block text-xs text-fg-subtle">
                                    Intensidade medida
                                    <input
                                        name="intensidade"
                                        defaultValue={texto(risco.intensidade)}
                                        inputMode="decimal"
                                        className={`${campoClasse} mt-1`}
                                        placeholder="88,5"
                                    />
                                </label>
                                <label className="block text-xs text-fg-subtle">
                                    Unidade de medida
                                    <select name="unidadeMedida" defaultValue={risco.unidadeMedida ?? ""} className={`${campoClasse} mt-1`}>
                                        <option value="">Escolha</option>
                                        {Object.entries(UNIDADES_DE_MEDIDA).map(([c, u]) => (
                                            <option key={c} value={c}>
                                                {c} — {u}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="block text-xs text-fg-subtle sm:col-span-2">
                                    Técnica de medição
                                    <input
                                        name="tecnicaMedicao"
                                        defaultValue={risco.tecnicaMedicao ?? ""}
                                        maxLength={40}
                                        className={`${campoClasse} mt-1`}
                                        placeholder="NHO-01 da Fundacentro"
                                    />
                                    <span className="mt-1 block text-fg-faint">
                                        A norma cuja metodologia foi usada, não o nome do aparelho (MOS, item 3.3 do S-2240).
                                    </span>
                                </label>
                                {EXIGEM_LIMITE_TOLERANCIA.includes(codigo) ? (
                                    <label className="block text-xs text-fg-subtle sm:col-span-2">
                                        Limite de tolerância calculado <span className="text-danger">obrigatório neste código</span>
                                        <input
                                            name="limiteTolerancia"
                                            defaultValue={texto(risco.limiteTolerancia)}
                                            inputMode="decimal"
                                            className={`${campoClasse} mt-1`}
                                        />
                                        <span className="mt-1 block text-fg-faint">
                                            Só sílica livre (01.18.001) e calor (02.01.014) têm limite variável, e o INSS precisa do limite
                                            aplicado ao segurado (MOS, item 7.1).
                                        </span>
                                    </label>
                                ) : null}
                            </div>
                        ) : null}

                        {!ausencia ? (
                            <fieldset className="space-y-3 rounded-lg border border-divider p-3">
                                <legend className="px-1 text-xs font-semibold text-fg-subtle">Proteção coletiva e individual</legend>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <label className="block text-xs text-fg-subtle">
                                        EPC
                                        <select
                                            name="usoEpc"
                                            value={usoEpc}
                                            onChange={(e) => setUsoEpc(e.target.value)}
                                            className={`${campoClasse} mt-1`}
                                        >
                                            <option value="">Escolha</option>
                                            {Object.entries(ROTULO_USO_EPC).map(([v, r]) => (
                                                <option key={v} value={v}>
                                                    {r}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    {usoEpc === "IMPLEMENTA" ? (
                                        <SimNao nome="epcEficaz" valor={risco.epcEficaz} rotulo="O EPC neutraliza o risco?" />
                                    ) : null}
                                    <label className="block text-xs text-fg-subtle">
                                        EPI
                                        <select
                                            name="usoEpi"
                                            value={usoEpi}
                                            onChange={(e) => setUsoEpi(e.target.value)}
                                            className={`${campoClasse} mt-1`}
                                        >
                                            <option value="">Escolha</option>
                                            {Object.entries(ROTULO_USO_EPI).map(([v, r]) => (
                                                <option key={v} value={v}>
                                                    {r}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    {usoEpi === "IMPLEMENTA" ? (
                                        <SimNao nome="epiEficaz" valor={risco.epiEficaz} rotulo="O EPI neutraliza o risco?" />
                                    ) : null}
                                </div>
                                {usoEpi === "IMPLEMENTA" ? (
                                    <div className="space-y-2">
                                        <p className="text-xs text-fg-faint">
                                            Requisitos da NR-06 e da NR-09 (grupo [epiCompl] do S-2240):
                                        </p>
                                        {REQUISITOS_EPI.map((r) => (
                                            <SimNao key={r.campo} nome={r.campo} valor={risco[r.campo]} rotulo={r.texto} />
                                        ))}
                                    </div>
                                ) : null}
                            </fieldset>
                        ) : null}
                    </>
                ) : null}

                <BotaoEnviar size="sm" pendente="Salvando…">
                    {fora ? "Salvar: fora do S-2240" : "Salvar codificação"}
                </BotaoEnviar>
            </FormularioDeAcao>

            {usoEpi === "IMPLEMENTA" ? (
                <div className="space-y-2 rounded-lg border border-divider p-3">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-fg-subtle">CA dos EPIs ({risco.epis.length}/50)</p>
                        <Button type="button" variant="outline" size="sm" onClick={() => setNovoEpi((v) => !v)}>
                            {novoEpi ? "Fechar" : "Acrescentar EPI"}
                        </Button>
                    </div>
                    {risco.epis.length === 0 ? (
                        <p className="text-xs text-fg-faint">Nenhum CA cadastrado. Com EPI utilizado, o eSocial exige pelo menos um.</p>
                    ) : (
                        <ul className="divide-y divide-divider text-xs">
                            {risco.epis.map((e) => (
                                <li key={e.id} className="flex items-center justify-between gap-2 py-1.5">
                                    <span>
                                        <span className="font-mono">{e.certificadoAprovacao}</span>
                                        {e.descricao ? <span className="text-fg-subtle"> — {e.descricao}</span> : null}
                                    </span>
                                    <BotaoRemoverEpi id={e.id} ca={e.certificadoAprovacao} />
                                </li>
                            ))}
                        </ul>
                    )}
                    {novoEpi ? (
                        <FormularioDeAcao acao={adicionarEpiDoRisco} aoConcluir={() => setNovoEpi(false)}>
                            <input type="hidden" name="riscoId" value={risco.id} />
                            <div className="grid gap-2 sm:grid-cols-2">
                                <label className="block text-xs text-fg-subtle">
                                    CA ou documento de avaliação
                                    <input
                                        name="certificadoAprovacao"
                                        required
                                        maxLength={255}
                                        className={`${campoClasse} mt-1`}
                                        placeholder="CA 12345"
                                    />
                                </label>
                                <label className="block text-xs text-fg-subtle">
                                    Descrição (uso interno)
                                    <input name="descricao" className={`${campoClasse} mt-1`} placeholder="Protetor auricular tipo plug" />
                                </label>
                            </div>
                            <BotaoEnviar size="sm" pendente="Salvando…">
                                Salvar EPI
                            </BotaoEnviar>
                        </FormularioDeAcao>
                    ) : null}
                </div>
            ) : null}
        </div>
    );
}

function BotaoRemoverEpi({ id, ca }: { id: string; ca: string }) {
    const [pendente, setPendente] = useState(false);
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pendente}
            onClick={async () => {
                if (!window.confirm(`Remover o ${ca} deste risco?`)) return;
                setPendente(true);
                const r = await removerEpiDoRisco(id);
                setPendente(false);
                if (!r.ok) alert(r.erros?.join("\n"));
            }}
        >
            {pendente ? "Removendo…" : "Remover"}
        </Button>
    );
}
