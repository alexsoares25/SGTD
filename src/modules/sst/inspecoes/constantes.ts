import type { ResultadoInspecaoSst } from "@prisma/client";

/** Fica fora do arquivo "use server", que só pode exportar funções assíncronas. */
export const RESULTADOS_INSPECAO_VALIDOS: ResultadoInspecaoSst[] = ["CONFORME", "NAO_CONFORME", "NAO_APLICAVEL"];
