-- 20261206f_sst_lip
--
-- O que esta migration faz, e por quê:
--   1. sst_lip       — laudo de insalubridade e periculosidade. Mesmo
--      inventário do PGR, outra pergunta: a NR-15 e a NR-16 decidem
--      adicional de salário, não aposentadoria especial. A caracterização é
--      do empregador, por médico do trabalho ou engenheiro de segurança
--      (art. 195 da CLT; NR-16, item 16.3).
--   2. sst_lip_itens — o enquadramento de cada risco neste laudo: anexo da
--      NR-15, atividade do Anexo 13/14, grau, neutralização (item 15.4) e
--      anexo da NR-16. Fica no laudo, e não no risco do PGR, porque o
--      enquadramento é datado: muda quando a medida de proteção muda.
--   3. enum GrauInsalubridade — NR-15, itens 15.2.1 a 15.2.3 (40/20/10%),
--      com NAO_APURADO para o item recém-trazido do inventário, que o
--      documento imprime como pendência e nunca como "não insalubre".
--
-- Depende de: 20261206e_sst_ltcat.
--
-- 100% ADITIVA: só CREATE TYPE, CREATE TABLE, CREATE INDEX e ADD CONSTRAINT.
-- Não há DROP, ALTER COLUMN nem RENAME, e nenhuma coluna é adicionada a
-- tabela existente — aplicar em base com dados não perde nem trava nada.
--
-- Reversão: migration.down.sql, no mesmo diretório.
--
-- SITUAÇÃO: preparada, ainda NÃO aplicada em produção. O DATABASE_URL deste
-- projeto aponta para o Supabase de produção; aplicar só com aprovação
-- explícita do responsável.

-- CreateEnum
CREATE TYPE "GrauInsalubridade" AS ENUM ('NAO_APURADO', 'NAO_INSALUBRE', 'MINIMO', 'MEDIO', 'MAXIMO');

-- CreateTable
CREATE TABLE "sst_lip" (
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
    "apuraInsalubridade" BOOLEAN NOT NULL DEFAULT true,
    "apuraPericulosidade" BOOLEAN NOT NULL DEFAULT true,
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

    CONSTRAINT "sst_lip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_lip_itens" (
    "id" TEXT NOT NULL,
    "lipId" TEXT NOT NULL,
    "riscoId" TEXT NOT NULL,
    "anexoNr15" TEXT,
    "atividadeAnexo" TEXT,
    "grau" "GrauInsalubridade" NOT NULL DEFAULT 'NAO_APURADO',
    "neutralizado" BOOLEAN NOT NULL DEFAULT false,
    "justificativaNeutra" TEXT,
    "anexoNr16" TEXT,
    "perigosa" BOOLEAN NOT NULL DEFAULT false,
    "fundamentacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_lip_itens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sst_lip_codigo_key" ON "sst_lip"("codigo");

-- CreateIndex
CREATE INDEX "sst_lip_empresaId_idx" ON "sst_lip"("empresaId");

-- CreateIndex
CREATE INDEX "sst_lip_pgrId_idx" ON "sst_lip"("pgrId");

-- CreateIndex
CREATE UNIQUE INDEX "sst_lip_anoReferencia_numeroSequencial_key" ON "sst_lip"("anoReferencia", "numeroSequencial");

-- CreateIndex
CREATE INDEX "sst_lip_itens_lipId_idx" ON "sst_lip_itens"("lipId");

-- CreateIndex
CREATE INDEX "sst_lip_itens_riscoId_idx" ON "sst_lip_itens"("riscoId");

-- CreateIndex
CREATE UNIQUE INDEX "sst_lip_itens_lipId_riscoId_key" ON "sst_lip_itens"("lipId", "riscoId");

-- AddForeignKey
ALTER TABLE "sst_lip" ADD CONSTRAINT "sst_lip_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_lip" ADD CONSTRAINT "sst_lip_pgrId_fkey" FOREIGN KEY ("pgrId") REFERENCES "sst_pgr"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_lip" ADD CONSTRAINT "sst_lip_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_lip_itens" ADD CONSTRAINT "sst_lip_itens_lipId_fkey" FOREIGN KEY ("lipId") REFERENCES "sst_lip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_lip_itens" ADD CONSTRAINT "sst_lip_itens_riscoId_fkey" FOREIGN KEY ("riscoId") REFERENCES "sst_riscos"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Padrão do projeto: tabela nova nasce com RLS ligada e sem policy. O acesso
-- é só pelo servidor da aplicação, nunca pela chave anônima do Supabase.
ALTER TABLE "sst_lip" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_lip_itens" ENABLE ROW LEVEL SECURITY;
