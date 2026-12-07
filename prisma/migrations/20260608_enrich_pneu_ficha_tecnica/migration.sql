-- ============================================================================
-- Migration: Enriquecimento do Model Pneu — Ficha Técnica Individual Completa
-- Mapeia as abas PNEU 1, PNEU D-D, PNEU T-E, PNEU T-D, PNEU RESERVA
-- do Excel HTM-092 para campos persistidos no banco de dados.
-- ============================================================================

-- ────────────────────────────────────────────────────────
-- 1. Pneu — Adicionar campos da Ficha Técnica Individual
-- ────────────────────────────────────────────────────────

-- Dimensões
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "larguraMm" INTEGER;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "perfil" INTEGER;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "aro" TEXT;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "diametroTotalMm" DOUBLE PRECISION;

-- Capacidade de carga
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "indicePeso" TEXT;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "cargaSimplesKg" DOUBLE PRECISION;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "cargaGeminadoKg" DOUBLE PRECISION;

-- Velocidade
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "indiceVelocidade" TEXT;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "velocidadeMaxKmh" INTEGER;

-- Características construtivas
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "runFlat" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "formato" TEXT;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "pesoKg" DOUBLE PRECISION;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "extraLoad" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "protetorBordas" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "sidewall" TEXT;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "tipoTerreno" TEXT;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "desenho" TEXT;

-- Posição recomendada
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "posicaoRecomendada" TEXT;

-- Homologação e garantia
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "registroInmetro" TEXT;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "garantiaAnos" INTEGER;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "garantiaMeses" INTEGER;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "garantiaKm" DOUBLE PRECISION;

-- Dados técnicos de desgaste
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "sulcoOriginalMm" DOUBLE PRECISION;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "sulcoMinLegalMm" DOUBLE PRECISION NOT NULL DEFAULT 1.6;

-- Pressão recomendada individual
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "pressaoRecomendadaPsi" DOUBLE PRECISION;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "pressaoRecomendadaKgf" DOUBLE PRECISION;

-- Leituras atuais
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "sulcoInternoMm" DOUBLE PRECISION;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "sulcoCentralMm" DOUBLE PRECISION;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "sulcoExternoMm" DOUBLE PRECISION;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "pressaoAtualPsi" DOUBLE PRECISION;
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "estado" TEXT;

-- Foto
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "fotoUrl" TEXT;

-- Timestamps
ALTER TABLE "Pneu" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;


-- ────────────────────────────────────────────────────────
-- 2. PlanoPneusItem — Adicionar campos de Ficha Técnica (snapshot)
-- ────────────────────────────────────────────────────────

-- Dimensões
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "larguraMm" INTEGER;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "perfil" INTEGER;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "aro" TEXT;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "diametroTotalMm" DOUBLE PRECISION;

-- Capacidade de carga
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "indicePeso" TEXT;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "cargaSimplesKg" DOUBLE PRECISION;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "cargaGeminadoKg" DOUBLE PRECISION;

-- Velocidade
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "indiceVelocidade" TEXT;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "velocidadeMaxKmh" INTEGER;

-- Características construtivas
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "runFlat" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "formato" TEXT;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "pesoKg" DOUBLE PRECISION;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "extraLoad" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "protetorBordas" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "sidewall" TEXT;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "tipoTerreno" TEXT;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "desenho" TEXT;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "posicaoRecomendada" TEXT;

-- Homologação
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "registroInmetro" TEXT;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "garantiaAnos" INTEGER;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "sulcoOriginalMm" DOUBLE PRECISION;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "sulcoMinLegalMm" DOUBLE PRECISION NOT NULL DEFAULT 1.6;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "pressaoRecomendadaPsi" DOUBLE PRECISION;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "pressaoRecomendadaKgf" DOUBLE PRECISION;

-- TWI calculado
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "twiPercentual" DOUBLE PRECISION;
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "twiStatus" TEXT;

-- Foto
ALTER TABLE "PlanoPneusItem" ADD COLUMN IF NOT EXISTS "fotoUrl" TEXT;
