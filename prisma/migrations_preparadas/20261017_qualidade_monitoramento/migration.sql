-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRATION DA QUALIDADE — APLICADA EM PRODUÇÃO EM 24/10/2026 (com aprovação)
-- ═══════════════════════════════════════════════════════════════════════════
-- Módulo "Qualidade e Monitoramento do Sistema" (docs/qualidade/README.md).
-- Preparada em 2026-10-17. Regra do projeto: DATABASE_URL aponta para o
-- Supabase de PRODUÇÃO — aplicar só com aprovação explícita do responsável.
--
-- Alteração 100% ADITIVA: cria 8 tipos enum e 9 tabelas "qualidade_*".
-- Não altera nem apaga nenhuma tabela ou dado existente.
--
-- Como aplicar (uma das duas):
--   a) SQL Editor do Supabase: colar este arquivo e executar; ou
--   b) npx prisma db push   (o schema.prisma já contém os modelos; o push
--      mostra o que vai criar e pede confirmação se houver perda de dados —
--      aqui não deve haver nenhuma).
-- Reversão: migration.down.sql (apaga SÓ as tabelas qualidade_* e seus dados).
--
-- Validado em PostgreSQL 16 local: aplicar → schema igual ao schema.prisma;
-- reverter → schema igual ao anterior (docs/qualidade/02-relatorio-de-entrega.md).
-- ═══════════════════════════════════════════════════════════════════════════

-- CreateEnum
CREATE TYPE "QualidadeGravidade" AS ENUM ('CRITICA', 'ALTA', 'MEDIA', 'BAIXA');

-- CreateEnum
CREATE TYPE "QualidadeResultadoTipo" AS ENUM ('APROVADO', 'REPROVADO', 'PENDENTE', 'NAO_APLICAVEL', 'ERRO');

-- CreateEnum
CREATE TYPE "QualidadeDimensao" AS ENUM ('DISPONIBILIDADE', 'TESTES', 'INTEGRIDADE');

-- CreateEnum
CREATE TYPE "QualidadeTipoVerificacao" AS ENUM ('AUTOMATICA', 'MANUAL', 'EXTERNA');

-- CreateEnum
CREATE TYPE "QualidadeStatusExecucao" AS ENUM ('EM_EXECUCAO', 'CONCLUIDA', 'INTERROMPIDA');

-- CreateEnum
CREATE TYPE "QualidadeOrigemExecucao" AS ENUM ('AGENDADA', 'MANUAL', 'CI');

