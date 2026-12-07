-- ─────────────────────────────────────────────────────────────────────────────
-- add_parceiro_papeis
--
-- Evolução: unifica "Empresa" e "Cliente" em um único cadastro de Parceiros,
-- permitindo múltiplos papéis simultâneos (ex: Cliente + Fornecedor).
--
-- Estratégia não-destrutiva:
--   1. Adiciona coluna `papeis` (jsonb array) com default ["CLIENTE"]
--   2. Cria enum PapelParceiro (novo; não altera TipoEmpresa existente)
--   3. Backfill: converte `tipo` single-value para array de papeis
--   4. GIN index em `papeis` para filtros rápidos
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Novo enum (independente do TipoEmpresa legado)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PapelParceiro') THEN
        CREATE TYPE "PapelParceiro" AS ENUM (
            'CLIENTE',
            'EMPRESA_PROPRIA',
            'MINERADORA',
            'FORNECEDOR',
            'TRANSPORTADOR',
            'PRESTADOR_SERVICO',
            'PARCEIRO',
            'TERCEIRO'
        );
    END IF;
END $$;

-- 2. Adiciona coluna papeis (jsonb com default)
ALTER TABLE "Empresa"
    ADD COLUMN IF NOT EXISTS "papeis" JSONB NOT NULL DEFAULT '["CLIENTE"]'::jsonb;

-- 3. Backfill a partir do campo `tipo` (legacy)
--    TipoEmpresa -> PapelParceiro:
--      CLIENTE    -> ["CLIENTE"]
--      MINERADORA -> ["MINERADORA","CLIENTE"]   (mineradoras são sempre clientes)
--      TERCEIRA   -> ["TERCEIRO"]
--      PARCEIRO   -> ["PARCEIRO"]
UPDATE "Empresa"
SET "papeis" = CASE "tipo"::text
    WHEN 'CLIENTE'    THEN '["CLIENTE"]'::jsonb
    WHEN 'MINERADORA' THEN '["MINERADORA","CLIENTE"]'::jsonb
    WHEN 'TERCEIRA'   THEN '["TERCEIRO"]'::jsonb
    WHEN 'PARCEIRO'   THEN '["PARCEIRO"]'::jsonb
    ELSE '["CLIENTE"]'::jsonb
END
WHERE "papeis" = '["CLIENTE"]'::jsonb; -- só atualiza registros ainda no default

-- 4. Índice GIN para buscas por papel (ex: WHERE papeis @> '["CLIENTE"]')
CREATE INDEX IF NOT EXISTS "Empresa_papeis_idx"
    ON "Empresa" USING GIN ("papeis" jsonb_path_ops);
