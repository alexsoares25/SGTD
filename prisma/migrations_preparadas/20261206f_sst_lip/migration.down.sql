-- Reversão de 20261206f_sst_lip.
-- Apaga os laudos de insalubridade e periculosidade e seus itens. Só faz
-- sentido logo após a aplicação, antes de o módulo receber dados.

DROP TABLE IF EXISTS "sst_lip_itens";
DROP TABLE IF EXISTS "sst_lip";
DROP TYPE IF EXISTS "GrauInsalubridade";
