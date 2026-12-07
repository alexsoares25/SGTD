-- ============================================================================
-- Planos de Ação — não-conformidades e ações corretivas (ISO 9001).
-- Categorias e prioridades referenciam CategoriaItem por slug (sem FK forte).
-- ============================================================================

CREATE TYPE "StatusPlanoAcao" AS ENUM (
    'ABERTO',
    'EM_ANDAMENTO',
    'EM_VERIFICACAO',
    'CONCLUIDO',
    'CANCELADO'
);

CREATE TABLE "planos_acao" (
    "id" TEXT NOT NULL,
    "numero" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "documentoId" TEXT,
    "empresaId" TEXT,
    "veiculoId" TEXT,
    "prioridadeSlug" TEXT NOT NULL DEFAULT 'media',
    "categoriaSlug" TEXT,
    "status" "StatusPlanoAcao" NOT NULL DEFAULT 'ABERTO',
    "responsavelId" TEXT,
    "prazo" TIMESTAMP(3),
    "iniciadoEm" TIMESTAMP(3),
    "concluidoEm" TIMESTAMP(3),
    "evidenciaTexto" TEXT,
    "evidenciaUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "planos_acao_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "planos_acao_status_prazo_idx" ON "planos_acao"("status", "prazo");
CREATE INDEX "planos_acao_prioridadeSlug_status_idx" ON "planos_acao"("prioridadeSlug", "status");
CREATE INDEX "planos_acao_documentoId_idx" ON "planos_acao"("documentoId");
CREATE INDEX "planos_acao_empresaId_idx" ON "planos_acao"("empresaId");
CREATE INDEX "planos_acao_responsavelId_idx" ON "planos_acao"("responsavelId");
