/**
 * seed-veiculos.ts
 *
 * Onda 1 — cadastra 4 veículos representativos cobrindo os perfis mais
 * distintos do motor de laudos:
 *
 *   1. HTM-053 — Toyota Hilux (LEVE) — H3M MEIO AMBIENTE
 *   2. NLZ-309 — Mercedes Sprinter (ÔNIBUS/VAN) — NOVALUZ SERVICOS
 *   3. NLZ-554 — Caminhão Comboio (PIPA-COMBOIO + NR-13) — NOVALUZ SERVICOS
 *   4. HTM-054 — Empilhadeira (EQUIPAMENTO) — H3M MEIO AMBIENTE
 *
 * Cada veículo recebe pneus padrão + pressão recomendada do perfil.
 *
 * Idempotente — busca por placa antes de criar.
 *
 * Uso:
 *   npx tsx prisma/seed-veiculos.ts
 */

import { PrismaClient, type TipoVeiculo, type StatusVeiculo, type PneuPosicao } from "@prisma/client";

const prisma = new PrismaClient();

interface VeiculoSeed {
    tag: string;
    placa: string;
    chassi: string;
    motor?: string;
    marca: string;
    modelo: string;
    cor: string;
    anoFabricacao: string;
    numeroOcupantes?: string;
    registro?: string;
    tipo: TipoVeiculo;
    perfilSlug: string;
    kmAtual: number;
    empresaCnpj: string;
    pneus: Array<{
        posicao: PneuPosicao;
        marca: string;
        modelo: string;
        medida: string;
        torqueMin?: number;
        torqueMax?: number;
        dot?: string;
    }>;
    pressao: {
        dianteiroSemCarga: string;
        dianteiroComCarga: string;
        traseiroSemCarga: string;
        traseiroComCarga: string;
        estepe?: string;
    };
}

