# SGDT — Segurança e Saúde Ocupacional (módulo SST)

Código do módulo SST extraído do repositório `alexsoares25/ubiquitous-pancake`
para liberar espaço no Vercel. **Este repositório não compila sozinho.**

## O que está aqui
- `src/modules/sst/` — domínio, consultas, ações e componentes (PGR, PCMSO,
  trabalhadores, exames, LTCAT, LIP, ergonomia, PCA, EPI, treinamentos, EPC,
  inspeções, CAT e eventos eSocial S-2210/S-2220/S-2240).
- `src/app/(admin)/admin/sst/` — as páginas.
- `tests/regressao/sst*.test.ts` — testes do módulo.
- `prisma/` — cópia do schema completo e das migrations, incluindo
  `migrations_preparadas/` (as migrations `20261206*` do SST).

## O que falta para rodar
O módulo importa o resto do app, que continua no outro repositório:
`@/modules/auth`, `@/modules/qualidade`, `@/modules/documentos`,
`@/modules/engenharia`, `@/components/ui`, `@/components/common`,
`@/lib/prisma`, `@/lib/auth`, `@/lib/utils`, além de `Empresa` e `Usuario`
no `schema.prisma`. Para voltar a rodar, o conteúdo deste repositório precisa
ser colocado de volta sobre o app principal (mesmos caminhos), ou essas
dependências precisam ser extraídas para um pacote compartilhado.

## Banco de dados
O banco de produção é o mesmo do app principal (Supabase). As tabelas
`sst_*` têm RLS ligado e sem políticas: dados pessoais e de saúde só pelo
servidor da aplicação. As migrations em `prisma/migrations_preparadas/` só
devem ser aplicadas com aprovação explícita.

## Itens fora do app principal depois da extração
`Sidebar.tsx` e `command-palette/commands.ts` do app principal tinham as
entradas de menu do SST; elas foram removidas de lá e estão no histórico
do outro repositório.
