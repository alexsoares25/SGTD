/**
 * Variantes do PGP por perfil de veículo.
 *
 * Em vez de duplicar o PGP_TEMPLATE base (24 blocos × 7 perfis = 168 blocos),
 * este arquivo compõe variantes sobrescrevendo APENAS os blocos que mudam:
 *  - Posições dos pneus (5 leve / 7 ônibus / 10 caminhão / 12 carreta).
 *  - Pressões e torques (faixa do perfil).
 *  - Blocos extras (saída de emergência, tanque, NR-13, etc.).
 *  - Conclusão (campos obrigatórios variam — ART para ônibus/comboio).
 *
 * Cada variante final é um `DocumentTemplate` completo, pronto para seed.
 *
 * Resolve o gap: hoje o sistema tem 1 PGP genérico, mas a operação real
 * precisa de variantes específicas (NLZ-309 ônibus exige ART; NLZ-554
 * comboio exige NR-13/CIPP/CIV; COP-07 guindaste tem torre).
 */

import type { DocumentTemplate, TemplateBlock } from "../../../src/modules/documentos/templates/types";
import { PGP_TEMPLATE } from "./pgp.template";

/** IDs de perfil suportados (espelha VEHICLE_PROFILES em vehicle-profiles.ts). */
export type PerfilSlug =
    | "leve"
    | "caminhonete"
    | "caminhao"
    | "caminhao-bitruck"    // 🆕 1.5 — Caminhão 6x2/6x4 com 2º eixo + rodado duplo
    | "caminhao-conjunto"   // 🆕 1.5 — Cavalo + Semi-reboque (DGT-143 style)
    | "carreta"
    | "pipa-agua"
    | "pipa-comboio"
    | "onibus"
    | "equipamento"
    | "empilhadeira"        // 🆕 1.5 — Sub-tipo equipamento (torque kgf.cm, dir/tração)
    | "trator"              // 🆕 1.5 — Sub-tipo equipamento (lastro líquido)
    | "retroescavadeira"    // 🆕 1.5 — Sub-tipo equipamento (pneus heterogêneos)
    | "guindaste";

/** Configuração técnica que muda entre perfis. */
interface PerfilConfig {
    slug: PerfilSlug;
    label: string;
    /** Posições dos pneus para o bloco `tire_data`. */
    posicoes: string[];
    /** Faixa de pressão (apenas referência — texto humano). */
    pressaoFaixa: string;
    /** Faixa de torque (apenas referência). */
    torqueFaixa: string;
    /** IDs de blocos extras a injetar antes do bloco `cronograma_preventiva`. */
    blocosExtrasIds: string[];
    /** Indica se o perfil exige ART/CREA (ônibus, comboio com NR-13). */
    exigeART: boolean;
    /** Indica se o perfil exige laudos legais adicionais (NR-13, CIPP, CIV). */
    exigeLaudosLegais: boolean;
}

