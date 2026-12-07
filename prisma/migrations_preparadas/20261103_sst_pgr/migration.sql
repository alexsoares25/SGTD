-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRATION DO SST / PGR — APLICADA EM PRODUÇÃO EM 03/11/2026 (com aprovação)
-- ═══════════════════════════════════════════════════════════════════════════
-- Módulo "SST — PGR" (/admin/sst): programa de gerenciamento de riscos por
-- cliente, grupos homogêneos de exposição, inventário de riscos (matriz
-- probabilidade × severidade) e plano de ação.
-- Regra do projeto: DATABASE_URL aponta para o Supabase de PRODUÇÃO —
-- aplicar só com aprovação explícita do responsável.
--
-- Alteração 100% ADITIVA: cria 5 tipos enum e 4 tabelas "sst_*".
-- Não altera nem apaga nenhuma tabela ou dado existente.
--
-- Reversão: migration.down.sql (apaga SÓ as tabelas sst_* e seus dados).
--
-- Aplicada em 03/11/2026 pelo MCP do Supabase (apply_migration
-- "sst_pgr_20261103"). Conferido só lendo antes (nenhuma sst_*, 95 tabelas)
-- e depois (99 tabelas, as 4 novas com RLS ligado e 6 chaves estrangeiras;
-- nenhuma tabela existente alterada).
-- ═══════════════════════════════════════════════════════════════════════════

-- CreateEnum
CREATE TYPE "StatusPgr" AS ENUM ('RASCUNHO', 'VIGENTE', 'EM_REVISAO', 'ARQUIVADO');

-- CreateEnum
CREATE TYPE "TipoRiscoSst" AS ENUM ('FISICO', 'QUIMICO', 'BIOLOGICO', 'ERGONOMICO', 'PSICOSSOCIAL', 'ACIDENTE');

-- CreateEnum
CREATE TYPE "ExposicaoSst" AS ENUM ('HABITUAL_PERMANENTE', 'HABITUAL_INTERMITENTE', 'OCASIONAL');

-- CreateEnum
CREATE TYPE "HierarquiaControleSst" AS ENUM ('ELIMINACAO', 'SUBSTITUICAO', 'ENGENHARIA', 'ADMINISTRATIVA', 'EPI');

-- CreateEnum
CREATE TYPE "StatusAcaoSst" AS ENUM ('PENDENTE', 'EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA');

-- CreateTable
CREATE TABLE "sst_pgr" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "numeroSequencial" INTEGER NOT NULL,
    "anoReferencia" INTEGER NOT NULL,
    "revisao" INTEGER NOT NULL DEFAULT 0,
    "empresaId" TEXT NOT NULL,
    "estabelecimento" TEXT NOT NULL,
    "endereco" JSONB,
    "cnae" TEXT,
    "grauRisco" INTEGER,
    "numeroTrabalhadores" INTEGER,
    "responsavelId" TEXT,
    "status" "StatusPgr" NOT NULL DEFAULT 'RASCUNHO',
    "dataElaboracao" TIMESTAMP(3),
    "vigenciaAte" TIMESTAMP(3),
    "metodologia" TEXT,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_pgr_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_ghe" (
    "id" TEXT NOT NULL,
    "pgrId" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL,
    "setor" TEXT NOT NULL,
    "cargo" TEXT NOT NULL,
    "descricaoAtividades" TEXT,
    "numeroTrabalhadores" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_ghe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_riscos" (
    "id" TEXT NOT NULL,
    "gheId" TEXT NOT NULL,
    "tipo" "TipoRiscoSst" NOT NULL,
    "perigo" TEXT NOT NULL,
    "fonteGeradora" TEXT,
    "possiveisDanos" TEXT,
    "exposicao" "ExposicaoSst" NOT NULL DEFAULT 'HABITUAL_INTERMITENTE',
    "probabilidade" INTEGER NOT NULL,
    "severidade" INTEGER NOT NULL,
    "avaliacaoQuantitativa" TEXT,
    "medidasExistentes" TEXT,
    "episIndicados" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_riscos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_acoes" (
    "id" TEXT NOT NULL,
    "pgrId" TEXT NOT NULL,
    "riscoId" TEXT,
    "descricao" TEXT NOT NULL,
    "hierarquia" "HierarquiaControleSst" NOT NULL,
    "responsavel" TEXT,
    "prazo" TIMESTAMP(3),
    "status" "StatusAcaoSst" NOT NULL DEFAULT 'PENDENTE',
    "concluidaEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_acoes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sst_pgr_codigo_key" ON "sst_pgr"("codigo");

-- CreateIndex
CREATE INDEX "sst_pgr_empresaId_idx" ON "sst_pgr"("empresaId");

-- CreateIndex
CREATE INDEX "sst_pgr_status_idx" ON "sst_pgr"("status");

-- CreateIndex
CREATE UNIQUE INDEX "sst_pgr_anoReferencia_numeroSequencial_key" ON "sst_pgr"("anoReferencia", "numeroSequencial");

-- CreateIndex
CREATE INDEX "sst_ghe_pgrId_idx" ON "sst_ghe"("pgrId");

-- CreateIndex
CREATE INDEX "sst_riscos_gheId_idx" ON "sst_riscos"("gheId");

-- CreateIndex
CREATE INDEX "sst_acoes_pgrId_idx" ON "sst_acoes"("pgrId");

-- CreateIndex
CREATE INDEX "sst_acoes_riscoId_idx" ON "sst_acoes"("riscoId");

-- AddForeignKey
ALTER TABLE "sst_pgr" ADD CONSTRAINT "sst_pgr_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_pgr" ADD CONSTRAINT "sst_pgr_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_ghe" ADD CONSTRAINT "sst_ghe_pgrId_fkey" FOREIGN KEY ("pgrId") REFERENCES "sst_pgr"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_riscos" ADD CONSTRAINT "sst_riscos_gheId_fkey" FOREIGN KEY ("gheId") REFERENCES "sst_ghe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_acoes" ADD CONSTRAINT "sst_acoes_pgrId_fkey" FOREIGN KEY ("pgrId") REFERENCES "sst_pgr"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_acoes" ADD CONSTRAINT "sst_acoes_riscoId_fkey" FOREIGN KEY ("riscoId") REFERENCES "sst_riscos"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Segurança (padrão do projeto no Supabase): RLS ligado e sem políticas.
ALTER TABLE "sst_pgr" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_ghe" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_riscos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_acoes" ENABLE ROW LEVEL SECURITY;
