import { prisma } from "@/lib/prisma";

async function main() {
    // Seed Checklist Template
    await prisma.checklistTemplate.create({
        data: {
            name: "Checklist de Veículo Pesado (ISO 9001)",
            structure: JSON.stringify([
                { id: 1, question: "Nível de óleo do motor", type: "boolean", photoRequired: true },
                { id: 2, question: "Pressão dos pneus", type: "boolean", photoRequired: true },
                { id: 3, question: "Estado das luzes e sinalização", type: "boolean", photoRequired: false },
                { id: 4, question: "Freios e sistema pneumático", type: "boolean", photoRequired: true },
            ]),
        },
    });

    console.log("Seed complete: Created templates");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
