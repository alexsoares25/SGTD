/**
 * Template BASE — Laudo Eletromecânico (variante VEIC).
 *
 * v2.0.0 (2026-07-10): os grupos/itens passaram a DERIVAR de ELETRO_SPECS.VEIC
 * (template-spec.ts) — textos LITERAIS do processo real, verificados contra os
 * 54 xlsx da análise comparativa (0 divergências; ver scripts/diff-eletro-corpus.ts).
 * A lista parafraseada anterior (22 grupos inventados) foi removida.
 *
 * Norma: ABNT NBR 14040:2017 + Resolução CONTRAN 14/98.
 */

import type { DocumentTemplate } from "../../../src/modules/documentos/templates/types";
import { ELETRO_SPECS } from "../../../src/modules/documentos/eletro/template-spec";
import type { ChecklistGroup } from "../../../src/modules/documentos/eletro/template-spec";

/**
 * Converte os grupos LITERAIS do template-spec (fonte da verdade, fiel aos 54
 * xlsx reais + Modelo Rev 05) para o formato ChecklistBlock, com ids estáveis
 * derivados do número do grupo e da ordem do item (veic_g12_i03 etc.).
 */
function gruposFieis(grupos: ChecklistGroup[]): Array<{ nome: string; itens: Array<{ id: string; descricao: string }> }> {
    return grupos.map((g, gi) => {
        const num = (g.nome.match(/^(\d+)\./) || [])[1] ?? String(gi + 1);
        return {
            nome: g.nome,
            itens: g.itens.map((texto, ii) => ({
                id: `veic_g${num.padStart(2, "0")}_i${String(ii + 1).padStart(2, "0")}`,
                descricao: texto,
            })),
        };
    });
}

export const ELETRO_TEMPLATE: DocumentTemplate = {
    tipo: "ELETRO",
    versao: "2.0.0",
    nome: "Laudo Eletromecânico (EMS)",
    descricao: "Laudo de inspeção eletromecânica veicular conforme ABNT NBR 14040:2017 e Resolução 14/98 CONTRAN. 30 sistemas (principais e complementares) com itens literais do processo real — fonte: ELETRO_SPECS.VEIC (template-spec.ts).",
    norma: "ABNT NBR 14040:2017",
    blocos: [
        {
            id: "cabecalho",
            tipo: "header",
            obrigatorio: true,
            conteudo: {
                logo: "{{empresa.logoUrl}}",
                titulo: "LAUDO DE INSPEÇÃO ELETROMECÂNICA (EMS)",
                subtitulo: "Conforme ABNT NBR 14040:2017 — Resolução CONTRAN 14/98",
            },
        },
        {
            id: "empresas",
            tipo: "dual_company",
            obrigatorio: true,
            conteudo: {
                tituloEsquerda: "EMPRESA EXECUTORA",
                tituloDireita: "SOLICITANTE",
                camposEsquerda: [
                    { label: "Razão Social:", valor: "{{empresa.razaoSocial}}" },
                    { label: "CNPJ:", valor: "{{empresa.cpfCnpj}}" },
                    { label: "Endereço:", valor: "{{empresa.endereco}}" },
                    { label: "Contato:", valor: "{{empresa.contato}}" },
                ],
                camposDireita: [
                    { label: "Razão Social:", valor: "{{proprietario.nome}}" },
                    { label: "CNPJ:", valor: "{{proprietario.cpfCnpj}}" },
                ],
            },
        },
        {
            id: "veiculo",
            tipo: "vehicle_info",
            obrigatorio: true,
            conteudo: {
                titulo: "IDENTIFICAÇÃO DO VEÍCULO / EQUIPAMENTO",
                campos: [
                    { label: "Placa:", valor: "{{veiculo.placa}}" },
                    { label: "TAG:", valor: "{{veiculo.tag}}" },
                    { label: "Chassi:", valor: "{{veiculo.chassi}}" },
                    { label: "Marca:", valor: "{{veiculo.marca}}" },
                    { label: "Modelo:", valor: "{{veiculo.modelo}}" },
                    { label: "Ano:", valor: "{{veiculo.anoFabricacao}}" },
                    { label: "Cor:", valor: "{{veiculo.cor}}" },
                    { label: "Combustível:", valor: "{{veiculo.combustivel}}" },
                    { label: "Horímetro/Km:", valor: "{{veiculo.kmHorimetro}}" },
                    { label: "Motor:", valor: "{{veiculo.motor}}" },
                ],
            },
        },
        {
            id: "fotos_veiculo",
            tipo: "photo_grid",
            obrigatorio: true,
            conteudo: {
                titulo: "REGISTRO FOTOGRÁFICO DO EQUIPAMENTO",
                colunas: 2,
                slots: [
                    { id: "dianteira", legenda: "Vista Dianteira", obrigatoria: true },
                    { id: "traseira", legenda: "Vista Traseira", obrigatoria: true },
                    { id: "lateral_dir", legenda: "Lateral Direita", obrigatoria: true },
                    { id: "lateral_esq", legenda: "Lateral Esquerda", obrigatoria: true },
                ],
            },
        },
        {
            id: "checklist_principal",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "SISTEMAS PRINCIPAIS E DE SEGURANÇA",
                legenda: { C: "Conforme", NC: "Não Conforme", NA: "Não Aplicável" },
                grupos: gruposFieis(ELETRO_SPECS.VEIC.principais),
            },
        },
        {
            id: "checklist_complementar",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "SISTEMAS E COMPONENTES COMPLEMENTARES",
                legenda: { C: "Conforme", NC: "Não Conforme", NA: "Não Aplicável" },
                grupos: gruposFieis(ELETRO_SPECS.VEIC.complementares),
            },
        },
        {
            id: "laudo_conclusivo",
            tipo: "conclusion",
            obrigatorio: true,
            conteudo: {
                titulo: "LAUDO CONCLUSIVO",
                textoParecer: "Após inspeção dos sistemas principais e complementares conforme ABNT NBR 14040:2017, o veículo {{veiculo.marca}} {{veiculo.modelo}} — placa {{veiculo.placa}} — é considerado {{conclusao.resultado}} para operação. Observações: {{conclusao.observacoes}}",
                camposObrigatorios: ["conclusao.resultado", "conclusao.data"],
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
                        papel: "Responsável Técnico",
                        nome: "{{assinatura.responsavel}}",
                        documento: "CPF: {{assinatura.cpf}}",
                        camposExtras: [{ label: "CREA:", valor: "{{assinatura.crea}}" }],
                    },
                ],
            },
        },
    ],
};
