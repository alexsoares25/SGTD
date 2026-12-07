-- Reversão de 20261206k_sst_epc_inspecoes.
-- Apaga EPC, verificações, inspeções e itens. Só faz sentido logo após a
-- aplicação, antes de o módulo receber dados: o registro de implantação e
-- ajuste das medidas é o que a NR-01 manda manter (1.5.5.3.1).

DROP TABLE IF EXISTS "sst_inspecao_itens";
DROP TABLE IF EXISTS "sst_inspecoes";
DROP TABLE IF EXISTS "sst_epc_verificacoes";
DROP TABLE IF EXISTS "sst_epcs";
DROP TYPE IF EXISTS "ResultadoInspecaoSst";
DROP TYPE IF EXISTS "TipoVerificacaoEpcSst";
