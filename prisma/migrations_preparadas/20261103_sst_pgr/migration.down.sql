-- Reversão do módulo SST/PGR. APAGA as tabelas sst_* e TODOS os programas,
-- grupos, riscos e ações cadastrados nelas. Não toca em nenhuma outra tabela.

-- DropForeignKey
ALTER TABLE "sst_pgr" DROP CONSTRAINT "sst_pgr_empresaId_fkey";

-- DropForeignKey
ALTER TABLE "sst_pgr" DROP CONSTRAINT "sst_pgr_responsavelId_fkey";

-- DropForeignKey
ALTER TABLE "sst_ghe" DROP CONSTRAINT "sst_ghe_pgrId_fkey";

-- DropForeignKey
ALTER TABLE "sst_riscos" DROP CONSTRAINT "sst_riscos_gheId_fkey";

-- DropForeignKey
ALTER TABLE "sst_acoes" DROP CONSTRAINT "sst_acoes_pgrId_fkey";

-- DropForeignKey
ALTER TABLE "sst_acoes" DROP CONSTRAINT "sst_acoes_riscoId_fkey";

-- DropTable
DROP TABLE "sst_pgr";

-- DropTable
DROP TABLE "sst_ghe";

-- DropTable
DROP TABLE "sst_riscos";

-- DropTable
DROP TABLE "sst_acoes";

-- DropEnum
DROP TYPE "StatusPgr";

-- DropEnum
DROP TYPE "TipoRiscoSst";

-- DropEnum
DROP TYPE "ExposicaoSst";

-- DropEnum
DROP TYPE "HierarquiaControleSst";

-- DropEnum
DROP TYPE "StatusAcaoSst";

