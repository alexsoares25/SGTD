"use client";

import type { CategoriaEpiSst } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { salvarEpi } from "../acoes";
import { CATEGORIAS, ROTULO_CATEGORIA } from "../dominio";

export interface ValoresDoEpi {
    id?: string;
    empresaId?: string;
    descricao?: string;
    categoria?: CategoriaEpiSst;
    certificadoAprovacao?: string;
    caValidade?: string;
    fabricante?: string | null;
    modelo?: string | null;
    descartavel?: boolean;
    periodicidadeTrocaDias?: number | null;
    exigeTreinamento?: boolean;
    ativo?: boolean;
    observacoes?: string | null;
    /** quantos fornecimentos já existem: com algum, o cliente não muda */
    entregas?: number;
}

export function FormularioEpi({ valores = {}, empresas }: { valores?: ValoresDoEpi; empresas: { id: string; nome: string }[] }) {
    const novo = !valores.id;
    const travado = (valores.entregas ?? 0) > 0;
    return (
        <FormularioDeAcao acao={salvarEpi} className="space-y-6">
            {valores.id && <input type="hidden" name="id" value={valores.id} />}

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Equipamento</legend>
                <label className="text-xs text-fg-subtle md:col-span-2">Cliente *
                    {travado ? (
                        <>
                            <input type="hidden" name="empresaId" value={valores.empresaId} />
                            <select disabled value={valores.empresaId} className={`${campoClasse} mt-1`}>
                                {empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                            </select>
                            <span className="mt-1 block text-[11px] text-fg-faint">Já tem fornecimentos registrados: o cliente não muda.</span>
                        </>
                    ) : (
                        <select name="empresaId" required defaultValue={valores.empresaId ?? ""} className={`${campoClasse} mt-1`}>
                            <option value="">Selecione…</option>
                            {empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                        </select>
                    )}
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Categoria (Anexo I da NR-06) *
                    <select name="categoria" required defaultValue={valores.categoria ?? ""} className={`${campoClasse} mt-1`}>
                        <option value="">Selecione…</option>
                        {CATEGORIAS.map((c) => <option key={c} value={c}>{ROTULO_CATEGORIA[c]}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-2">Descrição *
                    <input name="descricao" required minLength={3} maxLength={200} defaultValue={valores.descricao} className={`${campoClasse} mt-1`} placeholder="Ex.: Protetor auricular de inserção, tipo plug" />
                </label>
                <label className="text-xs text-fg-subtle">Fabricante
                    <input name="fabricante" maxLength={120} defaultValue={valores.fabricante ?? ""} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Modelo
                    <input name="modelo" maxLength={120} defaultValue={valores.modelo ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Certificado de Aprovação</legend>
                <label className="text-xs text-fg-subtle">Nº do CA *
                    <input name="certificadoAprovacao" required inputMode="numeric" maxLength={12} defaultValue={valores.certificadoAprovacao} className={`${campoClasse} mt-1`} placeholder="Ex.: 12345" />
                    <span className="mt-1 block text-[11px] text-fg-faint">Sem CA o EPI não pode ser utilizado (item 6.4.1).</span>
                </label>
                <label className="text-xs text-fg-subtle">Validade do CA
                    <input type="date" name="caValidade" defaultValue={valores.caValidade} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">Consulte na base de CA do ministério. CA vencido não barra o fornecimento de lote comprado antes, mas o sistema avisa (6.9.2.1).</span>
                </label>
                <label className="text-xs text-fg-subtle">Troca a cada (dias)
                    <input type="number" name="periodicidadeTrocaDias" min={1} max={3650} step={1} defaultValue={valores.periodicidadeTrocaDias ?? ""} className={`${campoClasse} mt-1`} />
                    <span className="mt-1 block text-[11px] text-fg-faint">A NR-06 não fixa prazo: vem do manual do fabricante e da sua avaliação (6.5.1.3). Em branco = sem cobrança de troca.</span>
                </label>
            </fieldset>

            <fieldset className="grid gap-3">
                <legend className="mb-2 text-sm font-semibold text-fg">Regras de fornecimento</legend>
                <label className="flex items-start gap-2 text-xs text-fg-subtle">
                    <input type="checkbox" name="descartavel" defaultChecked={valores.descartavel} className="mt-0.5" />
                    <span><span className="block font-semibold text-fg">Descartável ou creme protetor</span>Se o registro de cada entrega for inviável, a organização garante a disponibilização no local (6.5.1.2); a ficha não cobra confirmação de recebimento.</span>
                </label>
                <label className="flex items-start gap-2 text-xs text-fg-subtle">
                    <input type="checkbox" name="exigeTreinamento" defaultChecked={valores.exigeTreinamento} className="mt-0.5" />
                    <span><span className="block font-semibold text-fg">Exige treinamento</span>Quando as características do EPI o requeiram (6.7.2.1) — respirador, cinto de segurança, protetor de uso técnico. O fornecimento sem treinamento registrado fica pendente na ficha.</span>
                </label>
                {!novo && (
                    <label className="flex items-start gap-2 text-xs text-fg-subtle">
                        <input type="checkbox" name="ativo" defaultChecked={valores.ativo ?? true} className="mt-0.5" />
                        <span><span className="block font-semibold text-fg">Ativo</span>Desative em vez de apagar: o EPI sai das listas e as fichas dos trabalhadores continuam inteiras.</span>
                    </label>
                )}
                <label className="text-xs text-fg-subtle">Observações
                    <textarea name="observacoes" rows={2} defaultValue={valores.observacoes ?? ""} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>

            <div className="flex items-center gap-3">
                <BotaoEnviar>{novo ? "Cadastrar EPI" : "Salvar"}</BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
