-- ============================================================================
-- FINANCEIRO V2 — EXPAND (aditivo, reversível, sem downtime)
-- ============================================================================
-- Estratégia: expand & migrate. Esta migration NÃO altera nem remove nada
-- existente. Apenas:
--   1. Cria 4 enums novos (coexistem com StatusFaturamento/StatusOrcamento).
--   2. Adiciona colunas NULLABLE em Orcamento, Faturamento, FaturamentoParcela.
--   3. Cria as tabelas NotaFiscal e FaturamentoAnexo.
--
-- Reversão: ver `migration.down.sql` no mesmo diretório.
-- Aplicação manual recomendada:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f migration.sql
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. NOVOS ENUMS
-- ---------------------------------------------------------------------------
CREATE TYPE "StatusComercial" AS ENUM (
  'RASCUNHO',
  'EM_ANALISE',
  'ENVIADO',
  'APROVADO',
  'REJEITADO',
  'EXPIRADO',
  'CANCELADO'
);

CREATE TYPE "StatusFiscal" AS ENUM (
  'PENDENTE_EMISSAO',
  'EMITIDA',
  'CANCELADA',
  'SUBSTITUIDA'
);

CREATE TYPE "StatusFinanceiro" AS ENUM (
  'ABERTO',
  'A_VENCER',
  'VENCIDO',
  'RECEBIDO_PARCIAL',
  'RECEBIDO_TOTAL',
  'RENEGOCIADO',
  'CANCELADO'
);

CREATE TYPE "TipoAnexo" AS ENUM (
  'NOTA_FISCAL_PDF',
  'NOTA_FISCAL_XML',
  'BOLETO',
  'COMPROVANTE_PAGAMENTO',
  'CONTRATO',
  'OUTRO'
);

-- ---------------------------------------------------------------------------
-- 2. COLUNAS NOVAS EM TABELAS EXISTENTES (todas NULLABLE / com DEFAULT)
-- ---------------------------------------------------------------------------

-- Orcamento
ALTER TABLE "Orcamento"
  ADD COLUMN "statusComercial" "StatusComercial",
  ADD COLUMN "schemaVersion"   INTEGER NOT NULL DEFAULT 1;

-- Faturamento
ALTER TABLE "Faturamento"
  ADD COLUMN "statusFiscal"     "StatusFiscal",
  ADD COLUMN "statusFinanceiro" "StatusFinanceiro",
  ADD COLUMN "notaFiscalId"     TEXT,
  ADD COLUMN "schemaVersion"    INTEGER NOT NULL DEFAULT 1;

-- FaturamentoParcela
ALTER TABLE "FaturamentoParcela"
  ADD COLUMN "statusFinanceiro" "StatusFinanceiro",
  ADD COLUMN "valorRecebido"    DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN "dataRecebimento"  TIMESTAMP(3),
  ADD COLUMN "schemaVersion"    INTEGER NOT NULL DEFAULT 1;

-- ---------------------------------------------------------------------------
-- 3. TABELAS NOVAS
-- ---------------------------------------------------------------------------

CREATE TABLE "NotaFiscal" (
  "id"           TEXT             NOT NULL,
  "numero"       TEXT             NOT NULL,
  "serie"        TEXT             NOT NULL DEFAULT '1',
  "modelo"       TEXT             NOT NULL DEFAULT 'NFS-e',
  "chaveAcesso"  TEXT,
  "cfop"         TEXT,
  "dataEmissao"  TIMESTAMP(3)     NOT NULL,
  "valorTotal"   DOUBLE PRECISION NOT NULL,
  "status"       "StatusFiscal"   NOT NULL DEFAULT 'PENDENTE_EMISSAO',
  "xmlUrl"       TEXT,
  "pdfUrl"       TEXT,
  "motivoCancel" TEXT,
  "canceladaEm"  TIMESTAMP(3),
  "createdAt"    TIMESTAMP(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"    TIMESTAMP(3)     NOT NULL,

  CONSTRAINT "NotaFiscal_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "NotaFiscal_chaveAcesso_key" ON "NotaFiscal"("chaveAcesso");
CREATE UNIQUE INDEX "NotaFiscal_numero_serie_key" ON "NotaFiscal"("numero", "serie");

CREATE TABLE "FaturamentoAnexo" (
  "id"            TEXT        NOT NULL,
  "faturamentoId" TEXT        NOT NULL,
  "tipo"          "TipoAnexo" NOT NULL,
  "url"           TEXT        NOT NULL,
  "nomeOriginal"  TEXT,
  "tamanhoBytes"  INTEGER,
  "versao"        INTEGER     NOT NULL DEFAULT 1,
  "pagamentoId"   TEXT,
  "notaFiscalId"  TEXT,
  "uploadedById"  TEXT,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "FaturamentoAnexo_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "FaturamentoAnexo_faturamentoId_tipo_idx"
  ON "FaturamentoAnexo"("faturamentoId", "tipo");

-- ---------------------------------------------------------------------------
-- 4. FOREIGN KEYS
-- ---------------------------------------------------------------------------

-- Faturamento.notaFiscalId → NotaFiscal.id (1:1, opcional, ON DELETE SET NULL)
CREATE UNIQUE INDEX "Faturamento_notaFiscalId_key"
  ON "Faturamento"("notaFiscalId");

ALTER TABLE "Faturamento"
  ADD CONSTRAINT "Faturamento_notaFiscalId_fkey"
  FOREIGN KEY ("notaFiscalId") REFERENCES "NotaFiscal"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- FaturamentoAnexo.faturamentoId → Faturamento.id (cascade ao deletar fatura)
ALTER TABLE "FaturamentoAnexo"
  ADD CONSTRAINT "FaturamentoAnexo_faturamentoId_fkey"
  FOREIGN KEY ("faturamentoId") REFERENCES "Faturamento"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;

-- ============================================================================
-- IMPACTO NO BANCO (resumo)
-- ----------------------------------------------------------------------------
-- • 4 ENUMs criados (custo: metadados; ~zero linha-a-linha).
-- • 9 colunas adicionadas (todas com NULL/DEFAULT — sem rewrite de tabela
--   no Postgres ≥ 11; ALTER ADD COLUMN com DEFAULT é metadata-only).
-- • 2 tabelas novas vazias.
-- • 4 índices novos.
-- • 2 FKs novas.
-- ZERO linhas existentes são modificadas. Backfill é uma etapa SEPARADA
-- (ver scripts/backfill_financeiro_v2.ts).
-- ============================================================================
