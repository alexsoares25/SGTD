
import { PrismaClient, type DreGrupo, type FinanceTipo } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log('[seed:finance] iniciando…');

    // 1. Criar Contas Padrão
    await prisma.financeConta.upsert({
        where: { id: 'default-bank' },
        update: {},
        create: {
            id: 'default-bank',
            nome: 'Banco do Brasil - Principal',
            saldoCache: 0,
            ativo: true
        }
    });

    await prisma.financeConta.upsert({
        where: { id: 'cash-internal' },
        update: {},
        create: {
            id: 'cash-internal',
            nome: 'Caixa Interno (Dinheiro)',
            saldoCache: 0,
            ativo: true
        }
    });

    // 2. Criar Categorias por Grupo DRE
    const categorias: { nome: string; tipo: FinanceTipo; dreGrupo: DreGrupo; ordem: number }[] = [
        { nome: 'Venda de Serviços', tipo: 'RECEITA', dreGrupo: 'RECEITA_BRUTA', ordem: 1 },
        { nome: 'Venda de Peças', tipo: 'RECEITA', dreGrupo: 'RECEITA_BRUTA', ordem: 2 },
        { nome: 'Devoluções', tipo: 'DESPESA', dreGrupo: 'DEDUCAO', ordem: 3 },
        { nome: 'Impostos sobre Vendas', tipo: 'DESPESA', dreGrupo: 'DEDUCAO', ordem: 4 },
        { nome: 'Salários Operacionais', tipo: 'DESPESA', dreGrupo: 'CUSTO_OPERACIONAL', ordem: 5 },
        { nome: 'Peças e Insumos', tipo: 'DESPESA', dreGrupo: 'CUSTO_OPERACIONAL', ordem: 6 },
        { nome: 'Aluguel Galpão', tipo: 'DESPESA', dreGrupo: 'DESPESA_OPERACIONAL', ordem: 7 },
        { nome: 'Marketing & Propaganda', tipo: 'DESPESA', dreGrupo: 'DESPESA_OPERACIONAL', ordem: 8 },
        { nome: 'Energia / Água', tipo: 'DESPESA', dreGrupo: 'DESPESA_OPERACIONAL', ordem: 9 },
        { nome: 'Receitas de Juros', tipo: 'RECEITA', dreGrupo: 'OUTRA_RECEITA', ordem: 10 },
        { nome: 'IRPJ / CSLL', tipo: 'DESPESA', dreGrupo: 'IMPOSTO', ordem: 11 },
    ];

    for (const cat of categorias) {
        await prisma.financeCategoria.upsert({
            where: { id: `cat-${cat.nome.toLowerCase().replace(/ /g, '-')}` },
            update: { dreGrupo: cat.dreGrupo, tipo: cat.tipo },
            create: {
                id: `cat-${cat.nome.toLowerCase().replace(/ /g, '-')}`,
                nome: cat.nome,
                tipo: cat.tipo,
                dreGrupo: cat.dreGrupo,
                ordem: cat.ordem,
                ativo: true
            }
        });
    }

    console.log('[seed:finance] concluído ✓');
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
