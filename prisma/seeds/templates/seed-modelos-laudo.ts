/**
 * seed-modelos-laudo.ts
 *
 * Popula a tabela `ModeloDocumento` com os 6 tipos de laudo do SGDT.
 * Usa upsert por `nome` — idempotente, pode rodar várias vezes sem duplicar.
 *
 * Uso:
 *   npx tsx prisma/seeds/templates/seed-modelos-laudo.ts
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// ─── Templates ───────────────────────────────────────────────────────────────

const MODELOS = [
    // ── 1. PGP ────────────────────────────────────────────────────────────────
    {
        nome: "Plano de Gerenciamento de Pneus (PGP)",
        tipo: "PGP",
        template: {
            tipo: "PGP",
            versao: "1.0",
            blocos: [
                { id: "cabecalho", tipo: "header", obrigatorio: true },
                { id: "identificacao_empresas", tipo: "dual_company", obrigatorio: true },
                { id: "identificacao_veiculo", tipo: "vehicle_info", obrigatorio: true },
                {
                    id: "pressoes",
                    tipo: "tire_data",
                    obrigatorio: true,
                    campos: {
                        pressoes: { dianteira: { carga: "{{pressao.dianteira.carga}}", sem_carga: "{{pressao.dianteira.sem_carga}}" }, traseira: { carga: "{{pressao.traseira.carga}}", sem_carga: "{{pressao.traseira.sem_carga}}" }, estepe: "{{pressao.estepe}}" },
                        torque: "{{torque.valor}}",
                        especificacoes: { porca: "{{porca.medida}}", aro: "{{aro}}", medida_pneu: "{{pneu.medida}}", calibragem: "{{calibragem}}" },
                    },
                },
                {
                    id: "pneus",
                    tipo: "checklist",
                    obrigatorio: true,
                    formato: "tabela_pneus",
                    grupos: [
                        { id: "pneu_dianteiro_esq", label: "Dianteiro Esquerdo" },
                        { id: "pneu_dianteiro_dir", label: "Dianteiro Direito" },
                        { id: "pneu_traseiro_esq", label: "Traseiro Esquerdo" },
                        { id: "pneu_traseiro_dir", label: "Traseiro Direito" },
                        { id: "estepe", label: "Estepe" },
                    ],
                    campos_por_pneu: ["marca", "modelo", "medida", "dot", "desenho", "garantia"],
                },
                { id: "cronograma", tipo: "maintenance_schedule", campos: { rodizio_km: "{{rodizio.km}}", alinhamento_km: "{{alinhamento.km}}", balanceamento_km: "{{balanceamento.km}}" } },
                { id: "conclusao", tipo: "conclusion", obrigatorio: true, opcoes: ["APTO", "INAPTO"] },
                { id: "assinaturas", tipo: "signatures", obrigatorio: true },
            ],
        },
        campos: ["pressao.dianteira.carga", "pressao.dianteira.sem_carga", "pressao.traseira.carga", "pressao.traseira.sem_carga", "pressao.estepe", "torque.valor", "pneu.medida", "conclusao.resultado", "assinatura.responsavel", "assinatura.cpf"],
    },

    // ── 2. ELETROMECÂNICO ─────────────────────────────────────────────────────
    {
        nome: "Laudo Eletromecânico (EMS) — NBR 14040:2017",
        tipo: "ELETRO",
        template: {
            tipo: "ELETRO",
            versao: "1.0",
            norma: "ABNT NBR 14040:2017",
            variantes: ["EMS", "VEIC", "REB"],
            blocos: [
                { id: "cabecalho", tipo: "header", obrigatorio: true },
                { id: "solicitante", tipo: "dual_company", obrigatorio: true },
                {
                    id: "identificacao_veiculo",
                    tipo: "vehicle_info",
                    obrigatorio: true,
                    campos: ["placa", "chassi", "modelo", "marca", "ano", "tag", "horimetro", "cor", "combustivel", "categoria", "transmissao", "motor", "serie"],
                },
                {
                    id: "fotos",
                    tipo: "photo_grid",
                    obrigatorio: true,
                    fotos: ["dianteira", "traseira", "lateral_dir", "lateral_esq"],
                },
                {
                    id: "legenda",
                    tipo: "text",
                    conteudo: "C = Conforme | NC = Não Conforme | NA = Não Aplicável",
                },
                {
                    id: "checklist_principais",
                    tipo: "checklist",
                    obrigatorio: true,
                    titulo: "SISTEMAS PRINCIPAIS E DE SEGURANÇA",
                    formato: "avaliacao_cnc",
                    legenda: { C: "Conforme", NC: "Não Conforme", NA: "Não Aplicável" },
                    grupos: "{{spec.principais}}", // preenchido em runtime via ELETRO_SPECS
                },
                {
                    id: "checklist_complementares",
                    tipo: "checklist",
                    obrigatorio: false,
                    titulo: "SISTEMAS E COMPONENTES COMPLEMENTARES",
                    formato: "avaliacao_cnc",
                    grupos: "{{spec.complementares}}",
                },
                { id: "conclusao", tipo: "conclusion", obrigatorio: true, opcoes: ["APROVADO", "REPROVADO"] },
                {
                    id: "assinaturas",
                    tipo: "signatures",
                    obrigatorio: true,
                    campos: ["responsavel", "cpf", "crea", "data"],
                },
            ],
        },
        campos: ["variante", "checklist", "fotos", "conclusao.resultado", "conclusao.observacoes", "conclusao.local", "assinatura.responsavel", "assinatura.cpf", "assinatura.crea"],
    },

    // ── 3. ESTRUTURAL ─────────────────────────────────────────────────────────
    {
        nome: "Laudo Estrutural (Ônibus / Micro-ônibus)",
        tipo: "ESTRUTURAL",
        template: {
            tipo: "ESTRUTURAL",
            versao: "1.0",
            condicional_veiculo: ["ONIBUS"],
            blocos: [
                { id: "cabecalho", tipo: "header", obrigatorio: true },
                {
                    id: "proprietario",
                    tipo: "dual_company",
                    obrigatorio: true,
                    campos_extras: ["razao_social", "cnpj", "fantasia", "cidade", "uf", "endereco", "bairro", "responsavel", "contato", "email"],
                },
                {
                    id: "identificacao_veiculo",
                    tipo: "vehicle_info",
                    obrigatorio: true,
                    campos: ["placa", "renavam", "chassi", "motor", "marca_modelo", "cor", "tipo", "carroceria", "ano_fab", "ano_modelo", "combustivel", "potencia", "capacidade_passageiros", "especie", "categoria", "nacionalidade", "municipio", "km", "situacao", "roubo_furto", "ult_licenciamento", "restricoes"],
                },
                { id: "fotos_identificacao", tipo: "photo_grid", obrigatorio: true, label: "Fotos — Identificação", fotos: ["placa", "chassi_gravacao", "crlv", "motor", "hodometro", "vista_geral"] },
                {
                    id: "checklist_externa",
                    tipo: "checklist",
                    titulo: "ESTRUTURA EXTERNA",
                    formato: "avaliacao_aprovado_reprovado",
                    itens: ["Para-brisas", "Vidro Traseiro", "Chaparia", "Paralamas", "Portas", "Mancais", "Colunas", "Para-choque", "Espelhos", "Limpador", "Quadro Janelas", "Caixa Estepe", "Chassi"],
                },
                {
                    id: "checklist_interna",
                    tipo: "checklist",
                    titulo: "ESTRUTURA INTERNA",
                    itens: ["Degrau", "Piso", "Banco Motorista", "Bancos Passageiros", "Cinto Segurança", "Revestimento", "Saída Emergência", "Retrovisor", "Corrimão"],
                },
                {
                    id: "checklist_pintura",
                    tipo: "checklist",
                    titulo: "PINTURA",
                    itens: ["Laterais", "Tampa Porta Mala", "Para-choque Dianteiro", "Para-choque Traseiro"],
                },
                { id: "checklist_freios", tipo: "checklist", titulo: "FREIOS", itens: ["Pedais", "Pastilhas", "Lonas", "Estacionamento", "Teste Freio Pé", "Teste Freio Estac."] },
                { id: "checklist_mecanico", tipo: "checklist", titulo: "MECÂNICO", itens: ["Motor", "Caixa Marcha", "Sist. Freio", "Sist. Resfriamento", "Suspensão"] },
                { id: "checklist_eletrico", tipo: "checklist", titulo: "ELÉTRICO", itens: ["Iluminação Interna", "Faróis/Lanternas", "Ilum. Lateral", "Ilum. Superior"] },
                { id: "fotos_externa", tipo: "photo_grid", label: "Fotos — Estrutura Externa", min: 18 },
                { id: "fotos_interna", tipo: "photo_grid", label: "Fotos — Estrutura Interna", min: 9 },
                { id: "fotos_pintura", tipo: "photo_grid", label: "Fotos — Pintura", min: 8 },
                { id: "resumo", tipo: "summary", campos: ["identificacao", "estrutura", "pintura", "mecanico_eletrico"] },
                {
                    id: "conclusao",
                    tipo: "conclusion",
                    obrigatorio: true,
                    opcoes: ["APROVADO", "REPROVADO"],
                    campos_extras: ["numero_art", "data_laudo", "validade"],
                },
                {
                    id: "assinaturas",
                    tipo: "signatures",
                    obrigatorio: true,
                    multiplas: [
                        { cargo: "Técnico Responsável", campos: ["nome", "cpf"] },
                        { cargo: "Engenheiro Responsável", campos: ["nome", "crea"] },
                    ],
                },
            ],
        },
        campos: ["checklist.externa", "checklist.interna", "checklist.pintura", "checklist.freios", "checklist.mecanico", "checklist.eletrico", "conclusao.resultado", "conclusao.numeroArt", "assinatura.tecnico.nome", "assinatura.engenheiro.crea"],
    },

    // ── 4. CHECKLIST MECÂNICO ─────────────────────────────────────────────────
    {
        nome: "Checklist de Inspeção Mecânica",
        tipo: "CHECKLIST",
        template: {
            tipo: "CHECKLIST",
            versao: "1.0",
            blocos: [
                { id: "cabecalho", tipo: "header", obrigatorio: true },
                { id: "identificacao_veiculo", tipo: "vehicle_info", obrigatorio: true },
                {
                    id: "checklist",
                    tipo: "checklist",
                    obrigatorio: true,
                    formato: "ok_nc_na_com",
                    legenda: { OK: "Conforme", NC: "Não Conforme", NA: "Não Aplicável", COM: "Comentários" },
                    grupos: [
                        { nome: "Sistema Elétrico", itens: ["Bateria", "Alternador", "Cabos e conexões", "Sinalização", "Iluminação"] },
                        { nome: "Cabine / Estrutura", itens: ["Para-brisa", "Portas", "Espelhos", "Bancos", "Cinto de segurança"] },
                        { nome: "Motor", itens: ["Nível de óleo", "Correia dentada", "Sistema de arrefecimento", "Vazamentos", "Partida"] },
                        { nome: "Sistema de Combustível", itens: ["Tanque", "Filtro", "Tubulações", "Nível"] },
                        { nome: "Sistema de Arrefecimento", itens: ["Radiador", "Mangueiras", "Nível d'água", "Termostato"] },
                        { nome: "Sistema de Freios", itens: ["Pastilhas/Lonas", "Discos/Tambores", "Fluido", "Freio de mão", "ABS"] },
                        { nome: "Caixa de Mudanças", itens: ["Funcionamento", "Óleo", "Alavanca de câmbio"] },
                        { nome: "Diferencial", itens: ["Nível de óleo", "Vazamentos", "Ruídos anormais"] },
                        { nome: "Sistema de Rodagem", itens: ["Pneus", "Torque de rodas", "Calibragem", "Estado das rodas"] },
                        { nome: "Chassis / Estrutura", itens: ["Integridade visual", "Pontos de solda", "Corrosão", "Pontos de amarração"] },
                        { nome: "Suspensão e Direção", itens: ["Amortecedores", "Molas/Feixes", "Barra de direção", "Alinhamento", "Folgas"] },
                        { nome: "Documentos", itens: ["CRLV", "Extintor", "Triângulo", "Chave de roda"] },
                    ],
                },
                { id: "conclusao", tipo: "conclusion", obrigatorio: true, opcoes: ["APROVADO", "REPROVADO", "CONDICIONAL"] },
                { id: "assinaturas", tipo: "signatures", obrigatorio: true },
            ],
        },
        campos: ["checklist", "conclusao.resultado", "assinatura.responsavel", "assinatura.cpf"],
    },

    // ── 5. PLANO DE MANUTENÇÃO ────────────────────────────────────────────────
    {
        nome: "Plano de Manutenção Preventiva",
        tipo: "MANUTENCAO",
        template: {
            tipo: "MANUTENCAO",
            versao: "1.0",
            blocos: [
                { id: "cabecalho", tipo: "header", obrigatorio: true },
                { id: "identificacao_veiculo", tipo: "vehicle_info", obrigatorio: true },
                {
                    id: "programa_manutencao",
                    tipo: "maintenance_schedule",
                    obrigatorio: true,
                    intervalos: [
                        { id: "A", label: "Inspeção", km: 250, horas: 50 },
                        { id: "B", label: "Revisão Básica", km: 500, horas: 100 },
                        { id: "C", label: "Revisão Intermediária", km: 1000, horas: 250 },
                        { id: "D", label: "Revisão Completa", km: 2000, horas: 500 },
                        { id: "E", label: "Revisão Geral", km: 4000, horas: 1000 },
                    ],
                    itens: [
                        { id: "inspecao_visual", descricao: "Inspeção visual geral", intervalos: ["A", "B", "C", "D", "E"] },
                        { id: "filtro_ar", descricao: "Filtro de ar — limpeza/substituição", intervalos: ["B", "D"] },
                        { id: "oleo_motor", descricao: "Óleo do motor e filtro", intervalos: ["B", "C", "D", "E"] },
                        { id: "filtro_combustivel", descricao: "Filtro de combustível", intervalos: ["C", "E"] },
                        { id: "correias", descricao: "Correias — verificação e tensão", intervalos: ["B", "D"] },
                        { id: "arrefecimento", descricao: "Sistema de arrefecimento", intervalos: ["C", "D", "E"] },
                        { id: "bateria", descricao: "Bateria — carga e terminais", intervalos: ["A", "B", "C", "D", "E"] },
                        { id: "fluido_transmissao", descricao: "Fluido de transmissão", intervalos: ["C", "E"] },
                        { id: "pneus_rodas", descricao: "Pneus e rodas — pressão e torque", intervalos: ["A", "B", "C", "D", "E"] },
                        { id: "freios", descricao: "Sistema de freios", intervalos: ["B", "C", "D", "E"] },
                        { id: "eixo_direcao", descricao: "Eixo de direção", intervalos: ["C", "D", "E"] },
                        { id: "lubrificacao", descricao: "Lubrificação geral", intervalos: ["A", "B", "C", "D", "E"] },
                    ],
                },
                { id: "assinaturas", tipo: "signatures", obrigatorio: true },
            ],
        },
        campos: ["programa.km_atual", "programa.proxima_revisao", "assinatura.responsavel"],
    },

    // ── 6. ORDEM DE SERVIÇO ───────────────────────────────────────────────────
    {
        nome: "Ordem de Serviço de Manutenção (OS)",
        tipo: "OS",
        template: {
            tipo: "OS",
            versao: "1.0",
            blocos: [
                { id: "cabecalho", tipo: "header", obrigatorio: true, campos: { numero: "{{os.numero}}", data: "{{os.data}}" } },
                {
                    id: "dados_veiculo",
                    tipo: "vehicle_info",
                    obrigatorio: true,
                    campos: ["modelo", "telefone", "categoria", "fabricante", "cor", "ano", "km", "transmissao", "motor", "chassi", "combustivel"],
                },
                {
                    id: "tarefas",
                    tipo: "table",
                    titulo: "Detalhes da Tarefa",
                    colunas: ["SN", "Tarefa", "Km", "Tipo", "Notas"],
                },
                {
                    id: "pecas",
                    tipo: "table",
                    titulo: "Peças / Materiais",
                    colunas: ["SN", "Nome", "Quantidade", "Custo", "Notas"],
                },
                {
                    id: "mao_de_obra",
                    tipo: "table",
                    titulo: "Mão de Obra",
                    colunas: ["SN", "Descrição", "Código", "Custo"],
                },
                {
                    id: "resumo_custos",
                    tipo: "summary",
                    campos: ["total_pecas", "total_mao_obra", "custo_adicional", "total_geral"],
                },
                { id: "empresa_responsavel", tipo: "dual_company", obrigatorio: true },
            ],
        },
        campos: ["os.numero", "os.data", "tarefas", "pecas", "mao_de_obra", "total_geral"],
    },
];

// ─── Seed runner ──────────────────────────────────────────────────────────────

async function main() {
    console.log("🌱 Seeding ModeloDocumento — 6 templates de laudo...\n");

    for (const modelo of MODELOS) {
        const existing = await prisma.modeloDocumento.findFirst({
            where: { nome: modelo.nome },
            select: { id: true },
        });

        let action: string;
        if (existing) {
            await prisma.modeloDocumento.update({
                where: { id: existing.id },
                data: {
                    template: modelo.template,
                    campos: modelo.campos,
                    ativo: true,
                },
            });
            action = "atualizado";
        } else {
            await prisma.modeloDocumento.create({
                data: {
                    nome: modelo.nome,
                    tipo: modelo.tipo,
                    template: modelo.template,
                    campos: modelo.campos,
                    ativo: true,
                },
            });
            action = "criado";
        }

        console.log(`  ✅ [${modelo.tipo.padEnd(12)}] ${modelo.nome} — ${action}`);
    }

    console.log(`\n✅ ${MODELOS.length} modelos inseridos/atualizados com sucesso.`);
}

main()
    .catch((e) => {
        console.error("❌ Erro no seed:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
