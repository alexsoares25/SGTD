-- Reversão de 20261206l_sst_cat.
-- Apaga as CATs e os eventos S-2210 já gerados: só faz sentido logo após a
-- aplicação, antes de o módulo receber dados. Recria o enum sem S_2210
-- porque o PostgreSQL não remove valor de enum.

DELETE FROM "sst_eventos_esocial" WHERE "tipo" = 'S_2210';

ALTER TABLE "sst_eventos_esocial" DROP CONSTRAINT IF EXISTS "sst_eventos_esocial_catId_fkey";
DROP INDEX IF EXISTS "sst_eventos_esocial_catId_idx";
ALTER TABLE "sst_eventos_esocial" DROP COLUMN IF EXISTS "catId";

DROP TABLE IF EXISTS "sst_cats";

ALTER TYPE "TipoEventoEsocial" RENAME TO "TipoEventoEsocial_old";
CREATE TYPE "TipoEventoEsocial" AS ENUM ('S_2220', 'S_2240');
ALTER TABLE "sst_eventos_esocial"
    ALTER COLUMN "tipo" TYPE "TipoEventoEsocial" USING "tipo"::text::"TipoEventoEsocial";
DROP TYPE "TipoEventoEsocial_old";