const VEICULOS: VeiculoSeed[] = [
    // 1. LEVE — Hilux H3M HTM-053 (perfil ANUAL + IDMC mensal)
    {
        tag: "HTM 053",
        placa: "SHC0B48",
        chassi: "8AJBA3FS5N1234567",
        motor: "1GD-FTV-9876543",
        marca: "TOYOTA",
        modelo: "HILUX SRV 4X4 2.8 DIESEL",
        cor: "PRATA",
        anoFabricacao: "2022/2023",
        numeroOcupantes: "5P",
        tipo: "LEVE",
        perfilSlug: "leve",
        kmAtual: 78420,
        empresaCnpj: "10.780.887/0001-31", // H3M
        pneus: [
            { posicao: "DIANTEIRO_ESQUERDO", marca: "BRIDGESTONE", modelo: "DUELER A/T 693", medida: "265/65R17", torqueMin: 110, torqueMax: 140, dot: "BRH4 5023" },
            { posicao: "DIANTEIRO_DIREITO", marca: "BRIDGESTONE", modelo: "DUELER A/T 693", medida: "265/65R17", torqueMin: 110, torqueMax: 140, dot: "BRH4 5023" },
            { posicao: "TRASEIRO_ESQUERDO", marca: "BRIDGESTONE", modelo: "DUELER A/T 693", medida: "265/65R17", torqueMin: 110, torqueMax: 140, dot: "BRH4 5023" },
            { posicao: "TRASEIRO_DIREITO", marca: "BRIDGESTONE", modelo: "DUELER A/T 693", medida: "265/65R17", torqueMin: 110, torqueMax: 140, dot: "BRH4 5023" },
            { posicao: "ESTEPE", marca: "BRIDGESTONE", modelo: "DUELER A/T 693", medida: "265/65R17", torqueMin: 110, torqueMax: 140, dot: "BRH4 5023" },
        ],
        pressao: {
            dianteiroSemCarga: "32 psi (2,21 bar)",
            dianteiroComCarga: "32 psi (2,21 bar)",
            traseiroSemCarga: "32 psi (2,21 bar)",
            traseiroComCarga: "46 psi (3,17 bar)",
            estepe: "60 psi (4,14 bar)",
        },
    },

    // 2. ÔNIBUS — Mercedes Sprinter NOVALUZ NLZ-309 (Estrutural + ART)
    {
        tag: "NLZ 309",
        placa: "QWS0812",
        chassi: "9BM9341XXXXXXXXXX",
        motor: "OM651-NLZ309",
        marca: "MERCEDES-BENZ",
        modelo: "SPRINTER 415 CDI VAN PASSAGEIRO",
        cor: "BRANCA",
        anoFabricacao: "2018/2019",
        numeroOcupantes: "20P",
        registro: "ANTT 1372692034",
        tipo: "ONIBUS",
        perfilSlug: "onibus",
        kmAtual: 177036,
        empresaCnpj: "02.118.881/0001-75", // NOVALUZ
        pneus: [
            { posicao: "DIANTEIRO_ESQUERDO", marca: "PIRELLI", modelo: "CHRONO 4 SAFETY", medida: "225/70R15C", torqueMin: 200, torqueMax: 250, dot: "PIR9 4823" },
            { posicao: "DIANTEIRO_DIREITO", marca: "PIRELLI", modelo: "CHRONO 4 SAFETY", medida: "225/70R15C", torqueMin: 200, torqueMax: 250, dot: "PIR9 4823" },
            { posicao: "TRASEIRO_ESQUERDO", marca: "PIRELLI", modelo: "CHRONO 4 SAFETY", medida: "225/70R15C", torqueMin: 200, torqueMax: 250, dot: "PIR9 4823" },
            { posicao: "TRASEIRO_DIREITO", marca: "PIRELLI", modelo: "CHRONO 4 SAFETY", medida: "225/70R15C", torqueMin: 200, torqueMax: 250, dot: "PIR9 4823" },
            { posicao: "ESTEPE", marca: "PIRELLI", modelo: "CHRONO 4 SAFETY", medida: "225/70R15C", torqueMin: 200, torqueMax: 250, dot: "PIR9 4823" },
        ],
        pressao: {
            dianteiroSemCarga: "65 psi (4,48 bar)",
            dianteiroComCarga: "70 psi (4,83 bar)",
            traseiroSemCarga: "75 psi (5,17 bar)",
            traseiroComCarga: "80 psi (5,52 bar)",
            estepe: "80 psi (5,52 bar)",
        },
    },

    // 3. PIPA-COMBOIO — Caminhão Comboio NOVALUZ NLZ-554 (NR-13 + CIPP + CIV)
    {
        tag: "NLZ 554",
        placa: "TOF2G79",
        chassi: "9BWXXXXXXXXXXXXX",
        motor: "OM457-COMBOIO554",
        marca: "VOLKSWAGEN",
        modelo: "VW 24.280 CRM 6X2 — COMBOIO COMBUSTÍVEL",
        cor: "BRANCA",
        anoFabricacao: "2020/2021",
        registro: "CIPP-2026-NLZ554",
        tipo: "CAMINHAO",
        perfilSlug: "pipa-comboio",
        kmAtual: 42150,
        empresaCnpj: "02.118.881/0001-75", // NOVALUZ
        pneus: [
            { posicao: "DIANTEIRO_ESQUERDO", marca: "MICHELIN", modelo: "X MULTIWAY 3D XZE", medida: "275/80R22.5", torqueMin: 550, torqueMax: 650, dot: "MIC0 3023" },
            { posicao: "DIANTEIRO_DIREITO", marca: "MICHELIN", modelo: "X MULTIWAY 3D XZE", medida: "275/80R22.5", torqueMin: 550, torqueMax: 650, dot: "MIC0 3023" },
            { posicao: "TRASEIRO_ESQUERDO", marca: "MICHELIN", modelo: "X MULTIWAY 3D XDE", medida: "275/80R22.5", torqueMin: 550, torqueMax: 650, dot: "MIC0 3023" },
            { posicao: "TRASEIRO_DIREITO", marca: "MICHELIN", modelo: "X MULTIWAY 3D XDE", medida: "275/80R22.5", torqueMin: 550, torqueMax: 650, dot: "MIC0 3023" },
            { posicao: "ESTEPE", marca: "MICHELIN", modelo: "X MULTIWAY 3D XZE", medida: "275/80R22.5", torqueMin: 550, torqueMax: 650, dot: "MIC0 3023" },
        ],
        pressao: {
            dianteiroSemCarga: "115 psi (7,93 bar)",
            dianteiroComCarga: "120 psi (8,27 bar)",
            traseiroSemCarga: "100 psi (6,89 bar)",
            traseiroComCarga: "115 psi (7,93 bar)",
            estepe: "120 psi (8,27 bar)",
        },
    },

    // 4. EQUIPAMENTO — Empilhadeira H3M HTM-054 (horímetro)
    {
        tag: "HTM 054",
        placa: "EQP-HTM054", // placa fictícia — empilhadeira não tem placa real
        chassi: "EMPHTM054N12345678",
        motor: "1DZ-HTM054",
        marca: "TOYOTA",
        modelo: "EMPILHADEIRA 8FD25 — DIESEL 2.5T",
        cor: "AMARELA",
        anoFabricacao: "2019",
        tipo: "EQUIPAMENTO",
        perfilSlug: "equipamento",
        kmAtual: 4280, // horímetro em horas
        empresaCnpj: "10.780.887/0001-31", // H3M
        pneus: [
            { posicao: "DIANTEIRO_ESQUERDO", marca: "TRELLEBORG", modelo: "T-900 SOLID", medida: "7.00-12", torqueMin: 250, torqueMax: 350 },
            { posicao: "DIANTEIRO_DIREITO", marca: "TRELLEBORG", modelo: "T-900 SOLID", medida: "7.00-12", torqueMin: 250, torqueMax: 350 },
            { posicao: "TRASEIRO_ESQUERDO", marca: "TRELLEBORG", modelo: "T-900 SOLID", medida: "6.00-9", torqueMin: 200, torqueMax: 300 },
            { posicao: "TRASEIRO_DIREITO", marca: "TRELLEBORG", modelo: "T-900 SOLID", medida: "6.00-9", torqueMin: 200, torqueMax: 300 },
        ],
        pressao: {
            dianteiroSemCarga: "100 psi (6,89 bar) — pneu sólido",
            dianteiroComCarga: "100 psi (6,89 bar) — pneu sólido",
            traseiroSemCarga: "90 psi (6,21 bar) — pneu sólido",
            traseiroComCarga: "90 psi (6,21 bar) — pneu sólido",
        },
    },
];

