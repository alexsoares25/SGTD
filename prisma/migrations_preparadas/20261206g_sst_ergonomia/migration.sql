-- 20261206g_sst_ergonomia
--
-- O que esta migration faz, e por quê:
--   1. sst_ergonomia — AEP e AET da NR-17 (item 17.3), num registro só: o
--      campo "tipo" decide quais seções o documento exige. Guarda porte da
--      empresa (regra de dispensa do 17.3.4), os gatilhos da AET (17.3.2),
--      as abordagens da avaliação (17.3.1.1), a oitiva dos trabalhadores
--      (17.3.8) e as etapas "a", "b", "d", "e" e "f" do 17.3.3.
--   2. sst_ergonomia_situacoes — cada situação de trabalho avaliada, com as
--      medições que a norma fixa em número (60 cm do 17.5.2.1; 65 dB(A) do
--      17.8.4.1.2; 18 a 25 °C do 17.8.4.2; jornada, pausas e treinamento do
--      Anexo II) e a matriz de risco do PGR, para o resultado poder entrar
--      no inventário (17.3.5) com o plano de ação (17.3.6).
--   3. sst_ergonomia_verificacoes — a resposta a cada requisito da NR-17,
--      por situação.
--
-- Depende de: 20261206f_sst_lip.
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
CREATE TYPE "TipoErgonomiaSst" AS ENUM ('AEP', 'AET');

-- CreateEnum
CREATE TYPE "PorteEmpresaSst" AS ENUM ('MEI', 'ME', 'EPP', 'DEMAIS');

-- CreateEnum
CREATE TYPE "GatilhoAetSst" AS ENUM ('NECESSIDADE_APROFUNDAR', 'INADEQUACAO_DAS_ACOES', 'ACOMPANHAMENTO_DE_SAUDE', 'ACIDENTE_OU_DOENCA');

-- CreateEnum
CREATE TYPE "AbordagemErgonomicaSst" AS ENUM ('QUALITATIVA', 'SEMIQUANTITATIVA', 'QUANTITATIVA');

-- CreateEnum
CREATE TYPE "ResultadoVerificacaoSst" AS ENUM ('NAO_AVALIADO', 'ATENDE', 'NAO_ATENDE', 'NAO_SE_APLICA');

