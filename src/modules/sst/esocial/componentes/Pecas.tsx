import type { StatusEventoEsocial, TipoEventoEsocial } from "@prisma/client";

import { Selo } from "@/modules/qualidade/componentes/Selos";

/** Peças de tela do eSocial. */

export const ROTULO_TIPO_EVENTO: Record<TipoEventoEsocial, string> = {
    S_2210: "S-2210 — Comunicação de Acidente de Trabalho",
    S_2220: "S-2220 — Monitoramento da Saúde",
    S_2240: "S-2240 — Agentes Nocivos",
};

export const SIGLA_EVENTO: Record<TipoEventoEsocial, string> = {
    S_2210: "S-2210",
    S_2220: "S-2220",
    S_2240: "S-2240",
};

export const ROTULO_STATUS_EVENTO: Record<StatusEventoEsocial, string> = {
    GERADO: "Gerado, a assinar",
    ENVIADO: "Transmitido",
    ACEITO: "Aceito pelo eSocial",
    REJEITADO: "Rejeitado",
};

const TOM_STATUS: Record<StatusEventoEsocial, "neutro" | "info" | "sucesso" | "perigo"> = {
    GERADO: "neutro",
    ENVIADO: "info",
    ACEITO: "sucesso",
    REJEITADO: "perigo",
};

export const SeloStatusEvento = ({ s }: { s: StatusEventoEsocial }) => <Selo tom={TOM_STATUS[s]}>{ROTULO_STATUS_EVENTO[s]}</Selo>;

/**
 * Prazo do evento. Só vale como alerta enquanto ele não foi transmitido: o
 * dia 15 é o limite para *registrar* a informação no eSocial.
 */
export function SeloPrazo({ prazo, pendente, agora }: { prazo: Date | null; pendente: boolean; agora: Date }) {
    if (!prazo) return <span className="text-fg-faint">—</span>;
    const dias = Math.ceil((prazo.getTime() - agora.getTime()) / 86_400_000);
    const texto = prazo.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    if (!pendente) return <span className="text-fg-subtle">{texto}</span>;
    if (dias < 0) return <Selo tom="perigo">{texto} — {Math.abs(dias)} d atrás</Selo>;
    if (dias <= 10) return <Selo tom="alerta">{texto} — em {dias} d</Selo>;
    return <span className="text-fg-subtle">{texto}</span>;
}

export const ROTULO_AMBIENTE_EVENTO: Record<number, string> = {
    1: "Produção",
    2: "Produção restrita",
};

/**
 * Aviso que acompanha todo XML gerado. Está em um só lugar porque é a
 * fronteira do que o sistema faz: ele monta e confere o evento, não assina
 * nem transmite.
 */
export function AvisoDeAssinatura() {
    return (
        <p className="rounded-lg border border-info/30 bg-info/10 p-3 text-xs text-fg-subtle">
            O arquivo sai <strong>sem assinatura</strong>. O esquema do eSocial exige a assinatura digital do empregador
            (certificado ICP-Brasil A1 ou A3) no elemento <code>ds:Signature</code>, e a transmissão é feita no webservice
            do eSocial ou no portal. Até lá, o evento fica aqui com o seu <code>Id</code>, o prazo e a situação.
        </p>
    );
}
