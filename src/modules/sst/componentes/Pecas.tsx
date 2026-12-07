import Link from "next/link";
import type { ReactNode } from "react";
import type { StatusAcaoSst, StatusPgr } from "@prisma/client";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import { semTabelas } from "@/modules/qualidade/componentes/FalhaDeCarga";
import { Selo } from "@/modules/qualidade/componentes/Selos";
import { classeDaCelula, ROTULO_CLASSE, ROTULO_STATUS_ACAO, ROTULO_STATUS_PGR } from "../dominio";
import { COR_CLASSE } from "./cores";

export { COR_CLASSE };

/** Peças de tela do SST; as genéricas vêm das da qualidade. */
export { Cartao, Indicador, Selo, campoClasse, data } from "@/modules/qualidade/componentes/Selos";

type Tom = "perigo" | "alerta" | "sucesso" | "info" | "neutro";

const TOM_PGR: Record<StatusPgr, Tom> = { RASCUNHO: "neutro", VIGENTE: "sucesso", EM_REVISAO: "alerta", ARQUIVADO: "neutro" };
export const SeloStatusPgr = ({ s }: { s: StatusPgr }) => <Selo tom={TOM_PGR[s]}>{ROTULO_STATUS_PGR[s]}</Selo>;

const TOM_ACAO: Record<StatusAcaoSst, Tom> = { PENDENTE: "alerta", EM_ANDAMENTO: "info", CONCLUIDA: "sucesso", CANCELADA: "neutro" };
export const SeloStatusAcao = ({ s }: { s: StatusAcaoSst }) => <Selo tom={TOM_ACAO[s]}>{ROTULO_STATUS_ACAO[s]}</Selo>;


export function SeloClasse({ p, s, className }: { p: number; s: number; className?: string }) {
    const nivel = p * s;
    const classe = classeDaCelula(p, s);
    const cor = COR_CLASSE[classe];
    return (
        <span
            className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold", className)}
            style={{ backgroundColor: cor.fundo, color: cor.texto }}
            title={`Nível ${nivel} (probabilidade × severidade)`}
        >
            {ROTULO_CLASSE[classe]} · {nivel}
        </span>
    );
}

/**
 * Matriz 5×5 com quantos riscos caem em cada célula. Linhas: probabilidade
 * (5 em cima); colunas: severidade.
 */
export function MatrizDeRisco({ celulas, impressao = false }: { celulas: Map<string, number>; impressao?: boolean }) {
    const linhas = [5, 4, 3, 2, 1];
    const colunas = [1, 2, 3, 4, 5];
    return (
        <div className="overflow-x-auto">
            <table className={cn("border-separate border-spacing-1 text-center text-xs", impressao && "text-[10px]")}>
                <tbody>
                    {linhas.map((p) => (
                        <tr key={p}>
                            {p === 5 && (
                                <th rowSpan={5} className={cn("w-6 align-middle font-semibold", impressao ? "text-black" : "text-fg-subtle")}>
                                    <span className="inline-block -rotate-90 whitespace-nowrap">Probabilidade</span>
                                </th>
                            )}
                            <th className={cn("w-6 font-semibold", impressao ? "text-black" : "text-fg-subtle")}>{p}</th>
                            {colunas.map((s) => {
                                const n = celulas.get(`${p}-${s}`) ?? 0;
                                const cor = COR_CLASSE[classeDaCelula(p, s)];
                                return (
                                    <td
                                        key={s}
                                        className="h-9 w-12 rounded font-bold tabular-nums"
                                        style={{ backgroundColor: cor.fundo, color: cor.texto, opacity: n ? 1 : 0.35 }}
                                        title={`P${p} × S${s} = ${p * s}: ${n} risco(s)`}
                                    >
                                        {n || ""}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                    <tr>
                        <td />
                        <td />
                        {colunas.map((s) => (
                            <th key={s} className={cn("font-semibold", impressao ? "text-black" : "text-fg-subtle")}>{s}</th>
                        ))}
                    </tr>
                    <tr>
                        <td />
                        <td />
                        <th colSpan={5} className={cn("pt-1 font-semibold", impressao ? "text-black" : "text-fg-subtle")}>Severidade</th>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}

export function Cabecalho({
    titulo,
    descricao,
    trilha,
    acoes,
    raiz = { href: "/admin/sst", rotulo: "SST — PGR" },
}: {
    titulo: string;
    descricao?: string;
    trilha?: { href: string; rotulo: string };
    acoes?: ReactNode;
    /** primeiro nível da trilha; o padrão é o PGR, de onde o módulo começou */
    raiz?: { href: string; rotulo: string };
}) {
    return (
        <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between print:hidden">
            <div className="min-w-0">
                <p className="text-xs text-fg-faint">
                    <Link href="/admin" className="hover:text-fg-subtle">Início</Link> /{" "}
                    <Link href={raiz.href} className="hover:text-fg-subtle">{raiz.rotulo}</Link>
                    {trilha && (
                        <>
                            {" / "}
                            <Link href={trilha.href} className="hover:text-fg-subtle">{trilha.rotulo}</Link>
                        </>
                    )}
                </p>
                <h1 className="mt-1 text-2xl font-bold text-fg">{titulo}</h1>
                {descricao && <p className="mt-1 text-sm text-fg-subtle">{descricao}</p>}
            </div>
            {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
        </header>
    );
}

/** Date do banco → "2026-10-20" para o campo <input type="date">. */
export const paraCampoDeData = (d: Date | null | undefined) =>
    d ? new Date(d).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }) : "";

/** Estado de erro das telas do SST, sem detalhe interno. */
export function FalhaDeCarga({ erro, migration = "prisma/migrations_preparadas/20261103_sst_pgr" }: { erro: unknown; migration?: string }) {
    if (semTabelas(erro)) {
        return (
            <EmptyState
                variant="warning"
                icon="warning"
                title="O módulo de SST ainda não foi instalado no banco"
                description="As tabelas sst_* não existem. Aplique a migration preparada (alteração só aditiva) com aprovação do responsável."
                tip={migration}
            />
        );
    }
    console.error("[sst] tela não carregou:", erro instanceof Error ? erro.message : erro);
    return (
        <EmptyState
            variant="error"
            icon="error"
            title="Não foi possível carregar"
            description="A consulta ao banco falhou. Tente de novo em instantes."
        />
    );
}
