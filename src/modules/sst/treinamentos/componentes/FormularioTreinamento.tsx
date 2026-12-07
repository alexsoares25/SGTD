"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ModalidadeTreinamentoSst, MotivoEventualSst, TipoTreinamentoSst } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { salvarTreinamento } from "../acoes";
import { MODALIDADES, MOTIVOS_EVENTUAL, ROTULO_MODALIDADE, ROTULO_MOTIVO_EVENTUAL, ROTULO_TIPO, TIPOS, validarTreinamento } from "../dominio";

export interface ItemDoPrograma {
    id: string;
    titulo: string;
    norma: string | null;
    cargaHoraria: number | null;
    reciclagemMeses: number | null;
}

export interface ValoresDoTreinamento {
    id?: string;
    treinamentoId?: string | null;
    titulo?: string;
    norma?: string | null;
    tipo?: TipoTreinamentoSst;
    motivoEventual?: MotivoEventualSst | null;
    modalidade?: ModalidadeTreinamentoSst | null;
    dataRealizacao?: string;
    cargaHoraria?: number | null;
    local?: string | null;
    periodicidadeMeses?: number | null;
    conteudoProgramatico?: string | null;
    instrutorNome?: string | null;
    instrutorQualificacao?: string | null;
    responsavelTecnicoNome?: string | null;
    aproveitamentoConteudo?: string | null;
    aproveitamentoData?: string;
    assinadoPeloTrabalhador?: boolean;
    assinadoPeloResponsavel?: boolean;
    entregueAoTrabalhador?: boolean;
    copiaArquivada?: boolean;
    observacoes?: string | null;
}

