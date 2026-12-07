-- Reversão da migration 20261206b_sst_exames_realizados.
-- ATENÇÃO: apaga a tabela de exames realizados e TODO o seu conteúdo, que é
-- dado de saúde do trabalhador. Conferir antes se há registro em uso.
-- DropForeignKey
ALTER TABLE "public"."sst_exames_realizados" DROP CONSTRAINT "sst_exames_realizados_trabalhadorId_fkey";

-- DropForeignKey
ALTER TABLE "public"."sst_exames_realizados" DROP CONSTRAINT "sst_exames_realizados_pcmsoId_fkey";

-- DropForeignKey
ALTER TABLE "public"."sst_exames_realizados" DROP CONSTRAINT "sst_exames_realizados_examePrevistoId_fkey";

-- DropTable
DROP TABLE "public"."sst_exames_realizados";

-- DropEnum
DROP TYPE "public"."EspecieExameSst";

-- DropEnum
DROP TYPE "public"."AptidaoSst";

-- DropEnum
DROP TYPE "public"."InterpretacaoExameSst";

