/**
 * seed-fichas-pneus-hilux.ts
 *
 * Dados de referência para ficha técnica dos pneus da HILUX 2025
 * Extraídos da aba "PNEU 1" do Excel HTM-092
 * Pneu: Bridgestone DUELER AT 693 III 265/65R17 112S
 *
 * Uso: importar estes objetos para seeding ou para popular automaticamente
 * ao selecionar um veículo tipo HILUX no PGPForm.
 */

export interface FichaTecnicaPneuSeed {
    marca: string;
    modelo: string;
    medida: string;
    desenho: string;
    larguraMm: number;
    perfil: number;
    aro: string;
    diametroTotalMm: number;
    indicePeso: string;
    cargaSimplesKg: number;
    cargaGeminadoKg?: number;
    indiceVelocidade: string;
    velocidadeMaxKmh: number;
    runFlat: boolean;
    formato: string;
    pesoKg?: number;
    extraLoad: boolean;
    protetorBordas: boolean;
    sidewall: string;
    tipoTerreno: string;
    posicaoRecomendada: string;
    registroInmetro?: string;
    garantiaAnos: number;
    sulcoOriginalMm: number;
    sulcoMinLegalMm: number;
    pressaoRecomendadaPsi?: number;
    pressaoRecomendadaKgf?: number;
}

// ─── HILUX 2025 — Bridgestone DUELER AT 693 III 265/65R17 ─────────────────

export const PNEU_HILUX_PADRAO: FichaTecnicaPneuSeed = {
    marca: 'Bridgestone',
    modelo: 'DUELER AT 693 III',
    medida: '265/65R17',
    desenho: 'DUELER AT 693 III',
    larguraMm: 265,
    perfil: 65,
    aro: 'R17',
    diametroTotalMm: 775.3, // (2 × 265 × 0.65) + (17 × 25.4) = 344.5 + 431.8
    indicePeso: '112S',
    cargaSimplesKg: 1120,
    indiceVelocidade: 'S',
    velocidadeMaxKmh: 180,
    runFlat: false,
    formato: 'TUBELESS',
    pesoKg: 15.5,
    extraLoad: false,
    protetorBordas: false,
    sidewall: 'BSW', // Black Sidewall
    tipoTerreno: 'AT', // All-Terrain
    posicaoRecomendada: 'TODOS OS EIXOS',
    garantiaAnos: 5,
    sulcoOriginalMm: 10.0,
    sulcoMinLegalMm: 1.6,
    pressaoRecomendadaPsi: 30,
    pressaoRecomendadaKgf: 2.11,
};

/**
 * Catálogo de pneus pré-configurados para seeding.
 * Pode ser expandido com outros modelos conforme necessidade.
 */
export const CATALOGO_PNEUS: Record<string, FichaTecnicaPneuSeed> = {
    'BRIDGESTONE_DUELER_AT693_265_65R17': PNEU_HILUX_PADRAO,

    // Exemplo: pneu de caminhão (referência do Excel aba PNEU D-D)
    'PIRELLI_MC01_275_80R22.5': {
        marca: 'Pirelli',
        modelo: 'MC:01',
        medida: '275/80R22.5',
        desenho: 'MC:01',
        larguraMm: 275,
        perfil: 80,
        aro: 'R22.5',
        diametroTotalMm: 1011.5, // (2 × 275 × 0.80) + (22.5 × 25.4)
        indicePeso: '149/146',
        cargaSimplesKg: 3250,
        cargaGeminadoKg: 3000,
        indiceVelocidade: 'L',
        velocidadeMaxKmh: 120,
        runFlat: false,
        formato: 'TUBELESS',
        pesoKg: 55,
        extraLoad: false,
        protetorBordas: false,
        sidewall: 'BSW',
        tipoTerreno: 'ST', // Street/Estrada
        posicaoRecomendada: 'TRAÇÃO',
        garantiaAnos: 5,
        sulcoOriginalMm: 16.0,
        sulcoMinLegalMm: 1.6,
        pressaoRecomendadaPsi: 110,
        pressaoRecomendadaKgf: 7.73,
    },

    // Goodyear Citmax Plus (referência do Excel aba PNEU RESERVA)
    'GOODYEAR_CITMAX_275_80R22.5': {
        marca: 'Goodyear',
        modelo: 'CITMAX PLUS',
        medida: '275/80R22.5',
        desenho: 'CITMAX PLUS',
        larguraMm: 275,
        perfil: 80,
        aro: 'R22.5',
        diametroTotalMm: 1011.5,
        indicePeso: '149/146',
        cargaSimplesKg: 3250,
        cargaGeminadoKg: 3000,
        indiceVelocidade: 'L',
        velocidadeMaxKmh: 120,
        runFlat: false,
        formato: 'TUBELESS',
        pesoKg: 54,
        extraLoad: false,
        protetorBordas: false,
        sidewall: 'BSW',
        tipoTerreno: 'ST',
        posicaoRecomendada: 'TODOS OS EIXOS',
        garantiaAnos: 5,
        sulcoOriginalMm: 14.0,
        sulcoMinLegalMm: 1.6,
        pressaoRecomendadaPsi: 110,
        pressaoRecomendadaKgf: 7.73,
    },
};

/**
 * Retorna a ficha técnica padrão para um veículo tipo HILUX / pickup leve.
 * Preenche automaticamente todos os 5 pneus com o mesmo modelo (conforme Excel).
 */
export function gerarFichasPneusHilux(): Array<FichaTecnicaPneuSeed & { posicao: string }> {
    const posicoes = [
        'DIANTEIRO_ESQUERDO',
        'DIANTEIRO_DIREITO',
        'TRASEIRO_ESQUERDO',
        'TRASEIRO_DIREITO',
        'ESTEPE',
    ];

    return posicoes.map(posicao => ({
        ...PNEU_HILUX_PADRAO,
        posicao,
    }));
}
