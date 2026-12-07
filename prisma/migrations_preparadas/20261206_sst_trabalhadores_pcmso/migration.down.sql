-- Reversão do cadastro de trabalhadores e do PCMSO. APAGA as 3 tabelas e
-- TODOS os trabalhadores, programas e exames previstos nelas. Não toca em
-- nenhuma outra tabela, nem no enum "StatusPgr", que é do PGR.

-- DropForeignKey
ALTER TABLE "sst_trabalhadores" DROP CONSTRAINT "sst_trabalhadores_empresaId_fkey";

-- DropForeignKey
ALTER TABLE "sst_trabalhadores" DROP CONSTRAINT "sst_trabalhadores_gheId_fkey";

-- DropForeignKey
ALTER TABLE "sst_pcmso" DROP CONSTRAINT "sst_pcmso_empresaId_fkey";

-- DropForeignKey
ALTER TABLE "sst_pcmso" DROP CONSTRAINT "sst_pcmso_pgrId_fkey";

-- DropForeignKey
ALTER TABLE "sst_pcmso" DROP CONSTRAINT "sst_pcmso_responsavelId_fkey";

-- DropForeignKey
ALTER TABLE "sst_pcmso_exames" DROP CONSTRAINT "sst_pcmso_exames_pcmsoId_fkey";

-- DropForeignKey
ALTER TABLE "sst_pcmso_exames" DROP CONSTRAINT "sst_pcmso_exames_gheId_fkey";

-- DropForeignKey
ALTER TABLE "sst_pcmso_exames" DROP CONSTRAINT "sst_pcmso_exames_riscoId_fkey";

-- DropTable
DROP TABLE "sst_pcmso_exames";

-- DropTable
DROP TABLE "sst_pcmso";

-- DropTable
DROP TABLE "sst_trabalhadores";

-- DropEnum
DROP TYPE "TipoExameSst";

-- DropEnum
DROP TYPE "SituacaoTrabalhadorSst";