-- CreateEnum
CREATE TYPE "QualidadeStatusIncidente" AS ENUM ('ABERTO', 'EM_ANALISE', 'EM_CORRECAO', 'AGUARDANDO_RETESTE', 'ENCERRADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "QualidadePrioridade" AS ENUM ('P1', 'P2', 'P3', 'P4');

-- CreateTable
CREATE TABLE "qualidade_verificacoes" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "modulo" TEXT NOT NULL,
    "dimensao" "QualidadeDimensao" NOT NULL,
    "tipo" "QualidadeTipoVerificacao" NOT NULL DEFAULT 'AUTOMATICA',
    "critica" BOOLEAN NOT NULL DEFAULT false,
    "gravidade" "QualidadeGravidade" NOT NULL DEFAULT 'MEDIA',
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "aplicavel" BOOLEAN NOT NULL DEFAULT true,
    "motivoNaoAplicavel" TEXT,
    "timeoutMs" INTEGER NOT NULL DEFAULT 10000,
    "tentativas" INTEGER NOT NULL DEFAULT 1,
    "validadeDias" INTEGER,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "qualidade_verificacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_planos" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "agendamento" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "qualidade_planos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_plano_itens" (
    "id" TEXT NOT NULL,
    "planoId" TEXT NOT NULL,
    "verificacaoId" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "qualidade_plano_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_execucoes" (
    "id" TEXT NOT NULL,
    "numero" SERIAL NOT NULL,
    "planoId" TEXT NOT NULL,
    "status" "QualidadeStatusExecucao" NOT NULL DEFAULT 'EM_EXECUCAO',
    "resultado" "QualidadeResultadoTipo",
    "origem" "QualidadeOrigemExecucao" NOT NULL,
    "ambiente" TEXT NOT NULL,
    "versao" TEXT,
    "agente" TEXT NOT NULL,
    "iniciadaPorId" TEXT,
    "iniciadaPorNome" TEXT,
    "iniciadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "concluidaEm" TIMESTAMP(3),
    "duracaoMs" INTEGER,
    "total" INTEGER NOT NULL DEFAULT 0,
    "aprovados" INTEGER NOT NULL DEFAULT 0,
    "reprovados" INTEGER NOT NULL DEFAULT 0,
    "pendentes" INTEGER NOT NULL DEFAULT 0,
    "naoAplicaveis" INTEGER NOT NULL DEFAULT 0,
    "erros" INTEGER NOT NULL DEFAULT 0,
    "criticasNaoAprovadas" INTEGER NOT NULL DEFAULT 0,
    "resumo" TEXT,
    "referenciaLog" TEXT,
    "alertaEnviadoEm" TIMESTAMP(3),

    CONSTRAINT "qualidade_execucoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_resultados" (
    "id" TEXT NOT NULL,
    "execucaoId" TEXT NOT NULL,
    "verificacaoId" TEXT,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "modulo" TEXT NOT NULL,
    "dimensao" "QualidadeDimensao" NOT NULL,
    "critica" BOOLEAN NOT NULL,
    "gravidade" "QualidadeGravidade" NOT NULL,
    "resultado" "QualidadeResultadoTipo" NOT NULL,
    "mensagem" TEXT,
    "esperado" TEXT,
    "obtido" TEXT,
    "evidencia" JSONB,
    "duracaoMs" INTEGER,
    "tentativas" INTEGER NOT NULL DEFAULT 1,
    "iniciadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "incidenteId" TEXT,

    CONSTRAINT "qualidade_resultados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_incidentes" (
    "id" TEXT NOT NULL,
    "numero" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "modulo" TEXT NOT NULL,
    "ambiente" TEXT NOT NULL,
    "versao" TEXT,
    "operacao" TEXT,
    "esperado" TEXT,
    "obtido" TEXT,
    "mensagemErro" TEXT,
    "evidencias" TEXT,
    "referenciaLog" TEXT,
    "gravidade" "QualidadeGravidade" NOT NULL,
    "impacto" TEXT,
    "prioridade" "QualidadePrioridade" NOT NULL,
    "status" "QualidadeStatusIncidente" NOT NULL DEFAULT 'ABERTO',
    "causaRaiz" TEXT,
    "causaRaizConfirmada" BOOLEAN NOT NULL DEFAULT false,
    "responsavelId" TEXT,
    "responsavelNome" TEXT,
    "prazo" TIMESTAMP(3),
    "acaoCorretiva" TEXT,
    "acaoPreventiva" TEXT,
    "resultadoReteste" "QualidadeResultadoTipo",
    "retesteEm" TIMESTAMP(3),
    "retesteExecucaoId" TEXT,
    "retesteDescricao" TEXT,
    "evidenciaCorrecao" TEXT,
    "validadoPorId" TEXT,
    "validadoPorNome" TEXT,
    "validadoEm" TIMESTAMP(3),
    "encerradoEm" TIMESTAMP(3),
    "origem" TEXT NOT NULL,
    "verificacaoCodigo" TEXT,
    "impressaoDigital" TEXT NOT NULL,
    "ocorrencias" INTEGER NOT NULL DEFAULT 1,
    "primeiraOcorrenciaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ultimaOcorrenciaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reaberturas" INTEGER NOT NULL DEFAULT 0,
    "registradoPorId" TEXT,
    "registradoPorNome" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "qualidade_incidentes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_ocorrencias" (
    "id" TEXT NOT NULL,
    "incidenteId" TEXT NOT NULL,
    "ocorridaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "origem" TEXT NOT NULL,
    "execucaoId" TEXT,
    "resultadoId" TEXT,
    "mensagem" TEXT,
    "evidencia" TEXT,
    "registradoPorNome" TEXT,

    CONSTRAINT "qualidade_ocorrencias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_incidente_historico" (
    "id" TEXT NOT NULL,
    "incidenteId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuarioId" TEXT,
    "usuarioNome" TEXT NOT NULL,
    "acao" TEXT NOT NULL,
    "alteracoes" JSONB,
    "comentario" TEXT,

    CONSTRAINT "qualidade_incidente_historico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_travas" (
    "chave" TEXT NOT NULL,
    "execucaoId" TEXT,
    "adquiridaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiraEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "qualidade_travas_pkey" PRIMARY KEY ("chave")
);

-- CreateIndex
CREATE UNIQUE INDEX "qualidade_verificacoes_codigo_key" ON "qualidade_verificacoes"("codigo");

-- CreateIndex
CREATE INDEX "qualidade_verificacoes_ativa_ordem_idx" ON "qualidade_verificacoes"("ativa", "ordem");

-- CreateIndex
CREATE UNIQUE INDEX "qualidade_planos_codigo_key" ON "qualidade_planos"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "qualidade_plano_itens_planoId_verificacaoId_key" ON "qualidade_plano_itens"("planoId", "verificacaoId");

-- CreateIndex
CREATE UNIQUE INDEX "qualidade_execucoes_numero_key" ON "qualidade_execucoes"("numero");

-- CreateIndex
CREATE INDEX "qualidade_execucoes_iniciadaEm_idx" ON "qualidade_execucoes"("iniciadaEm");

-- CreateIndex
CREATE INDEX "qualidade_execucoes_planoId_iniciadaEm_idx" ON "qualidade_execucoes"("planoId", "iniciadaEm");

-- CreateIndex
CREATE INDEX "qualidade_execucoes_status_idx" ON "qualidade_execucoes"("status");

-- CreateIndex
CREATE INDEX "qualidade_resultados_execucaoId_idx" ON "qualidade_resultados"("execucaoId");

-- CreateIndex
CREATE INDEX "qualidade_resultados_codigo_iniciadoEm_idx" ON "qualidade_resultados"("codigo", "iniciadoEm");

-- CreateIndex
CREATE INDEX "qualidade_resultados_modulo_resultado_idx" ON "qualidade_resultados"("modulo", "resultado");

-- CreateIndex
CREATE UNIQUE INDEX "qualidade_incidentes_numero_key" ON "qualidade_incidentes"("numero");

-- CreateIndex
CREATE INDEX "qualidade_incidentes_status_gravidade_idx" ON "qualidade_incidentes"("status", "gravidade");

-- CreateIndex
CREATE INDEX "qualidade_incidentes_modulo_status_idx" ON "qualidade_incidentes"("modulo", "status");

-- CreateIndex
CREATE INDEX "qualidade_incidentes_impressaoDigital_status_idx" ON "qualidade_incidentes"("impressaoDigital", "status");

-- CreateIndex
CREATE INDEX "qualidade_incidentes_createdAt_idx" ON "qualidade_incidentes"("createdAt");

-- CreateIndex
CREATE INDEX "qualidade_ocorrencias_incidenteId_ocorridaEm_idx" ON "qualidade_ocorrencias"("incidenteId", "ocorridaEm");

-- CreateIndex
CREATE INDEX "qualidade_incidente_historico_incidenteId_criadoEm_idx" ON "qualidade_incidente_historico"("incidenteId", "criadoEm");

-- AddForeignKey
ALTER TABLE "qualidade_plano_itens" ADD CONSTRAINT "qualidade_plano_itens_planoId_fkey" FOREIGN KEY ("planoId") REFERENCES "qualidade_planos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_plano_itens" ADD CONSTRAINT "qualidade_plano_itens_verificacaoId_fkey" FOREIGN KEY ("verificacaoId") REFERENCES "qualidade_verificacoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_execucoes" ADD CONSTRAINT "qualidade_execucoes_planoId_fkey" FOREIGN KEY ("planoId") REFERENCES "qualidade_planos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_resultados" ADD CONSTRAINT "qualidade_resultados_execucaoId_fkey" FOREIGN KEY ("execucaoId") REFERENCES "qualidade_execucoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_resultados" ADD CONSTRAINT "qualidade_resultados_verificacaoId_fkey" FOREIGN KEY ("verificacaoId") REFERENCES "qualidade_verificacoes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_resultados" ADD CONSTRAINT "qualidade_resultados_incidenteId_fkey" FOREIGN KEY ("incidenteId") REFERENCES "qualidade_incidentes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_ocorrencias" ADD CONSTRAINT "qualidade_ocorrencias_incidenteId_fkey" FOREIGN KEY ("incidenteId") REFERENCES "qualidade_incidentes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_incidente_historico" ADD CONSTRAINT "qualidade_incidente_historico_incidenteId_fkey" FOREIGN KEY ("incidenteId") REFERENCES "qualidade_incidentes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Segurança (padrão do projeto no Supabase): RLS ligado e sem políticas. A API
-- REST do Supabase (anon/authenticated) não lê nem grava; o sistema conecta como
-- dono das tabelas e não é afetado.
ALTER TABLE "qualidade_verificacoes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "qualidade_planos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "qualidade_plano_itens" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "qualidade_execucoes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "qualidade_resultados" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "qualidade_incidentes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "qualidade_ocorrencias" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "qualidade_incidente_historico" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "qualidade_travas" ENABLE ROW LEVEL SECURITY;
