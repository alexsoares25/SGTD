-- Reversão do módulo de engenharia. APAGA as tabelas engenharia_* e TODOS os
-- serviços, etapas, registros e documentos cadastrados nelas (os arquivos no
-- Storage ficam). Não toca em nenhuma outra tabela.

-- DropForeignKey
ALTER TABLE "engenharia_servicos" DROP CONSTRAINT "engenharia_servicos_empresaId_fkey";

-- DropForeignKey
ALTER TABLE "engenharia_servicos" DROP CONSTRAINT "engenharia_servicos_responsavelId_fkey";

-- DropForeignKey
ALTER TABLE "engenharia_servicos" DROP CONSTRAINT "engenharia_servicos_orcamentoId_fkey";

-- DropForeignKey
ALTER TABLE "engenharia_etapas" DROP CONSTRAINT "engenharia_etapas_servicoId_fkey";

-- DropForeignKey
ALTER TABLE "engenharia_registros" DROP CONSTRAINT "engenharia_registros_servicoId_fkey";

-- DropForeignKey
ALTER TABLE "engenharia_documentos" DROP CONSTRAINT "engenharia_documentos_servicoId_fkey";

-- DropForeignKey
ALTER TABLE "engenharia_documentos" DROP CONSTRAINT "engenharia_documentos_enviadoPorId_fkey";

-- DropTable
DROP TABLE "engenharia_servicos";

-- DropTable
DROP TABLE "engenharia_etapas";

-- DropTable
DROP TABLE "engenharia_registros";

-- DropTable
DROP TABLE "engenharia_documentos";

-- DropEnum
DROP TYPE "TipoServicoEngenharia";

-- DropEnum
DROP TYPE "StatusServicoEngenharia";

-- DropEnum
DROP TYPE "StatusEtapaEngenharia";

-- DropEnum
DROP TYPE "TipoRegistroEngenharia";

-- DropEnum
DROP TYPE "StatusRegistroEngenharia";

-- DropEnum
DROP TYPE "CategoriaDocumentoEngenharia";

