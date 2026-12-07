/**
 * Seed canônico de Categorias.
 *
 * IDEMPOTENTE: pode rodar várias vezes — usa upsert por slug.
 * Slugs aqui são CONTRATO PÚBLICO. Não renomear.
 *
 * Como rodar:
 *   npx tsx prisma/seeds/categorias.seed.ts
 *
 * Estrutura espelha o sistema de referência (MaaxFlow) e cobre os domínios
 * mais comuns para evolução futura sem mudança de schema.
 */

import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

interface SeedItem {
    slug: string
    nome: string
    descricao?: string
    cor?: string
    icone?: string
    ordem?: number
}

interface SeedGrupo {
    slug: string
    nome: string
    descricao?: string
    ordem?: number
    itens: SeedItem[]
}

const GRUPOS: SeedGrupo[] = [
    {
        slug: "action-plan-priorities",
        nome: "Prioridades de Plano de Ação",
        descricao: "Níveis de prioridade para planos corretivos.",
        ordem: 10,
        itens: [
            { slug: "baixa", nome: "Baixa", cor: "info", icone: "info", ordem: 10 },
            { slug: "media", nome: "Média", cor: "warning", icone: "info", ordem: 20 },
            { slug: "alta", nome: "Alta", cor: "warning", icone: "warning", ordem: 30 },
            { slug: "critica", nome: "Crítica", cor: "error", icone: "error", ordem: 40 },
        ],
    },
    {
        slug: "action-plan-categories",
        nome: "Categorias de Plano de Ação",
        descricao: "Tipos de não-conformidade que originam um plano.",
        ordem: 20,
        itens: [
            { slug: "seguranca", nome: "Segurança", cor: "error", icone: "shield-ok", ordem: 10 },
            { slug: "qualidade", nome: "Qualidade", cor: "warning", ordem: 20 },
            { slug: "ambiental", nome: "Ambiental", cor: "success", ordem: 30 },
            { slug: "documental", nome: "Documental", cor: "info", icone: "document", ordem: 40 },
            { slug: "operacional", nome: "Operacional", cor: "info", icone: "operation", ordem: 50 },
            { slug: "manutencao", nome: "Manutenção", cor: "warning", icone: "operation", ordem: 60 },
            { slug: "auditoria-iso", nome: "Auditoria ISO", cor: "info", icone: "shield-ok", ordem: 70 },
            { slug: "outro", nome: "Outro", cor: "info", ordem: 999 },
        ],
    },
    {
        slug: "checklist-locations",
        nome: "Locais de Inspeção",
        descricao: "Áreas onde inspeções/laudos são realizados.",
        ordem: 30,
        itens: [
            { slug: "patio", nome: "Pátio", icone: "pin", ordem: 10 },
            { slug: "oficina", nome: "Oficina", icone: "operation", ordem: 20 },
            { slug: "almoxarifado", nome: "Almoxarifado", icone: "layers", ordem: 30 },
            { slug: "campo", nome: "Campo / Mina", icone: "gps", ordem: 40 },
            { slug: "escritorio", nome: "Escritório", icone: "company", ordem: 50 },
        ],
    },
    {
        slug: "checklist-departments",
        nome: "Setores",
        descricao: "Departamentos da empresa para classificação de inspeções.",
        ordem: 40,
        itens: [
            { slug: "operacao", nome: "Operação", ordem: 10 },
            { slug: "manutencao", nome: "Manutenção", ordem: 20 },
            { slug: "qualidade", nome: "Qualidade", ordem: 30 },
            { slug: "seguranca", nome: "Segurança do Trabalho", ordem: 40 },
            { slug: "administrativo", nome: "Administrativo", ordem: 50 },
            { slug: "financeiro", nome: "Financeiro", ordem: 60 },
        ],
    },
    {
        slug: "epi-types",
        nome: "Tipos de EPI",
        descricao: "Equipamentos de Proteção Individual catalogados.",
        ordem: 50,
        itens: [
            { slug: "capacete", nome: "Capacete", ordem: 10 },
            { slug: "oculos", nome: "Óculos", ordem: 20 },
            { slug: "luvas", nome: "Luvas", ordem: 30 },
            { slug: "botas", nome: "Botas de Segurança", ordem: 40 },
            { slug: "abafador", nome: "Abafador / Protetor Auricular", ordem: 50 },
            { slug: "mascara", nome: "Máscara / Respirador", ordem: 60 },
            { slug: "cinto-trava-quedas", nome: "Cinto Trava-Quedas", ordem: 70 },
        ],
    },
    {
        slug: "vehicle-types",
        nome: "Tipos de Veículos",
        descricao: "Tipos de veículo da frota (paralelo ao enum TipoVeiculo).",
        ordem: 60,
        itens: [
            { slug: "caminhao", nome: "Caminhão", icone: "vehicle", ordem: 10 },
            { slug: "carreta", nome: "Carreta", icone: "vehicle", ordem: 20 },
            { slug: "semi-reboque", nome: "Semi-Reboque", icone: "vehicle", ordem: 30 },
            { slug: "utilitario", nome: "Utilitário", icone: "vehicle", ordem: 40 },
            { slug: "leve", nome: "Veículo Leve", icone: "vehicle", ordem: 50 },
            { slug: "onibus", nome: "Ônibus", icone: "vehicle", ordem: 60 },
            { slug: "equipamento", nome: "Equipamento Pesado", icone: "operation", ordem: 70 },
        ],
    },
    {
        slug: "document-tags",
        nome: "Tags de Documento",
        descricao: "Tags livres para classificar laudos e documentos.",
        ordem: 70,
        itens: [
            { slug: "preventiva", nome: "Preventiva", cor: "success", ordem: 10 },
            { slug: "corretiva", nome: "Corretiva", cor: "warning", ordem: 20 },
            { slug: "iso-9001", nome: "ISO 9001", cor: "info", ordem: 30 },
            { slug: "nr-12", nome: "NR-12", cor: "info", ordem: 40 },
            { slug: "ambiental", nome: "Ambiental", cor: "success", ordem: 50 },
        ],
    },
]

async function main() {
    console.log("[seed:categorias] iniciando…")

    for (const grupo of GRUPOS) {
        // Upsert do grupo
        const persisted = await prisma.categoriaGrupo.upsert({
            where: { slug: grupo.slug },
            create: {
                slug: grupo.slug,
                nome: grupo.nome,
                descricao: grupo.descricao,
                ordem: grupo.ordem ?? 0,
                isSystem: true,
            },
            update: {
                nome: grupo.nome,
                descricao: grupo.descricao,
                ordem: grupo.ordem ?? 0,
                isSystem: true,
            },
        })

        // Upsert dos itens — usa o composto (grupoId, slug)
        for (const item of grupo.itens) {
            await prisma.categoriaItem.upsert({
                where: { grupoId_slug: { grupoId: persisted.id, slug: item.slug } },
                create: {
                    grupoId: persisted.id,
                    slug: item.slug,
                    nome: item.nome,
                    descricao: item.descricao,
                    cor: item.cor,
                    icone: item.icone,
                    ordem: item.ordem ?? 0,
                },
                update: {
                    nome: item.nome,
                    descricao: item.descricao,
                    cor: item.cor,
                    icone: item.icone,
                    ordem: item.ordem ?? 0,
                },
            })
        }

        console.log(`  ✓ ${grupo.slug} (${grupo.itens.length} itens)`)
    }

    console.log("[seed:categorias] concluído ✓")
}

main()
    .catch((e) => {
        console.error("[seed:categorias] erro:", e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
