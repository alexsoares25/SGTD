-- Migration: add ONIBUS and EQUIPAMENTO to TipoVeiculo enum
-- These types are needed for buses (laudo estrutural obrigatório)
-- and heavy equipment (uses TAG + horímetro instead of placa + km).

-- PostgreSQL: add values to existing enum
ALTER TYPE "TipoVeiculo" ADD VALUE IF NOT EXISTS 'ONIBUS';
ALTER TYPE "TipoVeiculo" ADD VALUE IF NOT EXISTS 'EQUIPAMENTO';
