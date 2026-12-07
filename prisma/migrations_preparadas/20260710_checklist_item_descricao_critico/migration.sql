-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRATION PREPARADA — NÃO APLICADA
-- ═══════════════════════════════════════════════════════════════════════════
-- Regra do projeto: DATABASE_URL aponta para o Supabase de PRODUÇÃO.
-- Esta migration foi PREPARADA em 2026-07-10 e só deve ser aplicada com
-- aprovação explícita do Alex (mover a pasta para prisma/migrations/ e rodar
-- `npx prisma migrate deploy`, ou executar o SQL manualmente no Supabase).
--
-- Objetivo: persistir o TEXTO LITERAL do item e a CRITICIDADE (*) do checklist
-- mecânico (corpus real: 54 itens, 25 críticos — ver SPEC_LAUDOS_COMPARATIVA).
-- Hoje as constantes (seed-manutencao-bus.ts) já carregam descricao/critico,
-- mas ChecklistMecanicoItem não tem onde persistir.
--
-- Alteração 100% aditiva (colunas opcionais/default) — sem impacto em dados
-- existentes e retrocompatível com o código atual.
-- Após aplicar: adicionar os campos ao model ChecklistMecanicoItem no
-- schema.prisma (patch abaixo), rodar `npx prisma generate` e atualizar
-- ChecklistMecanicoBusRepository.create para persistir descricao/critico.
--
-- Patch correspondente do schema.prisma (model ChecklistMecanicoItem):
--   descricao   String?
--   critico     Boolean @default(false)
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE "ChecklistMecanicoItem" ADD COLUMN "descricao" TEXT;
ALTER TABLE "ChecklistMecanicoItem" ADD COLUMN "critico" BOOLEAN NOT NULL DEFAULT false;
