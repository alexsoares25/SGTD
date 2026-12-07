"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ResultadoInspecaoSst } from "@prisma/client";
import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { registrarVerificacao } from "../acoes";
import { RESULTADOS_VERIFICACAO, ROTULO_RESULTADO, ROTULO_TIPO_VERIFICACAO, TIPOS_VERIFICACAO } from "../dominio";

export function FormularioVerificacao({ epcId }: { epcId: string }) {
    const router = useRouter();
    const [chave, setChave] = useState(0);
    return <Interno key={chave} epcId={epcId} aoConcluir={() => { setChave((c) => c + 1); router.refresh(); }} />;
}

function Interno({ epcId, aoConcluir }: { epcId: string; aoConcluir: () => void }) {
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const [resultado, setResultado] = useState<ResultadoInspecaoSst>("CONFORME");
    return (
        <FormularioDeAcao acao={registrarVerificacao} className="space-y-4" aoConcluir={aoConcluir}>
            <input type="hidden" name="epcId" value={epcId} />
            <fieldset className="grid gap-4 md:grid-cols-4">
                <legend className="mb-2 text-sm font-semibold text-fg">Registrar verificação</legend>
                <label className="text-xs text-fg-subtle">Data *
                    <input type="date" name="data" required max={hoje} defaultValue={hoje} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle">Tipo *
                    <select name="tipo" required defaultValue="INSPECAO" className={`${campoClasse} mt-1`}>
                        {TIPOS_VERIFICACAO.map((t) => <option key={t} value={t}>{ROTULO_TIPO_VERIFICACAO[t]}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle">Resultado *
                    <select name="resultado" required value={resultado} onChange={(e) => setResultado(e.target.value as ResultadoInspecaoSst)} className={`${campoClasse} mt-1`}>
                        {RESULTADOS_VERIFICACAO.map((r) => <option key={r} value={r}>{ROTULO_RESULTADO[r]}</option>)}
                    </select>
                </label>
                <label className="text-xs text-fg-subtle">Responsável
                    <input name="responsavel" maxLength={120} className={`${campoClasse} mt-1`} />
                </label>
                <label className="text-xs text-fg-subtle md:col-span-4">{resultado === "NAO_CONFORME" ? "Não conformidade encontrada *" : "Descrição"}
                    <textarea name="descricao" rows={2} required={resultado === "NAO_CONFORME"} className={`${campoClasse} mt-1`} placeholder={resultado === "NAO_CONFORME" ? "O que está fora do esperado" : "O que foi verificado ou feito"} />
                </label>
            </fieldset>
            <BotaoEnviar>Registrar verificação</BotaoEnviar>
        </FormularioDeAcao>
    );
}
