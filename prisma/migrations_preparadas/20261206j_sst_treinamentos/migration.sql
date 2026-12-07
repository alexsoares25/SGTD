-- 20261206j_sst_treinamentos
--
-- O que esta migration faz, e por quê:
--   1. sst_treinamentos_realizados — a capacitação de cada trabalhador (NR-01,
--      item 1.7): tipo inicial, periódico ou eventual, com o motivo do
--      eventual (1.7.1.2.3), a carga horária, o instrutor, o responsável
--      técnico e os campos do certificado (1.7.1.1), mais o aproveitamento de
--      conteúdo (1.7.6 e 1.7.7). Liga-se opcionalmente a um item do programa
--      de treinamento do PGR, para o sistema dizer quem está em dia.
--
-- Só ADICIONA tipos e tabelas; nenhuma tabela existente ganha coluna.
-- NÃO aplicar em produção sem aprovação de quem responde pelo banco.
-- Reversão: migration.down.sql.

-- CreateEnum
CREATE TYPE "TipoTreinamentoSst" AS ENUM ('INICIAL', 'PERIODICO', 'EVENTUAL');

-- CreateEnum
CREATE TYPE "MotivoEventualSst" AS ENUM ('MUDANCA_DE_PROCESSO', 'ACIDENTE_GRAVE_OU_FATAL', 'RETORNO_DE_AFASTAMENTO');

-- CreateEnum
CREATE TYPE "ModalidadeTreinamentoSst" AS ENUM ('PRESENCIAL', 'SEMIPRESENCIAL', 'A_DISTANCIA');

-- CreateTable
CREATE TABLE "sst_treinamentos_realizados" (
    "id" TEXT NOT NULL,
    "trabalhadorId" TEXT NOT NULL,
    "treinamentoId" TEXT,
    "titulo" TEXT NOT NULL,
    "norma" TEXT,
    "tipo" "TipoTreinamentoSst" NOT NULL,
    "motivoEventual" "MotivoEventualSst",
    "modalidade" "ModalidadeTreinamentoSst",
    "dataRealizacao" TIMESTAMP(3) NOT NULL,
    "cargaHoraria" INTEGER,
    "local" TEXT,
    "periodicidadeMeses" INTEGER,
    "conteudoProgramatico" TEXT,
    "instrutorNome" TEXT,
    "instrutorQualificacao" TEXT,
    "responsavelTecnicoNome" TEXT,
    "aproveitamentoConteudo" TEXT,
    "aproveitamentoData" TIMESTAMP(3),
    "assinadoPeloTrabalhador" BOOLEAN NOT NULL DEFAULT false,
    "assinadoPeloResponsavel" BOOLEAN NOT NULL DEFAULT false,
    "entregueAoTrabalhador" BOOLEAN NOT NULL DEFAULT false,
    "copiaArquivada" BOOLEAN NOT NULL DEFAULT false,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_treinamentos_realizados_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sst_treinamentos_realizados_trabalhadorId_dataRealizacao_idx" ON "sst_treinamentos_realizados"("trabalhadorId", "dataRealizacao");

-- CreateIndex
CREATE INDEX "sst_treinamentos_realizados_treinamentoId_idx" ON "sst_treinamentos_realizados"("treinamentoId");

-- AddForeignKey
ALTER TABLE "sst_treinamentos_realizados" ADD CONSTRAINT "sst_treinamentos_realizados_trabalhadorId_fkey" FOREIGN KEY ("trabalhadorId") REFERENCES "sst_trabalhadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_treinamentos_realizados" ADD CONSTRAINT "sst_treinamentos_realizados_treinamentoId_fkey" FOREIGN KEY ("treinamentoId") REFERENCES "sst_treinamentos"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Padrão do projeto: tabela nova nasce com RLS ligada e sem policy. O acesso
-- é só pelo servidor da aplicação, nunca pela chave anônima do Supabase.
ALTER TABLE "sst_treinamentos_realizados" ENABLE ROW LEVEL SECURITY;