-- CreateTable
CREATE TABLE "sst_ergonomia" (
    "id" TEXT NOT NULL,
    "tipo" "TipoErgonomiaSst" NOT NULL,
    "codigo" TEXT NOT NULL,
    "numeroSequencial" INTEGER NOT NULL,
    "anoReferencia" INTEGER NOT NULL,
    "revisao" INTEGER NOT NULL DEFAULT 0,
    "empresaId" TEXT NOT NULL,
    "pgrId" TEXT,
    "estabelecimento" TEXT NOT NULL,
    "porte" "PorteEmpresaSst" NOT NULL DEFAULT 'DEMAIS',
    "numeroEmpregados" INTEGER,
    "responsavelId" TEXT,
    "elaboradoPor" TEXT,
    "formacao" TEXT,
    "registroProfissional" TEXT,
    "status" "StatusPgr" NOT NULL DEFAULT 'RASCUNHO',
    "avaliacaoInicio" TIMESTAMP(3),
    "avaliacaoFim" TIMESTAMP(3),
    "dataEmissao" TIMESTAMP(3),
    "reavaliarAte" TIMESTAMP(3),
    "abordagens" "AbordagemErgonomicaSst"[],
    "gatilhos" "GatilhoAetSst"[],
    "gatilhoDescricao" TEXT,
    "trabalhadoresOuvidos" BOOLEAN NOT NULL DEFAULT false,
    "ouvidosDescricao" TEXT,
    "objetivo" TEXT,
    "metodologia" TEXT,
    "etapaDemanda" TEXT,
    "etapaFuncionamento" TEXT,
    "diagnostico" TEXT,
    "recomendacoes" TEXT,
    "restituicao" TEXT,
    "restituicaoEm" TIMESTAMP(3),
    "conclusao" TEXT,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_ergonomia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_ergonomia_situacoes" (
    "id" TEXT NOT NULL,
    "ergonomiaId" TEXT NOT NULL,
    "gheId" TEXT,
    "ordem" INTEGER NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "trabalhadoresExpostos" INTEGER,
    "prevPausas" BOOLEAN NOT NULL DEFAULT false,
    "prevAlternancia" BOOLEAN NOT NULL DEFAULT false,
    "prevForma" BOOLEAN NOT NULL DEFAULT false,
    "prevOutras" BOOLEAN NOT NULL DEFAULT false,
    "pausasForaDoPosto" BOOLEAN,
    "pausasSemAumentoCadencia" BOOLEAN,
    "medidasDescricao" TEXT,
    "manuseioCargas" BOOLEAN NOT NULL DEFAULT false,
    "alcanceHorizontalCm" INTEGER,
    "exigeAtencaoConstante" BOOLEAN NOT NULL DEFAULT false,
    "ruidoDbA" DECIMAL(5,1),
    "ruidoNormaEspecifica" BOOLEAN NOT NULL DEFAULT false,
    "temperaturaC" DECIMAL(4,1),
    "ambienteClimatizado" BOOLEAN NOT NULL DEFAULT false,
    "teleatendimento" BOOLEAN NOT NULL DEFAULT false,
    "teleMinutosDia" INTEGER,
    "teleMinutosSemana" INTEGER,
    "telePausas" INTEGER,
    "telePausaMinutos" INTEGER,
    "teleIntervaloMinutos" INTEGER,
    "teleTreinoInicialMin" INTEGER,
    "teleTreinoPeriodicoMeses" INTEGER,
    "probabilidade" INTEGER,
    "severidade" INTEGER,
    "diagnostico" TEXT,
    "recomendacoes" TEXT,
    "riscoId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_ergonomia_situacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_ergonomia_verificacoes" (
    "id" TEXT NOT NULL,
    "situacaoId" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "resultado" "ResultadoVerificacaoSst" NOT NULL DEFAULT 'NAO_AVALIADO',
    "observacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_ergonomia_verificacoes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sst_ergonomia_codigo_key" ON "sst_ergonomia"("codigo");

-- CreateIndex
CREATE INDEX "sst_ergonomia_empresaId_idx" ON "sst_ergonomia"("empresaId");

-- CreateIndex
CREATE INDEX "sst_ergonomia_pgrId_idx" ON "sst_ergonomia"("pgrId");

-- CreateIndex
CREATE UNIQUE INDEX "sst_ergonomia_tipo_anoReferencia_numeroSequencial_key" ON "sst_ergonomia"("tipo", "anoReferencia", "numeroSequencial");

-- CreateIndex
CREATE INDEX "sst_ergonomia_situacoes_ergonomiaId_idx" ON "sst_ergonomia_situacoes"("ergonomiaId");

-- CreateIndex
CREATE INDEX "sst_ergonomia_situacoes_gheId_idx" ON "sst_ergonomia_situacoes"("gheId");

-- CreateIndex
CREATE INDEX "sst_ergonomia_situacoes_riscoId_idx" ON "sst_ergonomia_situacoes"("riscoId");

-- CreateIndex
CREATE INDEX "sst_ergonomia_verificacoes_situacaoId_idx" ON "sst_ergonomia_verificacoes"("situacaoId");

-- CreateIndex
CREATE UNIQUE INDEX "sst_ergonomia_verificacoes_situacaoId_item_key" ON "sst_ergonomia_verificacoes"("situacaoId", "item");

-- AddForeignKey
ALTER TABLE "sst_ergonomia" ADD CONSTRAINT "sst_ergonomia_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_ergonomia" ADD CONSTRAINT "sst_ergonomia_pgrId_fkey" FOREIGN KEY ("pgrId") REFERENCES "sst_pgr"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_ergonomia" ADD CONSTRAINT "sst_ergonomia_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_ergonomia_situacoes" ADD CONSTRAINT "sst_ergonomia_situacoes_ergonomiaId_fkey" FOREIGN KEY ("ergonomiaId") REFERENCES "sst_ergonomia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_ergonomia_situacoes" ADD CONSTRAINT "sst_ergonomia_situacoes_gheId_fkey" FOREIGN KEY ("gheId") REFERENCES "sst_ghe"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_ergonomia_situacoes" ADD CONSTRAINT "sst_ergonomia_situacoes_riscoId_fkey" FOREIGN KEY ("riscoId") REFERENCES "sst_riscos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_ergonomia_verificacoes" ADD CONSTRAINT "sst_ergonomia_verificacoes_situacaoId_fkey" FOREIGN KEY ("situacaoId") REFERENCES "sst_ergonomia_situacoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Padrão do projeto: tabela nova nasce com RLS ligada e sem policy. O acesso
-- é só pelo servidor da aplicação, nunca pela chave anônima do Supabase.
ALTER TABLE "sst_ergonomia" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_ergonomia_situacoes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_ergonomia_verificacoes" ENABLE ROW LEVEL SECURITY;
