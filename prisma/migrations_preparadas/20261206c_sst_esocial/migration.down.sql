-- Reversão da migration 20261206c_sst_esocial.
-- Desfaz só o que ela criou. As tabelas apagadas levam os seus dados: os
-- eventos do eSocial gerados e a lista de CA dos EPIs por risco.

DROP TABLE IF EXISTS "sst_eventos_esocial";
DROP TABLE IF EXISTS "sst_riscos_epi";

ALTER TABLE "sst_riscos"
    DROP COLUMN IF EXISTS "codigoAgenteNocivo",
    DROP COLUMN IF EXISTS "descricaoAgenteNocivo",
    DROP COLUMN IF EXISTS "tipoAvaliacaoAgente",
    DROP COLUMN IF EXISTS "intensidade",
    DROP COLUMN IF EXISTS "limiteTolerancia",
    DROP COLUMN IF EXISTS "unidadeMedida",
    DROP COLUMN IF EXISTS "tecnicaMedicao",
    DROP COLUMN IF EXISTS "processoJudicial",
    DROP COLUMN IF EXISTS "usoEpc",
    DROP COLUMN IF EXISTS "epcEficaz",
    DROP COLUMN IF EXISTS "usoEpi",
    DROP COLUMN IF EXISTS "epiEficaz",
    DROP COLUMN IF EXISTS "epiMedidaProtecao",
    DROP COLUMN IF EXISTS "epiCondicoesFuncionamento",
    DROP COLUMN IF EXISTS "epiUsoIninterrupto",
    DROP COLUMN IF EXISTS "epiPrazoValidade",
    DROP COLUMN IF EXISTS "epiPeriodicidadeTroca",
    DROP COLUMN IF EXISTS "epiHigienizacao",
    DROP COLUMN IF EXISTS "foraDoAnexoIv";

ALTER TABLE "sst_exames_realizados"
    DROP COLUMN IF EXISTS "ufCrmExaminador",
    DROP COLUMN IF EXISTS "codigoProcedimento",
    DROP COLUMN IF EXISTS "observacaoProcedimento",
    DROP COLUMN IF EXISTS "ordemExame",
    DROP COLUMN IF EXISTS "resultadoEsocial",
    DROP COLUMN IF EXISTS "autorizaEnvioResultado";

ALTER TABLE "sst_pcmso_exames" DROP COLUMN IF EXISTS "codigoProcedimento";

ALTER TABLE "sst_pcmso"
    DROP COLUMN IF EXISTS "cpfCoordenador",
    DROP COLUMN IF EXISTS "ufCrmCoordenador";

ALTER TABLE "sst_pgr"
    DROP COLUMN IF EXISTS "tipoInscricaoEstabelecimento",
    DROP COLUMN IF EXISTS "inscricaoEstabelecimento",
    DROP COLUMN IF EXISTS "localEstabelecimento",
    DROP COLUMN IF EXISTS "respRegistrosCpf",
    DROP COLUMN IF EXISTS "respRegistrosOrgao",
    DROP COLUMN IF EXISTS "respRegistrosDescricaoOrgao",
    DROP COLUMN IF EXISTS "respRegistrosNumero",
    DROP COLUMN IF EXISTS "respRegistrosUf";

ALTER TABLE "Empresa" DROP COLUMN IF EXISTS "naturezaJuridica";

DROP TYPE IF EXISTS "StatusEventoEsocial";
DROP TYPE IF EXISTS "TipoEventoEsocial";
DROP TYPE IF EXISTS "ResultadoEsocialSst";
DROP TYPE IF EXISTS "OrdemExameSst";
DROP TYPE IF EXISTS "UsoProtecaoSst";
DROP TYPE IF EXISTS "TipoAvaliacaoAgenteSst";
