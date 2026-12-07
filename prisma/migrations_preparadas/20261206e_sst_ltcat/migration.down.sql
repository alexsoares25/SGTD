-- Reversão de 20261206e_sst_ltcat.
-- Apaga os laudos gravados: só rode se a aplicação desta migration foi um
-- engano, ou numa base de teste.

DROP TABLE IF EXISTS "sst_ltcat";
DROP TYPE IF EXISTS "HabilitacaoLtcat";
