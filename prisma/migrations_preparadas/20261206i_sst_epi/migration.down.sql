-- Reversão de 20261206i_sst_epi.
-- Apaga o cadastro de EPI e todos os registros de fornecimento. Só faz
-- sentido logo após a aplicação, antes de o módulo receber dados: a ficha de
-- EPI é registro que a NR-06 manda manter.

DROP TABLE IF EXISTS "sst_epi_entregas";
DROP TABLE IF EXISTS "sst_epis";
DROP TYPE IF EXISTS "FormaConfirmacaoEpiSst";
DROP TYPE IF EXISTS "MotivoEntregaEpiSst";
DROP TYPE IF EXISTS "CategoriaEpiSst";
