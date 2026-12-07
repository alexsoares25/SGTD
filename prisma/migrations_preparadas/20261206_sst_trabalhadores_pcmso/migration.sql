-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRATION DO SST — TRABALHADORES E PCMSO — NÃO APLICADA
-- ═══════════════════════════════════════════════════════════════════════════
-- Cadastro de trabalhador do cliente (/admin/sst/trabalhadores) e PCMSO da
-- NR-07 (/admin/sst/pcmso): programa por estabelecimento, exames previstos
-- por grupo homogêneo ligados ao risco do inventário, e relatório analítico
-- anual.
--
-- Regra do projeto: DATABASE_URL aponta para o Supabase de PRODUÇÃO —
-- aplicar só com aprovação explícita do responsável.
--
-- Alteração 100% ADITIVA: cria 2 tipos enum e 3 tabelas. Reaproveita o enum
-- "StatusPgr", que já existe desde a migration 20261103_sst_pgr.
-- Não altera nem apaga nenhuma tabela, coluna ou dado existente — conferido
-- com `prisma migrate diff` entre o schema de antes e o de agora.
--
-- Reversão: migration.down.sql (apaga SÓ as 3 tabelas novas e seus dados).
--
-- SITUAÇÃO: preparada, ainda NÃO aplicada em produção. Ao aplicar, registrar
-- aqui a data e o que foi conferido antes e depois, como nas anteriores.
-- ═══════════════════════════════════════════════════════════════════════════
-- CreateEnum
CREATE TYPE "SituacaoTrabalhadorSst" AS ENUM ('ATIVO', 'AFASTADO', 'DEMITIDO');

-- CreateEnum
CREATE TYPE "TipoExameSst" AS ENUM ('ADMISSIONAL', 'PERIODICO', 'RETORNO_AO_TRABALHO', 'MUDANCA_DE_RISCO', 'MONITORACAO_PONTUAL', 'DEMISSIONAL');

-- CreateTable
CREATE TABLE "sst_trabalhadores" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cpf" TEXT NOT NULL,
    "matricula" TEXT,
    "cargo" TEXT NOT NULL,
    "setor" TEXT,
    "gheId" TEXT,
    "dataNascimento" TIMESTAMP(3),
    "dataAdmissao" TIMESTAMP(3),
    "dataDemissao" TIMESTAMP(3),
    "situacao" "SituacaoTrabalhadorSst" NOT NULL DEFAULT 'ATIVO',
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_trabalhadores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_pcmso" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "numeroSequencial" INTEGER NOT NULL,
    "anoReferencia" INTEGER NOT NULL,
    "revisao" INTEGER NOT NULL DEFAULT 0,
    "empresaId" TEXT NOT NULL,
    "pgrId" TEXT,
    "estabelecimento" TEXT NOT NULL,
    "numeroTrabalhadores" INTEGER,
    "medicoCoordenador" TEXT,
    "crmCoordenador" TEXT,
    "responsavelId" TEXT,
    "status" "StatusPgr" NOT NULL DEFAULT 'RASCUNHO',
    "dataElaboracao" TIMESTAMP(3),
    "vigenciaAte" TIMESTAMP(3),
    "diretrizes" TEXT,
    "observacoes" TEXT,
    "criteriosConduta" TEXT,
    "relatorioAnualEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_pcmso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_pcmso_exames" (
    "id" TEXT NOT NULL,
    "pcmsoId" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL,
    "gheId" TEXT,
    "riscoId" TEXT,
    "exame" TEXT NOT NULL,
    "naturezas" "TipoExameSst"[],
    "periodicidadeMeses" INTEGER,
    "periodicidadeTexto" TEXT,
    "baseLegal" TEXT,
    "obrigatorio" BOOLEAN NOT NULL DEFAULT true,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_pcmso_exames_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sst_trabalhadores_empresaId_idx" ON "sst_trabalhadores"("empresaId");

-- CreateIndex
CREATE INDEX "sst_trabalhadores_gheId_idx" ON "sst_trabalhadores"("gheId");

-- CreateIndex
CREATE INDEX "sst_trabalhadores_situacao_idx" ON "sst_trabalhadores"("situacao");

-- CreateIndex
CREATE UNIQUE INDEX "sst_trabalhadores_empresaId_cpf_key" ON "sst_trabalhadores"("empresaId", "cpf");

-- CreateIndex
CREATE UNIQUE INDEX "sst_pcmso_codigo_key" ON "sst_pcmso"("codigo");

-- CreateIndex
CREATE INDEX "sst_pcmso_empresaId_idx" ON "sst_pcmso"("empresaId");

-- CreateIndex
CREATE INDEX "sst_pcmso_pgrId_idx" ON "sst_pcmso"("pgrId");

-- CreateIndex
CREATE INDEX "sst_pcmso_status_idx" ON "sst_pcmso"("status");

-- CreateIndex
CREATE UNIQUE INDEX "sst_pcmso_anoReferencia_numeroSequencial_key" ON "sst_pcmso"("anoReferencia", "numeroSequencial");

-- CreateIndex
CREATE INDEX "sst_pcmso_exames_pcmsoId_idx" ON "sst_pcmso_exames"("pcmsoId");

-- CreateIndex
CREATE INDEX "sst_pcmso_exames_gheId_idx" ON "sst_pcmso_exames"("gheId");

-- CreateIndex
CREATE INDEX "sst_pcmso_exames_riscoId_idx" ON "sst_pcmso_exames"("riscoId");

-- AddForeignKey
ALTER TABLE "sst_trabalhadores" ADD CONSTRAINT "sst_trabalhadores_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_trabalhadores" ADD CONSTRAINT "sst_trabalhadores_gheId_fkey" FOREIGN KEY ("gheId") REFERENCES "sst_ghe"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_pcmso" ADD CONSTRAINT "sst_pcmso_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_pcmso" ADD CONSTRAINT "sst_pcmso_pgrId_fkey" FOREIGN KEY ("pgrId") REFERENCES "sst_pgr"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_pcmso" ADD CONSTRAINT "sst_pcmso_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_pcmso_exames" ADD CONSTRAINT "sst_pcmso_exames_pcmsoId_fkey" FOREIGN KEY ("pcmsoId") REFERENCES "sst_pcmso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_pcmso_exames" ADD CONSTRAINT "sst_pcmso_exames_gheId_fkey" FOREIGN KEY ("gheId") REFERENCES "sst_ghe"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_pcmso_exames" ADD CONSTRAINT "sst_pcmso_exames_riscoId_fkey" FOREIGN KEY ("riscoId") REFERENCES "sst_riscos"("id") ON DELETE SET NULL ON UPDATE CASCADE;



-- Segurança (padrão do projeto no Supabase): RLS ligado e sem políticas.
-- sst_trabalhadores guarda CPF e data de nascimento: dado pessoal, o acesso
-- é só pelo servidor da aplicação, nunca pela chave anônima do Supabase.
ALTER TABLE "sst_trabalhadores" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_pcmso" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_pcmso_exames" ENABLE ROW LEVEL SECURITY;
