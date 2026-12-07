/**
 * Template BASE — Laudo Estrutural
 *
 * Derivado da análise do documento LAUDO_ESTRUTURAL (VW Micro Polo Viaggio FR,
 * 49 passageiros). Aplicável principalmente a ônibus e micro-ônibus.
 *
 * Norma base: Resolução CONTRAN + Normas Técnicas de transporte de passageiros
 *
 * Características obrigatórias:
 *  - 2 assinaturas (Técnico + Engenheiro com CREA)
 *  - Nº ART (Anotação de Responsabilidade Técnica)
 *  - Validade do laudo
 *  - 40+ fotos organizadas em 4 seções
 *  - Avaliação de 6 categorias: Externa, Interna, Pintura, Freios, Mecânico, Elétrico
 */

import type { DocumentTemplate } from "../../../src/modules/documentos/templates/types";

export const ESTRUTURAL_TEMPLATE: DocumentTemplate = {
    tipo: "ESTRUTURAL",
    versao: "1.0.0",
    nome: "Laudo Estrutural Veicular",
    descricao: "Laudo técnico estrutural para veículos de transporte de passageiros (ônibus/micro-ônibus). Avalia estrutura externa, interna, pintura, freios, mecânico e elétrico com 40+ fotos documentais e 2 assinaturas técnicas com CREA.",
    norma: "Resolução CONTRAN — Normas Técnicas de Transporte de Passageiros",
    blocos: [
        {
            id: "cabecalho",
            tipo: "header",
            obrigatorio: true,
            conteudo: {
                logo: "{{empresa.logoUrl}}",
                titulo: "LAUDO ESTRUTURAL VEICULAR",
                subtitulo: "Para veículos de transporte de passageiros",
            },
        },
        {
            id: "proprietario",
            tipo: "dual_company",
            obrigatorio: true,
            conteudo: {
                tituloEsquerda: "EMPRESA EXECUTORA",
                tituloDireita: "PROPRIETÁRIO / CONTRATANTE / SOLICITANTE",
                camposEsquerda: [
                    { label: "Razão Social:", valor: "{{empresa.razaoSocial}}" },
                    { label: "CNPJ:", valor: "{{empresa.cpfCnpj}}" },
                    { label: "Endereço:", valor: "{{empresa.endereco}}" },
                    { label: "Contato:", valor: "{{empresa.contato}}" },
                ],
                camposDireita: [
                    { label: "Razão Social:", valor: "{{proprietario.nome}}" },
                    { label: "Nome Fantasia:", valor: "{{proprietario.nomeFantasia}}" },
                    { label: "CNPJ:", valor: "{{proprietario.cpfCnpj}}" },
                    { label: "Endereço:", valor: "{{proprietario.endereco}}" },
                    { label: "Bairro:", valor: "{{proprietario.bairro}}" },
                    { label: "Cidade/UF:", valor: "{{proprietario.cidadeUf}}" },
                    { label: "Responsável:", valor: "{{proprietario.responsavel}}" },
                    { label: "Contato:", valor: "{{proprietario.contato}}" },
                    { label: "E-mail:", valor: "{{proprietario.email}}" },
                ],
            },
        },
        {
            id: "veiculo",
            tipo: "vehicle_info",
            obrigatorio: true,
            conteudo: {
                titulo: "IDENTIFICAÇÃO DO VEÍCULO",
                campos: [
                    { label: "Placa:", valor: "{{veiculo.placa}}" },
                    { label: "Renavam:", valor: "{{veiculo.renavam}}" },
                    { label: "Chassi:", valor: "{{veiculo.chassi}}" },
                    { label: "Nº Motor:", valor: "{{veiculo.motor}}" },
                    { label: "Marca/Modelo:", valor: "{{veiculo.marcaModelo}}" },
                    { label: "Cor:", valor: "{{veiculo.cor}}" },
                    { label: "Tipo:", valor: "{{veiculo.tipo}}" },
                    { label: "Carroceria:", valor: "{{veiculo.carroceria}}" },
                    { label: "Ano Fab/Modelo:", valor: "{{veiculo.anoFabModelo}}" },
                    { label: "Combustível:", valor: "{{veiculo.combustivel}}" },
                    { label: "Potência/Cil.:", valor: "{{veiculo.potencia}}" },
                    { label: "Cap. Passageiros:", valor: "{{veiculo.capacidadePassageiros}}" },
                    { label: "Espécie:", valor: "{{veiculo.especie}}" },
                    { label: "Categoria:", valor: "{{veiculo.categoria}}" },
                    { label: "Nacionalidade:", valor: "{{veiculo.nacionalidade}}" },
                    { label: "Município:", valor: "{{veiculo.municipio}}" },
                    { label: "Km Atual:", valor: "{{veiculo.kmAtual}}" },
                    { label: "Situação:", valor: "{{veiculo.situacao}}" },
                    { label: "Roubo/Furto:", valor: "{{veiculo.rouboFurto}}" },
                    { label: "Últ. Licenciamento:", valor: "{{veiculo.ultimoLicenciamento}}" },
                    { label: "Restrições:", valor: "{{veiculo.restricoes}}" },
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
                    "O presente laudo tem por objetivo avaliar as condições dimensionais, estruturais, de capacidade e de segurança do veículo destinado ao transporte de passageiros, em conformidade com as normas técnicas vigentes.",
                    "A avaliação contempla: estrutura externa (chaparia, colunas, chassi), estrutura interna (bancos, saídas de emergência, revestimento), pintura, sistema de freios, sistema mecânico e sistema elétrico.",
                    "O resultado do laudo é obtido pela verificação individual de cada ponto, classificado como Aprovado (✓), Reprovado (✗) ou com Restrição (⚠).",
                ],
            },
        },
        {
            id: "dados_vistoria",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: "DADOS DA VISTORIA",
                colunas: ["Campo", "Valor"],
                linhas: [
                    ["Analista:", "{{vistoria.analistaNome}}"],
                    ["CPF:", "{{vistoria.analistaCpf}}"],
                    ["Data:", "{{vistoria.data}}"],
                    ["Hora:", "{{vistoria.hora}}"],
                    ["Responsável Técnico:", "{{vistoria.tecnicoNome}}"],
                    ["CREA:", "{{vistoria.tecnicoCrea}}"],
                ],
            },
        },
        {
            id: "fotos_identificacao",
            tipo: "photo_grid",
            obrigatorio: true,
            conteudo: {
                titulo: "FOTOS — IDENTIFICAÇÃO",
                colunas: 3,
                slots: [
                    { id: "placa", legenda: "Placa", obrigatoria: true },
                    { id: "chassi_gravacao", legenda: "Gravação do Chassi", obrigatoria: true },
                    { id: "crlv", legenda: "CRLV", obrigatoria: true },
                    { id: "motor_gravacao", legenda: "Gravação do Motor", obrigatoria: true },
                    { id: "hodometro", legenda: "Hodômetro", obrigatoria: true },
                    { id: "vista_geral", legenda: "Vista Geral", obrigatoria: true },
                ],
            },
        },
        {
            id: "estrutura_externa",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "AVALIAÇÃO — ESTRUTURA EXTERNA",
                legenda: { "✓": "Aprovado", "✗": "Reprovado", "⚠": "Restrição" },
                grupos: [
                    {
                        nome: "Estrutura Externa",
                        itens: [
                            { id: "ext_parabrisas", descricao: "Para-brisas" },
                            { id: "ext_vidro_traseiro", descricao: "Vidro traseiro" },
                            { id: "ext_chaparia", descricao: "Chaparia (amassados, trincas, corrosão)" },
                            { id: "ext_paralamas", descricao: "Paralamas" },
                            { id: "ext_portas", descricao: "Portas (funcionamento, vedação, travas)" },
                            { id: "ext_mancais", descricao: "Mancais e articulações" },
                            { id: "ext_colunas", descricao: "Colunas (A, B, C, D)" },
                            { id: "ext_parachoque_dianteiro", descricao: "Para-choque dianteiro" },
                            { id: "ext_parachoque_traseiro", descricao: "Para-choque traseiro" },
                            { id: "ext_espelhos", descricao: "Espelhos retrovisores" },
                            { id: "ext_limpador", descricao: "Limpador de para-brisa" },
                            { id: "ext_quadro_janelas", descricao: "Quadro de janelas" },
                            { id: "ext_caixa_estepe", descricao: "Caixa do estepe" },
                            { id: "ext_chassi", descricao: "Chassi (integridade estrutural)" },
                            { id: "ext_teto", descricao: "Teto (sem deformações)" },
                        ],
                    },
                ],
            },
        },
        {
            id: "fotos_externa",
            tipo: "photo_grid",
            obrigatorio: true,
            conteudo: {
                titulo: "FOTOS — ESTRUTURA EXTERNA",
                colunas: 3,
                slots: [
                    { id: "foto_ext_frente", legenda: "Frente", obrigatoria: true },
                    { id: "foto_ext_traseira", legenda: "Traseira", obrigatoria: true },
                    { id: "foto_ext_lat_dir", legenda: "Lateral Direita", obrigatoria: true },
                    { id: "foto_ext_lat_esq", legenda: "Lateral Esquerda", obrigatoria: true },
                    { id: "foto_ext_teto", legenda: "Teto", obrigatoria: true },
                    { id: "foto_ext_chassi_dianteiro", legenda: "Chassi Dianteiro", obrigatoria: true },
                    { id: "foto_ext_chassi_traseiro", legenda: "Chassi Traseiro", obrigatoria: true },
                    { id: "foto_ext_parabrisa", legenda: "Para-brisa", obrigatoria: true },
                    { id: "foto_ext_vidro_traseiro", legenda: "Vidro Traseiro", obrigatoria: true },
                    { id: "foto_ext_coluna_a", legenda: "Coluna A", obrigatoria: true },
                    { id: "foto_ext_coluna_b", legenda: "Coluna B", obrigatoria: true },
                    { id: "foto_ext_coluna_c", legenda: "Coluna C", obrigatoria: true },
                    { id: "foto_ext_porta_dianteira", legenda: "Porta Dianteira", obrigatoria: true },
                    { id: "foto_ext_porta_traseira", legenda: "Porta Traseira", obrigatoria: true },
                    { id: "foto_ext_parachoque_d", legenda: "Para-choque Dianteiro", obrigatoria: true },
                    { id: "foto_ext_parachoque_t", legenda: "Para-choque Traseiro", obrigatoria: true },
                    { id: "foto_ext_paralama_d", legenda: "Paralama Dianteiro", obrigatoria: true },
                    { id: "foto_ext_paralama_t", legenda: "Paralama Traseiro", obrigatoria: true },
                ],
            },
        },
        {
            id: "estrutura_interna",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "AVALIAÇÃO — ESTRUTURA INTERNA",
                legenda: { "✓": "Aprovado", "✗": "Reprovado", "⚠": "Restrição" },
                grupos: [
                    {
                        nome: "Estrutura Interna",
                        itens: [
                            { id: "int_degrau", descricao: "Degrau de acesso" },
                            { id: "int_piso", descricao: "Piso" },
                            { id: "int_banco_motorista", descricao: "Banco do motorista" },
                            { id: "int_bancos_passageiros", descricao: "Bancos dos passageiros" },
                            { id: "int_cinto_seguranca", descricao: "Cintos de segurança" },
                            { id: "int_revestimento", descricao: "Revestimento interno" },
                            { id: "int_saida_emergencia", descricao: "Saídas de emergência" },
                            { id: "int_retrovisor_interno", descricao: "Retrovisor interno" },
                            { id: "int_corrimao", descricao: "Corrimão" },
                        ],
                    },
                ],
            },
        },
        {
            id: "fotos_interna",
            tipo: "photo_grid",
            obrigatorio: true,
            conteudo: {
                titulo: "FOTOS — ESTRUTURA INTERNA",
                colunas: 3,
                slots: [
                    { id: "foto_int_degrau", legenda: "Degrau", obrigatoria: true },
                    { id: "foto_int_piso", legenda: "Piso", obrigatoria: true },
                    { id: "foto_int_banco_motorista", legenda: "Banco Motorista", obrigatoria: true },
                    { id: "foto_int_bancos", legenda: "Bancos", obrigatoria: true },
                    { id: "foto_int_cintos", legenda: "Cintos", obrigatoria: true },
                    { id: "foto_int_revestimento", legenda: "Revestimento", obrigatoria: true },
                    { id: "foto_int_saida_emergencia", legenda: "Saída Emergência", obrigatoria: true },
                    { id: "foto_int_retrovisor", legenda: "Retrovisor Interno", obrigatoria: true },
                    { id: "foto_int_corrimao", legenda: "Corrimão", obrigatoria: true },
                ],
            },
        },
        {
            id: "pintura",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "AVALIAÇÃO — PINTURA",
                legenda: { "✓": "Aprovado", "✗": "Reprovado", "⚠": "Restrição" },
                grupos: [
                    {
                        nome: "Pintura",
                        itens: [
                            { id: "pint_lateral_dir", descricao: "Lateral direita" },
                            { id: "pint_lateral_esq", descricao: "Lateral esquerda" },
                            { id: "pint_tampa_porta_mala", descricao: "Tampa do porta-mala" },
                            { id: "pint_capo", descricao: "Capô" },
                            { id: "pint_teto", descricao: "Teto" },
                            { id: "pint_parachoque_dianteiro", descricao: "Para-choque dianteiro" },
                            { id: "pint_parachoque_traseiro", descricao: "Para-choque traseiro" },
                            { id: "pint_paralamas", descricao: "Paralamas" },
                            { id: "pint_identificacao_visual", descricao: "Identificação visual da empresa" },
                            { id: "pint_adesivos", descricao: "Adesivos regulatórios" },
                        ],
                    },
                ],
            },
        },
        {
            id: "fotos_pintura",
            tipo: "photo_grid",
            obrigatorio: true,
            conteudo: {
                titulo: "FOTOS — PINTURA",
                colunas: 2,
                slots: [
                    { id: "foto_pint_lat_dir", legenda: "Lateral Direita", obrigatoria: true },
                    { id: "foto_pint_lat_esq", legenda: "Lateral Esquerda", obrigatoria: true },
                    { id: "foto_pint_frente", legenda: "Frente", obrigatoria: true },
                    { id: "foto_pint_traseira", legenda: "Traseira", obrigatoria: true },
                    { id: "foto_pint_teto", legenda: "Teto", obrigatoria: true },
                    { id: "foto_pint_capo", legenda: "Capô", obrigatoria: true },
                    { id: "foto_pint_parachoque_d", legenda: "Para-choque Dianteiro", obrigatoria: true },
                    { id: "foto_pint_parachoque_t", legenda: "Para-choque Traseiro", obrigatoria: true },
                ],
            },
        },
        {
            id: "freios",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "AVALIAÇÃO — FREIOS",
                legenda: { "✓": "Aprovado", "✗": "Reprovado", "⚠": "Restrição" },
                grupos: [
                    {
                        nome: "Sistema de Freios",
                        itens: [
                            { id: "freio_pedais", descricao: "Pedais" },
                            { id: "freio_pastilhas", descricao: "Pastilhas" },
                            { id: "freio_lonas", descricao: "Lonas" },
                            { id: "freio_estacionamento", descricao: "Freio de estacionamento" },
                            { id: "freio_teste_pe", descricao: "Teste dinâmico — freio de pé" },
                            { id: "freio_teste_estac", descricao: "Teste — freio de estacionamento" },
                        ],
                    },
                ],
            },
        },
        {
            id: "mecanico",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "AVALIAÇÃO — MECÂNICO",
                legenda: { "✓": "Aprovado", "✗": "Reprovado", "⚠": "Restrição" },
                grupos: [
                    {
                        nome: "Sistema Mecânico",
                        itens: [
                            { id: "mec_motor", descricao: "Motor" },
                            { id: "mec_caixa_marcha", descricao: "Caixa de marcha" },
                            { id: "mec_sist_freio", descricao: "Sistema de freio" },
                            { id: "mec_sist_resfriamento", descricao: "Sistema de resfriamento" },
                            { id: "mec_suspensao", descricao: "Suspensão" },
                        ],
                    },
                ],
            },
        },
        {
            id: "eletrico",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "AVALIAÇÃO — ELÉTRICO",
                legenda: { "✓": "Aprovado", "✗": "Reprovado", "⚠": "Restrição" },
                grupos: [
                    {
                        nome: "Sistema Elétrico",
                        itens: [
                            { id: "elet_iluminacao_interna", descricao: "Iluminação interna" },
                            { id: "elet_farois_lanternas", descricao: "Faróis e lanternas" },
                            { id: "elet_iluminacao_lateral", descricao: "Iluminação lateral" },
                            { id: "elet_iluminacao_superior", descricao: "Iluminação superior" },
                            { id: "elet_bateria", descricao: "Bateria e alternador" },
                        ],
                    },
                ],
            },
        },
        {
            id: "resumo",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: "RESUMO DO LAUDO",
                colunas: ["Identificação", "Estrutura", "Pintura", "Mec./Elét."],
                linhas: [
                    ["{{resumo.identificacao}}", "{{resumo.estrutura}}", "{{resumo.pintura}}", "{{resumo.mecanicoEletrico}}"],
                ],
            },
        },
        {
            id: "laudo_conclusivo",
            tipo: "conclusion",
            obrigatorio: true,
            conteudo: {
                titulo: "CONCLUSÃO",
                textoParecer: "O veículo {{veiculo.marcaModelo}} — placa {{veiculo.placa}} — após inspeção estrutural completa conforme metodologia SGDT e normas de transporte de passageiros, é considerado {{conclusao.resultado}}. Anotação de Responsabilidade Técnica — ART Nº: {{conclusao.numeroArt}}. Data do laudo: {{conclusao.data}}. Validade: {{conclusao.validade}}.",
                camposObrigatorios: [
                    "conclusao.resultado",
                    "conclusao.numeroArt",
                    "conclusao.data",
                    "conclusao.validade",
                ],
            },
        },
        {
            id: "observacoes",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "OBSERVAÇÕES",
                paragrafos: [
                    "Este laudo foi elaborado com base nas condições encontradas no momento da vistoria e reflete o estado técnico do veículo nessa data específica. Eventos supervenientes, avarias, reparos ou uso inadequado podem alterar as condições avaliadas.",
                    "O laudo tem validade conforme especificado na seção CONCLUSÃO e deve ser renovado dentro do prazo estipulado.",
                ],
            },
        },
        {
            id: "assinaturas",
            tipo: "signatures",
            obrigatorio: true,
            conteudo: {
                titulo: "RESPONSÁVEIS TÉCNICOS",
                assinantes: [
                    {
                        papel: "Técnico Responsável",
                        nome: "{{assinatura.tecnicoNome}}",
                        documento: "CPF: {{assinatura.tecnicoCpf}}",
                    },
                    {
                        papel: "Engenheiro Responsável",
                        nome: "{{assinatura.engenheiroNome}}",
                        documento: "CREA: {{assinatura.engenheiroCrea}}",
                        camposExtras: [{ label: "ART Nº:", valor: "{{conclusao.numeroArt}}" }],
                    },
                ],
            },
        },
    ],
};
