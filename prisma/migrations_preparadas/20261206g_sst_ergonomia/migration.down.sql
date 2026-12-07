-- Reversão de 20261206g_sst_ergonomia.
-- Apaga as AEP/AET, suas situações e verificações. Só faz sentido logo após
-- a aplicação, antes de o módulo receber dados. Os riscos e ações que uma
-- situação levou ao PGR são do PGR e não são tocados.

DROP TABLE IF EXISTS "sst_ergonomia_verificacoes";
DROP TABLE IF EXISTS "sst_ergonomia_situacoes";
DROP TABLE IF EXISTS "sst_ergonomia";
DROP TYPE IF EXISTS "ResultadoVerificacaoSst";
DROP TYPE IF EXISTS "AbordagemErgonomicaSst";
DROP TYPE IF EXISTS "GatilhoAetSst";
DROP TYPE IF EXISTS "PorteEmpresaSst";
DROP TYPE IF EXISTS "TipoErgonomiaSst";
