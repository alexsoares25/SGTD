/**
 * seed-pgp-checklist-pneus.ts
 *
 * Onda 1 do motor de laudos: popula `ModeloDocumento` com:
 *  - 9 variantes de PGP (uma por perfil de veículo)
 *  - 9 variantes de Checklist de Pneus (uma por perfil)
 *
 * Total: 18 modelos. Idempotente — pode rodar múltiplas vezes.
 *
 * Uso:
 *   npx tsx prisma/seeds/templates/seed-pgp-checklist-pneus.ts
 *
 * Não toca nos modelos genéricos legados (ELETRO, ESTRUTURAL, MANUTENCAO, OS,
 * CHECKLIST mecânico) — esses serão tratados em Onda 2.
 */

import { PrismaClient } from "@prisma/client";
import { buildPgpTemplate, PERFIS_DISPONIVEIS, PERFIL_TO_TIPO_VEICULO, type PerfilSlug } from "./pgp-variants";
import { buildChecklistPneusTemplate } from "./checklist-pneus.template";

const prisma = new PrismaClient();

interface SeedItem {
    nome: string;
    tipo: "PGP" | "CHECKLIST_PNEUS";
    perfilVeiculoSlug: PerfilSlug;
    tipoVeiculo: string;
    versao: string;
    descricao: string;
    template: object;
    campos: string[];
}

function buildSeedItems(): SeedItem[] {
    const items: SeedItem[] = [];

    for (const perfil of PERFIS_DISPONIVEIS) {
        // PGP variant
        const pgp = buildPgpTemplate(perfil);
        items.push({
            nome: pgp.nome,
            tipo: "PGP",
            perfilVeiculoSlug: perfil,
            tipoVeiculo: PERFIL_TO_TIPO_VEICULO[perfil],
            versao: pgp.versao,
            descricao: pgp.descricao,
            template: pgp,
            campos: extractCampos(pgp),
        });

        // Checklist Pneus variant
        const check = buildChecklistPneusTemplate(perfil);
        items.push({
            nome: check.nome,
            tipo: "CHECKLIST_PNEUS",
            perfilVeiculoSlug: perfil,
            tipoVeiculo: PERFIL_TO_TIPO_VEICULO[perfil],
            versao: check.versao,
            descricao: check.descricao,
            template: check,
            campos: extractCampos(check),
        });
    }

    return items;
}

/**
 * Extrai todos os placeholders `{{x.y.z}}` do template em formato achatado.
 * Útil para a UI de criação de laudo saber quais campos preencher.
 */
function extractCampos(template: object): string[] {
    const json = JSON.stringify(template);
    const matches = json.match(/\{\{([^}]+)\}\}/g) || [];
    const set = new Set(matches.map((m) => m.slice(2, -2).trim()));
    return Array.from(set).sort();
}

async function main() {
    const items = buildSeedItems();
    console.log(`🌱 Seeding ${items.length} ModeloDocumento (PGP + Checklist Pneus por perfil)...\n`);

    let created = 0;
    let updated = 0;

    for (const item of items) {
        // Chave de identificação: tipo + perfilVeiculoSlug
        const existing = await prisma.modeloDocumento.findFirst({
            where: {
                tipo: item.tipo,
                perfilVeiculoSlug: item.perfilVeiculoSlug,
            },
            select: { id: true },
        });

        if (existing) {
            await prisma.modeloDocumento.update({
                where: { id: existing.id },
                data: {
                    nome: item.nome,
                    template: item.template as never,
                    campos: item.campos as never,
                    tipoVeiculo: item.tipoVeiculo,
                    versao: item.versao,
                    descricao: item.descricao,
                    ativo: true,
                },
            });
            updated++;
            console.log(`  🔁 [${item.tipo.padEnd(15)}] ${item.perfilVeiculoSlug.padEnd(14)} — atualizado`);
        } else {
            await prisma.modeloDocumento.create({
                data: {
                    nome: item.nome,
                    tipo: item.tipo,
                    template: item.template as never,
                    campos: item.campos as never,
                    tipoVeiculo: item.tipoVeiculo,
                    perfilVeiculoSlug: item.perfilVeiculoSlug,
                    versao: item.versao,
                    descricao: item.descricao,
                    ativo: true,
                },
            });
            created++;
            console.log(`  ✅ [${item.tipo.padEnd(15)}] ${item.perfilVeiculoSlug.padEnd(14)} — criado`);
        }
    }

    console.log(`\n✅ Seed concluído: ${created} criados, ${updated} atualizados.`);

    // Resumo
    const total = await prisma.modeloDocumento.count({ where: { ativo: true } });
    const byTipo = await prisma.modeloDocumento.groupBy({
        by: ["tipo"],
        where: { ativo: true },
        _count: true,
    });
    console.log(`\n📊 Total de ModeloDocumento ativos: ${total}`);
    console.table(byTipo.map((r) => ({ tipo: r.tipo, count: r._count })));
}

main()
    .catch((e) => {
        console.error("❌ Erro no seed:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
