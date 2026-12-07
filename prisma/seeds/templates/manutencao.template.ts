/**
 * Template BASE — Plano de Manutenção Preventiva
 *
 * Derivado das abas "Plano de Manutenção" encontradas nos PGPs reais
 * (notadamente PGP_AIDEAL PTA JLG 800AJ e PGP_GUIMARAES Pá Retro).
 *
 * Formato: cronograma de 5 intervalos (A, B, C, D, E) com ~30 verificações
 * periódicas cobrindo motor, transmissão, hidráulica, elétrica e segurança.
 *
 * Os intervalos representam múltiplos de km ou horas de operação
 * (ex: A = 2.500 km, B = 5.000 km, C = 10.000 km, D = 20.000 km, E = 40.000 km).
 * O conjunto de intervalos é parametrizado por perfil de veículo.
 */

import type { DocumentTemplate } from "../../../src/modules/documentos/templates/types";
import {
    CRONOGRAMA_ITENS_REAIS,
    CRONOGRAMA_LEGENDA,
    CRONOGRAMA_REVISOES,
} from "./cronograma-real";

/**
 * ⚠️ ESCOPO: este template A–E (por horas/km) corresponde ao formato de
 * EQUIPAMENTOS (PTA JLG, Pá Retro — herdeiro das abas de empilhadeira do corpus).
 * Para VEÍCULOS (ônibus/micro/van/caminhão/picape), o formato real do processo
 * é a matriz de 36 itens × 10 revisões com status I/S/L/A/U —
 * usar `MANUTENCAO_VEICULAR_TEMPLATE` (abaixo), fiel aos 54 xlsx analisados.
 */
