-- Reversão da migration 20261206d_sst_documento.
-- Desfaz só o que ela criou. As tabelas apagadas levam os seus dados: o
-- histórico de revisões do PGR e a matriz de treinamentos.

DROP TABLE IF EXISTS "sst_treinamentos";
DROP TABLE IF EXISTS "sst_pgr_revisoes";

ALTER TABLE "sst_pgr"
    DROP COLUMN IF EXISTS "planoEmergencia",
    DROP COLUMN IF EXISTS "recursosEmergencia";

ALTER TABLE "sst_pcmso" DROP COLUMN IF EXISTS "atividadesCriticas";

DROP TYPE IF EXISTS "MotivoRevisaoSst";
