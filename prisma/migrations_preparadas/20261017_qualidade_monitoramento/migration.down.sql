-- Reversão do módulo de qualidade. APAGA as tabelas qualidade_* e TODO o
-- histórico de verificações e incidentes guardado nelas. Exporte antes
-- (relatório CSV em /admin/qualidade/relatorios) se o histórico importar.
-- Não toca em nenhuma outra tabela.

-- DropForeignKey
ALTER TABLE "qualidade_plano_itens" DROP CONSTRAINT "qualidade_plano_itens_planoId_fkey";

-- DropForeignKey
ALTER TABLE "qualidade_plano_itens" DROP CONSTRAINT "qualidade_plano_itens_verificacaoId_fkey";

-- DropForeignKey
ALTER TABLE "qualidade_execucoes" DROP CONSTRAINT "qualidade_execucoes_planoId_fkey";

-- DropForeignKey
ALTER TABLE "qualidade_resultados" DROP CONSTRAINT "qualidade_resultados_execucaoId_fkey";

-- DropForeignKey
ALTER TABLE "qualidade_resultados" DROP CONSTRAINT "qualidade_resultados_verificacaoId_fkey";

-- DropForeignKey
ALTER TABLE "qualidade_resultados" DROP CONSTRAINT "qualidade_resultados_incidenteId_fkey";

-- DropForeignKey
ALTER TABLE "qualidade_ocorrencias" DROP CONSTRAINT "qualidade_ocorrencias_incidenteId_fkey";

-- DropForeignKey
ALTER TABLE "qualidade_incidente_historico" DROP CONSTRAINT "qualidade_incidente_historico_incidenteId_fkey";

-- DropTable
DROP TABLE "qualidade_verificacoes";

-- DropTable
DROP TABLE "qualidade_planos";

-- DropTable
DROP TABLE "qualidade_plano_itens";

-- DropTable
DROP TABLE "qualidade_execucoes";

-- DropTable
DROP TABLE "qualidade_resultados";

-- DropTable
DROP TABLE "qualidade_incidentes";

-- DropTable
DROP TABLE "qualidade_ocorrencias";

-- DropTable
DROP TABLE "qualidade_incidente_historico";

-- DropTable
DROP TABLE "qualidade_travas";

-- DropEnum
DROP TYPE "QualidadeGravidade";

-- DropEnum
DROP TYPE "QualidadeResultadoTipo";

-- DropEnum
DROP TYPE "QualidadeDimensao";

-- DropEnum
DROP TYPE "QualidadeTipoVerificacao";

-- DropEnum
DROP TYPE "QualidadeStatusExecucao";

-- DropEnum
DROP TYPE "QualidadeOrigemExecucao";

-- DropEnum
DROP TYPE "QualidadeStatusIncidente";

-- DropEnum
DROP TYPE "QualidadePrioridade";

