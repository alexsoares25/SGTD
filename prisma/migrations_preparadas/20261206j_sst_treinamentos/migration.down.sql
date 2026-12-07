-- Reversão de 20261206j_sst_treinamentos.
-- Apaga os registros de treinamento realizado. Só faz sentido logo após a
-- aplicação, antes de o módulo receber dados: o certificado é documento que a
-- NR-01 manda arquivar (1.7.3).

DROP TABLE IF EXISTS "sst_treinamentos_realizados";
DROP TYPE IF EXISTS "ModalidadeTreinamentoSst";
DROP TYPE IF EXISTS "MotivoEventualSst";
DROP TYPE IF EXISTS "TipoTreinamentoSst";