const PERFIS: Record<PerfilSlug, PerfilConfig> = {
    leve: {
        slug: "leve",
        label: "Veículo Leve",
        posicoes: ["D-ESQ", "D-DIR", "T-ESQ", "T-DIR", "ESTEPE"],
        pressaoFaixa: "28-36 PSI",
        torqueFaixa: "90-110 N·m",
        blocosExtrasIds: [],
        exigeART: false,
        exigeLaudosLegais: false,
    },
    caminhonete: {
        slug: "caminhonete",
        label: "Caminhonete / Utilitário",
        posicoes: ["D-ESQ", "D-DIR", "T-ESQ", "T-DIR", "ESTEPE"],
        pressaoFaixa: "28-40 PSI",
        torqueFaixa: "90-130 N·m",
        blocosExtrasIds: [],
        exigeART: false,
        exigeLaudosLegais: false,
    },
    caminhao: {
        slug: "caminhao",
        label: "Caminhão / Veículo Pesado",
        // 10 pneus: 2 dianteiros + 4 traseiros eixo 1 + 4 traseiros eixo 2
        posicoes: [
            "D-ESQ", "D-DIR",
            "T1-ESQ-INT", "T1-ESQ-EXT", "T1-DIR-INT", "T1-DIR-EXT",
            "T2-ESQ-INT", "T2-ESQ-EXT", "T2-DIR-INT", "T2-DIR-EXT",
            "ESTEPE",
        ],
        pressaoFaixa: "90-135 PSI",
        torqueFaixa: "450-650 N·m",
        blocosExtrasIds: ["trem_de_forca", "pontos_de_amarracao"],
        exigeART: false,
        exigeLaudosLegais: false,
    },
    carreta: {
        slug: "carreta",
        label: "Carreta / Semirreboque",
        // 12 pneus: 4 dianteiros + 4 traseiros eixo 1 + 4 traseiros eixo 2
        posicoes: [
            "D-ESQ", "D-DIR",
            "T1-ESQ-INT", "T1-ESQ-EXT", "T1-DIR-INT", "T1-DIR-EXT",
            "T2-ESQ-INT", "T2-ESQ-EXT", "T2-DIR-INT", "T2-DIR-EXT",
            "T3-ESQ", "T3-DIR",
            "ESTEPE",
        ],
        pressaoFaixa: "90-135 PSI",
        torqueFaixa: "450-650 N·m",
        blocosExtrasIds: ["pontos_de_amarracao"],
        exigeART: false,
        exigeLaudosLegais: false,
    },
    "pipa-agua": {
        slug: "pipa-agua",
        label: "Caminhão Pipa (água)",
        posicoes: [
            "D-ESQ", "D-DIR",
            "T1-ESQ-INT", "T1-ESQ-EXT", "T1-DIR-INT", "T1-DIR-EXT",
            "T2-ESQ-INT", "T2-ESQ-EXT", "T2-DIR-INT", "T2-DIR-EXT",
            "ESTEPE",
        ],
        pressaoFaixa: "90-135 PSI",
        torqueFaixa: "450-650 N·m",
        blocosExtrasIds: ["trem_de_forca", "pontos_de_amarracao", "tanque_bombeamento"],
        exigeART: false,
        exigeLaudosLegais: false,
    },
    "pipa-comboio": {
        slug: "pipa-comboio",
        label: "Caminhão Comboio (combustível) — exige NR-13/CIPP/CIV",
        posicoes: [
            "D-ESQ", "D-DIR",
            "T1-ESQ-INT", "T1-ESQ-EXT", "T1-DIR-INT", "T1-DIR-EXT",
            "T2-ESQ-INT", "T2-ESQ-EXT", "T2-DIR-INT", "T2-DIR-EXT",
            "ESTEPE",
        ],
        pressaoFaixa: "90-135 PSI",
        torqueFaixa: "450-650 N·m",
        blocosExtrasIds: ["trem_de_forca", "pontos_de_amarracao", "tanque_bombeamento", "nr13_cipp_civ"],
        exigeART: true,
        exigeLaudosLegais: true,
    },
    onibus: {
        slug: "onibus",
        label: "Ônibus / Micro-ônibus / Van Sprinter",
        // 6 pneus + estepe (2 dianteiros + 4 traseiros)
        posicoes: ["D-ESQ", "D-DIR", "T-ESQ-INT", "T-ESQ-EXT", "T-DIR-INT", "T-DIR-EXT", "ESTEPE"],
        pressaoFaixa: "95-120 PSI",
        torqueFaixa: "400-600 N·m",
        blocosExtrasIds: ["saida_emergencia", "corrimao", "bancos_passageiros", "carroceria_especie"],
        exigeART: true,
        exigeLaudosLegais: false,
    },
    equipamento: {
        slug: "equipamento",
        label: "Equipamento Pesado (empilhadeira, trator, garra)",
        posicoes: ["D-ESQ", "D-DIR", "T-ESQ", "T-DIR"],
        pressaoFaixa: "60-130 PSI",
        torqueFaixa: "200-600 N·m",
        blocosExtrasIds: ["sistema_hidraulico"],
        exigeART: false,
        exigeLaudosLegais: false,
    },
    empilhadeira: {
        slug: "empilhadeira",
        label: "Empilhadeira Industrial",
        posicoes: ["D-ESQ", "D-DIR", "T-ESQ", "T-DIR"],
        pressaoFaixa: "1000 kPa (145 psi)",
        torqueFaixa: "600-700 kgf·cm (60-70 N·m)",
        blocosExtrasIds: ["sistema_hidraulico", "tipos_pneus_categoria", "torque_categorico_empilhadeira"],
        exigeART: false,
        exigeLaudosLegais: false,
    },
    trator: {
        slug: "trator",
        label: "Trator Agrícola / Florestal",
        posicoes: ["D-ESQ", "D-DIR", "T-ESQ", "T-DIR"],
        pressaoFaixa: "95-1000 kPa (variável dianteiro/traseiro)",
        torqueFaixa: "270-550 N·m (motriz/volante diferentes)",
        blocosExtrasIds: ["sistema_hidraulico", "lastro_liquido_bloco", "torque_categorico_trator"],
        exigeART: false,
        exigeLaudosLegais: false,
    },
    retroescavadeira: {
        slug: "retroescavadeira",
        label: "Retroescavadeira / Pá Carregadeira",
        posicoes: ["D-ESQ", "D-DIR", "T-ESQ", "T-DIR"],
        pressaoFaixa: "193-410 kPa (28-60 psi)",
        torqueFaixa: "230-725 N·m (motriz/volante)",
        blocosExtrasIds: ["sistema_hidraulico", "lastro_liquido_bloco", "torque_categorico_retro"],
        exigeART: false,
        exigeLaudosLegais: false,
    },
    "caminhao-bitruck": {
        slug: "caminhao-bitruck",
        label: "Caminhão Bitruck (6x2 / 8x4) — 2º eixo",
        // 10 pneus (2 dianteiros + 4 T1 + 4 T2) + estepe
        posicoes: [
            "D-ESQ", "D-DIR",
            "T1-ESQ-INT", "T1-ESQ-EXT", "T1-DIR-INT", "T1-DIR-EXT",
            "T2-ESQ-INT", "T2-ESQ-EXT", "T2-DIR-INT", "T2-DIR-EXT",
            "ESTEPE",
        ],
        pressaoFaixa: "90-135 PSI (8,0-9,3 bar)",
        torqueFaixa: "600 N·m",
        blocosExtrasIds: ["trem_de_forca", "pontos_de_amarracao", "rodado_duplo"],
        exigeART: false,
        exigeLaudosLegais: false,
    },
    "caminhao-conjunto": {
        slug: "caminhao-conjunto",
        label: "Conjunto Cavalo + Semi-reboque",
        // Cavalo (4-10 pneus) + Reboque (4 pneus) — modelado via DocumentoVeiculo
        posicoes: [
            "D-ESQ", "D-DIR",
            "T1-ESQ-INT", "T1-ESQ-EXT", "T1-DIR-INT", "T1-DIR-EXT",
            "T2-ESQ-INT", "T2-ESQ-EXT", "T2-DIR-INT", "T2-DIR-EXT",
            "REB-ESQ-1", "REB-DIR-1",
            "REB-ESQ-2", "REB-DIR-2",
            "ESTEPE",
        ],
        pressaoFaixa: "90-135 PSI",
        torqueFaixa: "600 ± 25 N·m",
        blocosExtrasIds: ["trem_de_forca", "pontos_de_amarracao", "rodado_duplo", "dados_reboque", "pneus_reboque"],
        exigeART: false,
        exigeLaudosLegais: false,
    },
    guindaste: {
        slug: "guindaste",
        label: "Guindaste / Plataforma Elevatória",
        posicoes: ["D-ESQ", "D-DIR", "T-ESQ", "T-DIR"],
        pressaoFaixa: "80-130 PSI",
        torqueFaixa: "300-700 N·m",
        blocosExtrasIds: ["sistema_hidraulico", "torre_elevacao"],
        exigeART: true,
        exigeLaudosLegais: false,
    },
};

