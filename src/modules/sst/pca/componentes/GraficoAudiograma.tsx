import { FREQUENCIAS_AEREA, FREQUENCIAS_OSSEA, LIMIAR_ACEITAVEL, ROTULO_ORELHA, type Limiares, type Orelha } from "../dominio";

/**
 * Audiograma em SVG, uma orelha por quadro. Convenção usual: via aérea em
 * linha com círculo (orelha direita, vermelho) ou X (esquerda, azul); via
 * óssea em pontos menores, sem linha. A faixa cinza vai até 25 dB: é o limite
 * do item 5.1 do Anexo II da NR-07. A linha tracejada é a referência.
 *
 * O fundo é sempre branco: o gráfico vai para o documento impresso.
 */

const L = 38;
const T = 36;
const W = 270;
const H = 190;
const DB_MIN = -10;
const DB_MAX = 120;
const COR: Record<Orelha, string> = { OD: "#c62828", OE: "#1565c0" };

const x = (i: number) => L + (i / (FREQUENCIAS_AEREA.length - 1)) * W;
const y = (db: number) => T + ((db - DB_MIN) / (DB_MAX - DB_MIN)) * H;
const rotuloFrequencia = (f: number) => (f >= 1000 ? `${f / 1000}k` : String(f));

function Quadro({ orelha, limiares, referencia }: { orelha: Orelha; limiares: Limiares; referencia?: Limiares | null }) {
    const cor = COR[orelha];
    const aerea = FREQUENCIAS_AEREA.flatMap((f, i) => {
        const v = limiares.aerea[orelha][String(f)];
        return v === undefined ? [] : [{ i, v }];
    });
    const ref = referencia
        ? FREQUENCIAS_AEREA.flatMap((f, i) => {
              const v = referencia.aerea[orelha][String(f)];
              return v === undefined ? [] : [{ i, v }];
          })
        : [];
    const ossea = FREQUENCIAS_OSSEA.flatMap((f) => {
        const v = limiares.ossea[orelha][String(f)];
        return v === undefined ? [] : [{ i: FREQUENCIAS_AEREA.indexOf(f), v }];
    });
    const ticks = [0, 20, 40, 60, 80, 100, 120];
    const resumo = aerea.map((p) => `${rotuloFrequencia(FREQUENCIAS_AEREA[p.i])} Hz ${p.v} dB`).join(", ");

    return (
        <svg
            viewBox={`0 0 ${L + W + 14} ${T + H + 30}`}
            role="img"
            aria-label={`Audiograma, ${ROTULO_ORELHA[orelha].toLowerCase()}, via aérea: ${resumo}`}
            className="h-auto w-full max-w-[360px] bg-white"
        >
            <title>{`${ROTULO_ORELHA[orelha]} — via aérea: ${resumo}`}</title>
            <rect x={L} y={y(DB_MIN)} width={W} height={y(LIMIAR_ACEITAVEL) - y(DB_MIN)} fill="#eeeeee" />
            {ticks.map((t) => (
                <g key={t}>
                    <line x1={L} x2={L + W} y1={y(t)} y2={y(t)} stroke="#cfcfcf" strokeWidth={0.6} />
                    <text x={L - 5} y={y(t) + 3} textAnchor="end" fontSize={9} fill="#333">{t}</text>
                </g>
            ))}
            {FREQUENCIAS_AEREA.map((f, i) => (
                <g key={f}>
                    <line x1={x(i)} x2={x(i)} y1={y(DB_MIN)} y2={y(DB_MAX)} stroke="#cfcfcf" strokeWidth={0.6} />
                    <text x={x(i)} y={T - 8} textAnchor="middle" fontSize={9} fill="#333">{rotuloFrequencia(f)}</text>
                </g>
            ))}
            <text x={L + W / 2} y={T + H + 22} textAnchor="middle" fontSize={9} fill="#333">Frequência (Hz) × limiar (dB NA)</text>
            <text x={L} y={12} fontSize={10} fontWeight={700} fill={cor}>{ROTULO_ORELHA[orelha]}</text>

            {ref.length > 1 && (
                <polyline points={ref.map((p) => `${x(p.i)},${y(p.v)}`).join(" ")} fill="none" stroke="#757575" strokeWidth={1} strokeDasharray="4 3" />
            )}
            {aerea.length > 1 && <polyline points={aerea.map((p) => `${x(p.i)},${y(p.v)}`).join(" ")} fill="none" stroke={cor} strokeWidth={1.4} />}
            {aerea.map((p) =>
                orelha === "OD" ? (
                    <circle key={p.i} cx={x(p.i)} cy={y(p.v)} r={3.6} fill="white" stroke={cor} strokeWidth={1.4} />
                ) : (
                    <path key={p.i} d={`M${x(p.i) - 3.4} ${y(p.v) - 3.4}l6.8 6.8m0 -6.8l-6.8 6.8`} stroke={cor} strokeWidth={1.6} fill="none" />
                ),
            )}
            {ossea.map((p) => (
                <text key={p.i} x={x(p.i) + (orelha === "OD" ? -9 : 9)} y={y(p.v) + 3.5} textAnchor="middle" fontSize={10} fill={cor}>
                    {orelha === "OD" ? "<" : ">"}
                </text>
            ))}
        </svg>
    );
}

export function GraficoAudiograma({ limiares, referencia, className }: { limiares: Limiares; referencia?: Limiares | null; className?: string }) {
    return (
        <div className={className ?? "flex flex-wrap items-start gap-4"}>
            <Quadro orelha="OD" limiares={limiares} referencia={referencia} />
            <Quadro orelha="OE" limiares={limiares} referencia={referencia} />
        </div>
    );
}
