-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRATION DO SST — EXAMES REALIZADOS E ASO — NÃO APLICADA
-- ═══════════════════════════════════════════════════════════════════════════
-- Registro do exame que foi efetivamente feito no trabalhador: natureza
-- (7.5.6), espécie clínica ou complementar (7.5.7), conclusão de aptidão
-- para o ASO (7.5.19.1 "e"), leitura do complementar, agravo relacionado ao
-- trabalho e CAT. É o que permite preencher as alíneas "a" a "e" do
-- relatório analítico anual (7.6.2), que até aqui saíam em branco, e emitir
-- o ASO do 7.5.19.
--
-- Depende da migration 20261206_sst_trabalhadores_pcmso (tabelas
-- sst_trabalhadores, sst_pcmso e sst_pcmso_exames). Aplicar depois dela.
--
-- Regra do projeto: DATABASE_URL aponta para o Supabase de PRODUÇÃO —
-- aplicar só com aprovação explícita do responsável.
--
-- Alteração 100% ADITIVA: cria 3 tipos enum e 1 tabela. Não altera nem
-- apaga nenhuma tabela, coluna ou dado existente — conferido com
-- `prisma migrate diff` entre o schema de antes e o de agora.
--
-- Reversão: migration.down.sql (apaga SÓ a tabela nova e seus dados).
--
-- SITUAÇÃO: preparada, ainda NÃO aplicada em produção. Ao aplicar, registrar
-- aqui a data e o que foi conferido antes e depois, como nas anteriores.
-- ═══════════════════════════════════════════════════════════════════════════

-- CreateEnum
CREATE TYPE "EspecieExameSst" AS ENUM ('CLINICO', 'COMPLEMENTAR');

-- CreateEnum
CREATE TYPE "AptidaoSst" AS ENUM ('APTO', 'APTO_COM_RESTRICAO', 'INAPTO');

-- CreateEnum
CREATE TYPE "InterpretacaoExameSst" AS ENUM ('NORMAL', 'ALTERADO', 'INCONCLUSIVO');

-- CreateTable
CREATE TABLE "sst_exames_realizados" (
    "id" TEXT NOT NULL,
    "trabalhadorId" TEXT NOT NULL,
    "pcmsoId" TEXT,
    "examePrevistoId" TEXT,
    "natureza" "TipoExameSst" NOT NULL,
    "especie" "EspecieExameSst" NOT NULL,
    "exame" TEXT NOT NULL,
    "dataRealizacao" TIMESTAMP(3) NOT NULL,
    "aptidao" "AptidaoSst",
    "interpretacao" "InterpretacaoExameSst",
    "agravoRelacionado" TEXT,
    "catEmitida" BOOLEAN NOT NULL DEFAULT false,
    "numeroCat" TEXT,
    "medicoExaminador" TEXT,
    "crmExaminador" TEXT,
    "asoEmitidoEm" TIMESTAMP(3),
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_exames_realizados_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sst_exames_realizados_trabalhadorId_idx" ON "sst_exames_realizados"("trabalhadorId");

-- CreateIndex
CREATE INDEX "sst_exames_realizados_pcmsoId_idx" ON "sst_exames_realizados"("pcmsoId");

-- CreateIndex
CREATE INDEX "sst_exames_realizados_dataRealizacao_idx" ON "sst_exames_realizados"("dataRealizacao");

-- CreateIndex
CREATE INDEX "sst_exames_realizados_natureza_idx" ON "sst_exames_realizados"("natureza");

-- AddForeignKey
ALTER TABLE "sst_exames_realizados" ADD CONSTRAINT "sst_exames_realizados_trabalhadorId_fkey" FOREIGN KEY ("trabalhadorId") REFERENCES "sst_trabalhadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_exames_realizados" ADD CONSTRAINT "sst_exames_realizados_pcmsoId_fkey" FOREIGN KEY ("pcmsoId") REFERENCES "sst_pcmso"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_exames_realizados" ADD CONSTRAINT "sst_exames_realizados_examePrevistoId_fkey" FOREIGN KEY ("examePrevistoId") REFERENCES "sst_pcmso_exames"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ───────────────────────────────────────────────────────────────────────────
-- RLS: padrão do projeto. A tabela guarda dado de saúde — o mais sensível do
-- módulo. Fica alcançável só pelo servidor da aplicação, nunca pela chave
-- anônima do Supabase. Sem policy: nenhum acesso direto é permitido.
-- ───────────────────────────────────────────────────────────────────────────
ALTER TABLE "sst_exames_realizados" ENABLE ROW LEVEL SECURITY;