/**
 * Blocos extras parametrizados — texto técnico específico por funcionalidade.
 * Injetados apenas em perfis que listam o `id` em `blocosExtrasIds`.
 */
const BLOCOS_EXTRAS: Record<string, TemplateBlock> = {
    saida_emergencia: {
        id: "saida_emergencia",
        tipo: "checklist",
        obrigatorio: true,
        condicional: { tipoVeiculo: ["ONIBUS"] },
        conteudo: {
            titulo: "INSPEÇÃO DE SAÍDA DE EMERGÊNCIA E SEGURANÇA DE PASSAGEIROS",
            legenda: { C: "Conforme", NC: "Não Conforme", NA: "Não Aplicável" },
            grupos: [
                {
                    nome: "Saída de Emergência",
                    itens: [
                        { id: "porta_emergencia", descricao: "Porta de emergência — abertura, vedação, sinalização" },
                        { id: "martelos", descricao: "Martelos de quebra-vidro — quantidade e fixação" },
                        { id: "vidros_emergencia", descricao: "Vidros de saída de emergência — sem trincas" },
                        { id: "iluminacao_emergencia", descricao: "Iluminação de emergência funcional" },
                        { id: "extintor", descricao: "Extintor de incêndio — carga, validade, fixação" },
                        { id: "kit_primeiros_socorros", descricao: "Kit de primeiros socorros completo" },
                    ],
                },
            ],
        },
    },
    corrimao: {
        id: "corrimao",
        tipo: "checklist",
        obrigatorio: true,
        condicional: { tipoVeiculo: ["ONIBUS"] },
        conteudo: {
            titulo: "CORRIMÃOS E APOIOS",
            legenda: { C: "Conforme", NC: "Não Conforme", NA: "Não Aplicável" },
            grupos: [
                {
                    nome: "Corrimãos",
                    itens: [
                        { id: "corrimao_entrada", descricao: "Corrimão de entrada — fixação e revestimento" },
                        { id: "corrimao_corredor", descricao: "Corrimão do corredor — continuidade e altura" },
                        { id: "apoios_assentos", descricao: "Apoios próximos aos assentos" },
                    ],
                },
            ],
        },
    },
    bancos_passageiros: {
        id: "bancos_passageiros",
        tipo: "checklist",
        obrigatorio: true,
        condicional: { tipoVeiculo: ["ONIBUS"] },
        conteudo: {
            titulo: "BANCOS DE PASSAGEIROS",
            legenda: { C: "Conforme", NC: "Não Conforme", NA: "Não Aplicável" },
            grupos: [
                {
                    nome: "Bancos",
                    itens: [
                        { id: "fixacao_bancos", descricao: "Fixação dos bancos ao piso" },
                        { id: "estofamento", descricao: "Estofamento — sem rasgos ou danos estruturais" },
                        { id: "cintos_seguranca", descricao: "Cintos de segurança — funcionamento e ancoragem" },
                        { id: "encosto_cabeca", descricao: "Encostos de cabeça — fixação" },
                    ],
                },
            ],
        },
    },
    carroceria_especie: {
        id: "carroceria_especie",
        tipo: "text",
        obrigatorio: false,
        condicional: { tipoVeiculo: ["ONIBUS"] },
        conteudo: {
            titulo: "ESPÉCIE / CARROCERIA",
            paragrafos: [
                "Veículo de transporte coletivo de passageiros. Verificar conformidade da carroceria com Resolução CONTRAN 14/98 e ABNT NBR 16035 (estruturas veiculares).",
                "Inspeção estrutural complementar é OBRIGATÓRIA — emitir Laudo Estrutural separado com ART e CREA (norma ABNT NBR 16035).",
            ],
        },
    },
    trem_de_forca: {
        id: "trem_de_forca",
        tipo: "checklist",
        obrigatorio: true,
        conteudo: {
            titulo: "TREM DE FORÇA E TRANSMISSÃO",
            legenda: { C: "Conforme", NC: "Não Conforme", NA: "Não Aplicável" },
            grupos: [
                {
                    nome: "Trem de Força",
                    itens: [
                        { id: "diferencial", descricao: "Diferencial — vazamentos e ruídos" },
                        { id: "cardan", descricao: "Cardan — folgas e juntas universais" },
                        { id: "embreagem", descricao: "Embreagem — folga do pedal e funcionamento" },
                        { id: "cambio", descricao: "Caixa de câmbio — passagens e vazamentos" },
                    ],
                },
            ],
        },
    },
    pontos_de_amarracao: {
        id: "pontos_de_amarracao",
        tipo: "checklist",
        obrigatorio: false,
        conteudo: {
            titulo: "PONTOS DE AMARRAÇÃO DE CARGA",
            legenda: { C: "Conforme", NC: "Não Conforme", NA: "Não Aplicável" },
            grupos: [
                {
                    nome: "Amarração",
                    itens: [
                        { id: "olhais", descricao: "Olhais e pontos de fixação — integridade estrutural" },
                        { id: "cintas", descricao: "Cintas e catracas disponíveis e em estado de uso" },
                        { id: "pisos_cargas", descricao: "Piso da área de carga — sem furos ou deformações" },
                    ],
                },
            ],
        },
    },
    tanque_bombeamento: {
        id: "tanque_bombeamento",
        tipo: "checklist",
        obrigatorio: true,
        conteudo: {
            titulo: "TANQUE E SISTEMA DE BOMBEAMENTO",
            legenda: { C: "Conforme", NC: "Não Conforme", NA: "Não Aplicável" },
            grupos: [
                {
                    nome: "Tanque",
                    itens: [
                        { id: "integridade_tanque", descricao: "Integridade estrutural do tanque" },
                        { id: "vedacao_tanque", descricao: "Vedação — sem vazamentos visíveis" },
                        { id: "valvulas_tanque", descricao: "Válvulas de carga/descarga" },
                        { id: "respiro", descricao: "Respiro / válvula de alívio" },
                    ],
                },
                {
                    nome: "Bombeamento",
                    itens: [
                        { id: "bomba", descricao: "Bomba — funcionamento e pressão" },
                        { id: "mangueiras", descricao: "Mangueiras — sem rachaduras e fixação" },
                        { id: "conexoes", descricao: "Conexões e engates rápidos" },
                    ],
                },
            ],
        },
    },
    nr13_cipp_civ: {
        id: "nr13_cipp_civ",
        tipo: "text",
        obrigatorio: true,
        conteudo: {
            titulo: "DOCUMENTAÇÃO LEGAL OBRIGATÓRIA — NR-13, CIPP, CIV",
            paragrafos: [
                "Caminhão Comboio (transporte de combustível) é classificado como veículo de transporte de produtos perigosos. Exige documentação legal complementar com validade controlada:",
                "**NR-13** (Norma Regulamentadora 13 — Caldeiras, Vasos de Pressão e Tubulações): inspeção do tanque/vaso de pressão. Validade: 1 ano (interna) / 3 anos (externa) / variável (teste hidrostático). Exige ART do engenheiro mecânico responsável.",
                "**CIPP** (Certificado de Inspeção para Transporte de Produtos Perigosos): obrigatório por Resolução ANTT 5.232/2016. Validade: 1 ano. Inspeção pela RBLE/INMETRO.",
                "**CIV** (Certificado de Inspeção Veicular): obrigatório anualmente para veículos de transporte de produtos perigosos. Vinculado ao CIPP.",
                "Os 3 documentos devem estar válidos para o veículo operar. O sistema SGDT controla as validades e emite alerta 30 dias antes do vencimento.",
            ],
        },
    },
    sistema_hidraulico: {
        id: "sistema_hidraulico",
        tipo: "checklist",
        obrigatorio: true,
        conteudo: {
            titulo: "SISTEMA HIDRÁULICO",
            legenda: { C: "Conforme", NC: "Não Conforme", NA: "Não Aplicável" },
            grupos: [
                {
                    nome: "Hidráulico",
                    itens: [
                        { id: "nivel_oleo_hidraulico", descricao: "Nível de óleo hidráulico" },
                        { id: "vazamentos_circuito", descricao: "Vazamentos no circuito" },
                        { id: "mangueiras_hidraulicas", descricao: "Mangueiras — integridade e fixação" },
                        { id: "cilindros", descricao: "Cilindros — sem riscos ou vazamentos na haste" },
                        { id: "valvulas_hidraulicas", descricao: "Válvulas e comandos hidráulicos" },
                        { id: "filtro_hidraulico", descricao: "Filtro hidráulico — vida útil" },
                    ],
                },
            ],
        },
    },
    torre_elevacao: {
        id: "torre_elevacao",
        tipo: "checklist",
        obrigatorio: true,
        conteudo: {
            titulo: "TORRE / LANÇA DE ELEVAÇÃO",
            legenda: { C: "Conforme", NC: "Não Conforme", NA: "Não Aplicável" },
            grupos: [
                {
                    nome: "Torre / Lança",
                    itens: [
                        { id: "estrutura_torre", descricao: "Estrutura da torre/lança — sem trincas ou empenamentos" },
                        { id: "cabos_correntes", descricao: "Cabos e correntes — desgaste e tensão" },
                        { id: "polias", descricao: "Polias e roldanas" },
                        { id: "trava_seguranca", descricao: "Trava de segurança contra queda" },
                        { id: "limit_switches", descricao: "Limit switches (fim de curso)" },
                        { id: "sinalizacao_audiovisual", descricao: "Sinalização audiovisual de operação" },
                    ],
                },
            ],
        },
    },

    // ════════════════════════════════════════════════════════════════════════
    // 🆕 ONDA 1.5 — blocos descobertos via engenharia reversa
    // ════════════════════════════════════════════════════════════════════════

    rodado_duplo: {
        id: "rodado_duplo",
        tipo: "text",
        obrigatorio: true,
        conteudo: {
            titulo: "RODADO DUPLO — REGRA TÉCNICA",
            paragrafos: [
                "Utilizar somente pneus de mesmo tipo em rodado duplo. Os pneus podem ter uma diferença máxima de 6 mm no diâmetro.",
                "Pneus de fabricantes ou modelos diferentes no mesmo rodado duplo podem causar desgaste irregular, perda de tração e risco de descolamento da banda.",
            ],
        },
    },

    dados_reboque: {
        id: "dados_reboque",
        tipo: "vehicle_info",
        obrigatorio: true,
        conteudo: {
            titulo: "DADOS DO SEMI-REBOQUE ACOPLADO",
            campos: [
                { label: "Modelo:", valor: "{{reboque.modelo}}" },
                { label: "Marca:", valor: "{{reboque.marca}}" },
                { label: "Placa:", valor: "{{reboque.placa}}" },
                { label: "Ano de Fabricação:", valor: "{{reboque.anoFabricacao}}" },
                { label: "Chassi:", valor: "{{reboque.chassi}}" },
                { label: "Cor:", valor: "{{reboque.cor}}" },
                { label: "Registro:", valor: "{{reboque.registro}}" },
            ],
        },
    },

    pneus_reboque: {
        id: "pneus_reboque",
        tipo: "tire_data_partitioned",
        obrigatorio: true,
        conteudo: {
            titulo: "PNEUS DO SEMI-REBOQUE",
            particoes: [
                {
                    id: "REBOQUE_T1",
                    label: "Eixo 1 — Reboque (rodado duplo)",
                    posicoes: ["REB-T1-ESQ-INT", "REB-T1-ESQ-EXT", "REB-T1-DIR-INT", "REB-T1-DIR-EXT"],
                },
            ],
            camposPorPneu: ["marca", "modelo", "medida", "dot", "torque"],
        },
    },

    tipos_pneus_categoria: {
        id: "tipos_pneus_categoria",
        tipo: "text",
        obrigatorio: true,
        conteudo: {
            titulo: "ESPECIFICAÇÕES E DESCRIÇÃO — TIPOS DE PNEUS",
            paragrafos: [
                "Tipos de pneus de direção: borracha pneumática / borracha de amortecimento, sem marcação e uretano.",
                "Tipos de pneus de tração: borracha pneumática / borracha de amortecimento, não deixa marcas e uretano.",
                "Pressão de inflação dos pneus de acionamento pneumático e direção: 1000 kPa (145 psi) tração; 1000 kPa (145 psi) direção.",
                "As rodas e pneus são do tipo pneumático ou almofadado em variedade de tamanhos, dependendo do modelo e aplicação. Pneus pneumáticos são montados em aros de várias peças com anéis de travamento.",
            ],
        },
    },

    torque_categorico_empilhadeira: {
        id: "torque_categorico_empilhadeira",
        tipo: "torque_categorico",
        obrigatorio: true,
        conteudo: {
            titulo: "TORQUE DAS PORCAS — POR CATEGORIA DE RODA",
            categorias: [
                { label: "Roda motriz (tração)", valorPlaceholder: "{{veiculo.torqueMotriz}}" },
                { label: "Volante (direção)", valorPlaceholder: "{{veiculo.torqueVolante}}" },
            ],
        },
    },

    torque_categorico_trator: {
        id: "torque_categorico_trator",
        tipo: "torque_categorico",
        obrigatorio: true,
        conteudo: {
            titulo: "TORQUE DAS PORCAS — TRATOR",
            categorias: [
                { label: "Roda motriz", valorPlaceholder: "{{veiculo.torqueMotriz}}" },
                { label: "Volante", valorPlaceholder: "{{veiculo.torqueVolante}}" },
            ],
        },
    },

    torque_categorico_retro: {
        id: "torque_categorico_retro",
        tipo: "torque_categorico",
        obrigatorio: true,
        conteudo: {
            titulo: "TORQUE DAS PORCAS — RETROESCAVADEIRA",
            categorias: [
                { label: "Roda motriz", valorPlaceholder: "{{veiculo.torqueMotriz}}" },
                { label: "Volante", valorPlaceholder: "{{veiculo.torqueVolante}}" },
            ],
        },
    },

    lastro_liquido_bloco: {
        id: "lastro_liquido_bloco",
        tipo: "lastro_liquido",
        obrigatorio: false,
        conteudo: {
            titulo: "LASTRO LÍQUIDO A 40% (LITROS = KG)",
            percentualPadrao: 40,
            linhas: [
                {
                    posicao: "DIANTEIROS",
                    pressaoKpa: "{{pressao.dianteiraKpa}}",
                    pressaoBar: "{{pressao.dianteiraBar}}",
                    pressaoPsi: "{{pressao.dianteiraSemCarga}}",
                    litrosPlaceholder: "{{veiculo.lastroLiquidoLitros}}",
                },
                {
                    posicao: "TRASEIROS",
                    pressaoKpa: "{{pressao.traseiraKpa}}",
                    pressaoBar: "{{pressao.traseiraBar}}",
                    pressaoPsi: "{{pressao.traseiraSemCarga}}",
                    litrosPlaceholder: "{{veiculo.lastroLiquidoLitros}}",
                },
            ],
        },
    },
};

