-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRATION DA ENGENHARIA CIVIL — APLICADA EM PRODUÇÃO EM 03/11/2026 (com aprovação)
-- ═══════════════════════════════════════════════════════════════════════════
-- Módulo "Serviços de engenharia" (/admin/engenharia): obras, reformas,
-- laudos, vistorias, projetos e regularização, com etapas, registros (ART,
-- alvará, habite-se, AVCB) e documentos.
-- Regra do projeto: DATABASE_URL aponta para o Supabase de PRODUÇÃO —
-- aplicar só com aprovação explícita do responsável.
--
-- Alteração 100% ADITIVA: cria 6 tipos enum e 4 tabelas "engenharia_*".
-- Não altera nem apaga nenhuma tabela ou dado existente.
--
-- Como aplicar (uma das duas):
--   a) SQL Editor do Supabase: colar este arquivo e executar; ou
--   b) npx prisma db push   (o schema.prisma já contém os modelos).
-- Reversão: migration.down.sql (apaga SÓ as tabelas engenharia_* e seus dados).
--
-- Aplicada em 03/11/2026 pelo MCP do Supabase (apply_migration
-- "engenharia_modulo_20261102"). Conferido só lendo antes (nada engenharia_*
-- existia; 91 tabelas) e depois (95 tabelas, as 4 novas com RLS ligado e
-- 7 chaves estrangeiras; nenhuma tabela existente alterada).
-- ═══════════════════════════════════════════════════════════════════════════

-- CreateEnum
CREATE TYPE "TipoServicoEngenharia" AS ENUM ('OBRA_NOVA', 'REFORMA', 'LAUDO_TECNICO', 'VISTORIA', 'PERICIA', 'PROJETO_ARQUITETONICO', 'PROJETO_ESTRUTURAL', 'PROJETO_FUNDACOES', 'PROJETO_HIDROSSANITARIO', 'PROJETO_ELETRICO', 'PROJETO_INCENDIO', 'PROJETO_SPDA', 'PROJETO_CLIMATIZACAO', 'PROJETO_GAS', 'PROJETO_COMPLEMENTAR', 'REGULARIZACAO', 'CONSULTORIA', 'OUTRO');

-- CreateEnum
CREATE TYPE "StatusServicoEngenharia" AS ENUM ('PROPOSTA', 'CONTRATADO', 'EM_ANDAMENTO', 'PAUSADO', 'CONCLUIDO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "StatusEtapaEngenharia" AS ENUM ('PENDENTE', 'EM_ANDAMENTO', 'CONCLUIDA');

-- CreateEnum
CREATE TYPE "TipoRegistroEngenharia" AS ENUM ('ART', 'RRT', 'ALVARA', 'HABITE_SE', 'AVCB', 'LICENCA_AMBIENTAL', 'OUTRO');

-- CreateEnum
CREATE TYPE "StatusRegistroEngenharia" AS ENUM ('A_EMITIR', 'EM_ANALISE', 'EMITIDO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "CategoriaDocumentoEngenharia" AS ENUM ('PRANCHA', 'MEMORIAL', 'LAUDO', 'RELATORIO', 'CONTRATO', 'FOTO', 'OUTRO');

-- CreateTable
CREATE TABLE "engenharia_servicos" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "numeroSequencial" INTEGER NOT NULL,
    "anoReferencia" INTEGER NOT NULL,
    "titulo" TEXT NOT NULL,
    "tipo" "TipoServicoEngenharia" NOT NULL,
    "status" "StatusServicoEngenharia" NOT NULL DEFAULT 'PROPOSTA',
    "descricao" TEXT,
    "empresaId" TEXT NOT NULL,
    "endereco" JSONB,
    "areaM2" DOUBLE PRECISION,
    "responsavelId" TEXT,
    "orcamentoId" TEXT,
    "valorContratado" DOUBLE PRECISION,
    "dataInicio" TIMESTAMP(3),
    "prazoPrevisto" TIMESTAMP(3),
    "dataConclusao" TIMESTAMP(3),
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "engenharia_servicos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "engenharia_etapas" (
    "id" TEXT NOT NULL,
    "servicoId" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL,
    "nome" TEXT NOT NULL,
    "status" "StatusEtapaEngenharia" NOT NULL DEFAULT 'PENDENTE',
    "prazo" TIMESTAMP(3),
    "concluidaEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "engenharia_etapas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "engenharia_registros" (
    "id" TEXT NOT NULL,
    "servicoId" TEXT NOT NULL,
    "tipo" "TipoRegistroEngenharia" NOT NULL,
    "numero" TEXT,
    "orgao" TEXT,
    "status" "StatusRegistroEngenharia" NOT NULL DEFAULT 'A_EMITIR',
    "dataEmissao" TIMESTAMP(3),
    "validade" TIMESTAMP(3),
    "valorTaxa" DOUBLE PRECISION,
    "observacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "engenharia_registros_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "engenharia_documentos" (
    "id" TEXT NOT NULL,
    "servicoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria" "CategoriaDocumentoEngenharia" NOT NULL DEFAULT 'OUTRO',
    "revisao" INTEGER NOT NULL DEFAULT 0,
    "caminho" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "tamanho" INTEGER,
    "mimeType" TEXT,
    "enviadoPorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "engenharia_documentos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "engenharia_servicos_codigo_key" ON "engenharia_servicos"("codigo");

-- CreateIndex
CREATE INDEX "engenharia_servicos_empresaId_idx" ON "engenharia_servicos"("empresaId");

-- CreateIndex
CREATE INDEX "engenharia_servicos_status_idx" ON "engenharia_servicos"("status");

-- CreateIndex
CREATE UNIQUE INDEX "engenharia_servicos_anoReferencia_numeroSequencial_key" ON "engenharia_servicos"("anoReferencia", "numeroSequencial");

-- CreateIndex
CREATE INDEX "engenharia_etapas_servicoId_idx" ON "engenharia_etapas"("servicoId");

-- CreateIndex
CREATE INDEX "engenharia_registros_servicoId_idx" ON "engenharia_registros"("servicoId");

-- CreateIndex
CREATE INDEX "engenharia_documentos_servicoId_idx" ON "engenharia_documentos"("servicoId");

-- AddForeignKey
ALTER TABLE "engenharia_servicos" ADD CONSTRAINT "engenharia_servicos_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "engenharia_servicos" ADD CONSTRAINT "engenharia_servicos_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "engenharia_servicos" ADD CONSTRAINT "engenharia_servicos_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "engenharia_etapas" ADD CONSTRAINT "engenharia_etapas_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "engenharia_servicos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "engenharia_registros" ADD CONSTRAINT "engenharia_registros_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "engenharia_servicos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "engenharia_documentos" ADD CONSTRAINT "engenharia_documentos_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "engenharia_servicos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "engenharia_documentos" ADD CONSTRAINT "engenharia_documentos_enviadoPorId_fkey" FOREIGN KEY ("enviadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Segurança (padrão do projeto no Supabase): RLS ligado e sem políticas. A API
-- REST do Supabase (anon/authenticated) não lê nem grava; o sistema conecta como
-- dono das tabelas e não é afetado.
ALTER TABLE "engenharia_servicos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "engenharia_etapas" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "engenharia_registros" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "engenharia_documentos" ENABLE ROW LEVEL SECURITY;
