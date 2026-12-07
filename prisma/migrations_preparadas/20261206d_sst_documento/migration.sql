-- 20261206d_sst_documento
--
-- O que esta migration faz, e por quê:
--   1. sst_pgr_revisoes  — histórico de revisões do PGR. A NR-01 (item
--      1.5.7.3.2) manda rastrear as alterações e guardá-las por 20 anos; o
--      número da revisão sozinho não diz o que mudou nem por quê.
--   2. sst_treinamentos  — matriz de treinamentos por grupo homogêneo, com
--      a norma que exige, carga horária e reciclagem (NR-01, item 1.7:
--      treinamento inicial, periódico e eventual, com certificado).
--   3. sst_pgr.planoEmergencia e recursosEmergencia — NR-01, item 1.5.6.
--   4. sst_pcmso.atividadesCriticas — NR-07, item 7.5.3: avaliação do
--      estado de saúde dos empregados em atividades críticas.
--   5. enum MotivoRevisaoSst.
--
-- Depende de: 20261206c_sst_esocial.
--
-- 100% ADITIVA: só CREATE TABLE, CREATE TYPE, CREATE INDEX e ADD COLUMN.
-- Não há DROP, ALTER COLUMN nem RENAME, e nenhuma coluna nova é NOT NULL
-- sem DEFAULT — aplicar em base com dados não perde nem trava nada.
--
-- Reversão: migration.down.sql, no mesmo diretório.
--
-- SITUAÇÃO: preparada, ainda NÃO aplicada em produção. O DATABASE_URL deste
-- projeto aponta para o Supabase de produção; aplicar só com aprovação
-- explícita do responsável.

-- CreateEnum
CREATE TYPE "MotivoRevisaoSst" AS ENUM ('EMISSAO_INICIAL', 'PERIODICA', 'MUDANCA_DE_PROCESSO', 'ACIDENTE_OU_DOENCA', 'INEFICACIA_DE_MEDIDA', 'EXIGENCIA_LEGAL', 'AUDITORIA');

-- AlterTable
ALTER TABLE "sst_pgr" ADD COLUMN     "planoEmergencia" TEXT,
ADD COLUMN     "recursosEmergencia" TEXT;

-- AlterTable
ALTER TABLE "sst_pcmso" ADD COLUMN     "atividadesCriticas" TEXT;

-- CreateTable
CREATE TABLE "sst_pgr_revisoes" (
    "id" TEXT NOT NULL,
    "pgrId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "data" TIMESTAMP(3) NOT NULL,
    "descricao" TEXT NOT NULL,
    "motivo" "MotivoRevisaoSst" NOT NULL DEFAULT 'PERIODICA',
    "responsavelId" TEXT,
    "responsavelNome" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_pgr_revisoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_treinamentos" (
    "id" TEXT NOT NULL,
    "pgrId" TEXT NOT NULL,
    "gheId" TEXT,
    "titulo" TEXT NOT NULL,
    "norma" TEXT,
    "cargaHorariaInicial" INTEGER,
    "cargaHorariaReciclagem" INTEGER,
    "reciclagemMeses" INTEGER,
    "obrigatorio" BOOLEAN NOT NULL DEFAULT true,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_treinamentos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sst_pgr_revisoes_pgrId_idx" ON "sst_pgr_revisoes"("pgrId");

-- CreateIndex
CREATE UNIQUE INDEX "sst_pgr_revisoes_pgrId_numero_key" ON "sst_pgr_revisoes"("pgrId", "numero");

-- CreateIndex
CREATE INDEX "sst_treinamentos_pgrId_idx" ON "sst_treinamentos"("pgrId");

-- CreateIndex
CREATE INDEX "sst_treinamentos_gheId_idx" ON "sst_treinamentos"("gheId");

-- AddForeignKey
ALTER TABLE "sst_pgr_revisoes" ADD CONSTRAINT "sst_pgr_revisoes_pgrId_fkey" FOREIGN KEY ("pgrId") REFERENCES "sst_pgr"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_pgr_revisoes" ADD CONSTRAINT "sst_pgr_revisoes_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_treinamentos" ADD CONSTRAINT "sst_treinamentos_pgrId_fkey" FOREIGN KEY ("pgrId") REFERENCES "sst_pgr"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_treinamentos" ADD CONSTRAINT "sst_treinamentos_gheId_fkey" FOREIGN KEY ("gheId") REFERENCES "sst_ghe"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Padrão do projeto: tabela nova nasce com RLS ligada e sem policy. O acesso
-- é só pelo servidor da aplicação, nunca pela chave anônima do Supabase.
ALTER TABLE "sst_pgr_revisoes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_treinamentos" ENABLE ROW LEVEL SECURITY;