export const MANUTENCAO_TEMPLATE: DocumentTemplate = {
    tipo: "MANUTENCAO",
    versao: "1.0.0",
    nome: "Plano de Manutenção Preventiva",
    descricao: "Cronograma de manutenção preventiva em 5 intervalos (A–E) cobrindo verificações periódicas de motor, transmissão, hidráulica, freios e segurança.",
    blocos: [
        {
            id: "cabecalho",
            tipo: "header",
            obrigatorio: true,
            conteudo: {
                logo: "{{empresa.logoUrl}}",
                titulo: "PLANO DE MANUTENÇÃO PREVENTIVA",
                subtitulo: "Cronograma de inspeções e serviços periódicos",
            },
        },
        {
            id: "empresas",
            tipo: "dual_company",
            obrigatorio: true,
            conteudo: {
                tituloEsquerda: "EMPRESA EXECUTORA",
                tituloDireita: "DADOS DO CLIENTE",
                camposEsquerda: [
                    { label: "Razão Social:", valor: "{{empresa.razaoSocial}}" },
                    { label: "CNPJ:", valor: "{{empresa.cpfCnpj}}" },
                    { label: "Contato:", valor: "{{empresa.contato}}" },
                    { label: "E-mail:", valor: "{{empresa.email}}" },
                ],
                camposDireita: [
                    { label: "Empresa:", valor: "{{proprietario.nome}}" },
                    { label: "CNPJ/CPF:", valor: "{{proprietario.cpfCnpj}}" },
                    { label: "Contato:", valor: "{{proprietario.contato}}" },
                ],
            },
        },
        {
            id: "veiculo",
            tipo: "vehicle_info",
            obrigatorio: true,
            conteudo: {
                titulo: "IDENTIFICAÇÃO DO ATIVO",
                campos: [
                    { label: "Marca/Modelo:", valor: "{{veiculo.marca}} {{veiculo.modelo}}" },
                    { label: "Placa:", valor: "{{veiculo.placa}}" },
                    { label: "TAG:", valor: "{{veiculo.tag}}" },
                    { label: "Ano:", valor: "{{veiculo.anoFabricacao}}" },
                    { label: "Série/Chassi:", valor: "{{veiculo.chassi}}" },
                    { label: "Km/Horímetro:", valor: "{{veiculo.kmHorimetro}}" },
                ],
            },
        },
        {
            id: "objetivo",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "OBJETIVO",
                paragrafos: [
                    "Este documento estabelece o plano de manutenção preventiva do ativo, em conformidade com as recomendações do fabricante e as normas técnicas de segurança veicular. A execução pontual destas revisões é determinante para a disponibilidade, segurança e durabilidade do equipamento.",
                    "As revisões estão organizadas em 5 intervalos (A, B, C, D, E), cada um associado a uma faixa de km ou horas de operação. Ao atingir o intervalo, o responsável técnico deve executar todos os itens marcados como aplicáveis para aquele intervalo.",
                ],
            },
        },
        {
            id: "legenda_intervalos",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: "LEGENDA DOS INTERVALOS",
                colunas: ["Código", "Periodicidade", "Descrição"],
                linhas: [
                    ["A", "A cada 2.500 km / 250 h", "Inspeção rápida — verificações visuais e níveis"],
                    ["B", "A cada 5.000 km / 500 h", "Revisão leve — troca de óleo e filtros básicos"],
                    ["C", "A cada 10.000 km / 1.000 h", "Revisão intermediária — filtros, fluidos e regulagens"],
                    ["D", "A cada 20.000 km / 2.000 h", "Revisão completa — inclui transmissão e diferencial"],
                    ["E", "A cada 40.000 km / 4.000 h", "Revisão geral — sistema hidráulico, embreagem, suspensão"],
                ],
            },
        },
        {
            id: "cronograma_geral",
            tipo: "maintenance_schedule",
            obrigatorio: true,
            conteudo: {
                titulo: "CRONOGRAMA DE MANUTENÇÃO PREVENTIVA",
                intervalos: ["A", "B", "C", "D", "E"],
                itens: [
                    // Inspeção visual e testes
                    { descricao: "Inspeção visual geral do veículo", aplicavel: [true, true, true, true, true] },
                    { descricao: "Teste de performance funcional", aplicavel: [true, true, true, true, true] },
                    { descricao: "Verificação de vazamentos", aplicavel: [true, true, true, true, true] },
                    { descricao: "Verificação de ruídos anormais", aplicavel: [true, true, true, true, true] },

                    // Motor
                    { descricao: "Verificação de nível de óleo do motor", aplicavel: [true, true, true, true, true] },
                    { descricao: "Troca de óleo e filtro do motor", aplicavel: [false, true, true, true, true] },
                    { descricao: "Limpeza/substituição do filtro de ar", aplicavel: [false, false, true, true, true] },
                    { descricao: "Troca do filtro de combustível", aplicavel: [false, false, true, true, true] },
                    { descricao: "Inspeção de correias e tensores", aplicavel: [false, true, true, true, true] },
                    { descricao: "Verificação e limpeza de velas/bicos", aplicavel: [false, false, false, true, true] },

                    // Arrefecimento
                    { descricao: "Verificação do nível de arrefecimento", aplicavel: [true, true, true, true, true] },
                    { descricao: "Inspeção de mangueiras do radiador", aplicavel: [false, true, true, true, true] },
                    { descricao: "Troca do fluido de arrefecimento", aplicavel: [false, false, false, false, true] },

                    // Freios
                    { descricao: "Verificação do nível do fluido de freio", aplicavel: [true, true, true, true, true] },
                    { descricao: "Inspeção de pastilhas e discos", aplicavel: [false, true, true, true, true] },
                    { descricao: "Troca do fluido de freio", aplicavel: [false, false, false, true, true] },
                    { descricao: "Regulagem do freio de estacionamento", aplicavel: [false, false, true, true, true] },

                    // Transmissão e diferencial
                    { descricao: "Verificação do nível de óleo da transmissão", aplicavel: [false, true, true, true, true] },
                    { descricao: "Troca do óleo da transmissão", aplicavel: [false, false, false, true, true] },
                    { descricao: "Verificação do nível de óleo do diferencial", aplicavel: [false, true, true, true, true] },
                    { descricao: "Troca do óleo do diferencial", aplicavel: [false, false, false, false, true] },

                    // Suspensão e direção
                    { descricao: "Verificação de fluido da direção hidráulica", aplicavel: [true, true, true, true, true] },
                    { descricao: "Inspeção de amortecedores e molas", aplicavel: [false, false, true, true, true] },
                    { descricao: "Alinhamento e balanceamento", aplicavel: [false, false, false, true, true] },

                    // Elétrico
                    { descricao: "Verificação da bateria e terminais", aplicavel: [true, true, true, true, true] },
                    { descricao: "Teste do sistema de iluminação", aplicavel: [true, true, true, true, true] },
                    { descricao: "Inspeção de chicotes e fusíveis", aplicavel: [false, false, true, true, true] },

                    // Pneus e rodas
                    { descricao: "Calibragem dos pneus", aplicavel: [true, true, true, true, true] },
                    { descricao: "Rodízio de pneus", aplicavel: [false, false, true, true, true] },
                    { descricao: "Verificação de torque das rodas", aplicavel: [true, true, true, true, true] },

                    // Sistema hidráulico (equipamentos)
                    {
                        descricao: "Nível do fluido hidráulico (equipamentos)",
                        aplicavel: [true, true, true, true, true],
                    },
                    {
                        descricao: "Troca do fluido hidráulico (equipamentos)",
                        aplicavel: [false, false, false, false, true],
                    },
                    {
                        descricao: "Inspeção da torre de elevação (equipamentos)",
                        aplicavel: [false, false, true, true, true],
                    },
                ],
            },
        },
        {
            id: "observacoes_gerais",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "OBSERVAÇÕES E RECOMENDAÇÕES",
                paragrafos: [
                    "Os intervalos aqui definidos são referenciais. A depender da severidade da operação (ambiente, carga, poeira, temperatura), os prazos podem ser antecipados pela equipe de manutenção.",
                    "Toda e qualquer substituição ou ajuste deve ser registrado na ficha de manutenção do ativo, com indicação de data, km/hora, peças trocadas e responsável técnico.",
                    "Em caso de não conformidade crítica identificada fora do intervalo previsto, o ativo deve ser imediatamente recolhido para manutenção corretiva.",
                ],
            },
        },
        {
            id: "assinaturas",
            tipo: "signatures",
            obrigatorio: true,
            conteudo: {
                titulo: "RESPONSÁVEL PELO PLANO DE MANUTENÇÃO",
                assinantes: [
                    {
                        papel: "Engenheiro / Responsável Técnico",
                        nome: "{{assinatura.responsavel}}",
                        documento: "CPF: {{assinatura.cpf}}",
                        camposExtras: [{ label: "Registro profissional:", valor: "{{assinatura.crea}}" }],
                    },
                ],
            },
        },
    ],
};

