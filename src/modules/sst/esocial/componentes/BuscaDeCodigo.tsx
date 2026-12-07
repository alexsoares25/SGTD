"use client";

import { useEffect, useRef, useState } from "react";

import { campoClasse } from "@/modules/qualidade/componentes/Selos";

import { procurarAgenteNocivo, procurarProcedimento } from "../acoes";

/**
 * Campo de código das tabelas oficiais do eSocial.
 *
 * A Tabela 27 tem 1.450 procedimentos e a 24, 92 agentes: ninguém decora, e
 * mandar as duas para o navegador só para preencher um campo seria peso
 * inútil em toda tela. Então quem busca é o servidor, e o que trafega são
 * as vinte linhas que casam com o que a pessoa digitou.
 */
export function BuscaDeCodigo({
    tabela,
    nome,
    valorInicial,
    rotuloInicial,
    obrigatorio = false,
    id,
    aoMudar,
}: {
    tabela: "procedimento" | "agente";
    /** nome do campo no formulário */
    nome: string;
    valorInicial?: string | null;
    /** descrição do código já gravado, para a pessoa ver o que está lá */
    rotuloInicial?: string | null;
    obrigatorio?: boolean;
    id?: string;
    /** avisa o formulário do código escolhido, para mostrar os campos que ele exige */
    aoMudar?: (codigo: string) => void;
}) {
    const [codigo, setCodigo] = useState(valorInicial ?? "");
    const [rotulo, setRotulo] = useState(rotuloInicial ?? "");
    const [termo, setTermo] = useState("");
    const [achados, setAchados] = useState<{ codigo: string; nome: string }[]>([]);
    const [buscando, setBuscando] = useState(false);
    const ultimaBusca = useRef(0);

    const alvo = termo.trim();
    const procurando = alvo.length >= 2;

    useEffect(() => {
        if (alvo.length < 2) return;
        const pedido = ++ultimaBusca.current;
        const t = setTimeout(async () => {
            setBuscando(true);
            try {
                const r =
                    tabela === "procedimento"
                        ? await procurarProcedimento(alvo)
                        : (await procurarAgenteNocivo(alvo)).map((a) => ({ codigo: a.codigo, nome: a.agente }));
                // resposta de busca antiga não sobrescreve a mais nova
                if (pedido === ultimaBusca.current) setAchados(r);
            } finally {
                if (pedido === ultimaBusca.current) setBuscando(false);
            }
        }, 250);
        return () => clearTimeout(t);
    }, [alvo, tabela]);

    // a lista some quando o campo de busca esvazia, sem guardar isso no estado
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
                        setCodigo(e.target.value);
                        setRotulo("");
                        aoMudar?.(e.target.value);
                    }}
                    required={obrigatorio}
                    className={`${campoClasse} w-28 font-mono`}
                    placeholder={tabela === "agente" ? "00.00.000" : "0000"}
                    aria-label="Código"
                />
                <input
                    value={termo}
                    onChange={(e) => setTermo(e.target.value)}
                    className={`${campoClasse} min-w-[12rem] flex-1`}
                    placeholder={tabela === "agente" ? "Procurar agente na Tabela 24" : "Procurar procedimento na Tabela 27"}
                    aria-label="Procurar na tabela oficial"
                />
            </div>
            {rotulo ? <p className="text-xs text-fg-subtle">{rotulo}</p> : null}
            {procurando && buscando && lista.length === 0 ? <p className="text-xs text-fg-faint">Procurando…</p> : null}
            {lista.length > 0 ? (
                <ul className="max-h-48 divide-y divide-divider overflow-auto rounded-lg border border-divider bg-surface-1">
                    {lista.map((a) => (
                        <li key={a.codigo}>
                            <button
                                type="button"
                                onClick={() => escolher(a)}
                                className="flex w-full gap-2 px-3 py-1.5 text-left text-xs hover:bg-surface-2"
                            >
                                <span className="font-mono text-fg-subtle">{a.codigo}</span>
                                <span className="text-fg">{a.nome}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            ) : null}
        </div>
    );
}
