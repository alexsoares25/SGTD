/**
 * Template — Checklist de Inspeção de Pneus.
 *
 * Documento separado do PGP — é a inspeção operacional rápida emitida
 * semanalmente/mensalmente, focada em verificar TWI, calibragem, válvulas,
 * estado das rodas. Não substitui o PGP (que é técnico-anual), complementa.
 *
 * Cadência típica:
 *  - Semanal (rota Anglo)
 *  - Mensal (IDMC — Inspeção Documental Mensal de Cliente — H3M HTM-053)
 *  - Diária (operação crítica — caminhão pipa NLZ-554 com produtos perigosos)
 *
 * Variantes por perfil compartilham a estrutura mas sobrescrevem `posicoes`
 * dos pneus na tabela TWI (5 leve / 7 ônibus / 10-13 caminhão).
 */

import type { DocumentTemplate, TemplateBlock } from "../../../src/modules/documentos/templates/types";
import type { PerfilSlug } from "./pgp-variants";

interface PerfilCheckConfig {
    slug: PerfilSlug;
    label: string;
    posicoes: string[];
}

const PERFIS_CHECK: Record<PerfilSlug, PerfilCheckConfig> = {
    leve: {
        slug: "leve",
        label: "Veículo Leve",
        posicoes: ["DIANTEIRO ESQUERDO", "DIANTEIRO DIREITO", "TRASEIRO ESQUERDO", "TRASEIRO DIREITO", "ESTEPE"],
    },
    caminhonete: {
        slug: "caminhonete",
        label: "Caminhonete / Utilitário",
        posicoes: ["DIANTEIRO ESQUERDO", "DIANTEIRO DIREITO", "TRASEIRO ESQUERDO", "TRASEIRO DIREITO", "ESTEPE"],
    },
    caminhao: {
        slug: "caminhao",
        label: "Caminhão",
        posicoes: [
            "DIANTEIRO ESQUERDO", "DIANTEIRO DIREITO",
            "TRASEIRO 1º EIXO ESQUERDO INTERNO", "TRASEIRO 1º EIXO ESQUERDO EXTERNO",
            "TRASEIRO 1º EIXO DIREITO INTERNO", "TRASEIRO 1º EIXO DIREITO EXTERNO",
            "TRASEIRO 2º EIXO ESQUERDO INTERNO", "TRASEIRO 2º EIXO ESQUERDO EXTERNO",
            "TRASEIRO 2º EIXO DIREITO INTERNO", "TRASEIRO 2º EIXO DIREITO EXTERNO",
            "ESTEPE",
        ],
    },
    carreta: {
        slug: "carreta",
        label: "Carreta",
        posicoes: [
            "DIANTEIRO ESQUERDO", "DIANTEIRO DIREITO",
            "TRASEIRO 1º EIXO ESQUERDO INTERNO", "TRASEIRO 1º EIXO ESQUERDO EXTERNO",
            "TRASEIRO 1º EIXO DIREITO INTERNO", "TRASEIRO 1º EIXO DIREITO EXTERNO",
            "TRASEIRO 2º EIXO ESQUERDO INTERNO", "TRASEIRO 2º EIXO ESQUERDO EXTERNO",
            "TRASEIRO 2º EIXO DIREITO INTERNO", "TRASEIRO 2º EIXO DIREITO EXTERNO",
            "TRASEIRO 3º EIXO ESQUERDO", "TRASEIRO 3º EIXO DIREITO",
            "ESTEPE",
        ],
    },
    "pipa-agua": {
        slug: "pipa-agua",
        label: "Caminhão Pipa (água)",
        posicoes: [
            "DIANTEIRO ESQUERDO", "DIANTEIRO DIREITO",
            "TRASEIRO 1º EIXO ESQUERDO INTERNO", "TRASEIRO 1º EIXO ESQUERDO EXTERNO",
            "TRASEIRO 1º EIXO DIREITO INTERNO", "TRASEIRO 1º EIXO DIREITO EXTERNO",
            "TRASEIRO 2º EIXO ESQUERDO INTERNO", "TRASEIRO 2º EIXO ESQUERDO EXTERNO",
            "TRASEIRO 2º EIXO DIREITO INTERNO", "TRASEIRO 2º EIXO DIREITO EXTERNO",
            "ESTEPE",
        ],
    },
    "pipa-comboio": {
        slug: "pipa-comboio",
        label: "Caminhão Comboio (combustível)",
        posicoes: [
            "DIANTEIRO ESQUERDO", "DIANTEIRO DIREITO",
            "TRASEIRO 1º EIXO ESQUERDO INTERNO", "TRASEIRO 1º EIXO ESQUERDO EXTERNO",
            "TRASEIRO 1º EIXO DIREITO INTERNO", "TRASEIRO 1º EIXO DIREITO EXTERNO",
            "TRASEIRO 2º EIXO ESQUERDO INTERNO", "TRASEIRO 2º EIXO ESQUERDO EXTERNO",
            "TRASEIRO 2º EIXO DIREITO INTERNO", "TRASEIRO 2º EIXO DIREITO EXTERNO",
            "ESTEPE",
        ],
    },
    onibus: {
        slug: "onibus",
        label: "Ônibus / Micro-ônibus / Van",
        posicoes: [
            "DIANTEIRO ESQUERDO", "DIANTEIRO DIREITO",
            "TRASEIRO ESQUERDO INTERNO", "TRASEIRO ESQUERDO EXTERNO",
            "TRASEIRO DIREITO INTERNO", "TRASEIRO DIREITO EXTERNO",
            "ESTEPE",
        ],
    },
    equipamento: {
        slug: "equipamento",
        label: "Equipamento Pesado",
        posicoes: ["DIANTEIRO ESQUERDO", "DIANTEIRO DIREITO", "TRASEIRO ESQUERDO", "TRASEIRO DIREITO"],
    },
    empilhadeira: {
        slug: "empilhadeira",
        label: "Empilhadeira Industrial",
        posicoes: ["DIANTEIRO ESQUERDO", "DIANTEIRO DIREITO", "TRASEIRO ESQUERDO", "TRASEIRO DIREITO"],
    },
    trator: {
        slug: "trator",
        label: "Trator Agrícola",
        posicoes: ["DIANTEIRO ESQUERDO", "DIANTEIRO DIREITO", "TRASEIRO ESQUERDO", "TRASEIRO DIREITO"],
    },
    retroescavadeira: {
        slug: "retroescavadeira",
        label: "Retroescavadeira / Pá Carregadeira",
        posicoes: ["DIANTEIRO ESQUERDO", "DIANTEIRO DIREITO", "TRASEIRO ESQUERDO", "TRASEIRO DIREITO"],
    },
    "caminhao-bitruck": {
        slug: "caminhao-bitruck",
        label: "Caminhão Bitruck (6x2/8x4)",
        posicoes: [
            "DIANTEIRO ESQUERDO", "DIANTEIRO DIREITO",
            "TRASEIRO 1º EIXO ESQUERDO INTERNO", "TRASEIRO 1º EIXO ESQUERDO EXTERNO",
            "TRASEIRO 1º EIXO DIREITO INTERNO", "TRASEIRO 1º EIXO DIREITO EXTERNO",
            "TRASEIRO 2º EIXO ESQUERDO INTERNO", "TRASEIRO 2º EIXO ESQUERDO EXTERNO",
            "TRASEIRO 2º EIXO DIREITO INTERNO", "TRASEIRO 2º EIXO DIREITO EXTERNO",
            "ESTEPE",
        ],
    },
    "caminhao-conjunto": {
        slug: "caminhao-conjunto",
        label: "Conjunto Cavalo + Semi-reboque",
        posicoes: [
            "DIANTEIRO ESQUERDO (CAVALO)", "DIANTEIRO DIREITO (CAVALO)",
            "TRASEIRO 1º EIXO ESQUERDO INTERNO", "TRASEIRO 1º EIXO ESQUERDO EXTERNO",
            "TRASEIRO 1º EIXO DIREITO INTERNO", "TRASEIRO 1º EIXO DIREITO EXTERNO",
            "TRASEIRO 2º EIXO ESQUERDO INTERNO", "TRASEIRO 2º EIXO ESQUERDO EXTERNO",
            "TRASEIRO 2º EIXO DIREITO INTERNO", "TRASEIRO 2º EIXO DIREITO EXTERNO",
            "REBOQUE EIXO 1 ESQUERDO INTERNO", "REBOQUE EIXO 1 ESQUERDO EXTERNO",
            "REBOQUE EIXO 1 DIREITO INTERNO", "REBOQUE EIXO 1 DIREITO EXTERNO",
            "ESTEPE",
        ],
    },
    guindaste: {
        slug: "guindaste",
        label: "Guindaste / Plataforma Elevatória",
        posicoes: ["DIANTEIRO ESQUERDO", "DIANTEIRO DIREITO", "TRASEIRO ESQUERDO", "TRASEIRO DIREITO"],
    },
};

