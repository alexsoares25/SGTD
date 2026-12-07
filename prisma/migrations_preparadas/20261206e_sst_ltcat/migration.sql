-- 20261206e_sst_ltcat
--
-- O que esta migration faz, e por quê:
--   1. sst_ltcat — Laudo Técnico das Condições Ambientais do Trabalho, do
--      art. 58, § 1º, do Decreto 3.048/1999. Caracteriza, por função e por
--      período, a exposição a agente nocivo do Anexo IV do mesmo decreto;
--      é dele que saem o PPP e o enquadramento para aposentadoria especial.
--      Tabela própria, e não seção do PGR, porque o INSS pede o laudo do
--      período trabalhado: os laudos anteriores continuam valendo como
--      prova depois de substituídos.
--   2. enum HabilitacaoLtcat — o laudo é assinado por engenheiro de
--      segurança do trabalho ou por médico do trabalho (mesmo artigo).
--
-- Depende de: 20261206d_sst_documento.
--
-- 100% ADITIVA: só CREATE TYPE, CREATE TABLE, CREATE INDEX e ADD CONSTRAINT
-- em tabela nova. Nenhuma tabela existente é alterada.
--
-- Reversão: migration.down.sql, no mesmo diretório.
--
-- SITUAÇÃO: preparada, ainda NÃO aplicada em produção. O DATABASE_URL deste
-- projeto aponta para o Supabase de produção; aplicar só com aprovação
-- explícita do responsável.

-- CreateEnum
CREATE TYPE "HabilitacaoLtcat" AS ENUM ('ENGENHEIRO_SEGURANCA', 'MEDICO_TRABALHO');

-- CreateTable
CREATE TABLE "sst_ltcat" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "numeroSequencial" INTEGER NOT NULL,
    "anoReferencia" INTEGER NOT NULL,
    "revisao" INTEGER NOT NULL DEFAULT 0,
    "empresaId" TEXT NOT NULL,
    "pgrId" TEXT,
    "estabelecimento" TEXT NOT NULL,
    "endereco" JSONB,
    "responsavelId" TEXT,
    "habilitacao" "HabilitacaoLtcat",
    "registroConselho" TEXT,
    "numeroArt" TEXT,
    "status" "StatusPgr" NOT NULL DEFAULT 'RASCUNHO',
    "levantamentoInicio" TIMESTAMP(3),
    "levantamentoFim" TIMESTAMP(3),
    "dataEmissao" TIMESTAMP(3),
    "reavaliarAte" TIMESTAMP(3),
    "objetivo" TEXT,
    "metodologia" TEXT,
    "equipamentos" TEXT,
    "conclusao" TEXT,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_ltcat_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sst_ltcat_codigo_key" ON "sst_ltcat"("codigo");

-- CreateIndex
CREATE INDEX "sst_ltcat_empresaId_idx" ON "sst_ltcat"("empresaId");

-- CreateIndex
CREATE INDEX "sst_ltcat_pgrId_idx" ON "sst_ltcat"("pgrId");

-- CreateIndex
CREATE UNIQUE INDEX "sst_ltcat_anoReferencia_numeroSequencial_key" ON "sst_ltcat"("anoReferencia", "numeroSequencial");

-- AddForeignKey
ALTER TABLE "sst_ltcat" ADD CONSTRAINT "sst_ltcat_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_ltcat" ADD CONSTRAINT "sst_ltcat_pgrId_fkey" FOREIGN KEY ("pgrId") REFERENCES "sst_pgr"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_ltcat" ADD CONSTRAINT "sst_ltcat_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Padrão do projeto: tabela nova sobe com RLS habilitada e sem policy. O
-- acesso é sempre pelo servidor da aplicação, nunca pela chave anônima do
-- Supabase — e o laudo traz a exposição nominal por função.
ALTER TABLE "sst_ltcat" ENABLE ROW LEVEL SECURITY;
