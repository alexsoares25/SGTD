-- Reversão de 20261206h_sst_pca.
-- Apaga o PCA e todos os audiogramas lançados. Só faz sentido logo após a
-- aplicação, antes de o módulo receber dados. Os exames realizados (0281) que
-- um audiograma criou são do prontuário e não são tocados.

DROP TABLE IF EXISTS "sst_audiometrias";
DROP TABLE IF EXISTS "sst_pcas";