/**
 * Constrói o checklist de pneus para um perfil específico.
 * Estrutura: cabeçalho + dados do veículo + 26 itens de revisão semanal/diária + tabela TWI por posição + conclusão.
 */
export function buildChecklistPneusTemplate(perfilSlug: PerfilSlug): DocumentTemplate {
    const config = PERFIS_CHECK[perfilSlug];
    if (!config) {
        throw new Error(`Perfil desconhecido para checklist de pneus: ${perfilSlug}`);
    }

    // Tabela TWI: cabeçalho + linhas dinâmicas por posição.
    // Os campos {{...}} são preenchidos no momento da inspeção pelo formulário.
    const linhasTwi: string[][] = config.posicoes.map((pos, i) => [
        pos,
        `{{twi.${i}.valor}}`, // valor em mm
        `{{twi.${i}.escala}}`, // % calculado: 1.6/valor
        `{{twi.${i}.observacao}}`,
    ]);

    const blocos: TemplateBlock[] = [
        {
            id: "cabecalho",
            tipo: "header",
            obrigatorio: true,
            conteudo: {
                logo: "{{empresa.logoUrl}}",
                titulo: "CHECKLIST DE INSPEÇÃO DE PNEUS",
                subtitulo: "Verificação operacional periódica — segurança e conformidade",
            },
        },
        {
            id: "empresas",
            tipo: "dual_company",
            obrigatorio: true,
            conteudo: {
                tituloEsquerda: "EMPRESA EXECUTORA",
                tituloDireita: "PROPRIETÁRIO",
                camposEsquerda: [
                    { label: "Razão Social:", valor: "{{empresa.razaoSocial}}" },
                    { label: "CNPJ:", valor: "{{empresa.cpfCnpj}}" },
                    { label: "Contato:", valor: "{{empresa.contato}}" },
                ],
                camposDireita: [
                    { label: "Empresa:", valor: "{{proprietario.nome}}" },
                    { label: "CNPJ/CPF:", valor: "{{proprietario.cpfCnpj}}" },
                ],
            },
        },
        {
            id: "veiculo",
            tipo: "vehicle_info",
            obrigatorio: true,
            conteudo: {
                titulo: "DADOS DO VEÍCULO",
                campos: [
                    { label: "Modelo:", valor: "{{veiculo.modelo}}" },
                    { label: "Marca:", valor: "{{veiculo.marca}}" },
                    { label: "Placa:", valor: "{{veiculo.placa}}" },
                    { label: "TAG:", valor: "{{veiculo.tag}}" },
                    { label: "Km Atual:", valor: "{{veiculo.kmAtual}}" },
                    { label: "Data da Inspeção:", valor: "{{inspecao.data}}" },
                ],
            },
        },
        {
            id: "requisitos_minimos",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: "REQUISITOS MÍNIMOS",
                colunas: ["Item", "Descrição", "Dados"],
                linhas: [
                    ["A", "Especificações técnicas (parafuso, porca, rodas, pneus, calibragem)", "Parafuso/Torque: {{veiculo.torquePadrao}} | Porca: {{veiculo.porca}} | Aro: {{veiculo.aro}} | Pneus: {{veiculo.pneuMedida}} | Calibragem: {{veiculo.pressao.dianteiraSemCarga}}"],
                    ["B", "Pressão de trabalho — sem carga", "{{veiculo.pressao.dianteiraSemCarga}} (D) / {{veiculo.pressao.traseiraSemCarga}} (T)"],
                    ["B", "Pressão de trabalho — com carga", "{{veiculo.pressao.dianteiraComCarga}} (D) / {{veiculo.pressao.traseiraComCarga}} (T)"],
                    ["C", "Plano de gerenciamento (alinhamento/balanceamento)", "Alinhamento: 10.000 km | Balanceamento: 10.000 km"],
                ],
            },
        },
        {
            id: "verificacao_pneus",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "VERIFICAÇÃO DOS PNEUS",
                legenda: { OK: "Conforme", NC: "Não Conforme", OBS: "Observação" },
                grupos: [
                    {
                        nome: "Inspeção Geral",
                        itens: [
                            { id: "modelo_pneus", descricao: "Modelo dos pneus" },
                            { id: "dimensoes", descricao: "Dimensões (medida)" },
                            { id: "desenho", descricao: "Desenho — simétrico" },
                            { id: "marca", descricao: "Marca dos pneus" },
                            { id: "validade", descricao: "Validade (DOT — máx. 5 anos)" },
                            { id: "recapeado", descricao: "Recapeado (não permitido)" },
                            { id: "perda_tracao", descricao: "Perda de tração nas rodas" },
                            { id: "vibracoes", descricao: "Vibrações e barulhos durante o transporte" },
                            { id: "problemas_suspensao", descricao: "Problemas na suspensão" },
                            { id: "desgaste_irregular", descricao: "Desgaste irregular dos pneus" },
                            { id: "calibragem_dianteira", descricao: "Calibragem dianteira" },
                            { id: "calibragem_traseira", descricao: "Calibragem traseira" },
                            { id: "rachaduras_aro", descricao: "Rachaduras no aro" },
                            { id: "valvulas", descricao: "Estado das válvulas" },
                            { id: "twi", descricao: "Indicador TWI (Tread Wear Indicator)" },
                            { id: "cortes_laterais", descricao: "Cortes na banda lateral" },
                            { id: "amassados_roda", descricao: "Amassados ou trincas na roda" },
                            { id: "falta_parafusos", descricao: "Falta de parafusos de roda" },
                            { id: "padronizacao", descricao: "Pneus iguais (medida e fabricante)" },
                            { id: "indicador_porca", descricao: "Indicadores de porca solta" },
                            { id: "torque_parafusos", descricao: "Torqueamento dos parafusos" },
                            { id: "hernias_bolhas", descricao: "Hérnias ou bolhas" },
                            { id: "cordoneis", descricao: "Cortes com exposição dos cordonéis" },
                            { id: "separacao_banda", descricao: "Separação da banda de rodagem" },
                            { id: "perda_ar", descricao: "Amassamentos com perda de ar" },
                            { id: "trincas", descricao: "Existência de trincas" },
                            { id: "corrosao", descricao: "Corrosão acentuada" },
                        ],
                    },
                ],
            },
        },
        {
            id: "twi_por_posicao",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: `MEDIÇÃO TWI POR POSIÇÃO (${config.posicoes.length} pneus)`,
                colunas: ["Posição", "Valor (mm)", "Escala (%)", "Observação"],
                linhas: linhasTwi,
            },
        },
        {
            id: "regra_twi",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "ESCALA TWI — REGRA DE INTERPRETAÇÃO",
                paragrafos: [
                    "Limite mínimo legal de banda de rodagem: 1.6 mm (Resolução CONTRAN 558/80).",
                    "Escala (1.6 ÷ valor medido em mm):",
                    "• 0% a 50% → OK (substituição não necessária no momento)",
                    "• 51% a 80% → ATENÇÃO (planejar substituição em até 3 meses)",
                    "• 81% a 100% → SUBSTITUIÇÃO RECOMENDADA imediatamente",
                ],
            },
        },
        {
            id: "conclusao",
            tipo: "conclusion",
            obrigatorio: true,
            conteudo: {
                titulo: "CONCLUSÃO DA INSPEÇÃO",
                textoParecer:
                    "O sistema de rodagem do veículo {{veiculo.marca}} {{veiculo.modelo}} placa/TAG {{veiculo.placa}} foi inspecionado em {{inspecao.data}} e encontra-se {{conclusao.resultado}} para operação, de acordo com as normas do manual do fabricante.",
                camposObrigatorios: ["conclusao.resultado", "conclusao.data", "conclusao.local"],
            },
        },
        {
            id: "responsabilidade",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "RESPONSABILIDADE PELA INSPEÇÃO",
                paragrafos: [
                    "As informações prestadas no presente checklist são válidas apenas para o momento da realização da vistoria. Neste sentido, a Soares Serviços e Locação e seus responsáveis técnicos não se responsabilizam por qualquer alteração eventualmente realizada no veículo após a emissão deste laudo.",
                ],
            },
        },
        {
            id: "assinaturas",
            tipo: "signatures",
            obrigatorio: true,
            conteudo: {
                titulo: "RESPONSÁVEL PELA INSPEÇÃO",
                assinantes: [
                    {
                        papel: "Vistoriador Técnico",
                        nome: "{{assinatura.responsavel}}",
                        documento: "CPF: {{assinatura.cpf}}",
                    },
                ],
            },
        },
    ];

    return {
        tipo: "CHECKLIST",
        versao: "1.0.0",
        nome: `Checklist de Inspeção de Pneus — ${config.label}`,
        descricao: `Checklist operacional de inspeção de pneus (${config.posicoes.length} posições). Cadência típica: semanal / mensal IDMC. Mede TWI, calibragem, válvulas, estado das rodas.`,
        blocos,
    };
}
