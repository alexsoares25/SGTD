-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRATION DO SST — eSocial (S-2220 e S-2240) — NÃO APLICADA
-- ═══════════════════════════════════════════════════════════════════════════
-- O que entra:
--
-- 1. Codificação do eSocial no inventário de riscos (sst_riscos): código da
--    Tabela 24, tipo de avaliação, intensidade, limite de tolerância,
--    unidade, técnica de medição, processo judicial e o grupo EPC/EPI com os
--    seis requisitos da NR-06. Sem isso o S-2240 não tem o que informar.
-- 2. Código da Tabela 27 nos exames previstos e nos realizados, mais ordem
--    do exame, resultado do eSocial, observação do procedimento, UF do CRM
--    e a autorização do trabalhador para informar o resultado — que é
--    sigilo médico (MOS, item 1.6 do S-2220).
-- 3. CPF e UF do CRM do médico coordenador do PCMSO (grupo [respMonit]).
-- 4. Inscrição do estabelecimento e responsável pelos registros ambientais
--    no PGR (grupos [infoAmb] e [respReg] do S-2240).
-- 5. Natureza jurídica na Empresa: o {Id} do evento usa o CNPJ completo nas
--    naturezas 1015, 1040, 1074 e 1163 e a raiz de 8 nas demais (Manual de
--    Orientação do Desenvolvedor v1.16, item 8.3).
-- 6. sst_riscos_epi: um CA por ocorrência do grupo [epi], que aceita 50.
-- 7. sst_eventos_esocial: o evento gerado, com {Id} único, prazo, XML,
--    situação e número do recibo, para que a retificação aponte para o
--    arquivo certo.
--
-- Depende de 20261206_sst_trabalhadores_pcmso e de
-- 20261206b_sst_exames_realizados. Aplicar depois das duas.
--
-- Regra do projeto: DATABASE_URL aponta para o Supabase de PRODUÇÃO —
-- aplicar só com aprovação explícita do responsável.
--
-- Alteração 100% ADITIVA: cria 6 tipos enum, 2 tabelas e colunas novas,
-- todas nulas ou com valor padrão. Não apaga nem altera nenhuma coluna ou
-- dado existente — o SQL abaixo é a saída literal de
-- `prisma migrate diff` entre o schema de antes e o de agora, e foi
-- conferido linha por linha: não há DROP, ALTER COLUMN nem RENAME.
--
-- Reversão: migration.down.sql (desfaz só o que esta migration criou).
--
-- SITUAÇÃO: preparada, ainda NÃO aplicada em produção. Ao aplicar, registrar
-- aqui a data e o que foi conferido antes e depois, como nas anteriores.
-- ═══════════════════════════════════════════════════════════════════════════

-- CreateEnum
CREATE TYPE "TipoAvaliacaoAgenteSst" AS ENUM ('QUANTITATIVO', 'QUALITATIVO');

-- CreateEnum
CREATE TYPE "UsoProtecaoSst" AS ENUM ('NAO_SE_APLICA', 'NAO_IMPLEMENTA', 'IMPLEMENTA');

-- CreateEnum
CREATE TYPE "OrdemExameSst" AS ENUM ('INICIAL', 'SEQUENCIAL');

-- CreateEnum
CREATE TYPE "ResultadoEsocialSst" AS ENUM ('NORMAL', 'ALTERADO', 'ESTAVEL', 'AGRAVAMENTO');

-- CreateEnum
CREATE TYPE "TipoEventoEsocial" AS ENUM ('S_2220', 'S_2240');

-- CreateEnum
CREATE TYPE "StatusEventoEsocial" AS ENUM ('GERADO', 'ENVIADO', 'ACEITO', 'REJEITADO');

-- AlterTable
ALTER TABLE "Empresa" ADD COLUMN     "naturezaJuridica" TEXT;

-- AlterTable
ALTER TABLE "sst_pgr" ADD COLUMN     "inscricaoEstabelecimento" TEXT,
ADD COLUMN     "localEstabelecimento" INTEGER DEFAULT 1,
ADD COLUMN     "respRegistrosCpf" TEXT,
ADD COLUMN     "respRegistrosDescricaoOrgao" TEXT,
ADD COLUMN     "respRegistrosNumero" TEXT,
ADD COLUMN     "respRegistrosOrgao" INTEGER,
ADD COLUMN     "respRegistrosUf" TEXT,
ADD COLUMN     "tipoInscricaoEstabelecimento" INTEGER;

