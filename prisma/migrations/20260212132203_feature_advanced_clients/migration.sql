/*
  Warnings:

  - You are about to drop the column `cnpj` on the `Empresa` table. All the data in the column will be lost.
  - Made the column `usuarioId` on table `AuditLog` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `atualizadoEm` to the `Empresa` table without a default value. This is not possible if the table is not empty.
  - Added the required column `nome` to the `Empresa` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "ContatoEmpresa" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "empresaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cargo" TEXT,
    "departamento" TEXT,
    "email" TEXT NOT NULL,
    "telefone" TEXT,
    "whatsapp" TEXT,
    "principal" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ContatoEmpresa_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "entidade" TEXT NOT NULL,
    "entidadeId" TEXT NOT NULL,
    "acao" TEXT NOT NULL,
    "detalhes" TEXT,
    "usuarioId" TEXT NOT NULL,
    "antes" JSONB,
    "depois" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_AuditLog" ("acao", "createdAt", "detalhes", "entidade", "entidadeId", "id", "usuarioId") SELECT "acao", "createdAt", "detalhes", "entidade", "entidadeId", "id", "usuarioId" FROM "AuditLog";
DROP TABLE "AuditLog";
ALTER TABLE "new_AuditLog" RENAME TO "AuditLog";
CREATE TABLE "new_Empresa" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "razaoSocial" TEXT,
    "nomeFantasia" TEXT,
    "tipoPessoa" TEXT NOT NULL DEFAULT 'PJ',
    "cpfCnpj" TEXT,
    "inscricaoEstadual" TEXT,
    "dataFundacao" DATETIME,
    "tipo" TEXT NOT NULL,
    "segmento" TEXT,
    "nivel" TEXT,
    "risco" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ATIVO',
    "condicaoPagamento" TEXT,
    "limiteCredito" REAL,
    "descontoPadrao" REAL,
    "observacoesInternas" TEXT,
    "contato" TEXT,
    "email" TEXT,
    "endereco" JSONB,
    "configuracoes" JSONB,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Empresa" ("configuracoes", "contato", "createdAt", "email", "endereco", "id", "nomeFantasia", "razaoSocial", "status", "tipo", "updatedAt") SELECT "configuracoes", "contato", "createdAt", "email", "endereco", "id", "nomeFantasia", "razaoSocial", "status", "tipo", "updatedAt" FROM "Empresa";
DROP TABLE "Empresa";
ALTER TABLE "new_Empresa" RENAME TO "Empresa";
CREATE UNIQUE INDEX "Empresa_cpfCnpj_key" ON "Empresa"("cpfCnpj");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
