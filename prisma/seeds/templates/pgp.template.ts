/**
 * Template BASE — PGP (Plano de Gerenciamento de Pneus)
 *
 * Derivado da análise dos PGPs reais da Soares Serviços:
 *  - PGP_AIDEAL (PTA JLG 800AJ)
 *  - PGP_CAPTURA (L200 Triton)
 *  - PGP_DGRANEL (DGT-136)
 *  - PGP_GUIMARAES (Pá Retroescavadeira)
 *  - PGP_NLZ395 (Micro-ônibus)
 *  - PGP_TOURO (FIAT Toro Freed T270 AT6)
 *
 * Cobre TODAS as seções fixas com os textos técnicos completos extraídos dos XLSX.
 * Variações por perfil de veículo (leve, caminhao, pipa, equipamento, onibus) são
 * aplicadas pelos arquivos `pgp-{perfil}.template.ts` que estendem este template.
 */

import type { DocumentTemplate } from "../../../src/modules/documentos/templates/types";

export const PGP_TEMPLATE: DocumentTemplate = {
    tipo: "PGP",
    versao: "2.1.0",
    nome: "Plano de Gerenciamento de Pneus (PGP)",
    descricao: "Laudo técnico de gerenciamento de pneus conforme requisitos de segurança veicular. Versão 2.1.0 inclui blocos descobertos via engenharia reversa de PDFs de produção: reaperto (km/horas), identificação de danos detalhada, marcador documental, e suporte a multi-veículo, multi-eixo e lastro líquido.",
    blocos: [
        // ── 0. MARKER (selo documental) ────────────────────────────────────
        {
            id: "marker_oficial",
            tipo: "marker",
            obrigatorio: false,
            conteudo: {
                texto: "[OFFICIAL]#",
                estilo: "discreto",
            },
        },

        // ── 1. CABEÇALHO ──────────────────────────────────────────────────
        {
            id: "cabecalho",
            tipo: "header",
            obrigatorio: true,
            conteudo: {
                logo: "{{empresa.logoUrl}}",
                titulo: "PLANO DE GERENCIAMENTO DE PNEUS",
                subtitulo: "Documento técnico conforme Resolução CONTRAN 14/98",
            },
        },

        // ── 2. EMPRESAS (Prestador + Proprietário) ────────────────────────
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
                    { label: "E-mail:", valor: "{{empresa.email}}" },
                    { label: "Endereço:", valor: "{{empresa.endereco}}" },
                ],
                camposDireita: [
                    { label: "Empresa:", valor: "{{proprietario.nome}}" },
                    { label: "CNPJ/CPF:", valor: "{{proprietario.cpfCnpj}}" },
                    { label: "Endereço:", valor: "{{proprietario.endereco}}" },
                    { label: "Contato:", valor: "{{proprietario.contato}}" },
                    { label: "E-mail:", valor: "{{proprietario.email}}" },
                ],
            },
        },

        // ── 3. DADOS DO VEÍCULO ───────────────────────────────────────────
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
                    { label: "Ano de Fabricação:", valor: "{{veiculo.anoFabricacao}}" },
                    { label: "Chassi:", valor: "{{veiculo.chassi}}" },
                    { label: "Motor:", valor: "{{veiculo.motor}}" },
                    { label: "Cor:", valor: "{{veiculo.cor}}" },
                    { label: "Km/Horímetro:", valor: "{{veiculo.kmAtual}}" },
                    { label: "Nº de Ocupantes:", valor: "{{veiculo.numeroOcupantes}}" },
                    { label: "Registro:", valor: "{{veiculo.registro}}" },
                ],
            },
        },

        // ── 4. OBJETIVO ───────────────────────────────────────────────────
        {
            id: "objetivo",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "OBJETIVO",
                paragrafos: [
                    'Realizar a substituição ou efetuar o rodízio dos pneus de acordo com o plano de gerenciamento e desgaste das bandas de rodagem é essencial para garantir a segurança e o desempenho adequado do veículo. Durante esta manutenção, é crucial verificar a presença dos indicadores de desgaste na banda de rodagem dos pneus, os quais são identificados pela marca "TWI" ou "A" moldada na parede lateral de cada pneu.',
                    "Além disso, é importante inspecionar os pneus em busca de desgaste desigual, como o desgaste excessivo em um dos lados da banda de rodagem. Caso seja identificado tal desgaste, é aconselhável agir adequadamente para corrigir ou substituir os pneus afetados.",
                    "No caso de ausência do rodízio dos pneus, é crucial verificar as condições da reserva de pneu temporariamente, incluindo a pressão do mesmo. A manutenção adequada desses componentes contribui significativamente para a durabilidade e eficiência do sistema de pneus do veículo.",
                    "Em situações em que os indicadores de desgaste da banda de rodagem tornam-se visíveis em um dos pneus, é imperativo substituir os pneus afetados imediatamente. Essa medida é vital para garantir a aderência adequada à estrada e evitar riscos relacionados à segurança veicular. O cuidado regular com os pneus é fundamental para promover uma condução segura e prolongar a vida útil desses componentes essenciais do veículo.",
                ],
            },
        },

        // ── 5. PRESSÃO DE INFLAGEM ────────────────────────────────────────
        {
            id: "pressao_inflagem",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: "PRESSÃO DE INFLAGEM DO PNEU",
                colunas: ["Descrição", "Pressão"],
                linhas: [
                    ["Para pneus dianteiros sem carga", "{{veiculo.pressao.dianteiraSemCarga}}"],
                    ["Para pneus dianteiros com carga", "{{veiculo.pressao.dianteiraComCarga}}"],
                    ["Para pneus traseiros sem carga", "{{veiculo.pressao.traseiraSemCarga}}"],
                    ["Para pneus traseiros com carga", "{{veiculo.pressao.traseiraComCarga}}"],
                    ["Estepe", "{{veiculo.pressao.estepe}}"],
                ],
            },
        },

        // ── 6. DADOS TÉCNICOS DOS PNEUS (instalados) ──────────────────────
        {
            id: "dados_tecnicos_pneus",
            tipo: "tire_data",
            obrigatorio: true,
            conteudo: {
                titulo: "DADOS TÉCNICOS DOS PNEUS INSTALADOS",
                // Posições padrão para perfis leves. Caminhão/carreta sobrescrevem.
                posicoes: ["D-ESQ", "D-DIR", "T-ESQ", "T-DIR", "ESTEPE"],
                camposPorPneu: ["marca", "modelo", "medida", "dot", "torque"],
                incluirPressao: true,
            },
        },

        // ── 7. RODÍZIO DE PNEUS ───────────────────────────────────────────
        {
            id: "rodizio",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "RODÍZIO DE PNEUS",
                paragrafos: [
                    "Sempre que realizar o rodízio deve alinhar e balancear.",
                    "Recomenda-se que o rodízio dos pneus seja feito aproximadamente a cada 10.000 km ou 6 meses para equalizar o desgaste e aumentar a vida útil dos pneus.",
                ],
            },
        },

        // ── 8. INFORMAÇÕES DE SEGURANÇA ───────────────────────────────────
        {
            id: "seguranca_geral",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "INFORMAÇÕES SOBRE A SEGURANÇA",
                paragrafos: [
                    "Antes de longas viagens e, de qualquer forma, a cada 1000 km, aproximadamente, controlar a pressão dos pneus, incluindo a eventual roda sobressalente. Efetuar o controle com os pneus frios.",
                    "A — pressão normal: banda de rodagem gasta de modo uniforme.",
                    "B — pressão insuficiente: banda de rodagem particularmente gasta nas bordas.",
                    "C — pressão excessiva: banda de rodagem particularmente gasta no centro.",
                ],
            },
        },

        // ── 9. VERIFICAÇÃO DIÁRIA — 8 ITENS DE SEGURANÇA ──────────────────
        {
            id: "seguranca_diaria",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "VERIFICAÇÃO DIÁRIA DOS PNEUS — SEGURANÇA E DESEMPENHO EM FOCO",
                paragrafos: [
                    "Substituir o pneu sempre que: os indicadores da banda de rodagem estiverem aparentes em um dos pneus; houver danos como cortes, rachaduras ou trincas que exponham o pneu, ou ainda dilatação que indique danos internos; um pneu esvaziar repetidamente ou não permitir o reparo adequado à dimensão ou localização de um corte ou outros danos.",
                    "1. Não deixe ninguém montar ou desmontar pneus sem treinamento adequado.",
                    "2. Nunca sente ou fique na frente de um conjunto de pneu e aro que está sendo preenchido com ar. Use um mandril de encaixe e certifique-se de que a mangueira seja longa o suficiente para permitir que a pessoa que enche o pneu fique ao lado, não na frente ou atrás do conjunto.",
                    "3. Verifique os componentes do aro periodicamente quanto a rachaduras causadas por fadiga. Substitua todos os componentes rachados, muito gastos, danificados e fortemente enferrujados.",
                    "4. Não tente, sob nenhuma circunstância, retrabalhar, soldar, aquecer ou soldar quaisquer componentes do aro que estejam rachados, quebrados ou danificados. Substitua por peças novas ou peças que não estejam danificadas, do mesmo tamanho, tipo e fabricação.",
                    "5. Limpe os aros e pinte novamente para interromper os efeitos prejudiciais da corrosão. Tenha muito cuidado para limpar toda a sujeira e ferrugem da calha do anel trava — isso é importante para prender o anel de trava em sua posição correta.",
                    "6. Certifique-se de que as peças corretas estão sendo montadas. Se você não tiver certeza sobre o encaixe adequado do aro e das peças da roda, consulte um especialista em rodas e aros.",
                    "7. Não assente os anéis batendo com um martelo enquanto o pneu estiver cheio de ar pressurizado. Não bata em um conjunto pneu/aro cheio ou parcialmente cheio com um martelo. Não sobrecarregue os aros.",
                    "8. Coloque o pneu em uma gaiola de segurança ao encher com ar.",
                ],
            },
        },

        // ── 10. INSPEÇÃO DE AROS E RODAS — TABELA DE PROBLEMAS ────────────
        {
            id: "tabela_problemas_aros",
            tipo: "table",
            obrigatorio: true,
            conteudo: {
                titulo: "INSPEÇÃO DE AROS E RODAS",
                colunas: ["Tipo de Problema", "Descrição", "Perigo", "O que fazer"],
                linhas: [
                    ["Deformidades", "Amassados, trincas, rachaduras, empenamentos", "Podem causar perda de pressão dos pneus, instabilidade do veículo e até mesmo acidentes graves.", "Substituir a roda por uma nova."],
                    ["Fixação", "Porcas ou parafusos soltos, danificados ou com torque incorreto", "Podem fazer a roda se soltar durante a condução, levando a perda de controle e acidentes graves.", "Apertar com torque correto usando torquímetro. Substituir peças danificadas."],
                    ["Pneus sem câmara", "Aro inadequado ou sujo", "Pode causar perda de pressão e comprometer a segurança.", "Utilizar o aro recomendado pelo fabricante. Manter o aro limpo antes da montagem."],
                    ["Danos irreparáveis", "Rachaduras, trincas, soldas", "Não podem ser reparados — sério risco à segurança.", "Substituir a roda por uma nova."],
                    ["Corrosão", "Ferrugem e oxidação", "Pode reduzir a espessura do material e comprometer a resistência.", "Verificar pintura anticorrosiva a cada troca de pneu. Remover ferrugem e reaplicar pintura."],
                    ["Porcas e parafusos", "Danificados, faltando ou com óleo", "Podem fazer a roda se soltar.", "Substituir peças danificadas/faltantes. Manter livres de óleo."],
                    ["Aperto das rodas", "Torque incorreto", "Pode fazer a roda se soltar.", "Apertar com torque correto usando torquímetro."],
                ],
            },
        },

        // ── 11. INSPEÇÃO VISUAL DE AROS (Checklist) ───────────────────────
        {
            id: "inspecao_aros",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "INSPEÇÃO VISUAL DE AROS E RODAS",
                legenda: { C: "Conforme", NC: "Não Conforme", NA: "Não Aplicável" },
                grupos: [
                    {
                        nome: "Inspeção Visual",
                        itens: [
                            { id: "limpeza_estado_geral", descricao: "Limpeza e estado geral" },
                            { id: "parafusos_fixacao", descricao: "Parafusos de fixação" },
                            { id: "porcas_arruelas", descricao: "Porcas e arruelas" },
                            { id: "aneis_trava", descricao: "Anéis de trava (se houver)" },
                            { id: "trincas_amassados", descricao: "Trincas ou amassados" },
                            { id: "valvulas_tampas", descricao: "Válvulas e tampas" },
                            { id: "corrosao_pintura", descricao: "Corrosão / pintura anticorrosiva" },
                        ],
                    },
                ],
            },
        },

        // ── 12. RECOMENDAÇÕES SOBRE MONTAGEM DE VÁLVULAS ──────────────────
        {
            id: "valvulas_borracha",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "MONTAGEM DE VÁLVULAS DE BORRACHA (Snap-In)",
                paragrafos: [
                    "A área de inserção da válvula deve ser sempre lubrificada (água com sabão ou lubrificante de borracha específico) para ajudar nas operações de montagem e reduzir a possibilidade de danificar a válvula.",
                    "Recomenda-se a aplicação de uma força na direção do eixo do orifício da válvula durante a montagem para evitar entortar a haste. Também é recomendável usar uma ferramenta de montagem de válvula de pneu apropriada.",
                    "Uma válvula deve ser considerada devidamente assentada quando todo o anel indicador, se presente, tenha passado através do orifício da válvula do aro sem danos ou arranhões.",
                    "Em caso de troca de pneus, é altamente recomendável substituir toda a válvula.",
                ],
            },
        },
        {
            id: "valvulas_metalicas",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "MONTAGEM DE VÁLVULAS DE FIXAÇÃO METÁLICA",
                paragrafos: [
                    "A superfície do aro ao redor do orifício da válvula deve ser plana e sem danos para permitir o devido suporte da porca e vedação.",
                    "Aplique na porca o torque recomendado pelo manual do fabricante usando um torquímetro.",
                    "Use cuidadosamente uma chave de fenda e outras ferramentas duras para evitar danos profundos no revestimento da válvula/porca.",
                    "Use apenas o núcleo de válvula de substituição apropriado.",
                    "Certifique-se sempre de que as tampas estão instaladas nas hastes das válvulas. As tampas ajudam a proteger a haste e o núcleo contra contaminação.",
                    "Consulte o manual do fabricante da válvula no caso de válvulas TPMS (metálicas ou emborrachadas).",
                ],
            },
        },

        // ── 13. VERIFICAÇÃO DIÁRIA — Checklist de Pneus ───────────────────
        {
            id: "verificacao_diaria",
            tipo: "checklist",
            obrigatorio: true,
            conteudo: {
                titulo: "VERIFICAÇÃO DIÁRIA DOS PNEUS",
                legenda: { C: "Conforme", NC: "Não Conforme", OBS: "Observação" },
                grupos: [
                    {
                        nome: "Verificação de Pneus e Rodas",
                        itens: [
                            { id: "calibragem", descricao: "Calibragem dos pneus" },
                            { id: "twi", descricao: "Indicador TWI (Tread Wear Indicator)" },
                            { id: "banda_lateral", descricao: "Não conformidades na banda lateral do pneu" },
                            { id: "amassados_roda", descricao: "Amassados ou trincas na roda" },
                            { id: "falta_parafusos", descricao: "Falta de parafusos de roda" },
                            { id: "padronizacao", descricao: "Medidas e fabricantes dos pneus são iguais?" },
                            { id: "indicador_porca", descricao: "Indicadores de porcas ou trava-rodas" },
                            { id: "torque_parafusos", descricao: "Torqueamento dos parafusos de roda" },
                            { id: "porca_solta", descricao: "Indicador de porca solta" },
                            { id: "desgaste_banda", descricao: "Desgaste da banda de rodagem" },
                            { id: "fixacao_aros", descricao: "Estado geral e fixação das rodas/aros desmontáveis" },
                            { id: "estado_geral", descricao: "Estado geral dos pneus" },
                            { id: "hernias_bolhas", descricao: "Existência de hérnias ou bolhas" },
                            { id: "cortes_quebras", descricao: "Cortes ou quebras com exposição dos cordonéis" },
                            { id: "separacao_banda", descricao: "Separação da banda de rodagem" },
                            { id: "perda_ar", descricao: "Amassamentos que comprometam a fixação ou ocasionem perda de ar" },
                            { id: "trincas", descricao: "Existência de trincas" },
                            { id: "corrosao", descricao: "Corrosão acentuada" },
                        ],
                    },
                ],
            },
        },

        // ── 14. GERENCIAMENTO DE TORQUE ───────────────────────────────────
        {
            id: "gerenciamento_torque",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "GERENCIAMENTO DE TORQUE",
                paragrafos: [
                    "Gerenciar e controlar os valores de torque nas roscas e parafusos, em aspecto de manutenção, garante que todos utilizem as mesmas informações e a segurança de todos os colaboradores e envolvidos.",
                    "1) Executar o plano de aplicação de torque nas seguintes situações: troca e/ou rodízio de pneus; detecções de desalinhamento das pontas, danos estruturais ou perda do dispositivo de segurança de indicador de porca solta.",
                    "2) Realizar os torques apenas para roscas secas (livres de óleo e corrosão).",
                    "3) Aplicar torque conforme especificações técnicas das rodas — neste veículo: {{veiculo.torquePadrao}}.",
                    "Periodicamente, inspecione visualmente as porcas das rodas. Se notar alguma visivelmente afrouxada, isso é um indicador direto de que a manutenção é necessária. É importante agir rapidamente — a condução com porcas soltas pode ser perigosa e levar a danos ao veículo ou a acidentes.",
                ],
            },
        },

        // ── 15. VERIFICAÇÃO DO TOQUE (PROCEDIMENTO 10 PASSOS) ─────────────
        {
            id: "verificacao_toque",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "VERIFICAÇÃO DO TOQUE DE RODA",
                paragrafos: [
                    "A verificação do toque de roda em veículos leves e pesados é crucial para garantir a segurança e o desempenho do veículo.",
                    "1. Certifique-se de ter as ferramentas apropriadas: macaco, chave de roda, medidor de pressão de pneus e o manual do veículo.",
                    "2. Estacione o veículo em uma superfície plana e segura.",
                    "3. Desligue o veículo e acione o freio de estacionamento.",
                    "4. Identifique a roda a ser verificada — siga uma ordem lógica para garantir que todas sejam verificadas.",
                    "5. Levante o veículo com o macaco — certifique-se de que esteja adequadamente apoiado e seguro.",
                    "6. Remova a roda usando a chave de roda.",
                    "7. Verifique o toque colocando um calibrador ou medidor de folga entre a superfície da roda e o disco/tambor de freio. O medidor não deve ser forçado e deve mover-se livremente.",
                    "8. Consulte as especificações do fabricante para o toque recomendado dessa roda.",
                    "9. Ajuste o toque se necessário, conforme orientações do fabricante (geralmente envolve adicionar/remover espaçadores ou ajustar a posição das pastilhas).",
                    "10. Recoloque a roda e aperte as porcas com o torque recomendado pelo fabricante.",
                ],
            },
        },

        // ── 16. REAPERTO DE PORCAS (km ou horas, conforme medidor do veículo) ─
        {
            id: "reaperto_porcas",
            tipo: "reaperto_table",
            obrigatorio: true,
            conteudo: {
                titulo: "REAPERTO DE PORCAS — VERIFICAÇÕES PERIÓDICAS",
                itens: [
                    {
                        descricao: "Porcas de fixação das rodas",
                        primeiraVerificacaoKm: 50,
                        segundaVerificacaoKm: 1000,
                        primeiraVerificacaoHoras: 50,
                        segundaVerificacaoHoras: 250,
                    },
                    {
                        descricao: "Porcas de fixação dos grampos U dos feixes de molas",
                        primeiraVerificacaoKm: 1000,
                        segundaVerificacaoKm: 5000,
                        condicional: {
                            tipoVeiculo: ["CAMINHAO", "CARRETA", "SEMI_REBOQUE", "ONIBUS"],
                        },
                    },
                ],
            },
        },

        // ── 17. IDENTIFICAÇÃO DE DANOS (lista detalhada) ──────────────────
        {
            id: "identificacao_danos",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "IDENTIFICAÇÃO DE DANOS — CHECKLIST OPERACIONAL",
                paragrafos: [
                    "Deve-se verificar os danos mais comuns listados a seguir, entre outros:",
                    "• Rachaduras, ferrugem ou qualquer outra avaria nos componentes do aro.",
                    "• Condições da tampa de válvula.",
                    "• Estado da válvula.",
                    "• Desgaste do ombro do pneu.",
                    "• Desgaste da banda de rodagem.",
                    "• Amassamento da roda.",
                    "• Vazamento de ar.",
                    "• Cortes laterais (profundidade/gravidade).",
                    "• Cortes na banda de rodagem.",
                    "• Presença de pedras ou vergalhões presos entre os sulcos.",
                    "• Desalinhamento convergente ou divergente.",
                    "• Cambagem (camber) fora de especificação.",
                    "• Rachaduras ou quebras na roda.",
                ],
            },
        },

        // ── 18. COMPLEMENTOS (Alinhamento / Balanceamento) ────────────────
        {
            id: "complementos",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "COMPLEMENTOS — ALINHAMENTO E BALANCEAMENTO",
                paragrafos: [
                    "Torque dos parafusos da roda: {{veiculo.torquePadrao}}.",
                    "Válvulas / Bicos dos Pneus: quando submetidas a pressões mais fortes, as válvulas se deterioram por envelhecimento e pela ação da força centrífuga.",
                    "Serviços de Alinhamento: necessário para um desgaste uniforme do pneu, aumentando a durabilidade. Caster: 1°44' ±30' (erro direito-esquerdo <30'). Camber: 0°23' ±30' (erro direito-esquerdo <30'). Convergência: 0°05' ±5'.",
                    "Serviços de Balanceamento: necessário para um desgaste uniforme do pneu, aumentando a durabilidade.",
                    "Verificar a pressão de ar nos pneus quando abastecer o veículo ou semanalmente. Adaptar sempre a pressão ao tipo de superestrutura do veículo e à carga no eixo. Não use o valor especificado para a carga máxima se o veículo não estiver nesta condição.",
                ],
            },
        },

        // ── 18b. RACHADURAS / TWI / SIMETRIA (subdivisão da inspeção) ─────
        {
            id: "rachaduras_twi_simetria",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "RACHADURAS, TWI E SIMETRIA",
                paragrafos: [
                    "Rachaduras: examine os pneus cuidadosamente em busca de rachaduras na banda de rodagem, nas laterais e na área do calço. Rachaduras podem indicar danos estruturais e precisam de atenção imediata.",
                    "TWI (Tread Wear Indicator): localize os indicadores de desgaste do pneu, pequenas saliências de borracha na banda de rodagem. Se o pneu estiver nivelado com esses indicadores, é hora de trocá-lo. A profundidade mínima legalmente admissível é 1,6 mm (CONTRAN 558/80).",
                    "Simetria: observe se os pneus estão com desgaste uniforme. Desgaste irregular pode indicar problemas de alinhamento ou balanceamento — corrigir com profissional qualificado.",
                ],
            },
        },

        // ── 17. CRONOGRAMA DE REVISÃO PREVENTIVA ──────────────────────────
        {
            id: "cronograma_preventiva",
            tipo: "maintenance_schedule",
            obrigatorio: true,
            conteudo: {
                titulo: "CRONOGRAMA DE REVISÃO PREVENTIVA",
                intervalos: ["A", "B", "C", "D", "E"],
                itens: [
                    { descricao: "Calibragem", aplicavel: [true, true, true, true, true] },
                    { descricao: "Rodízio de pneus", aplicavel: [false, true, false, true, false] },
                    { descricao: "Balanceamento", aplicavel: [false, false, true, false, true] },
                    { descricao: "Alinhamento", aplicavel: [false, false, true, false, true] },
                    { descricao: "Inspeção de aros e rodas", aplicavel: [true, true, true, true, true] },
                    { descricao: "Verificação de torque", aplicavel: [true, true, true, true, true] },
                    { descricao: "Inspeção de válvulas", aplicavel: [true, true, true, true, true] },
                    { descricao: "Inspeção visual TWI", aplicavel: [true, true, true, true, true] },
                ],
            },
        },

        // ── 18. VIDA ÚTIL / GARANTIA ──────────────────────────────────────
        {
            id: "vida_util",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "VIDA ÚTIL E PRAZO DE GARANTIA",
                paragrafos: [
                    "Qualquer pneu com mais de 6 anos deverá ser verificado por um técnico qualificado, mesmo que tenha sido raramente usado ou não haja danos evidentes.",
                    "Garantia de fábrica: 5 anos contra defeito de fabricação (verificar fabricante).",
                ],
            },
        },

        // ── 19. SUBSTITUIÇÃO DAS RODAS ────────────────────────────────────
        {
            id: "substituicao_rodas",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "SUBSTITUIÇÃO DAS RODAS",
                paragrafos: [
                    "Substitua uma roda que esteja empenada, trincada ou excessivamente corroída. Caso contrário, o pneu poderá se separar da roda ou causar perda de controle da dirigibilidade.",
                    "Ao fazer o rodízio, reparar ou trocar os pneus, verifique se as porcas das rodas continuam apertadas após dirigir 50 km.",
                ],
            },
        },

        // ── 20. ATENÇÃO ───────────────────────────────────────────────────
        {
            id: "atencao_substituicao",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "ATENÇÃO — PRECAUÇÕES NA SUBSTITUIÇÃO",
                paragrafos: [
                    "Ao inspecionar ou substituir os pneus observe as precauções abaixo para evitar acidentes. A negligência poderá resultar em danos aos componentes do conjunto de tração, bem como características perigosas de manuseio, que poderão causar acidentes com ferimentos graves ou fatais.",
                    "• Não instale pneus de fabricação, modelos ou padrões de banda de rodagem diferentes. Além disso, não instale pneus com desgastes de banda de rodagem diferentes.",
                    "• Use somente pneus nas dimensões recomendadas.",
                    "• Não instale pneus radiais, diagonais cintados ou diagonais simultaneamente.",
                    "• Não use pneus que tenham sido usados em outro veículo.",
                    "• Não use pneus se você não conhecer a condição de uso anterior.",
                ],
            },
        },

        // ── 21. NOTA — DIRIGIR EM PISTAS NÃO PAVIMENTADAS ─────────────────
        {
            id: "pistas_nao_pavimentadas",
            tipo: "text",
            obrigatorio: false,
            conteudo: {
                titulo: "NOTA — DIRIGIR EM PISTAS NÃO PAVIMENTADAS",
                paragrafos: [
                    "Esteja especialmente atento ao dirigir em pistas com superfícies não pavimentadas ou com buracos. Estas condições poderão causar perda da pressão de ar dos pneus, reduzindo a capacidade de aderência. Além disso, dirigir em pistas não pavimentadas poderá danificar os pneus, rodas e a carroçaria do veículo.",
                    "1. Reduza a velocidade — para reagir rapidamente a obstáculos.",
                    "2. Mantenha distância segura dos outros veículos — pedras chutadas e poeira atrapalham a visão.",
                    "3. Ajuste a pressão dos pneus conforme manual — é comum reduzir um pouco para melhorar a tração.",
                    "4. Fique atento a poças de água — podem esconder buracos.",
                    "5. Use tração nas quatro rodas (se disponível) — melhora tração e controle.",
                    "6. A segurança é prioridade — sempre dirija com atenção e cautela.",
                ],
            },
        },

        // ── 22. DESCARTE DE PNEUS ─────────────────────────────────────────
        {
            id: "descarte_pneus",
            tipo: "text",
            obrigatorio: true,
            conteudo: {
                titulo: "DESCARTE DE PNEUS",
                paragrafos: [
                    "Todo pneu retirado de algum equipamento deverá ser avaliado pelo borracheiro a fim de ter o seu destino definido. Pode ir para ressolagem, caso ainda esteja em condições, ou ser descartado.",
                    "Caso a destinação seja o descarte, o pneu deverá ser cortado na região do costado/talão e permanecer armazenado na área externa da borracharia, devidamente isolado, aguardando a formação de um determinado volume.",
                    "Quando este volume for atingido, o material será colocado em um caminhão e pesado.",
                    "O borracheiro deverá também preencher uma ficha de controle de descarte de pneus com o número de fogo (controle de pneus) e a medida dos pneus que serão descartados. Para fins de controle, essa lista será encaminhada para a empresa que recolherá o material e para o Meio Ambiente.",
                ],
            },
        },

        // ── 23. LAUDO CONCLUSIVO ──────────────────────────────────────────
        {
            id: "laudo_conclusivo",
            tipo: "conclusion",
            obrigatorio: true,
            conteudo: {
                titulo: "LAUDO CONCLUSIVO",
                textoParecer:
                    "Após avaliação no equipamento/veículo {{veiculo.marca}} {{veiculo.modelo}} — placa/TAG {{veiculo.placa}} — e seus componentes, concluímos que o conjunto encontra-se {{conclusao.resultado}} para operação com eficiência e segurança, sem causar riscos de acidentes pessoais, materiais ou ao meio ambiente. Foi inspecionado, revisado e testado por profissional qualificado. Está apto para transitar em vias públicas e particulares.",
                camposObrigatorios: ["conclusao.resultado", "conclusao.data", "conclusao.local"],
            },
        },

        // ── 24. ASSINATURAS ───────────────────────────────────────────────
        {
            id: "assinaturas",
            tipo: "signatures",
            obrigatorio: true,
            conteudo: {
                titulo: "RESPONSÁVEL PELO PLANO",
                assinantes: [
                    {
                        papel: "Responsável Técnico (Soares Serviços)",
                        nome: "{{assinatura.responsavel}}",
                        documento: "CPF: {{assinatura.cpf}}",
                    },
                ],
            },
        },
    ],
};
