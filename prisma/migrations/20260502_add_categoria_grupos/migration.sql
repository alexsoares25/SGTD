-- ============================================================================
-- Categorias dinâmicas (CategoriaGrupo + CategoriaItem)
-- Substituem progressivamente enums hardcoded para domínios extensíveis.
-- ============================================================================

CREATE TABLE "categoria_grupos" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categoria_grupos_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "categoria_grupos_slug_key" ON "categoria_grupos"("slug");
CREATE INDEX "categoria_grupos_ativo_ordem_idx" ON "categoria_grupos"("ativo", "ordem");

CREATE TABLE "categoria_itens" (
    "id" TEXT NOT NULL,
    "grupoId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "cor" TEXT,
    "icone" TEXT,
    "codigoExterno" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categoria_itens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "categoria_itens_grupoId_slug_key" ON "categoria_itens"("grupoId", "slug");
CREATE INDEX "categoria_itens_grupoId_ativo_ordem_idx" ON "categoria_itens"("grupoId", "ativo", "ordem");

ALTER TABLE "categoria_itens"
    ADD CONSTRAINT "categoria_itens_grupoId_fkey"
    FOREIGN KEY ("grupoId") REFERENCES "categoria_grupos"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
