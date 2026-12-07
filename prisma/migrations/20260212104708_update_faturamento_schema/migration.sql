-- CreateTable
CREATE TABLE "Pagamento" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "faturamentoId" TEXT NOT NULL,
    "valor" REAL NOT NULL,
    "data" DATETIME NOT NULL,
    "metodo" TEXT NOT NULL,
    "comprovante" TEXT,
    "observacao" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Pagamento_faturamentoId_fkey" FOREIGN KEY ("faturamentoId") REFERENCES "Faturamento" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Faturamento" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "empresaId" TEXT NOT NULL,
    "orcamentoId" TEXT,
    "veiculoId" TEXT,
    "dataEmissao" DATETIME,
    "dataVencimento" DATETIME,
    "periodo" TEXT,
    "valor" REAL NOT NULL,
    "valorPago" REAL NOT NULL DEFAULT 0,
    "notaFiscal" TEXT,
    "descricao" TEXT,
    "servicos" JSONB,
    "status" TEXT NOT NULL DEFAULT 'AGUARDANDO_EMISSAO',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Faturamento_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Faturamento_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Faturamento_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Faturamento" ("createdAt", "empresaId", "id", "periodo", "servicos", "status", "updatedAt", "valor") SELECT "createdAt", "empresaId", "id", "periodo", "servicos", "status", "updatedAt", "valor" FROM "Faturamento";
DROP TABLE "Faturamento";
ALTER TABLE "new_Faturamento" RENAME TO "Faturamento";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
