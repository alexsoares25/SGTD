-- 20261206l_sst_cat
--
-- O que esta migration faz, e por quê (eSocial S-2210, leiaute S-1.3, NT 08/2026):
--   1. TipoEventoEsocial ganha S_2210 (Comunicação de Acidente de Trabalho).
--   2. sst_cats — uma linha por comunicação (inicial, reabertura ou óbito),
--      com os campos do evento: acidente, local, parte atingida, agente
--      causador e atestado médico (CID e lesão são dado de saúde).
--   3. sst_eventos_esocial.catId — liga o evento à CAT de onde ele saiu.
--
-- É ADITIVA: um valor novo no enum, uma coluna anulável, uma tabela nova.
-- Nenhum dado existente é lido nem alterado.
-- NÃO aplicar em produção sem aprovação de quem responde pelo banco.
-- Reversão: migration.down.sql (apaga os eventos S-2210 e as CATs).

-- AlterEnum
ALTER TYPE "TipoEventoEsocial" ADD VALUE 'S_2210';

-- AlterTable
ALTER TABLE "sst_eventos_esocial" ADD COLUMN     "catId" TEXT;

-- CreateTable
CREATE TABLE "sst_cats" (
    "id" TEXT NOT NULL,
    "trabalhadorId" TEXT NOT NULL,
    "tipoCat" INTEGER NOT NULL DEFAULT 1,
    "catOrigemId" TEXT,
    "tipoAcidente" INTEGER NOT NULL,
    "dataAcidente" TIMESTAMP(3) NOT NULL,
    "horaAcidente" TEXT,
    "horasTrabalhadasAntes" TEXT,
    "obito" BOOLEAN NOT NULL DEFAULT false,
    "dataObito" TIMESTAMP(3),
    "comunicouPolicia" BOOLEAN NOT NULL DEFAULT false,
    "situacaoGeradora" TEXT,
    "iniciativa" INTEGER NOT NULL DEFAULT 1,
    "observacao" TEXT,
    "ultimoDiaTrabalhado" TIMESTAMP(3),
    "houveAfastamento" BOOLEAN,
    "tipoLocal" INTEGER,
    "descricaoLocal" TEXT,
    "tipoLogradouro" TEXT,
    "logradouro" TEXT,
    "numeroLogradouro" TEXT,
    "complementoLocal" TEXT,
    "bairro" TEXT,
    "cep" TEXT,
    "codigoMunicipio" TEXT,
    "uf" TEXT,
    "pais" TEXT,
    "codigoPostal" TEXT,
    "localTipoInscricao" INTEGER,
    "localInscricao" TEXT,
    "parteAtingida" TEXT,
    "lateralidade" INTEGER,
    "agenteCausador" TEXT,
    "dataAtendimento" TIMESTAMP(3),
    "horaAtendimento" TEXT,
    "internacao" BOOLEAN,
    "duracaoTratamento" INTEGER,
    "afastamento" BOOLEAN,
    "naturezaLesao" TEXT,
    "complementoLesao" TEXT,
    "diagnosticoProvavel" TEXT,
    "cid" TEXT,
    "observacaoMedica" TEXT,
    "emitenteNome" TEXT,
    "emitenteOrgao" INTEGER,
    "emitenteRegistro" TEXT,
    "emitenteUf" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sst_cats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sst_cats_trabalhadorId_dataAcidente_idx" ON "sst_cats"("trabalhadorId", "dataAcidente");

-- CreateIndex
CREATE INDEX "sst_cats_catOrigemId_idx" ON "sst_cats"("catOrigemId");

-- CreateIndex
CREATE INDEX "sst_eventos_esocial_catId_idx" ON "sst_eventos_esocial"("catId");

-- AddForeignKey
ALTER TABLE "sst_eventos_esocial" ADD CONSTRAINT "sst_eventos_esocial_catId_fkey" FOREIGN KEY ("catId") REFERENCES "sst_cats"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_cats" ADD CONSTRAINT "sst_cats_trabalhadorId_fkey" FOREIGN KEY ("trabalhadorId") REFERENCES "sst_trabalhadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sst_cats" ADD CONSTRAINT "sst_cats_catOrigemId_fkey" FOREIGN KEY ("catOrigemId") REFERENCES "sst_cats"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Dado de saúde: RLS ligada e nenhuma política, como as demais tabelas do
-- módulo. O acesso é só pelo servidor da aplicação, nunca pela chave anônima.
ALTER TABLE "sst_cats" ENABLE ROW LEVEL SECURITY;
