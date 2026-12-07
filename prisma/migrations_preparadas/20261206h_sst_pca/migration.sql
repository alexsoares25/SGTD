-- 20261206h_sst_pca
--
-- O que esta migration faz, e por quê:
--   1. sst_pcas — o Programa de Conservação Auditiva: documento com código
--      PCA-AAAA-NNNN, ligado a um PGR (de onde sai a população exposta a
--      ruído acima do nível de ação) e as seções de texto do programa.
--   2. sst_audiometrias — o audiograma de cada trabalhador (NR-07, Anexo II):
--      limiares em JSON (14 a 24 números lidos e escritos juntos), mais o
--      que o item 3.5 manda registrar. A classificação NÃO é guardada: é
--      calculada na leitura. Liga-se ao exame realizado (código 0281) que o
--      S-2220 enxerga.
--
-- Só ADICIONA tabelas. Nenhuma tabela existente é alterada nem recebe coluna
-- nova; a relação com sst_exames_realizados fica na tabela nova.
--
-- NÃO aplicar em produção sem aprovação de quem responde pelo banco.
-- Reversão: migration.down.sql.

-- CreateTable
CREATE TABLE "sst_pcas" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "numeroSequencial" INTEGER NOT NULL,
    "anoReferencia" INTEGER NOT NULL,
    "revisao" INTEGER NOT NULL DEFAULT 0,
    "empresaId" TEXT NOT NULL,
    "pgrId" TEXT,
    "estabelecimento" TEXT NOT NULL,
    "responsavelId" TEXT,
    "coordenadorNome" TEXT,
    "coordenadorRegistro" TEXT,
    "status" "StatusPgr" NOT NULL DEFAULT 'RASCUNHO',
    "dataElaboracao" TIMESTAMP(3),
    "reavaliarAte" TIMESTAMP(3),
    "objetivo" TEXT,
    "medidasColetivas" TEXT,
    "protetorAuditivo" TEXT,
    "treinamento" TEXT,
    "eficacia" TEXT,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_pcas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_audiometrias" (
    "id" TEXT NOT NULL,
    "trabalhadorId" TEXT NOT NULL,
    "pcaId" TEXT,
    "exameRealizadoId" TEXT,
    "dataExame" TIMESTAMP(3) NOT NULL,
    "natureza" "TipoExameSst" NOT NULL,
    "ordem" "OrdemExameSst" NOT NULL,
    "repousoHoras" INTEGER,
    "cabinaConforme" BOOLEAN,
    "audiometroFabricante" TEXT,
    "audiometroModelo" TEXT,
    "afericaoAcusticaEm" TIMESTAMP(3),
    "profissionalNome" TEXT,
    "profissionalRegistro" TEXT,
    "limiares" JSONB NOT NULL,
    "justificativaSemViaOssea" TEXT,
    "conclusaoMedica" TEXT,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_audiometrias_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sst_pcas_codigo_key" ON "sst_pcas"("codigo");

-- CreateIndex
CREATE INDEX "sst_pcas_empresaId_idx" ON "sst_pcas"("empresaId");

-- CreateIndex
CREATE INDEX "sst_pcas_pgrId_idx" ON "sst_pcas"("pgrId");

-- CreateIndex
CREATE INDEX "sst_pcas_status_idx" ON "sst_pcas"("status");

-- CreateIndex
CREATE UNIQUE INDEX "sst_pcas_anoReferencia_numeroSequencial_key" ON "sst_pcas"("anoReferencia", "numeroSequencial");

-- CreateIndex
CREATE UNIQUE INDEX "sst_audiometrias_exameRealizadoId_key" ON "sst_audiometrias"("exameRealizadoId");

-- CreateIndex
CREATE INDEX "sst_audiometrias_trabalhadorId_dataExame_idx" ON "sst_audiometrias"("trabalhadorId", "dataExame");

-- CreateIndex
CREATE INDEX "sst_audiometrias_pcaId_idx" ON "sst_audiometrias"("pcaId");

-- AddForeignKey
ALTER TABLE "sst_pcas" ADD CONSTRAINT "sst_pcas_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_pcas" ADD CONSTRAINT "sst_pcas_pgrId_fkey" FOREIGN KEY ("pgrId") REFERENCES "sst_pgr"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_pcas" ADD CONSTRAINT "sst_pcas_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_audiometrias" ADD CONSTRAINT "sst_audiometrias_trabalhadorId_fkey" FOREIGN KEY ("trabalhadorId") REFERENCES "sst_trabalhadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_audiometrias" ADD CONSTRAINT "sst_audiometrias_pcaId_fkey" FOREIGN KEY ("pcaId") REFERENCES "sst_pcas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_audiometrias" ADD CONSTRAINT "sst_audiometrias_exameRealizadoId_fkey" FOREIGN KEY ("exameRealizadoId") REFERENCES "sst_exames_realizados"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Padrão do projeto: tabela nova nasce com RLS ligada e sem policy. O acesso
-- é só pelo servidor da aplicação, nunca pela chave anônima do Supabase.
-- sst_audiometrias guarda dado de saúde do trabalhador.
ALTER TABLE "sst_pcas" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_audiometrias" ENABLE ROW LEVEL SECURITY;
