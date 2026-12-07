/**
 * Template BASE — Ordem de Serviço de Manutenção (OS)
 *
 * Derivado dos modelos de OS anexos aos PGPs da Soares Serviços.
 * A OS é emitida quando o veículo entra em manutenção corretiva
 * ou preventiva programada, com detalhamento de tarefas, peças,
 * mão de obra e custos.
 *
 * Seções fixas:
 *   1. Cabeçalho com Nº OS e data
 *   2. Dados do veículo
 *   3. Tarefas executadas
 *   4. Peças/materiais utilizados
 *   5. Mão de obra
 *   6. Custos adicionais
 *   7. Resumo financeiro
 *   8. Assinaturas
 */

import type { DocumentTemplate } from "../../../src/modules/documentos/templates/types";

export const OS_TEMPLATE: DocumentTemplate = {
    tipo: "OS",
    versao: "1.0.0",
    nome: "Ordem de Serviço de Manutenção",
    descricao: "Documento de registro de serviço de manutenção preventiva ou corretiva, cobrindo tarefas, peças, mão de obra e custos.",
    blocos: [
        {
            id: "cabecalho",
            tipo: "header",
            obrigatorio: true,
            conteudo: {
                logo: "{{empresa.logoUrl}}",
                titulo: "ORDEM DE SERVIÇO DE MANUTENÇÃO",
                subtitulo: "Nº {{os.numero}} — {{os.dataAbertura}}",
            },
        },
        {
            id: "empresas",
            tipo: "dual_company",
            obrigatorio: true,
            conteudo: {
                tituloEsquerda: "OFICINA / EXECUTOR",
                tituloDireita: "CLIENTE / PROPRIETÁRIO",
                camposEsquerda: [
                    { label: "Razão Social:", valor: "{{empresa.razaoSocial}}" },
                    { label: "CNPJ:", valor: "{{empresa.cpfCnpj}}" },
                    { label: "Contato:", valor: "{{empresa.contato}}" },
                    { label: "Endereço:", valor: "{{empresa.endereco}}" },
                ],
                camposDireita: [
                    { label: "Empresa:", valor: "{{proprietario.nome}}" },
                    { label: "CNPJ/CPF:", valor: "{{proprietario.cpfCnpj}}" },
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
                titulo: "DADOS DO VEÍCULO",
                campos: [
                    { label: "Modelo:", valor: "{{veiculo.modelo}}" },
                    { label: "Marca:", valor: "{{veiculo.marca}}" },
                    { label: "Placa:", valor: "{{veiculo.placa}}" },
                    { label: "TAG:", valor: "{{veiculo.tag}}" },
                    { label: "Ano:", valor: "{{veiculo.anoFabricacao}}" },
                    { label: "Chassi:", valor: "{{veiculo.chassi}}" },
                    { label: "Cor:", valor: "{{veiculo.cor}}" },
                    { label: "Km/Horímetro:", valor: "{{veiculo.kmHorimetro}}" },
                    { label: "Combustível:", valor: "{{veiculo.combustivel}}" },
                    { label: "Motor:", valor: "{{veiculo.motor}}" },
                    { label: "Transmissão:", valor: "{{veiculo.transmissao}}" },
                ],
            },
        },
        {
            id: "info_os",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: "INFORMAÇÕES DA OS",
                colunas: ["Campo", "Valor"],
                linhas: [
                    ["Nº da OS", "{{os.numero}}"],
                    ["Tipo de Serviço", "{{os.tipoServico}}"],
                    ["Data de Abertura", "{{os.dataAbertura}}"],
                    ["Data Prevista de Entrega", "{{os.dataPrevista}}"],
                    ["Data de Conclusão", "{{os.dataConclusao}}"],
                    ["Mecânico Responsável", "{{os.mecanicoResponsavel}}"],
                    ["Solicitante", "{{os.solicitante}}"],
                ],
            },
        },
        {
            id: "detalhes_tarefa",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: "DETALHES DA TAREFA EXECUTADA",
                colunas: ["SN", "Tarefa", "Km/Hora", "Tipo", "Observações"],
                linhas: [
                    ["1", "{{tarefas.0.descricao}}", "{{tarefas.0.kmHora}}", "{{tarefas.0.tipo}}", "{{tarefas.0.observacao}}"],
                    ["2", "{{tarefas.1.descricao}}", "{{tarefas.1.kmHora}}", "{{tarefas.1.tipo}}", "{{tarefas.1.observacao}}"],
                    ["3", "{{tarefas.2.descricao}}", "{{tarefas.2.kmHora}}", "{{tarefas.2.tipo}}", "{{tarefas.2.observacao}}"],
                    ["4", "{{tarefas.3.descricao}}", "{{tarefas.3.kmHora}}", "{{tarefas.3.tipo}}", "{{tarefas.3.observacao}}"],
                    ["5", "{{tarefas.4.descricao}}", "{{tarefas.4.kmHora}}", "{{tarefas.4.tipo}}", "{{tarefas.4.observacao}}"],
                ],
            },
        },
        {
            id: "pecas_materiais",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: "PEÇAS E MATERIAIS UTILIZADOS",
                colunas: ["SN", "Descrição", "Quantidade", "Custo Unit.", "Custo Total", "Observações"],
                linhas: [
                    ["1", "{{pecas.0.descricao}}", "{{pecas.0.quantidade}}", "{{pecas.0.custoUnitario}}", "{{pecas.0.custoTotal}}", "{{pecas.0.observacao}}"],
                    ["2", "{{pecas.1.descricao}}", "{{pecas.1.quantidade}}", "{{pecas.1.custoUnitario}}", "{{pecas.1.custoTotal}}", "{{pecas.1.observacao}}"],
                    ["3", "{{pecas.2.descricao}}", "{{pecas.2.quantidade}}", "{{pecas.2.custoUnitario}}", "{{pecas.2.custoTotal}}", "{{pecas.2.observacao}}"],
                    ["4", "{{pecas.3.descricao}}", "{{pecas.3.quantidade}}", "{{pecas.3.custoUnitario}}", "{{pecas.3.custoTotal}}", "{{pecas.3.observacao}}"],
                    ["5", "{{pecas.4.descricao}}", "{{pecas.4.quantidade}}", "{{pecas.4.custoUnitario}}", "{{pecas.4.custoTotal}}", "{{pecas.4.observacao}}"],
                    ["6", "{{pecas.5.descricao}}", "{{pecas.5.quantidade}}", "{{pecas.5.custoUnitario}}", "{{pecas.5.custoTotal}}", "{{pecas.5.observacao}}"],
                ],
            },
        },
        {
            id: "mao_obra",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: "MÃO DE OBRA",
                colunas: ["SN", "Descrição do Serviço", "Código", "Horas", "Custo"],
                linhas: [
                    ["1", "{{maoObra.0.descricao}}", "{{maoObra.0.codigo}}", "{{maoObra.0.horas}}", "{{maoObra.0.custo}}"],
                    ["2", "{{maoObra.1.descricao}}", "{{maoObra.1.codigo}}", "{{maoObra.1.horas}}", "{{maoObra.1.custo}}"],
                    ["3", "{{maoObra.2.descricao}}", "{{maoObra.2.codigo}}", "{{maoObra.2.horas}}", "{{maoObra.2.custo}}"],
                    ["4", "{{maoObra.3.descricao}}", "{{maoObra.3.codigo}}", "{{maoObra.3.horas}}", "{{maoObra.3.custo}}"],
                ],
            },
        },
        {
            id: "custos_adicionais",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: "CUSTOS ADICIONAIS",
                colunas: ["Descrição", "Valor"],
                linhas: [
                    ["{{custosAdicionais.0.descricao}}", "{{custosAdicionais.0.valor}}"],
                    ["{{custosAdicionais.1.descricao}}", "{{custosAdicionais.1.valor}}"],
                    ["{{custosAdicionais.2.descricao}}", "{{custosAdicionais.2.valor}}"],
                ],
            },
        },
        {
            id: "resumo_custos",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: "RESUMO DE CUSTOS",
                colunas: ["Categoria", "Valor (R$)"],
                linhas: [
                    ["Total de Peças e Materiais", "{{resumo.totalPecas}}"],
                    ["Total de Mão de Obra", "{{resumo.totalMaoObra}}"],
                    ["Total de Custos Adicionais", "{{resumo.totalAdicionais}}"],
                    ["Descontos", "{{resumo.descontos}}"],
                    ["VALOR TOTAL DA OS", "{{resumo.total}}"],
                ],
            },
        },
        {
            id: "observacoes",
            tipo: "text",
            obrigatorio: false,
            conteudo: {
                titulo: "OBSERVAÇÕES",
                paragrafos: [
                    "{{os.observacoesGerais}}",
                ],
            },
        },
        {
            id: "laudo_conclusivo",
            tipo: "conclusion",
            obrigatorio: true,
            conteudo: {
                titulo: "ENCERRAMENTO DA ORDEM DE SERVIÇO",
                textoParecer: "Os serviços descritos nesta Ordem de Serviço Nº {{os.numero}} foram executados no veículo {{veiculo.marca}} {{veiculo.modelo}} — placa/TAG {{veiculo.placa}} — em {{os.dataConclusao}}, totalizando R$ {{resumo.total}}. O ativo encontra-se {{conclusao.resultado}} para retorno à operação.",
                camposObrigatorios: ["conclusao.resultado", "os.dataConclusao", "resumo.total"],
            },
        },
        {
            id: "assinaturas",
            tipo: "signatures",
            obrigatorio: true,
            conteudo: {
                titulo: "ASSINATURAS",
                assinantes: [
                    {
                        papel: "Mecânico / Executor",
                        nome: "{{assinatura.mecanico}}",
                        documento: "CPF: {{assinatura.mecanicoCpf}}",
                    },
                    {
                        papel: "Cliente / Proprietário",
                        nome: "{{assinatura.cliente}}",
                        documento: "CPF: {{assinatura.clienteCpf}}",
                    },
                ],
            },
        },
    ],
};
