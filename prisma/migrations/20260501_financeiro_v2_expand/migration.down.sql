-- ============================================================================
-- ROLLBACK — Financeiro V2 EXPAND
-- ============================================================================
-- Reverte 20260501_financeiro_v2_expand/migration.sql.
-- Só execute se NÃO tiver rodado o backfill ainda (ou se aceitar perder
-- os valores escritos nas colunas novas).
--
-- Aplicação manual:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f migration.down.sql
-- ============================================================================

BEGIN;

-- 1. FKs
ALTER TABLE "FaturamentoAnexo" DROP CONSTRAINT IF EXISTS "FaturamentoAnexo_faturamentoId_fkey";
ALTER TABLE "Faturamento"      DROP CONSTRAINT IF EXISTS "Faturamento_notaFiscalId_fkey";

-- 2. Tabelas novas
DROP TABLE IF EXISTS "FaturamentoAnexo";
DROP TABLE IF EXISTS "NotaFiscal";

-- 3. Colunas novas
ALTER TABLE "FaturamentoParcela"
  DROP COLUMN IF EXISTS "statusFinanceiro",
  DROP COLUMN IF EXISTS "valorRecebido",
  DROP COLUMN IF EXISTS "dataRecebimento",
  DROP COLUMN IF EXISTS "schemaVersion";

ALTER TABLE "Faturamento"
  DROP COLUMN IF EXISTS "statusFiscal",
  DROP COLUMN IF EXISTS "statusFinanceiro",
  DROP COLUMN IF EXISTS "notaFiscalId",
  DROP COLUMN IF EXISTS "schemaVersion";

ALTER TABLE "Orcamento"
  DROP COLUMN IF EXISTS "statusComercial",
  DROP COLUMN IF EXISTS "schemaVersion";

-- 4. Enums
DROP TYPE IF EXISTS "TipoAnexo";
DROP TYPE IF EXISTS "StatusFinanceiro";
DROP TYPE IF EXISTS "StatusFiscal";
DROP TYPE IF EXISTS "StatusComercial";

COMMIT;