async function main() {
    console.log(`🌱 Seeding ${VEICULOS.length} veículos representativos por perfil...\n`);

    let created = 0;
    let updated = 0;

    for (const v of VEICULOS) {
        // Resolve empresaId pelo CNPJ
        const empresa = await prisma.empresa.findFirst({ where: { cpfCnpj: v.empresaCnpj } });
        if (!empresa) {
            console.error(`  ❌ Empresa não encontrada para CNPJ ${v.empresaCnpj} (TAG ${v.tag})`);
            continue;
        }

        // Busca por placa (única)
        const existing = await prisma.veiculo.findUnique({
            where: { placa: v.placa },
            select: { id: true },
        });

        const baseData = {
            empresaId: empresa.id,
            tipo: v.tipo,
            marca: v.marca,
            modelo: v.modelo,
            cor: v.cor,
            anoFabricacao: v.anoFabricacao,
            numeroOcupantes: v.numeroOcupantes,
            tag: v.tag,
            chassi: v.chassi,
            motor: v.motor,
            registro: v.registro,
            kmAtual: v.kmAtual,
            perfilVeiculoSlug: v.perfilSlug,
            status: "OPERACIONAL" as StatusVeiculo,
        };

        let veiculoId: string;

        if (existing) {
            await prisma.veiculo.update({ where: { id: existing.id }, data: baseData });
            // Apaga pneus antigos para recadastrar
            await prisma.pneu.deleteMany({ where: { veiculoId: existing.id } });
            await prisma.pressaoRecomendada.deleteMany({ where: { veiculoId: existing.id } });
            veiculoId = existing.id;
            updated++;
            console.log(`  🔁 [${v.perfilSlug.padEnd(14)}] ${v.tag.padEnd(10)} — ${v.modelo.substring(0, 40)} — atualizado`);
        } else {
            const created_ = await prisma.veiculo.create({ data: { ...baseData, placa: v.placa } });
            veiculoId = created_.id;
            created++;
            console.log(`  ✅ [${v.perfilSlug.padEnd(14)}] ${v.tag.padEnd(10)} — ${v.modelo.substring(0, 40)} — criado`);
        }

        // Pneus
        for (const p of v.pneus) {
            await prisma.pneu.create({ data: { veiculoId, ...p } });
        }

        // Pressão recomendada
        await prisma.pressaoRecomendada.create({
            data: {
                veiculoId,
                dianteiroSemCarga: v.pressao.dianteiroSemCarga,
                dianteiroComCarga: v.pressao.dianteiroComCarga,
                traseiroSemCarga: v.pressao.traseiroSemCarga,
                traseiroComCarga: v.pressao.traseiroComCarga,
                estepe: v.pressao.estepe,
            },
        });
    }

    console.log(`\n✅ Seed de veículos concluído: ${created} criados, ${updated} atualizados.`);

    const totalVeic = await prisma.veiculo.count();
    const totalPneus = await prisma.pneu.count();
    console.log(`\n📊 Total: ${totalVeic} veículos, ${totalPneus} pneus.`);
}

main()
    .catch((e) => {
        console.error("❌ Erro no seed:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
