-- ============================================================================
-- Empresa: coordenadas geográficas opcionais para exibição em mapa.
-- Aditivo. Empresas existentes ficam com NULL e simplesmente não aparecem.
-- ============================================================================

ALTER TABLE "Empresa"
    ADD COLUMN "latitude" DOUBLE PRECISION,
    ADD COLUMN "longitude" DOUBLE PRECISION;

-- Índice parcial — só empresas com coordenadas. Acelera o GET do mapa.
CREATE INDEX "Empresa_geo_idx"
    ON "Empresa"("latitude", "longitude")
    WHERE "latitude" IS NOT NULL AND "longitude" IS NOT NULL;
