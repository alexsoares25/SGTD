-- 20261206i_sst_epi
--
-- O que esta migration faz, e por quê:
--   1. sst_epis — cadastro de EPI por cliente, com o CA (NR-06, item 6.4.1),
--      a categoria do Anexo I, a periodicidade de troca e se exige treinamento.
--   2. sst_epi_entregas — o registro de fornecimento ao empregado (6.5.1 "d").
--      Guarda o CA e a validade do CA como eram no dia da entrega, para a
--      ficha continuar verdadeira se o cadastro for corrigido depois.
--
-- Só ADICIONA tipos e tabelas; nenhuma tabela existente ganha coluna.
-- NÃO aplicar em produção sem aprovação de quem responde pelo banco.
-- Reversão: migration.down.sql.

-- CreateEnum
CREATE TYPE "CategoriaEpiSst" AS ENUM ('CABECA', 'OLHOS_FACE', 'AUDITIVA', 'RESPIRATORIA', 'TRONCO', 'MEMBROS_SUPERIORES', 'MEMBROS_INFERIORES', 'CORPO_INTEIRO', 'QUEDAS');

-- CreateEnum
CREATE TYPE "MotivoEntregaEpiSst" AS ENUM ('PRIMEIRO_FORNECIMENTO', 'TROCA_PERIODICA', 'SUBSTITUICAO_DANIFICADO', 'SUBSTITUICAO_EXTRAVIADO', 'MUDANCA_DE_FUNCAO', 'COMPLEMENTO');

-- CreateEnum
CREATE TYPE "FormaConfirmacaoEpiSst" AS ENUM ('ASSINATURA_NA_FICHA', 'ASSINATURA_ELETRONICA', 'BIOMETRIA');

-- CreateTable
CREATE TABLE "sst_epis" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "categoria" "CategoriaEpiSst" NOT NULL,
    "certificadoAprovacao" TEXT NOT NULL,
    "caValidade" TIMESTAMP(3),
    "fabricante" TEXT,
    "modelo" TEXT,
    "descartavel" BOOLEAN NOT NULL DEFAULT false,
    "periodicidadeTrocaDias" INTEGER,
    "exigeTreinamento" BOOLEAN NOT NULL DEFAULT false,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_epis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_epi_entregas" (
    "id" TEXT NOT NULL,
    "trabalhadorId" TEXT NOT NULL,
    "epiId" TEXT NOT NULL,
    "dataEntrega" TIMESTAMP(3) NOT NULL,
    "quantidade" INTEGER NOT NULL DEFAULT 1,
    "motivo" "MotivoEntregaEpiSst" NOT NULL,
    "caNaEntrega" TEXT NOT NULL,
    "caValidadeNaEntrega" TIMESTAMP(3),
    "lote" TEXT,
    "tamanho" TEXT,
    "validadeProduto" TIMESTAMP(3),
    "informacoesRepassadas" BOOLEAN NOT NULL DEFAULT false,
    "treinamentoRealizado" BOOLEAN NOT NULL DEFAULT false,
    "formaConfirmacao" "FormaConfirmacaoEpiSst",
    "confirmadoEm" TIMESTAMP(3),
    "devolvidoEm" TIMESTAMP(3),
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_epi_entregas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sst_epis_empresaId_idx" ON "sst_epis"("empresaId");

-- CreateIndex
CREATE INDEX "sst_epis_categoria_idx" ON "sst_epis"("categoria");

-- CreateIndex
CREATE UNIQUE INDEX "sst_epis_empresaId_certificadoAprovacao_key" ON "sst_epis"("empresaId", "certificadoAprovacao");

-- CreateIndex
CREATE INDEX "sst_epi_entregas_trabalhadorId_dataEntrega_idx" ON "sst_epi_entregas"("trabalhadorId", "dataEntrega");

-- CreateIndex
CREATE INDEX "sst_epi_entregas_epiId_idx" ON "sst_epi_entregas"("epiId");

-- AddForeignKey
ALTER TABLE "sst_epis" ADD CONSTRAINT "sst_epis_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_epi_entregas" ADD CONSTRAINT "sst_epi_entregas_trabalhadorId_fkey" FOREIGN KEY ("trabalhadorId") REFERENCES "sst_trabalhadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_epi_entregas" ADD CONSTRAINT "sst_epi_entregas_epiId_fkey" FOREIGN KEY ("epiId") REFERENCES "sst_epis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Padrão do projeto: tabela nova nasce com RLS ligada e sem policy. O acesso
-- é só pelo servidor da aplicação, nunca pela chave anônima do Supabase.
ALTER TABLE "sst_epis" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_epi_entregas" ENABLE ROW LEVEL SECURITY;
