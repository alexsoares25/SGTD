"use client";

import { useEffect, useRef, useState } from "react";

import { campoClasse } from "@/modules/qualidade/componentes/Selos";

import { procurarNaTabelaCat } from "../acoes";

export type TabelaDaCat = "parte" | "agente" | "situacao" | "lesao" | "logradouro";

const PLACEHOLDER: Record<TabelaDaCat, string> = {
    parte: "Procurar na Tabela 13 (parte do corpo)",
    agente: "Procurar na Tabela 14 (agente causador)",
    situacao: "Procurar na Tabela 15 (situação geradora)",
    lesao: "Procurar na Tabela 17 (natureza da lesão)",
    logradouro: "Procurar na Tabela 20 (tipo de logradouro)",
};

/**
 * Campo de código das tabelas do S-2210. As tabelas ficam no servidor (a 14
 * tem 248 linhas e a 15, textos longos): o navegador recebe só as linhas
 * que casam com o que foi digitado.
 */
export function BuscaNaTabela({
    tabela,
    nome,
    valorInicial,
    rotuloInicial,
    obrigatorio = false,
    id,
    aoMudar,
}: {
    tabela: TabelaDaCat;
    nome: string;
    valorInicial?: string | null;
    rotuloInicial?: string | null;
    obrigatorio?: boolean;
    id?: string;
    aoMudar?: (codigo: string) => void;
}) {
    const [codigo, setCodigo] = useState(valorInicial ?? "");
    const [rotulo, setRotulo] = useState(rotuloInicial ?? "");
    const [termo, setTermo] = useState("");
    const [achados, setAchados] = useState<{ codigo: string; nome: string }[]>([]);
    const [buscando, setBuscando] = useState(false);
    const ultima = useRef(0);

    const alvo = termo.trim();
    const procurando = alvo.length >= 2;

    useEffect(() => {
        if (alvo.length < 2) return;
        const pedido = ++ultima.current;
        const t = setTimeout(async () => {
            setBuscando(true);
            try {
                const r = await procurarNaTabelaCat(tabela, alvo);
                if (pedido === ultima.current) setAchados(r);
            } finally {
                if (pedido === ultima.current) setBuscando(false);
            }
        }, 250);
        return () => clearTimeout(t);
    }, [alvo, tabela]);

    const lista = procurando ? achados : [];
    const escolher = (c: { codigo: string; nome: string }) => {
        setCodigo(c.codigo);
        setRotulo(c.nome);
        setTermo("");
        setAchados([]);
        aoMudar?.(c.codigo);
    };

    return (
        <div className="space-y-1">
            <input type="hidden" name={nome} value={codigo} />
            <div className="flex flex-wrap items-center gap-2">
                <input
                    id={id}
                    value={codigo}
                    onChange={(e) => {
                        setCodigo(e.target.value.trim());
                        setRotulo("");
                        aoMudar?.(e.target.value.trim());
                    }}
                    required={obrigatorio}
                    className={`${campoClasse} w-32 font-mono`}
                    placeholder={tabela === "logradouro" ? "RUA" : "000000000"}
                    aria-label="Código"
                />
                <input
                    value={termo}
                    onChange={(e) => setTermo(e.target.value)}
                    className={`${campoClasse} min-w-[12rem] flex-1`}
                    placeholder={PLACEHOLDER[tabela]}
                    aria-label="Procurar na tabela oficial"
                />
            </div>
            {rotulo ? <p className="text-xs text-fg-subtle">{rotulo}</p> : null}
            {procurando && buscando && lista.length === 0 ? <p className="text-xs text-fg-faint">Procurando…</p> : null}
            {lista.length > 0 ? (
                <ul className="max-h-48 divide-y divide-divider overflow-auto rounded-lg border border-divider bg-surface-1">
                    {lista.map((a) => (
                        <li key={a.codigo}>
                            <button type="button" onClick={() => escolher(a)} className="flex w-full gap-2 px-3 py-1.5 text-left text-xs hover:bg-surface-2">
                                <span className="shrink-0 font-mono text-fg-subtle">{a.codigo}</span>
                                <span className="text-fg">{a.nome}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            ) : null}
        </div>
    );
}