const paraData = (s: string | null | undefined) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T12:00:00-03:00`) : null);
const numero = (s: string) => (s.trim() === "" ? null : Number(s));

export function FormularioTreinamento(props: { trabalhadorId: string; programa: ItemDoPrograma[]; dataAdmissao: string | null; valores?: ValoresDoTreinamento }) {
    const router = useRouter();
    const [chave, setChave] = useState(0);
    const editando = !!props.valores?.id;
    return (
        <Interno
            key={chave}
            {...props}
            aoConcluir={() => {
                if (editando) router.push(`/admin/sst/treinamentos/trabalhador/${props.trabalhadorId}`);
                else {
                    setChave((c) => c + 1);
                    router.refresh();
                }
            }}
        />
    );
}

function Interno({ trabalhadorId, programa, dataAdmissao, valores = {}, aoConcluir }: { trabalhadorId: string; programa: ItemDoPrograma[]; dataAdmissao: string | null; valores?: ValoresDoTreinamento; aoConcluir: () => void }) {
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const novo = !valores.id;
    const [treinamentoId, setTreinamentoId] = useState(valores.treinamentoId ?? "");
    const [titulo, setTitulo] = useState(valores.titulo ?? "");
    const [norma, setNorma] = useState(valores.norma ?? "");
    const [tipo, setTipo] = useState<TipoTreinamentoSst>(valores.tipo ?? "INICIAL");
    const [modalidade, setModalidade] = useState<string>(valores.modalidade ?? "");
    const [dataRealizacao, setDataRealizacao] = useState(valores.dataRealizacao ?? hoje);
    const [carga, setCarga] = useState(valores.cargaHoraria ? String(valores.cargaHoraria) : "");
    const [periodicidade, setPeriodicidade] = useState(valores.periodicidadeMeses ? String(valores.periodicidadeMeses) : "");
    const [aprovConteudo, setAprovConteudo] = useState(valores.aproveitamentoConteudo ?? "");
    const [aprovData, setAprovData] = useState(valores.aproveitamentoData ?? "");
    const [motivo, setMotivo] = useState<string>(valores.motivoEventual ?? "");

    function escolherItem(id: string) {
        setTreinamentoId(id);
        const item = programa.find((p) => p.id === id);
        // o programa sugere; quem registra confere e pode mudar
        if (item && novo) {
            setTitulo(item.titulo);
            setNorma(item.norma ?? "");
            setCarga(item.cargaHoraria ? String(item.cargaHoraria) : "");
            setPeriodicidade(item.reciclagemMeses ? String(item.reciclagemMeses) : "");
        }
    }

    const leitura = useMemo(() => {
        const d = paraData(dataRealizacao);
        if (!d) return null;
        return validarTreinamento(
            {
                titulo,
                tipo,
                motivoEventual: (motivo || null) as MotivoEventualSst | null,
                modalidade: (modalidade || null) as ModalidadeTreinamentoSst | null,
                dataRealizacao: d,
                cargaHoraria: numero(carga),
                periodicidadeMeses: numero(periodicidade),
                aproveitamentoConteudo: aprovConteudo || null,
                aproveitamentoData: paraData(aprovData),
                dataAdmissao: paraData(dataAdmissao),
            },
            new Date(),
        );
    }, [titulo, tipo, motivo, modalidade, dataRealizacao, carga, periodicidade, aprovConteudo, aprovData, dataAdmissao]);

    return (
        <FormularioDeAcao acao={salvarTreinamento} className="space-y-5" aoConcluir={aoConcluir}>
            <input type="hidden" name="trabalhadorId" value={trabalhadorId} />
            {valores.id && <input type="hidden" name="id" value={valores.id} />}

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">{novo ? "Registrar treinamento" : "Editar treinamento"}</legend>
                {programa.length > 0 && (
                    <label className="text-xs text-fg-subtle md:col-span-4">Item do programa de treinamento do PGR
                        <select name="treinamentoId" value={treinamentoId} onChange={(e) => escolherItem(e.target.value)} className={`${campoClasse} mt-1`}>
                            <option value="">Treinamento avulso (fora do programa)</option>
                            {programa.map((p) => <option key={p.id} value={p.id}>{p.titulo}{p.norma ? ` — ${p.norma}` : ""}</option>)}
                        </select>
                        <span className="mt-1 block text-[11px] text-fg-faint">Ao escolher o item, título, norma, carga e periodicidade vêm do programa; confira e ajuste. Só o treinamento ligado ao item conta na conformidade.</span>
                    </label>
                )}
                {programa.length === 0 && <input type="hidden" name="treinamentoId" value="" />}
                <label className="text-xs text-fg-subtle md:col-span-3">Título *
                    <input name="titulo" required minLength={3} maxLength={200} value={titulo} onChange={(e) => setTitulo(e.target.value)} className={`${campoClasse} mt-1`} placeholder="Ex.: NR-35 — Trabalho em altura" />
                </label>
                <label className="text-xs text-fg-subtle">Norma
                    <input name="norma" maxLength={40} value={norma} onChange={(e) => setNorma(e.target.value)} className={`${campoClasse} mt-1`} placeholder="NR-35" />
                </label>
                <label className="text-xs text-fg-subtle">Tipo *
                    <select name="tipo" required value={tipo} onChange={(e) => setTipo(e.target.value as TipoTreinamentoSst)} className={`${campoClasse} mt-1`}>
                        {TIPOS.map((t) => <option key={t} value={t}>{ROTULO_TIPO[t]}</option>)}
                    </select>
                </label>
                {tipo === "EVENTUAL" && (
                    <label className="text-xs text-fg-subtle md:col-span-3">Motivo do treinamento eventual * (1.7.1.2.3)
                        <select name="motivoEventual" required value={motivo} onChange={(e) => setMotivo(e.target.value)} className={`${campoClasse} mt-1`}>
                            <option value="">Selecione…</option>
                            {MOTIVOS_EVENTUAL.map((m) => <option key={m} value={m}>{ROTULO_MOTIVO_EVENTUAL[m]}</option>)}
                        </select>
                    </label>
                )}
                <label className="text-xs text-fg-subtle">Data de realização *
                    <input type="date" name="dataRealizacao" required max={hoje} value={dataRealizacao} onChange={(e) => setDataRealizacao(e.target.value)} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Carga horária (h)
                    <input type="number" name="cargaHoraria" min={1} max={1000} step={1} value={carga} onChange={(e) => setCarga(e.target.value)} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Reciclagem a cada (meses)
                    <input type="number" name="periodicidadeMeses" min={1} max={120} step={1} value={periodicidade} onChange={(e) => setPeriodicidade(e.target.value)} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Da norma, ou do empregador quando a norma não fixa (1.7.1.2.2). Em branco = sem reciclagem.</span>
                </label>
                <label className="text-xs text-fg-subtle">Modalidade
                    <select name="modalidade" value={modalidade} onChange={(e) => setModalidade(e.target.value)} className={`${campoClasse} mt-1`}>
                        <option value="">—</option>
                        {MODALIDADES.map((m) => <option key={m} value={m}>{ROTULO_MODALIDADE[m]}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-4">Local de realização
                    <input name="local" maxLength={200} defaultValue={valores.local ?? ""} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-4">Conteúdo programático
                    <textarea name="conteudoProgramatico" rows={3} defaultValue={valores.conteudoProgramatico ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-3">
                <legend className="mb-2 text-sm font-semibold text-fg">Instrutor e responsável técnico (1.7.1.1)</legend>
                <label className="text-xs text-fg-subtle">Instrutor
                    <input name="instrutorNome" maxLength={120} defaultValue={valores.instrutorNome ?? ""} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Qualificação do instrutor
                    <input name="instrutorQualificacao" maxLength={200} defaultValue={valores.instrutorQualificacao ?? ""} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Responsável técnico do treinamento
                    <input name="responsavelTecnicoNome" maxLength={120} defaultValue={valores.responsavelTecnicoNome ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Aproveitamento de conteúdo (1.7.6 e 1.7.7)</legend>
                <label className="text-xs text-fg-subtle md:col-span-3">Conteúdo aproveitado ou convalidado
                    <input name="aproveitamentoConteudo" maxLength={300} value={aprovConteudo} onChange={(e) => setAprovConteudo(e.target.value)} className={`${campoClasse} mt-1`} placeholder="Ex.: NR-35 básico, 8 h, na organização anterior" />
                </label>
                <label className="text-xs text-fg-subtle">Data do treinamento aproveitado
                    <input type="date" name="aproveitamentoData" max={hoje} value={aprovData} onChange={(e) => setAprovData(e.target.value)} className={`${campoClasse} mt-1`} />
                </label>
                <p className="text-[11px] text-fg-faint md:col-span-4">O aproveitamento é do responsável técnico decidir: o conteúdo e a carga do anterior precisam cobrir o novo. A validade passa a contar da data mais antiga (1.7.6.1.1 e 1.7.8.1).</p>
            </fieldset>

            <fieldset className="grid gap-3 md:grid-cols-2">
                <legend className="mb-2 text-sm font-semibold text-fg">Certificado (1.7.1.1 e 1.7.3)</legend>
                {([
                    ["assinadoPeloTrabalhador", "Assinado pelo trabalhador", valores.assinadoPeloTrabalhador],
                    ["assinadoPeloResponsavel", "Assinado pelo responsável técnico", valores.assinadoPeloResponsavel],
                    ["entregueAoTrabalhador", "Disponibilizado ao trabalhador", valores.entregueAoTrabalhador],
                    ["copiaArquivada", "Cópia arquivada na organização", valores.copiaArquivada],
                ] as const).map(([nome, rotulo, v]) => (
                    <label key={nome} className="flex items-center gap-2 text-xs text-fg-subtle">
                        <input type="checkbox" name={nome} defaultChecked={v} /> {rotulo}
                    </label>
                ))}
                <label className="text-xs text-fg-subtle md:col-span-2">Observações
                    <textarea name="observacoes" rows={2} defaultValue={valores.observacoes ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            {leitura && (leitura.erros.length > 0 || leitura.avisos.length > 0) && (
                <div aria-live="polite" className="space-y-1 rounded-lg border border-divider bg-surface-1 p-3 text-xs">
                    {leitura.erros.map((e) => <p key={e} className="text-danger">• {e}</p>)}
                    {leitura.avisos.map((a) => <p key={a} className="text-warning">• {a}</p>)}
                </div>
            )}

            <div className="flex items-center gap-3">
                <BotaoEnviar disabled={!!leitura?.erros.length}>{novo ? "Registrar treinamento" : "Salvar"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