-- AlterTable
ALTER TABLE "sst_riscos" ADD COLUMN     "codigoAgenteNocivo" TEXT,
ADD COLUMN     "descricaoAgenteNocivo" TEXT,
ADD COLUMN     "epcEficaz" BOOLEAN,
ADD COLUMN     "epiCondicoesFuncionamento" BOOLEAN,
ADD COLUMN     "epiEficaz" BOOLEAN,
ADD COLUMN     "epiHigienizacao" BOOLEAN,
ADD COLUMN     "epiMedidaProtecao" BOOLEAN,
ADD COLUMN     "epiPeriodicidadeTroca" BOOLEAN,
ADD COLUMN     "epiPrazoValidade" BOOLEAN,
ADD COLUMN     "epiUsoIninterrupto" BOOLEAN,
ADD COLUMN     "foraDoAnexoIv" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "intensidade" DECIMAL(10,4),
ADD COLUMN     "limiteTolerancia" DECIMAL(10,4),
ADD COLUMN     "processoJudicial" TEXT,
ADD COLUMN     "tecnicaMedicao" TEXT,
ADD COLUMN     "tipoAvaliacaoAgente" "TipoAvaliacaoAgenteSst",
ADD COLUMN     "unidadeMedida" INTEGER,
ADD COLUMN     "usoEpc" "UsoProtecaoSst",
ADD COLUMN     "usoEpi" "UsoProtecaoSst";

-- AlterTable
ALTER TABLE "sst_pcmso" ADD COLUMN     "cpfCoordenador" TEXT,
ADD COLUMN     "ufCrmCoordenador" TEXT;

-- AlterTable
ALTER TABLE "sst_pcmso_exames" ADD COLUMN     "codigoProcedimento" TEXT;

-- AlterTable
ALTER TABLE "sst_exames_realizados" ADD COLUMN     "autorizaEnvioResultado" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "codigoProcedimento" TEXT,
ADD COLUMN     "observacaoProcedimento" TEXT,
ADD COLUMN     "ordemExame" "OrdemExameSst",
ADD COLUMN     "resultadoEsocial" "ResultadoEsocialSst",
ADD COLUMN     "ufCrmExaminador" TEXT;

-- CreateTable
CREATE TABLE "sst_riscos_epi" (
    "id" TEXT NOT NULL,
    "riscoId" TEXT NOT NULL,
    "certificadoAprovacao" TEXT NOT NULL,
    "descricao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_riscos_epi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sst_eventos_esocial" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "tipo" "TipoEventoEsocial" NOT NULL,
    "trabalhadorId" TEXT NOT NULL,
    "asoEmitidoEm" TIMESTAMP(3),
    "pcmsoId" TEXT,
    "pgrId" TEXT,
    "inicioDaCondicao" TIMESTAMP(3),
    "idEvento" TEXT NOT NULL,
    "ambiente" INTEGER NOT NULL DEFAULT 2,
    "indicadorRetificacao" INTEGER NOT NULL DEFAULT 1,
    "numeroRecibo" TEXT,
    "versaoProcesso" TEXT NOT NULL,
    "xml" TEXT NOT NULL,
    "status" "StatusEventoEsocial" NOT NULL DEFAULT 'GERADO',
    "prazoDeEnvio" TIMESTAMP(3),
    "enviadoEm" TIMESTAMP(3),
    "reciboRetorno" TEXT,
    "mensagemRetorno" TEXT,
    "geradoPorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_eventos_esocial_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sst_riscos_epi_riscoId_idx" ON "sst_riscos_epi"("riscoId");

-- CreateIndex
CREATE UNIQUE INDEX "sst_eventos_esocial_idEvento_key" ON "sst_eventos_esocial"("idEvento");

-- CreateIndex
CREATE INDEX "sst_eventos_esocial_empresaId_idx" ON "sst_eventos_esocial"("empresaId");

-- CreateIndex
CREATE INDEX "sst_eventos_esocial_trabalhadorId_idx" ON "sst_eventos_esocial"("trabalhadorId");

-- CreateIndex
CREATE INDEX "sst_eventos_esocial_tipo_status_idx" ON "sst_eventos_esocial"("tipo", "status");

-- CreateIndex
CREATE INDEX "sst_eventos_esocial_prazoDeEnvio_idx" ON "sst_eventos_esocial"("prazoDeEnvio");

-- AddForeignKey
ALTER TABLE "sst_riscos_epi" ADD CONSTRAINT "sst_riscos_epi_riscoId_fkey" FOREIGN KEY ("riscoId") REFERENCES "sst_riscos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_eventos_esocial" ADD CONSTRAINT "sst_eventos_esocial_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_eventos_esocial" ADD CONSTRAINT "sst_eventos_esocial_trabalhadorId_fkey" FOREIGN KEY ("trabalhadorId") REFERENCES "sst_trabalhadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_eventos_esocial" ADD CONSTRAINT "sst_eventos_esocial_pcmsoId_fkey" FOREIGN KEY ("pcmsoId") REFERENCES "sst_pcmso"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_eventos_esocial" ADD CONSTRAINT "sst_eventos_esocial_pgrId_fkey" FOREIGN KEY ("pgrId") REFERENCES "sst_pgr"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_eventos_esocial" ADD CONSTRAINT "sst_eventos_esocial_geradoPorId_fkey" FOREIGN KEY ("geradoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- RLS ligada nas tabelas novas, sem policy, como as demais do projeto: o
-- acesso é só pelo servidor da aplicação (service role), nunca pela chave
-- anon do Supabase. sst_eventos_esocial guarda XML com CPF, nome e dados de
-- exame do trabalhador — é dado pessoal e de saúde.
ALTER TABLE "sst_riscos_epi" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sst_eventos_esocial" ENABLE ROW LEVEL SECURITY;
