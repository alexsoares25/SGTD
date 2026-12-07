"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ResultadoInspecaoSst } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { ROTULO_RESULTADO } from "@/modules/sst/epc/dominio";
import { adicionarItem } from "../acoes";
import { RESULTADOS_INSPECAO_VALIDOS } from "../constantes";

export function FormularioItem({ inspecaoId }: { inspecaoId: string }) {
    const router = useRouter();
    const [chave, setChave] = useState(0);
    return <Interno key={chave} inspecaoId={inspecaoId} aoConcluir={() => { setChave((c) => c + 1); router.refresh(); }} />;
}

function Interno({ inspecaoId, aoConcluir }: { inspecaoId: string; aoConcluir: () => void }) {
    const [resultado, setResultado] = useState<ResultadoInspecaoSst>("CONFORME");
    return (
        <FormularioDeAcao acao={adicionarItem} className="space-y-4" aoConcluir={aoConcluir}>
            <input type="hidden" name="inspecaoId" value={inspecaoId} />
            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Adicionar item inspecionado</legend>
                <label className="text-xs text-fg-subtle md:col-span-3">Item *
                    <input name="descricao" required minLength={3} maxLength={300} className={`${campoClasse} mt-1`} placeholder="Ex.: Proteção fixa da correia de transmissão" />
                </label>
                <label className="text-xs text-fg-subtle">Resultado *
                    <select name="resultado" required value={resultado} onChange={(e) => setResultado(e.target.value as ResultadoInspecaoSst)} className={`${campoClasse} mt-1`}>
                        {RESULTADOS_INSPECAO_VALIDOS.map((r) => <option key={r} value={r}>{ROTULO_RESULTADO[r]}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle md:col-span-4">{resultado === "NAO_CONFORME" ? "Não conformidade encontrada *" : "Observação"}
                    <textarea name="observacao" rows={2} required={resultado === "NAO_CONFORME"} className={`${campoClasse} mt-1`} />
                </label>
            </fieldset>
            <BotaoEnviar>Adicionar item</BotaoEnviar>
        </FormularioDeAcao>
    );
}
