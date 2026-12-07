/**
 * Template BASE — Checklist Mecânico de Inspeção
 *
 * Derivado da análise das abas "Check List Mecânico" encontradas nos PGPs reais
 * da Soares Serviços (notadamente no DGRANEL DGT-136 e L200 CAPTURA).
 *
 * Cobre 12 grupos mecânicos com ~91 itens e formato OK/NC/NA/COM.
 * Este laudo é o mais usado no dia-a-dia como inspeção rápida de manutenção.
 */

import type { DocumentTemplate } from "../../../src/modules/documentos/templates/types";

export const CHECKLIST_TEMPLATE: DocumentTemplate = {
    tipo: "CHECKLIST",
    versao: "1.0.0",
    nome: "Checklist de Inspeção Mecânica",
    descricao: "Checklist padrão de inspeção mecânica cobrindo 12 sistemas do veículo (elétrico, motor, freios, transmissão, etc). Formato OK/NC/NA/COM conforme padrão Soares.",
    blocos: [
        {
            id: "cabecalho",
            tipo: "header",
            obrigatorio: true,
            conteudo: {
                logo: "{{empresa.logoUrl}}",
                titulo: "CHECKLIST DE INSPEÇÃO MECÂNICA",
                subtitulo: "Relatório de verificação periódica de sistemas veiculares",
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
                titulo: "IDENTIFICAÇÃO DO VEÍCULO",
                campos: [
                    { label: "Marca/Modelo:", valor: "{{veiculo.marca}} {{veiculo.modelo}}" },
                    { label: "Placa:", valor: "{{veiculo.placa}}" },
                    { label: "TAG:", valor: "{{veiculo.tag}}" },
                    { label: "Ano:", valor: "{{veiculo.anoFabricacao}}" },
                    { label: "Chassi:", valor: "{{veiculo.chassi}}" },
                    { label: "Cor:", valor: "{{veiculo.cor}}" },
                    { label: "Km/Horímetro:", valor: "{{veiculo.kmHorimetro}}" },
                    { label: "Combustível:", valor: "{{veiculo.combustivel}}" },
                ],
            },
        },
        {
            id: "sistema_eletrico",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "1. SISTEMA ELÉTRICO",
                legenda: {
                    OK: "Conforme",
                    NC: "Não Conforme",
                    NA: "Não Aplicável",
                    COM: "Comentário",
                },
                grupos: [
                    {
                        nome: "Sistema Elétrico",
                        itens: [
                            { id: "se_bateria_estado", descricao: "Estado da bateria (terminais, fixação, carga)" },
                            { id: "se_alternador", descricao: "Alternador e regulador de voltagem" },
                            { id: "se_motor_partida", descricao: "Motor de partida" },
                            { id: "se_chicotes", descricao: "Chicotes e conexões elétricas" },
                            { id: "se_fusiveis", descricao: "Caixa de fusíveis e relés" },
                            { id: "se_iluminacao_ext", descricao: "Iluminação externa (faróis, lanternas, setas)" },
                            { id: "se_iluminacao_int", descricao: "Iluminação interna e painel" },
                            { id: "se_buzina", descricao: "Buzina funcional" },
                            { id: "se_limpador", descricao: "Limpador e lavador de para-brisas" },
                        ],
                    },
                ],
            },
        },
        {
            id: "cabine_estrutura",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "2. CABINE / ESTRUTURA",
                legenda: { OK: "Conforme", NC: "Não Conforme", NA: "Não Aplicável", COM: "Comentário" },
                grupos: [
                    {
                        nome: "Cabine e Estrutura",
                        itens: [
                            { id: "ce_parachoques", descricao: "Para-choques dianteiro e traseiro" },
                            { id: "ce_capo", descricao: "Capô, tampas e dobradiças" },
                            { id: "ce_portas", descricao: "Portas, maçanetas e fechaduras" },
                            { id: "ce_vidros", descricao: "Vidros (integridade e funcionamento)" },
                            { id: "ce_retrovisores", descricao: "Retrovisores externos e internos" },
                            { id: "ce_bancos", descricao: "Bancos e cintos de segurança" },
                            { id: "ce_painel", descricao: "Painel e instrumentação" },
                            { id: "ce_ventilacao", descricao: "Ventilação e ar-condicionado" },
                            { id: "ce_pintura", descricao: "Estado da pintura e lataria" },
                        ],
                    },
                ],
            },
        },
        {
            id: "motor",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "3. MOTOR",
                legenda: { OK: "Conforme", NC: "Não Conforme", NA: "Não Aplicável", COM: "Comentário" },
                grupos: [
                    {
                        nome: "Motor",
                        itens: [
                            { id: "mt_oleo_nivel", descricao: "Nível e estado do óleo do motor" },
                            { id: "mt_vazamentos", descricao: "Vazamentos de óleo ou fluidos" },
                            { id: "mt_correias", descricao: "Correias e tensores" },
                            { id: "mt_mangueiras", descricao: "Mangueiras e abraçadeiras" },
                            { id: "mt_filtro_ar", descricao: "Filtro de ar" },
                            { id: "mt_filtro_oleo", descricao: "Filtro de óleo" },
                            { id: "mt_velas_bicos", descricao: "Velas / bicos injetores" },
                            { id: "mt_ruidos", descricao: "Ruídos anormais em funcionamento" },
                            { id: "mt_temperatura", descricao: "Temperatura de operação" },
                        ],
                    },
                ],
            },
        },
        {
            id: "sistema_combustivel",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "4. SISTEMA DE COMBUSTÍVEL",
                legenda: { OK: "Conforme", NC: "Não Conforme", NA: "Não Aplicável", COM: "Comentário" },
                grupos: [
                    {
                        nome: "Sistema de Combustível",
                        itens: [
                            { id: "sc_tanque", descricao: "Tanque de combustível (estado e fixação)" },
                            { id: "sc_linhas", descricao: "Linhas e conexões de combustível" },
                            { id: "sc_filtro", descricao: "Filtro de combustível" },
                            { id: "sc_bomba", descricao: "Bomba de combustível" },
                            { id: "sc_vazamentos", descricao: "Vazamentos no sistema" },
                            { id: "sc_tampa", descricao: "Tampa e respiro do tanque" },
                        ],
                    },
                ],
            },
        },
        {
            id: "sistema_arrefecimento",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "5. SISTEMA DE ARREFECIMENTO",
                legenda: { OK: "Conforme", NC: "Não Conforme", NA: "Não Aplicável", COM: "Comentário" },
                grupos: [
                    {
                        nome: "Sistema de Arrefecimento",
                        itens: [
                            { id: "sa_radiador", descricao: "Radiador (aletas e limpeza)" },
                            { id: "sa_nivel_agua", descricao: "Nível de água/fluido de arrefecimento" },
                            { id: "sa_vazamentos", descricao: "Vazamentos no sistema" },
                            { id: "sa_mangueiras", descricao: "Mangueiras do radiador" },
                            { id: "sa_ventoinha", descricao: "Ventoinha e termostato" },
                            { id: "sa_reservatorio", descricao: "Reservatório de expansão" },
                            { id: "sa_tampa_radiador", descricao: "Tampa do radiador" },
                        ],
                    },
                ],
            },
        },
        {
            id: "sistema_freios",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "6. SISTEMA DE FREIOS",
                legenda: { OK: "Conforme", NC: "Não Conforme", NA: "Não Aplicável", COM: "Comentário" },
                grupos: [
                    {
                        nome: "Sistema de Freios",
                        itens: [
                            { id: "sf_pedal", descricao: "Pedal de freio (curso e firmeza)" },
                            { id: "sf_freio_mao", descricao: "Freio de estacionamento" },
                            { id: "sf_pastilhas", descricao: "Pastilhas / lonas (desgaste)" },
                            { id: "sf_discos_tambores", descricao: "Discos / tambores de freio" },
                            { id: "sf_fluido_nivel", descricao: "Nível do fluido de freio" },
                            { id: "sf_mangueiras", descricao: "Mangueiras e tubulações" },
                            { id: "sf_cilindro_mestre", descricao: "Cilindro mestre" },
                            { id: "sf_abs", descricao: "Sistema ABS (se equipado)" },
                            { id: "sf_teste_eficiencia", descricao: "Teste prático de eficiência" },
                        ],
                    },
                ],
            },
        },
        {
            id: "caixa_mudancas",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "7. CAIXA DE MUDANÇAS",
                legenda: { OK: "Conforme", NC: "Não Conforme", NA: "Não Aplicável", COM: "Comentário" },
                grupos: [
                    {
                        nome: "Transmissão",
                        itens: [
                            { id: "cm_engates", descricao: "Engates e trocas de marcha" },
                            { id: "cm_oleo_nivel", descricao: "Nível de óleo da caixa" },
                            { id: "cm_vazamentos", descricao: "Vazamentos na caixa" },
                            { id: "cm_embreagem", descricao: "Embreagem (ponto e curso)" },
                            { id: "cm_ruidos", descricao: "Ruídos anormais" },
                            { id: "cm_coxins", descricao: "Coxins de fixação" },
                        ],
                    },
                ],
            },
        },
        {
            id: "diferencial",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "8. DIFERENCIAL",
                legenda: { OK: "Conforme", NC: "Não Conforme", NA: "Não Aplicável", COM: "Comentário" },
                grupos: [
                    {
                        nome: "Diferencial e Eixos",
                        itens: [
                            { id: "df_oleo_nivel", descricao: "Nível de óleo do diferencial" },
                            { id: "df_vazamentos", descricao: "Vazamentos no diferencial" },
                            { id: "df_ruidos", descricao: "Ruídos anormais" },
                            { id: "df_cardan", descricao: "Cardã e cruzetas" },
                            { id: "df_semi_eixos", descricao: "Semi-eixos e juntas homocinéticas" },
                            { id: "df_coifas", descricao: "Coifas (estado de vedação)" },
                        ],
                    },
                ],
            },
        },
        {
            id: "suspensao_direcao",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "9. SUSPENSÃO E DIREÇÃO",
                legenda: { OK: "Conforme", NC: "Não Conforme", NA: "Não Aplicável", COM: "Comentário" },
                grupos: [
                    {
                        nome: "Suspensão e Direção",
                        itens: [
                            { id: "sd_volante_folga", descricao: "Folga do volante" },
                            { id: "sd_caixa_direcao", descricao: "Caixa de direção" },
                            { id: "sd_terminais", descricao: "Terminais e pivôs" },
                            { id: "sd_amortecedores", descricao: "Amortecedores" },
                            { id: "sd_molas", descricao: "Molas e feixes" },
                            { id: "sd_buchas", descricao: "Buchas da suspensão" },
                            { id: "sd_bandeja", descricao: "Bandejas e braços" },
                            { id: "sd_barra_estab", descricao: "Barra estabilizadora" },
                            { id: "sd_fluido_direcao", descricao: "Fluido da direção hidráulica" },
                            { id: "sd_alinhamento", descricao: "Alinhamento e balanceamento" },
                        ],
                    },
                ],
            },
        },
        {
            id: "sistema_rodagem",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "10. SISTEMA DE RODAGEM",
                legenda: { OK: "Conforme", NC: "Não Conforme", NA: "Não Aplicável", COM: "Comentário" },
                grupos: [
                    {
                        nome: "Pneus, Rodas e Rolamentos",
                        itens: [
                            { id: "sr_pneus_desgaste", descricao: "Desgaste dos pneus (TWI)" },
                            { id: "sr_pneus_pressao", descricao: "Pressão de inflagem" },
                            { id: "sr_rodas_aros", descricao: "Rodas e aros (trincas, amassados)" },
                            { id: "sr_parafusos", descricao: "Parafusos e porcas de roda" },
                            { id: "sr_rolamentos", descricao: "Rolamentos das rodas" },
                            { id: "sr_estepe", descricao: "Pneu estepe e fixação" },
                        ],
                    },
                ],
            },
        },
        {
            id: "chassis_estrutura",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "11. CHASSIS / ESTRUTURA",
                legenda: { OK: "Conforme", NC: "Não Conforme", NA: "Não Aplicável", COM: "Comentário" },
                grupos: [
                    {
                        nome: "Chassis e Estrutura",
                        itens: [
                            { id: "ch_longarinas", descricao: "Longarinas e travessas" },
                            { id: "ch_solda", descricao: "Soldas e reparos estruturais" },
                            { id: "ch_corrosao", descricao: "Sinais de corrosão" },
                            { id: "ch_fixacoes", descricao: "Fixações de componentes" },
                            { id: "ch_escapamento", descricao: "Sistema de escapamento" },
                            { id: "ch_quinta_roda", descricao: "Quinta roda / engate (se equipado)" },
                        ],
                    },
                ],
            },
        },
        {
            id: "documentos",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "12. DOCUMENTOS",
                legenda: { OK: "Conforme", NC: "Não Conforme", NA: "Não Aplicável", COM: "Comentário" },
                grupos: [
                    {
                        nome: "Documentação Veicular",
                        itens: [
                            { id: "dc_crlv", descricao: "CRLV atualizado" },
                            { id: "dc_licenciamento", descricao: "Licenciamento em dia" },
                            { id: "dc_ipva", descricao: "IPVA quitado" },
                            { id: "dc_seguro", descricao: "Seguro obrigatório (DPVAT)" },
                            { id: "dc_manual", descricao: "Manual do proprietário" },
                            { id: "dc_ficha_manutencao", descricao: "Ficha de manutenção em dia" },
                        ],
                    },
                ],
            },
        },
        {
            id: "laudo_conclusivo",
            tipo: "conclusion",
            obrigatorio: true,
            conteudo: {
                titulo: "PARECER TÉCNICO E CONCLUSÃO",
                textoParecer: "Após a inspeção detalhada dos 12 sistemas mecânicos do veículo {{veiculo.marca}} {{veiculo.modelo}} — placa/TAG {{veiculo.placa}} — o avaliador técnico emite parecer {{conclusao.resultado}} para operação, com {{conclusao.totalNC}} não conformidades registradas. As pendências devem ser sanadas conforme prazos e recomendações indicados nas observações.",
                camposObrigatorios: ["conclusao.resultado", "conclusao.data", "conclusao.observacoes"],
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
                        papel: "Inspetor Técnico",
                        nome: "{{assinatura.responsavel}}",
                        documento: "CPF: {{assinatura.cpf}}",
                    },
                ],
            },
        },
    ],
};
