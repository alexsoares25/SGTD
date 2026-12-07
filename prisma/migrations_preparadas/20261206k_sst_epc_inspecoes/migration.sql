-- 20261206k_sst_epc_inspecoes
--
-- O que esta migration faz, e por quê (NR-01, itens 1.5.5.1 e 1.5.5.3):
--   1. sst_epcs — medida de proteção coletiva do cliente, ligada
--      opcionalmente ao PGR, ao grupo e ao risco; guarda a implantação, a
--      periodicidade de verificação (decisão da organização) e a informação
--      aos trabalhadores (1.5.5.1.3).
--   2. sst_epc_verificacoes — inspeção, manutenção e ajuste do EPC, com o
--      resultado (1.5.5.3.1 e 1.5.5.3.2.1).
--   3. sst_inspecoes e sst_inspecao_itens — inspeção dos locais e
--      equipamentos de trabalho (1.5.5.3.2 "b"); o item não conforme pode
--      virar ação do plano de ação do PGR, guardada em acaoId.
--
-- Só ADICIONA tipos e tabelas; nenhuma tabela existente ganha coluna.
-- NÃO aplicar em produção sem aprovação de quem responde pelo banco.
-- Reversão: migration.down.sql.

-- CreateEnum
CREATE TYPE "TipoVerificacaoEpcSst" AS ENUM ('INSPECAO', 'MANUTENCAO_PREVENTIVA', 'MANUTENCAO_CORRETIVA', 'AJUSTE');

-- CreateEnum
CREATE TYPE "ResultadoInspecaoSst" AS ENUM ('CONFORME', 'NAO_CONFORME', 'NAO_APLICAVEL');

-- CreateTable
CREATE TABLE "sst_epcs" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "pgrId" TEXT,
    "gheId" TEXT,
    "riscoId" TEXT,
    "descricao" TEXT NOT NULL,
    "localizacao" TEXT,
    "implantadoEm" TIMESTAMP(3),
    "periodicidadeVerificacaoDias" INTEGER,
    "trabalhadoresInformados" BOOLEAN NOT NULL DEFAULT false,
    "trabalhadoresInformadosEm" TIMESTAMP(3),
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_epcs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_epc_verificacoes" (
    "id" TEXT NOT NULL,
    "epcId" TEXT NOT NULL,
    "data" TIMESTAMP(3) NOT NULL,
    "tipo" "TipoVerificacaoEpcSst" NOT NULL,
    "resultado" "ResultadoInspecaoSst" NOT NULL,
    "responsavel" TEXT,
    "descricao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_epc_verificacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_inspecoes" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "pgrId" TEXT,
    "gheId" TEXT,
    "titulo" TEXT NOT NULL,
    "local" TEXT,
    "dataInspecao" TIMESTAMP(3) NOT NULL,
    "responsavel" TEXT,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_inspecoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_inspecao_itens" (
    "id" TEXT NOT NULL,
    "inspecaoId" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL,
    "descricao" TEXT NOT NULL,
    "resultado" "ResultadoInspecaoSst" NOT NULL,
    "observacao" TEXT,
    "acaoId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_inspecao_itens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sst_epcs_empresaId_idx" ON "sst_epcs"("empresaId");

-- CreateIndex
CREATE INDEX "sst_epcs_pgrId_idx" ON "sst_epcs"("pgrId");

-- CreateIndex
CREATE INDEX "sst_epcs_gheId_idx" ON "sst_epcs"("gheId");

-- CreateIndex
CREATE INDEX "sst_epcs_riscoId_idx" ON "sst_epcs"("riscoId");

-- CreateIndex
CREATE INDEX "sst_epc_verificacoes_epcId_data_idx" ON "sst_epc_verificacoes"("epcId", "data");

-- CreateIndex
CREATE INDEX "sst_inspecoes_empresaId_dataInspecao_idx" ON "sst_inspecoes"("empresaId", "dataInspecao");

-- CreateIndex
CREATE INDEX "sst_inspecoes_pgrId_idx" ON "sst_inspecoes"("pgrId");

-- CreateIndex
CREATE INDEX "sst_inspecoes_gheId_idx" ON "sst_inspecoes"("gheId");

-- CreateIndex
CREATE INDEX "sst_inspecao_itens_inspecaoId_ordem_idx" ON "sst_inspecao_itens"("inspecaoId", "ordem");

-- CreateIndex
CREATE INDEX "sst_inspecao_itens_acaoId_idx" ON "sst_inspecao_itens"("acaoId");

-- AddForeignKey
ALTER TABLE "sst_epcs" ADD CONSTRAINT "sst_epcs_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_epcs" ADD CONSTRAINT "sst_epcs_pgrId_fkey" FOREIGN KEY ("pgrId") REFERENCES "sst_pgr"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_epcs" ADD CONSTRAINT "sst_epcs_gheId_fkey" FOREIGN KEY ("gheId") REFERENCES "sst_ghe"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_epcs" ADD CONSTRAINT "sst_epcs_riscoId_fkey" FOREIGN KEY ("riscoId") REFERENCES "sst_riscos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_epc_verificacoes" ADD CONSTRAINT "sst_epc_verificacoes_epcId_fkey" FOREIGN KEY ("epcId") REFERENCES "sst_epcs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_inspecoes" ADD CONSTRAINT "sst_inspecoes_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_inspecoes" ADD CONSTRAINT "sst_inspecoes_pgrId_fkey" FOREIGN KEY ("pgrId") REFERENCES "sst_pgr"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_inspecoes" ADD CONSTRAINT "sst_inspecoes_gheId_fkey" FOREIGN KEY ("gheId") REFERENCES "sst_ghe"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_inspecao_itens" ADD CONSTRAINT "sst_inspecao_itens_inspecaoId_fkey" FOREIGN KEY ("inspecaoId") REFERENCES "sst_inspecoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_inspecao_itens" ADD CONSTRAINT "sst_inspecao_itens_acaoId_fkey" FOREIGN KEY ("acaoId") REFERENCES "sst_acoes"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Padrão do projeto: tabela nova nasce com RLS ligada e sem policy. O acesso
-- é só pelo servidor da aplicação, nunca pela chave anônima do Supabase.
ALTER TABLE "sst_epcs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_epc_verificacoes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_inspecoes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_inspecao_itens" ENABLE ROW LEVEL SECURITY;
