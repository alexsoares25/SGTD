/**
 * CRONOGRAMA DE VERIFICAÇÃO PERIÓDICA — dados LITERAIS do processo real.
 *
 * Fonte: aba "CONOGRAMA DE VERIFICAÇÃO MARCO" — idêntica nos 16 arquivos de
 * ônibus (análise comparativa dos 54 xlsx, SPEC_LAUDOS_COMPARATIVA, 2026-07).
 * 36 itens em 8 grupos · matriz de até 10 revisões (km + status por revisão).
 * O status da 1ª revisão é o default pré-preenchido do template real (PD-06).
 * Grafia preservada — NÃO corrigir sem versionar.
 */

export const CRONOGRAMA_LEGENDA = {
    I: "Inspecionar",
    S: "Substituir",
    L: "Limpar",
    A: "Apertar",
    U: "Lubrificar",
} as const;

export const CRONOGRAMA_REVISOES = ["1ª", "2ª", "3ª", "4ª", "5ª", "6ª", "7ª", "8ª", "9ª", "10ª"];

export interface CronogramaItemReal {
    numero: number;
    grupo: string;
    descricao: string;
    /** Status default da 1ª revisão no template real (I/S/L/A/U). */
    statusPrimeiraRevisao: keyof typeof CRONOGRAMA_LEGENDA | null;
}

export const CRONOGRAMA_ITENS_REAIS: CronogramaItemReal[] = [
    { numero: 1, grupo: 'Motor', descricao: 'Óleo e Filtro de Óleo do Motor', statusPrimeiraRevisao: 'S' },
    { numero: 2, grupo: 'Motor', descricao: 'Fluido de Arrefecimento do Motor', statusPrimeiraRevisao: 'S' },
    { numero: 3, grupo: 'Motor', descricao: 'Filtro de Ar do Motor (Diesel)', statusPrimeiraRevisao: 'S' },
    { numero: 4, grupo: 'Motor', descricao: 'Correia de Acionamento (Diesel)', statusPrimeiraRevisao: 'I' },
    { numero: 5, grupo: 'Motor', descricao: 'Sistema de Arrefecimento do Motor', statusPrimeiraRevisao: 'L' },
    { numero: 6, grupo: 'Transmissão', descricao: 'Óleo de Transmissão Manual', statusPrimeiraRevisao: 'S' },
    { numero: 7, grupo: 'Transmissão', descricao: 'Fluido da Transmissão', statusPrimeiraRevisao: 'S' },
    { numero: 8, grupo: 'Transmissão', descricao: 'Óleo do Diferencial Dianteiro', statusPrimeiraRevisao: 'S' },
    { numero: 9, grupo: 'Transmissão', descricao: 'Óleo da Caixa de Transferência', statusPrimeiraRevisao: 'S' },
    { numero: 10, grupo: 'Transmissão', descricao: 'Óleo do Diferencial Traseiro', statusPrimeiraRevisao: 'I' },
    { numero: 11, grupo: 'Transmissão', descricao: 'Pedal de Embreagem', statusPrimeiraRevisao: 'I' },
    { numero: 12, grupo: 'Transmissão', descricao: 'Arvore de Transmissão e Juntas Universais', statusPrimeiraRevisao: 'I' },
    { numero: 13, grupo: 'Transmissão', descricao: 'Arvore de Transmissão Dianteira', statusPrimeiraRevisao: 'I' },
    { numero: 14, grupo: 'Transmissão', descricao: 'Eixo de Tração e Coifas', statusPrimeiraRevisao: 'I' },
    { numero: 15, grupo: 'Transmissão', descricao: 'Sistema de Arrefecimento da Transmissão', statusPrimeiraRevisao: 'I' },
    { numero: 16, grupo: 'Freio', descricao: 'Pastilha e Disco de Freio', statusPrimeiraRevisao: 'I' },
    { numero: 17, grupo: 'Freio', descricao: 'Lonas e Tambores de Freio', statusPrimeiraRevisao: 'I' },
    { numero: 18, grupo: 'Freio', descricao: 'Fluido de Freio', statusPrimeiraRevisao: 'S' },
    { numero: 19, grupo: 'Freio', descricao: 'Pedal e Freio de Estacionamento', statusPrimeiraRevisao: 'I' },
    { numero: 20, grupo: 'Freio', descricao: 'Bomba de Vácuo (Diesel)', statusPrimeiraRevisao: 'I' },
    { numero: 21, grupo: 'Freio', descricao: 'Sistema de Freio', statusPrimeiraRevisao: 'I' },
    { numero: 22, grupo: 'Suspensão', descricao: 'Fluido da Direção Hidráulica', statusPrimeiraRevisao: 'I' },
    { numero: 23, grupo: 'Suspensão', descricao: 'Caixa de Direção', statusPrimeiraRevisao: 'S' },
    { numero: 24, grupo: 'Suspensão', descricao: 'Juntas Esféricas e Coifas', statusPrimeiraRevisao: 'S' },
    { numero: 25, grupo: 'Suspensão', descricao: 'Amortecedores', statusPrimeiraRevisao: 'I' },
    { numero: 26, grupo: 'Suspensão', descricao: 'Pneus', statusPrimeiraRevisao: 'I' },
    { numero: 27, grupo: 'Suspensão', descricao: 'Alinhamento e Balanceamento', statusPrimeiraRevisao: 'S' },
    { numero: 28, grupo: 'Suspensão', descricao: 'Sistema de Suspensão', statusPrimeiraRevisao: 'S' },
    { numero: 29, grupo: 'Elétrica', descricao: 'Bateria 12v + 12v', statusPrimeiraRevisao: 'I' },
    { numero: 30, grupo: 'Elétrica', descricao: 'Luzes Externas e Internas', statusPrimeiraRevisao: 'I' },
    { numero: 31, grupo: 'Elétrica', descricao: 'Limpadores e Lavadores dos Vidros', statusPrimeiraRevisao: 'I' },
    { numero: 32, grupo: 'Combustível', descricao: 'Filtro Sedimentador (Diesel)', statusPrimeiraRevisao: 'S' },
    { numero: 33, grupo: 'Combustível', descricao: 'Sistema de Combustivel', statusPrimeiraRevisao: 'S' },
    { numero: 34, grupo: 'Emissões', descricao: 'Sistema de Escapamento', statusPrimeiraRevisao: 'S' },
    // Excel real traz "Ar \nCondicionado" com quebra de linha na célula — normalizado para uma linha
    { numero: 35, grupo: 'Ar Condicionado', descricao: 'Filtro de Ar Condicionado', statusPrimeiraRevisao: 'S' },
    { numero: 36, grupo: 'Ar Condicionado', descricao: 'Sistema do Ar Condicionado', statusPrimeiraRevisao: 'L' },
];
