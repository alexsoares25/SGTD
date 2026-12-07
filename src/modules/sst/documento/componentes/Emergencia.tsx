"use client";

import { BotaoEnviar, FormularioDeAcao } from "@/modules/qualidade/componentes/FormularioDeAcao";
import { campoClasse } from "@/modules/qualidade/componentes/Selos";
import { salvarEmergencia } from "../acoes";

/**
 * Preparação para emergências (NR-01, item 1.5.6): os procedimentos de
 * resposta e os recursos de acionamento. Dois campos, porque é o que a
 * fiscalização procura separado — o que fazer e com que recursos.
 */
export function Emergencia({
    pgrId,
    planoEmergencia,
    recursosEmergencia,
}: {
    pgrId: string;
    planoEmergencia: string | null;
    recursosEmergencia: string | null;
}) {
    return (
        <FormularioDeAcao acao={salvarEmergencia} className="space-y-3">
            <input type="hidden" name="pgrId" value={pgrId} />
            <label className="block text-xs text-fg-subtle">
                Procedimentos de resposta aos cenários de emergência
                <textarea
                    name="planoEmergencia"
                    rows={5}
                    defaultValue={planoEmergencia ?? ""}
                    className={`${campoClasse} mt-1`}
                    placeholder={
                        "Cenário, quem aciona, o que faz cada um e por onde se abandona a área.\n" +
                        "Ex.: incêndio no almoxarifado — acionar o alarme, cortar a energia do painel 2, combater com extintor de CO2 somente se treinado, abandonar pela rota 1 até o ponto de encontro no estacionamento."
                    }
                />
            </label>
            <label className="block text-xs text-fg-subtle">
                Meios e recursos: primeiros socorros, encaminhamento de acidentados e abandono
                <textarea
                    name="recursosEmergencia"
                    rows={4}
                    defaultValue={recursosEmergencia ?? ""}
                    className={`${campoClasse} mt-1`}
                    placeholder={
                        "Brigada, socorristas, material de primeiros socorros, veículo, hospital de referência e telefones.\n" +
                        "Ex.: 4 brigadistas por turno, caixa de primeiros socorros na portaria, SAMU 192, Bombeiros 193, Hospital Municipal — (62) 0000-0000."
                    }
                />
            </label>
            <div className="flex justify-end">
                <BotaoEnviar size="sm" pendente="Salvando…">
                    Salvar preparação para emergências
                </BotaoEnviar>
            </div>
        </FormularioDeAcao>
    );
}