/**
 * Template VEICULAR — Plano de Manutenção Preventiva + Cronograma de Verificação Periódica.
 *
 * FIEL AO PROCESSO REAL: derivado da comparação célula a célula dos 54 xlsx
 * (abas "PLANO DE MANUTENÇÃO PREVENT" + "CONOGRAMA DE VERIFICAÇÃO MARCO",
 * idênticas nos 16 arquivos de ônibus — ver SPEC_LAUDOS_COMPARATIVA/).
 *
 * Estrutura real: identificação propagada + última/próxima manutenção
 * (+365 dias / +30.000 km ônibus · +10.000 km leves — PD-07) + matriz de
 * 36 itens × 10 revisões com status I/S/L/A/U + laudo conclusivo + assinatura.
 * Os status da 1ª revisão vêm pré-preenchidos como no template real (PD-06).
 */
export const MANUTENCAO_VEICULAR_TEMPLATE: DocumentTemplate = {
    tipo: "MANUTENCAO",
    versao: "2.0.0",
    nome: "Plano de Manutenção Preventiva (Veicular)",
    descricao:
        "Plano de manutenção preventiva veicular com cronograma de verificação periódica: 36 itens em 8 grupos × até 10 revisões, status I/S/L/A/U. Fiel ao processo real (corpus 2026).",
    blocos: [
        {
            id: "cabecalho",
            tipo: "header",
            obrigatorio: true,
            conteudo: {
                logo: "{{empresa.logoUrl}}",
                titulo: "PLANO DE MANUTENÇÃO PREVENTIVA",
                subtitulo: "CRONOGRAMA DE VERIFICAÇÃO PERIÓDICA",
            },
        },
        {
            id: "empresas",
            tipo: "dual_company",
            obrigatorio: true,
            conteudo: {
                tituloEsquerda: "EMPRESA EXECUTORA",
                tituloDireita: "PROPRIETÁRIO OU SOLICITANTE",
                camposEsquerda: [
                    { label: "Empresa:", valor: "{{empresa.razaoSocial}}" },
                    { label: "CNPJ:", valor: "{{empresa.cpfCnpj}}" },
                    { label: "Contato:", valor: "{{empresa.contato}}" },
                    { label: "Email:", valor: "{{empresa.email}}" },
                ],
                camposDireita: [
                    { label: "Proprietário ou solicitante:", valor: "{{proprietario.nome}}" },
                    { label: "CNPJ:", valor: "{{proprietario.cpfCnpj}}" },
                    { label: "Contato:", valor: "{{proprietario.contato}}" },
                    { label: "Email:", valor: "{{proprietario.email}}" },
                ],
            },
        },
        {
            id: "veiculo",
            tipo: "vehicle_info",
            obrigatorio: true,
            conteudo: {
                titulo: "VEICULO",
                campos: [
                    { label: "Modelo:", valor: "{{veiculo.modelo}}" },
                    { label: "Marca:", valor: "{{veiculo.marca}}" },
                    { label: "Placa:", valor: "{{veiculo.placa}}" },
                    { label: "Cor:", valor: "{{veiculo.cor}}" },
                    { label: "Ano de fabricação:", valor: "{{veiculo.anoFabricacao}}" },
                    { label: "Nº de ocupantes:", valor: "{{veiculo.ocupantes}}" },
                    { label: "TAG:", valor: "{{veiculo.tag}}" },
                    { label: "Registro:", valor: "{{veiculo.renavam}}" },
                    { label: "Km atual:", valor: "{{veiculo.kmAtual}}" },
                    { label: "Data:", valor: "{{vistoria.data}}" },
                    { label: "Chassi:", valor: "{{veiculo.chassi}}" },
                    { label: "Motor:", valor: "{{veiculo.motor}}" },
                ],
            },
        },
        {
            id: "janela_manutencao",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: "CONTROLE DE MANUTENÇÃO",
                colunas: [
                    "DATA DA ULTIMA MANUTENÇÃO",
                    "DATA PRÓXIMA MANUTENÇÃO",
                    "KM DA MANUTENÇÃO",
                    "KM PRÓXIMA MANUTENÇÃO",
                ],
                linhas: [
                    [
                        "{{manutencao.dataUltima}}",
                        "{{manutencao.dataProxima}}", // DERIVADO: dataUltima + periodicidadeDias (PD-07)
                        "{{manutencao.kmUltima}}",
                        "{{manutencao.kmProxima}}", // DERIVADO: kmUltima + periodicidadeKm (PD-07)
                    ],
                ],
            },
        },
        {
            id: "introducao_cronograma",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "CRONOGRAMA DE VERIFICAÇÃO PERIÓDICA",
                paragrafos: [
                    // Texto literal da linha 7 da aba real
                    "Para garantir a segurança e a condução econômica, o cuidado diário e a revisão periódica são essenciais.",
                ],
            },
        },
        {
            id: "cronograma_veicular",
            tipo: "maintenance_schedule",
            obrigatorio: true,
            conteudo: {
                titulo: "PROXIMA REVISAO COM {{manutencao.kmProxima}} EM {{manutencao.dataProxima}}",
                intervalos: CRONOGRAMA_REVISOES,
                legenda: CRONOGRAMA_LEGENDA,
                itens: CRONOGRAMA_ITENS_REAIS.map((it) => ({
                    descricao: it.descricao,
                    grupo: it.grupo,
                    aplicavel: CRONOGRAMA_REVISOES.map(() => true),
                    statusPorIntervalo: CRONOGRAMA_REVISOES.map((_, i) =>
                        i === 0 ? it.statusPrimeiraRevisao : null,
                    ),
                })),
            },
        },
        {
            id: "observacao_manutencao",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "OBSERVAÇÃO",
                paragrafos: [
                    // Texto literal da linha 48 da aba real (início) + disclaimer padrão (B84 do GERENCIAMENTO)
                    "A manutenção adequada ajudará a assegurar um máximo rendimento, uma maior confiabilidade e uma vida útil mais longa do veículo.",
                    "As informações prestadas no presente laudo são válidas apenas para o momento da realização da vistoria. Neste sentido, a Soares serviços e locação e seus responsáveis técnicos não se responsabilizam por qualquer alteração eventualmente realizada no veículo, após a emissão deste laudo.",
                ],
            },
        },
        {
            id: "laudo_conclusivo",
            tipo: "conclusion",
            obrigatorio: true,
            conteudo: {
                titulo: "LAUDO CONCLUSIVO",
                textoParecer:
                    "Após avaliação no equipamento/veiculo e seus componentes, concluímos que:\n( {{conclusao.plenas}} ) Apresenta plenas condições de operar com eficiência e segurança sem causar riscos de acidentes pessoais, materiais ou ao meio ambiente.\n( {{conclusao.inspecionado}} ) Foi inspeçionado profissional revisado e testado por profissional qualificado.\n( {{conclusao.apto}} ) Está apto para transitar em vias publicas e particulares.\n( {{conclusao.naoApto}} ) Não apresenta plenas condições de operar com eficiência e segurança sem causar riscos de acidentes pessoais, materiais ou ao meio ambiente.\n\n Local/Data: {{vistoria.local}}, {{vistoria.dataExtenso}}",
                camposObrigatorios: ["conclusao.plenas", "vistoria.data"],
            },
        },
        {
            id: "empresa_manutencao",
            tipo: "table",
            obrigatorio: false,
            conteudo: {
                titulo: "EMPRESA RESPONSÁVEL PELA MANUTENÇÃO",
                colunas: ["NOME", "ENDEREÇO", "CNPJ", "CONTATO / RESPONSAVEL", "EMAIL/TELEFONE"],
                linhas: [
                    [
                        "{{oficina.nome}}",
                        "{{oficina.endereco}}",
                        "{{oficina.cnpj}}",
                        "{{oficina.contato}}",
                        "{{oficina.email}}",
                    ],
                ],
            },
        },
        {
            id: "assinaturas",
            tipo: "signatures",
            obrigatorio: true,
            conteudo: {
                titulo: "RESPONSÁVEL PELO PLANO",
                assinantes: [
                    {
                        papel: "Resposável pela inspeção com carimbo", // grafia literal do documento real
                        nome: "{{assinatura.responsavel}}",
                        documento: "CPF: {{assinatura.cpf}}",
                        camposExtras: [{ label: "Registro profissional:", valor: "{{assinatura.crea}}" }],
                    },
                ],
            },
        },
    ],
};