/**
 * Constrói um `DocumentTemplate` PGP customizado para um perfil de veículo.
 *
 * Estratégia: clona o `PGP_TEMPLATE` base, sobrescreve o bloco `tire_data`
 * com as posições do perfil, ajusta a conclusão para incluir ART quando
 * exigido, e injeta blocos extras antes do cronograma.
 */
export function buildPgpTemplate(perfilSlug: PerfilSlug): DocumentTemplate {
    const config = PERFIS[perfilSlug];
    if (!config) {
        throw new Error(`Perfil desconhecido: ${perfilSlug}`);
    }

    // Clona profundamente o template base
    const blocos: TemplateBlock[] = JSON.parse(JSON.stringify(PGP_TEMPLATE.blocos));

    // 1. Sobrescreve posições de pneus no bloco `dados_tecnicos_pneus`
    const tireDataIdx = blocos.findIndex((b) => b.id === "dados_tecnicos_pneus");
    if (tireDataIdx >= 0 && blocos[tireDataIdx].tipo === "tire_data") {
        const tireBlock = blocos[tireDataIdx] as TemplateBlock & { conteudo: { posicoes: string[] } };
        tireBlock.conteudo.posicoes = config.posicoes;
    }

    // 2. Atualiza o bloco `complementos` com faixas técnicas do perfil
    const complementosIdx = blocos.findIndex((b) => b.id === "complementos");
    if (complementosIdx >= 0 && blocos[complementosIdx].tipo === "text") {
        const compBlock = blocos[complementosIdx] as TemplateBlock & { conteudo: { paragrafos: string[] } };
        compBlock.conteudo.paragrafos = [
            `Perfil: ${config.label}.`,
            `Faixa de pressão recomendada: ${config.pressaoFaixa}.`,
            `Faixa de torque das rodas: ${config.torqueFaixa}.`,
            ...compBlock.conteudo.paragrafos,
        ];
    }

    // 3. Injeta blocos extras antes do cronograma
    const cronogramaIdx = blocos.findIndex((b) => b.id === "cronograma_preventiva");
    const insertIdx = cronogramaIdx >= 0 ? cronogramaIdx : blocos.length;
    const blocosExtras = config.blocosExtrasIds
        .map((id) => BLOCOS_EXTRAS[id])
        .filter((b): b is TemplateBlock => b !== undefined)
        // Clone para não mutar o singleton
        .map((b) => JSON.parse(JSON.stringify(b)) as TemplateBlock);
    blocos.splice(insertIdx, 0, ...blocosExtras);

    // 4. Ajusta conclusão e assinaturas para perfis que exigem ART
    if (config.exigeART) {
        const conclusaoIdx = blocos.findIndex((b) => b.id === "laudo_conclusivo");
        if (conclusaoIdx >= 0 && blocos[conclusaoIdx].tipo === "conclusion") {
            const concBlock = blocos[conclusaoIdx] as TemplateBlock & {
                conteudo: { camposObrigatorios: string[] };
            };
            concBlock.conteudo.camposObrigatorios = [
                ...concBlock.conteudo.camposObrigatorios,
                "conclusao.numeroART",
                "conclusao.validadeAte",
                "responsavel.crea",
            ];
        }

        const assinaturasIdx = blocos.findIndex((b) => b.id === "assinaturas");
        if (assinaturasIdx >= 0 && blocos[assinaturasIdx].tipo === "signatures") {
            const assBlock = blocos[assinaturasIdx] as TemplateBlock & {
                conteudo: { assinantes: Array<{ papel: string; nome: string; documento: string; camposExtras?: Array<{ label: string; valor: string }> }> };
            };
            assBlock.conteudo.assinantes = [
                {
                    papel: "Engenheiro Responsável",
                    nome: "{{assinatura.engenheiro.nome}}",
                    documento: "CREA: {{assinatura.engenheiro.crea}}",
                    camposExtras: [
                        { label: "ART:", valor: "{{conclusao.numeroART}}" },
                        { label: "Validade:", valor: "{{conclusao.validadeAte}}" },
                    ],
                },
                ...assBlock.conteudo.assinantes,
            ];
        }
    }

    return {
        ...PGP_TEMPLATE,
        nome: `Plano de Gerenciamento de Pneus — ${config.label}`,
        descricao: `${PGP_TEMPLATE.descricao} Variante para perfil "${config.slug}" (${config.posicoes.length} posições de pneu, ${config.pressaoFaixa}, ${config.torqueFaixa}).`,
        blocos,
    };
}

/** Lista todos os perfis disponíveis. Usado pelo seed loader. */
export const PERFIS_DISPONIVEIS: PerfilSlug[] = Object.keys(PERFIS) as PerfilSlug[];

/** Mapeia perfilSlug → tipoVeiculo do enum Prisma. Usado para discriminar templates. */
export const PERFIL_TO_TIPO_VEICULO: Record<PerfilSlug, string> = {
    leve: "LEVE",
    caminhonete: "UTILITARIO",
    caminhao: "CAMINHAO",
    "caminhao-bitruck": "CAMINHAO",      // 🆕 1.5
    "caminhao-conjunto": "CAMINHAO",     // 🆕 1.5
    carreta: "CARRETA",
    "pipa-agua": "CAMINHAO",
    "pipa-comboio": "CAMINHAO",
    onibus: "ONIBUS",
    equipamento: "EQUIPAMENTO",
    empilhadeira: "EQUIPAMENTO",         // 🆕 1.5
    trator: "EQUIPAMENTO",               // 🆕 1.5
    retroescavadeira: "EQUIPAMENTO",     // 🆕 1.5
    guindaste: "EQUIPAMENTO",
};
