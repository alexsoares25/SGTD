-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "TipoEmpresa" AS ENUM ('CLIENTE', 'MINERADORA', 'TERCEIRA', 'PARCEIRO');

-- CreateEnum
CREATE TYPE "PapelParceiro" AS ENUM ('CLIENTE', 'EMPRESA_PROPRIA', 'MINERADORA', 'FORNECEDOR', 'TRANSPORTADOR', 'PRESTADOR_SERVICO', 'PARCEIRO', 'TERCEIRO');

-- CreateEnum
CREATE TYPE "StatusEmpresa" AS ENUM ('ATIVA', 'SUSPENSA', 'ENCERRADA');

-- CreateEnum
CREATE TYPE "TipoVeiculo" AS ENUM ('CAMINHAO', 'CARRETA', 'SEMI_REBOQUE', 'UTILITARIO', 'LEVE', 'ONIBUS', 'EQUIPAMENTO');

-- CreateEnum
CREATE TYPE "StatusVeiculo" AS ENUM ('RASCUNHO', 'OPERACIONAL', 'MANUTENCAO', 'BAIXADO', 'INATIVO');

-- CreateEnum
CREATE TYPE "StatusOS" AS ENUM ('ABERTA', 'EM_ANDAMENTO', 'BLOQUEADA', 'CONCLUIDA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "PapelUsuario" AS ENUM ('ADMIN', 'TECNICO', 'VISTORIADOR', 'CLIENTE', 'ALUNO');

-- CreateEnum
CREATE TYPE "CategoriaVariavel" AS ENUM ('CADASTRO', 'TECNICO', 'FINANCEIRO', 'SISTEMA');

-- CreateEnum
CREATE TYPE "TipoPneuEnum" AS ENUM ('RADIAL', 'DIAGONAL', 'OFF_ROAD');

-- CreateEnum
CREATE TYPE "FotoTipo" AS ENUM ('DIANTEIRA', 'TRASEIRA', 'LATERAL_DIREITA', 'LATERAL_ESQUERDA');

-- CreateEnum
CREATE TYPE "StatusFaturamento" AS ENUM ('AGUARDANDO_EMISSAO', 'EMITIDO', 'PAGO', 'PARCIAL', 'ATRASADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "StatusComissao" AS ENUM ('PENDENTE', 'A_PAGAR', 'PAGO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "TipoLancamento" AS ENUM ('RECEITA', 'DESPESA', 'ESTORNO');

-- CreateEnum
CREATE TYPE "StatusOrcamento" AS ENUM ('RASCUNHO', 'EM_ANALISE', 'REVISADO', 'ENVIADO', 'APROVADO', 'REJEITADO', 'CANCELADO', 'FATURADO');

-- CreateEnum
CREATE TYPE "StatusComercial" AS ENUM ('RASCUNHO', 'EM_ANALISE', 'ENVIADO', 'APROVADO', 'REJEITADO', 'EXPIRADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "StatusFiscal" AS ENUM ('PENDENTE_EMISSAO', 'EMITIDA', 'CANCELADA', 'SUBSTITUIDA');

-- CreateEnum
CREATE TYPE "StatusFinanceiro" AS ENUM ('ABERTO', 'A_VENCER', 'VENCIDO', 'RECEBIDO_PARCIAL', 'RECEBIDO_TOTAL', 'RENEGOCIADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "TipoAnexo" AS ENUM ('NOTA_FISCAL_PDF', 'NOTA_FISCAL_XML', 'BOLETO', 'COMPROVANTE_PAGAMENTO', 'CONTRATO', 'OUTRO');

-- CreateEnum
CREATE TYPE "TipoPessoa" AS ENUM ('PF', 'PJ');

-- CreateEnum
CREATE TYPE "NivelCliente" AS ENUM ('OURO', 'PRATA', 'BRONZE', 'ESTRATEGICO', 'PROBLEMATICO');

-- CreateEnum
CREATE TYPE "RiscoFinanceiro" AS ENUM ('BAIXO', 'MEDIO', 'ALTO');

-- CreateEnum
CREATE TYPE "StatusCliente" AS ENUM ('ATIVO', 'INATIVO', 'BLOQUEADO');

-- CreateEnum
CREATE TYPE "TipoDocumento" AS ENUM ('NOR', 'PRC', 'ORC', 'FAT', 'LAU', 'REL', 'CER', 'CTR', 'REG', 'PGP');

-- CreateEnum
CREATE TYPE "StatusDocumento" AS ENUM ('RASCUNHO', 'EM_REVISAO', 'APROVADO', 'FINALIZADO', 'OBSOLETO');

-- CreateEnum
CREATE TYPE "TipoCusto" AS ENUM ('MATERIAL', 'MAO_DE_OBRA', 'TERCEIRO');

-- CreateEnum
CREATE TYPE "StatusDespesa" AS ENUM ('PENDENTE', 'PAGO', 'ATRASADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "PneuPosicao" AS ENUM ('DIANTEIRO_DIREITO', 'DIANTEIRO_ESQUERDO', 'TRASEIRO_DIREITO', 'TRASEIRO_ESQUERDO', 'T1_DIREITO_INTERNO', 'T1_DIREITO_EXTERNO', 'T1_ESQUERDO_INTERNO', 'T1_ESQUERDO_EXTERNO', 'T2_DIREITO_INTERNO', 'T2_DIREITO_EXTERNO', 'T2_ESQUERDO_INTERNO', 'T2_ESQUERDO_EXTERNO', 'T3_DIREITO', 'T3_ESQUERDO', 'REBOQUE_DIREITO', 'REBOQUE_ESQUERDO', 'REBOQUE_T1_DIREITO_INTERNO', 'REBOQUE_T1_DIREITO_EXTERNO', 'REBOQUE_T1_ESQUERDO_INTERNO', 'REBOQUE_T1_ESQUERDO_EXTERNO', 'ESTEPE');

-- CreateEnum
CREATE TYPE "StatusRastreamento" AS ENUM ('EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "StatusPlanoAcao" AS ENUM ('ABERTO', 'EM_ANDAMENTO', 'EM_VERIFICACAO', 'CONCLUIDO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "FinanceTipo" AS ENUM ('RECEITA', 'DESPESA');

-- CreateEnum
CREATE TYPE "FinanceStatus" AS ENUM ('PENDENTE', 'PAGO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "DreGrupo" AS ENUM ('RECEITA_BRUTA', 'DEDUCAO', 'CUSTO_OPERACIONAL', 'DESPESA_OPERACIONAL', 'OUTRA_RECEITA', 'OUTRA_DESPESA', 'IMPOSTO');

-- CreateEnum
CREATE TYPE "OrigemTipo" AS ENUM ('NOTA_FISCAL', 'DESPESA_AVULSA', 'MANUAL');

-- CreateEnum
CREATE TYPE "QualidadeGravidade" AS ENUM ('CRITICA', 'ALTA', 'MEDIA', 'BAIXA');

-- CreateEnum
CREATE TYPE "QualidadeResultadoTipo" AS ENUM ('APROVADO', 'REPROVADO', 'PENDENTE', 'NAO_APLICAVEL', 'ERRO');

-- CreateEnum
CREATE TYPE "QualidadeDimensao" AS ENUM ('DISPONIBILIDADE', 'TESTES', 'INTEGRIDADE');

-- CreateEnum
CREATE TYPE "QualidadeTipoVerificacao" AS ENUM ('AUTOMATICA', 'MANUAL', 'EXTERNA');

-- CreateEnum
CREATE TYPE "QualidadeStatusExecucao" AS ENUM ('EM_EXECUCAO', 'CONCLUIDA', 'INTERROMPIDA');

-- CreateEnum
CREATE TYPE "QualidadeOrigemExecucao" AS ENUM ('AGENDADA', 'MANUAL', 'CI');

-- CreateEnum
CREATE TYPE "QualidadeStatusIncidente" AS ENUM ('ABERTO', 'EM_ANALISE', 'EM_CORRECAO', 'AGUARDANDO_RETESTE', 'ENCERRADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "QualidadePrioridade" AS ENUM ('P1', 'P2', 'P3', 'P4');

-- CreateTable
CREATE TABLE "Instituicao" (
    "id" TEXT NOT NULL,
    "razaoSocial" TEXT NOT NULL,
    "nomeFantasia" TEXT NOT NULL,
    "cnpj" TEXT NOT NULL,
    "inscricaoEstadual" TEXT,
    "endereco" JSONB NOT NULL,
    "telefone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "site" TEXT,
    "banco" TEXT NOT NULL,
    "agencia" TEXT NOT NULL,
    "conta" TEXT NOT NULL,
    "pix" TEXT NOT NULL,
    "condicaoPagamentoPadrao" TEXT NOT NULL,
    "slogan" TEXT NOT NULL,
    "posicionamento" TEXT NOT NULL,
    "logoUrl" TEXT NOT NULL,
    "manualVersao" TEXT NOT NULL,
    "procedimentoVersao" TEXT NOT NULL,
    "corPrimaria" TEXT,
    "corSecundaria" TEXT,
    "padraoCodigo" TEXT,
    "carimbo" JSONB,
    "assinatura" JSONB,
    "assinaturaNome" TEXT,
    "responsavelCpf" TEXT,
    "responsavelRegistro" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Instituicao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Empresa" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "razaoSocial" TEXT,
    "nomeFantasia" TEXT,
    "tipoPessoa" "TipoPessoa" NOT NULL DEFAULT 'PJ',
    "cpfCnpj" TEXT,
    "inscricaoEstadual" TEXT,
    "dataFundacao" TIMESTAMP(3),
    "tipo" "TipoEmpresa" NOT NULL,
    "papeis" JSONB NOT NULL DEFAULT '["CLIENTE"]',
    "segmento" TEXT,
    "nivel" "NivelCliente",
    "risco" "RiscoFinanceiro",
    "status" "StatusCliente" NOT NULL DEFAULT 'ATIVO',
    "condicaoPagamento" TEXT,
    "limiteCredito" DOUBLE PRECISION,
    "descontoPadrao" DOUBLE PRECISION,
    "observacoesInternas" TEXT,
    "contato" TEXT,
    "email" TEXT,
    "endereco" JSONB,
    "configuracoes" JSONB,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Empresa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContatoEmpresa" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cargo" TEXT,
    "departamento" TEXT,
    "email" TEXT NOT NULL,
    "telefone" TEXT,
    "whatsapp" TEXT,
    "principal" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContatoEmpresa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Veiculo" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "tipo" "TipoVeiculo" NOT NULL DEFAULT 'LEVE',
    "marca" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "placa" TEXT NOT NULL,
    "cor" TEXT NOT NULL,
    "anoFabricacao" TEXT NOT NULL,
    "numeroOcupantes" TEXT,
    "tag" TEXT,
    "chassi" TEXT NOT NULL,
    "motor" TEXT,
    "registro" TEXT,
    "categoria" TEXT,
    "combustivel" TEXT,
    "transmissao" TEXT,
    "porcaRoda" TEXT,
    "possuiSemiReboque" BOOLEAN NOT NULL DEFAULT false,
    "status" "StatusVeiculo" NOT NULL DEFAULT 'RASCUNHO',
    "kmAtual" DOUBLE PRECISION,
    "perfilVeiculoSlug" TEXT,
    "subtipo" TEXT,
    "identificadorPrincipal" TEXT DEFAULT 'placa',
    "medidorUso" TEXT DEFAULT 'km',
    "numeroEixosTraseiros" INTEGER DEFAULT 1,
    "lastroLiquidoLitros" DOUBLE PRECISION,
    "lastroLiquidoPercentual" INTEGER,
    "torqueMotriz" TEXT,
    "torqueVolante" TEXT,
    "oficinaNome" TEXT,
    "oficinaCnpj" TEXT,
    "oficinaEndereco" TEXT,
    "oficinaResponsavel" TEXT,
    "oficinaEmail" TEXT,
    "oficinaTelefone" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Veiculo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FotoVeiculo" (
    "id" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "tipo" "FotoTipo" NOT NULL,
    "url" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FotoVeiculo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HistoricoVeiculo" (
    "id" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "evento" TEXT NOT NULL,
    "detalhes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HistoricoVeiculo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senha" TEXT NOT NULL,
    "papel" "PapelUsuario" NOT NULL DEFAULT 'TECNICO',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "precisaTrocarSenha" BOOLEAN NOT NULL DEFAULT false,
    "empresaId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vistoriador" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "assinaturaDigital" TEXT,
    "credenciais" JSONB,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vistoriador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VariavelGlobal" (
    "id" TEXT NOT NULL,
    "categoria" "CategoriaVariavel" NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "valor" JSONB NOT NULL,
    "opcoes" JSONB,
    "ordenacao" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VariavelGlobal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TipoPneu" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "marca" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "tipo" "TipoPneuEnum" NOT NULL,
    "medidas" JSONB NOT NULL,
    "especificacoes" JSONB,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TipoPneu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanoGerenciamentoPneus" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipoVeiculoId" TEXT NOT NULL,
    "template" JSONB NOT NULL,
    "variaveis" JSONB,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlanoGerenciamentoPneus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Documento" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "setor" TEXT,
    "numeroSequencial" INTEGER NOT NULL,
    "titulo" TEXT NOT NULL,
    "revisaoAtual" INTEGER NOT NULL DEFAULT 0,
    "dataEmissao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataUltimaRevisao" TIMESTAMP(3),
    "status" "StatusDocumento" NOT NULL DEFAULT 'RASCUNHO',
    "elaboradoPor" TEXT NOT NULL,
    "revisadoPor" TEXT,
    "aprovadoPor" TEXT,
    "hashAtual" TEXT,
    "qrCodeUrl" TEXT,
    "dados" JSONB,
    "assinaturas" JSONB,
    "obsoleto" BOOLEAN NOT NULL DEFAULT false,
    "dataObsolescencia" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "modeloId" TEXT,
    "templateId" TEXT,
    "empresaId" TEXT,
    "veiculoId" TEXT,
    "vistoriadorId" TEXT,

    CONSTRAINT "Documento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentoVeiculo" (
    "id" TEXT NOT NULL,
    "documentoId" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "papel" TEXT NOT NULL DEFAULT 'REBOQUE',
    "ordem" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentoVeiculo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentoCodigo" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "classe" TEXT NOT NULL,
    "ano" INTEGER NOT NULL,
    "sequencial" INTEGER NOT NULL,
    "origemTipo" TEXT,
    "origemId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentoCodigo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentoRevisao" (
    "id" TEXT NOT NULL,
    "documentoId" TEXT NOT NULL,
    "revisao" INTEGER NOT NULL,
    "dataRevisao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "arquivoUrl" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "motivo" TEXT NOT NULL,
    "elaboradoPor" TEXT NOT NULL,
    "aprovadoPor" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentoRevisao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GovernancaDocumental" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "elaboradoPorCargo" TEXT NOT NULL DEFAULT 'Responsável Técnico',
    "revisadoPorCargo" TEXT NOT NULL DEFAULT 'Gerente Técnico',
    "aprovadoPorCargo" TEXT NOT NULL DEFAULT 'Diretor',
    "elaboradoPorNome" TEXT,
    "revisadoPorNome" TEXT,
    "aprovadoPorNome" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GovernancaDocumental_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentoInstitucional" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "categoria" TEXT,
    "arquivoUrl" TEXT NOT NULL,
    "arquivoNome" TEXT,
    "tamanho" INTEGER,
    "publicado" BOOLEAN NOT NULL DEFAULT true,
    "empresaId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentoInstitucional_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModeloDocumento" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "template" JSONB NOT NULL,
    "campos" JSONB,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "tipoVeiculo" TEXT,
    "perfilVeiculoSlug" TEXT,
    "versao" TEXT NOT NULL DEFAULT '1.0.0',
    "descricao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ModeloDocumento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrdemServico" (
    "id" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "veiculoId" TEXT,
    "solicitanteId" TEXT,
    "descricao" TEXT NOT NULL,
    "status" "StatusOS" NOT NULL DEFAULT 'ABERTA',
    "tecnicoId" TEXT,
    "clienteId" TEXT,
    "valorReceita" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kmAtual" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrdemServico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Custo" (
    "id" TEXT NOT NULL,
    "ordemServicoId" TEXT NOT NULL,
    "tipo" "TipoCusto" NOT NULL DEFAULT 'MATERIAL',
    "descricao" TEXT NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Custo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Certificado" (
    "id" TEXT NOT NULL,
    "alunoId" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "dados" JSONB NOT NULL,
    "qrCode" TEXT,
    "validoAte" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Certificado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Aluno" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Aluno_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Faturamento" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "orcamentoId" TEXT,
    "veiculoId" TEXT,
    "dataEmissao" TIMESTAMP(3),
    "dataVencimento" TIMESTAMP(3),
    "periodo" TEXT,
    "valor" DOUBLE PRECISION NOT NULL,
    "valorPago" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "notaFiscal" TEXT,
    "arquivoNotaUrl" TEXT,
    "boletoUrl" TEXT,
    "descricao" TEXT,
    "servicos" JSONB,
    "contaBancariaId" TEXT,
    "status" "StatusFaturamento" NOT NULL DEFAULT 'AGUARDANDO_EMISSAO',
    "codigoDocumento" TEXT,
    "revisaoDocumento" INTEGER NOT NULL DEFAULT 0,
    "parcelado" BOOLEAN NOT NULL DEFAULT false,
    "quantidadeParcelas" INTEGER NOT NULL DEFAULT 1,
    "intervaloParcelas" INTEGER NOT NULL DEFAULT 30,
    "statusFiscal" "StatusFiscal",
    "statusFinanceiro" "StatusFinanceiro",
    "notaFiscalId" TEXT,
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Faturamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FaturamentoParcela" (
    "id" TEXT NOT NULL,
    "faturamentoId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL,
    "vencimento" TIMESTAMP(3) NOT NULL,
    "pago" BOOLEAN NOT NULL DEFAULT false,
    "statusFinanceiro" "StatusFinanceiro",
    "valorRecebido" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "dataRecebimento" TIMESTAMP(3),
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FaturamentoParcela_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pagamento" (
    "id" TEXT NOT NULL,
    "faturamentoId" TEXT NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL,
    "data" TIMESTAMP(3) NOT NULL,
    "metodo" TEXT NOT NULL,
    "comprovante" TEXT,
    "observacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pagamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comissao" (
    "id" TEXT NOT NULL,
    "faturamentoId" TEXT NOT NULL,
    "colaboradorNome" TEXT NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL,
    "porcentagem" DOUBLE PRECISION NOT NULL,
    "status" "StatusComissao" NOT NULL DEFAULT 'PENDENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Comissao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "entidade" TEXT NOT NULL,
    "entidadeId" TEXT NOT NULL,
    "acao" TEXT NOT NULL,
    "detalhes" TEXT,
    "usuarioId" TEXT NOT NULL,
    "antes" JSONB,
    "depois" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Orcamento" (
    "id" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "status" "StatusOrcamento" NOT NULL DEFAULT 'RASCUNHO',
    "dataEmissao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validade" TIMESTAMP(3),
    "prazoEntrega" TEXT,
    "valorBruto" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "valorDesconto" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "valorTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "numeroOrdem" TEXT,
    "observacoes" TEXT,
    "observacoesInternas" TEXT,
    "formaPagamento" TEXT,
    "condicaoPagamento" TEXT,
    "prazoVencimento" TEXT,
    "faturado" BOOLEAN NOT NULL DEFAULT false,
    "contaBancariaId" TEXT,
    "numeroSequencial" INTEGER,
    "anoReferencia" INTEGER,
    "revisao" INTEGER NOT NULL DEFAULT 0,
    "numeroFormatado" TEXT,
    "hash" TEXT,
    "statusComercial" "StatusComercial",
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Orcamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrcamentoRevisao" (
    "id" TEXT NOT NULL,
    "orcamentoId" TEXT NOT NULL,
    "revisao" INTEGER NOT NULL,
    "snapshot" TEXT NOT NULL,
    "hash" TEXT,
    "criadoPor" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "motivo" TEXT,

    CONSTRAINT "OrcamentoRevisao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrcamentoHistorico" (
    "id" TEXT NOT NULL,
    "orcamentoId" TEXT NOT NULL,
    "acao" TEXT NOT NULL,
    "usuario" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrcamentoHistorico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrcamentoItem" (
    "id" TEXT NOT NULL,
    "orcamentoId" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL,
    "descricao" TEXT NOT NULL,
    "observacao" TEXT,
    "quantidade" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "valorUnitario" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "desconto" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrcamentoItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LinkUpload" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "camposRequeridos" JSONB,
    "usado" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LinkUpload_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Despesa" (
    "id" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "fornecedor" TEXT,
    "valor" DOUBLE PRECISION NOT NULL,
    "dataVencimento" TIMESTAMP(3) NOT NULL,
    "dataPagamento" TIMESTAMP(3),
    "status" "StatusDespesa" NOT NULL DEFAULT 'PENDENTE',
    "comprovante" TEXT,
    "observacao" TEXT,
    "empresaId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Despesa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Banco" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "logo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Banco_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContaBancaria" (
    "id" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "bancoId" TEXT NOT NULL,
    "agencia" TEXT NOT NULL,
    "conta" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "titular" TEXT NOT NULL,
    "cnpj" TEXT,
    "chavePix" TEXT,
    "tipoChavePix" TEXT,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "padrao" BOOLEAN NOT NULL DEFAULT false,
    "instituicaoId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContaBancaria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConfiguracaoSistema" (
    "id" TEXT NOT NULL,
    "nomeEmpresa" TEXT NOT NULL,
    "cnpj" TEXT NOT NULL,
    "enderecoCompleto" TEXT NOT NULL,
    "contatoPrincipal" TEXT NOT NULL,
    "emailComercial" TEXT NOT NULL,
    "site" TEXT,
    "logoUrl" TEXT,
    "corPrimaria" TEXT,
    "termosOrcamento" TEXT,
    "termosLaudo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfiguracaoSistema_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Template" (
    "id" TEXT NOT NULL,
    "tipoDocumento" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "tipoVeiculo" TEXT,
    "marca" TEXT,
    "modelo" TEXT,
    "variante" TEXT,
    "descricao" TEXT NOT NULL,
    "nomeArquivo" TEXT NOT NULL,
    "caminhoArquivo" TEXT NOT NULL,
    "versao" TEXT NOT NULL DEFAULT '1.0.0',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Template_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pneu" (
    "id" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "posicao" "PneuPosicao" NOT NULL,
    "marca" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "medida" TEXT NOT NULL,
    "torqueMin" INTEGER,
    "torqueMax" INTEGER,
    "dot" TEXT,
    "larguraMm" INTEGER,
    "perfil" INTEGER,
    "aro" TEXT,
    "diametroTotalMm" DOUBLE PRECISION,
    "indicePeso" TEXT,
    "cargaSimplesKg" DOUBLE PRECISION,
    "cargaGeminadoKg" DOUBLE PRECISION,
    "indiceVelocidade" TEXT,
    "velocidadeMaxKmh" INTEGER,
    "runFlat" BOOLEAN NOT NULL DEFAULT false,
    "formato" TEXT,
    "pesoKg" DOUBLE PRECISION,
    "extraLoad" BOOLEAN NOT NULL DEFAULT false,
    "protetorBordas" BOOLEAN NOT NULL DEFAULT false,
    "sidewall" TEXT,
    "tipoTerreno" TEXT,
    "desenho" TEXT,
    "posicaoRecomendada" TEXT,
    "registroInmetro" TEXT,
    "garantiaAnos" INTEGER,
    "garantiaMeses" INTEGER,
    "garantiaKm" DOUBLE PRECISION,
    "sulcoOriginalMm" DOUBLE PRECISION,
    "sulcoMinLegalMm" DOUBLE PRECISION NOT NULL DEFAULT 1.6,
    "pressaoRecomendadaPsi" DOUBLE PRECISION,
    "pressaoRecomendadaKgf" DOUBLE PRECISION,
    "sulcoInternoMm" DOUBLE PRECISION,
    "sulcoCentralMm" DOUBLE PRECISION,
    "sulcoExternoMm" DOUBLE PRECISION,
    "pressaoAtualPsi" DOUBLE PRECISION,
    "estado" TEXT,
    "fotoUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pneu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PressaoRecomendada" (
    "id" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "dianteiroSemCarga" TEXT NOT NULL,
    "dianteiroComCarga" TEXT NOT NULL,
    "traseiroSemCarga" TEXT NOT NULL,
    "traseiroComCarga" TEXT NOT NULL,
    "estepe" TEXT,

    CONSTRAINT "PressaoRecomendada_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SemiReboque" (
    "id" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "marca" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "placa" TEXT NOT NULL,
    "cor" TEXT NOT NULL,
    "anoFabricacao" TEXT NOT NULL,
    "numeroOcupantes" TEXT,
    "tag" TEXT,
    "registro" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SemiReboque_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ManutencaoVeiculo" (
    "id" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "alinhamento" BOOLEAN NOT NULL,
    "intervaloKm" INTEGER NOT NULL,
    "intervaloMeses" INTEGER NOT NULL,
    "ultimaRevisao" TIMESTAMP(3),
    "proximaRevisao" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ManutencaoVeiculo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanoPneus" (
    "id" TEXT NOT NULL,
    "documentoId" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "pressaoDianteiraVazia" TEXT NOT NULL,
    "pressaoDianteiraCarregada" TEXT NOT NULL,
    "pressaoTraseiraVazia" TEXT NOT NULL,
    "pressaoTraseiraCarregada" TEXT NOT NULL,
    "pressaoEstepe" TEXT NOT NULL,
    "observacoes" TEXT,
    "inspecao" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlanoPneus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanoPneusItem" (
    "id" TEXT NOT NULL,
    "planoId" TEXT NOT NULL,
    "posicao" TEXT NOT NULL,
    "marca" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "medida" TEXT NOT NULL,
    "dot" TEXT,
    "torque" TEXT,
    "larguraMm" INTEGER,
    "perfil" INTEGER,
    "aro" TEXT,
    "diametroTotalMm" DOUBLE PRECISION,
    "indicePeso" TEXT,
    "cargaSimplesKg" DOUBLE PRECISION,
    "cargaGeminadoKg" DOUBLE PRECISION,
    "indiceVelocidade" TEXT,
    "velocidadeMaxKmh" INTEGER,
    "runFlat" BOOLEAN NOT NULL DEFAULT false,
    "formato" TEXT,
    "pesoKg" DOUBLE PRECISION,
    "extraLoad" BOOLEAN NOT NULL DEFAULT false,
    "protetorBordas" BOOLEAN NOT NULL DEFAULT false,
    "sidewall" TEXT,
    "tipoTerreno" TEXT,
    "desenho" TEXT,
    "posicaoRecomendada" TEXT,
    "registroInmetro" TEXT,
    "garantiaAnos" INTEGER,
    "sulcoOriginalMm" DOUBLE PRECISION,
    "sulcoMinLegalMm" DOUBLE PRECISION NOT NULL DEFAULT 1.6,
    "pressaoRecomendadaPsi" DOUBLE PRECISION,
    "pressaoRecomendadaKgf" DOUBLE PRECISION,
    "sulcoInterno" DOUBLE PRECISION,
    "sulcoCentral" DOUBLE PRECISION,
    "sulcoExterno" DOUBLE PRECISION,
    "pressaoVerificada" TEXT,
    "estado" TEXT,
    "observacao" TEXT,
    "twiPercentual" DOUBLE PRECISION,
    "twiStatus" TEXT,
    "fotoUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanoPneusItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanoManutencao" (
    "id" TEXT NOT NULL,
    "documentoId" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "introducao" TEXT,
    "objetivo" TEXT,
    "inspecoesVisuais" TEXT,
    "avaliacaoRiscos" TEXT,
    "recomendacoes" TEXT,
    "observacoes" TEXT,
    "kmAtual" INTEGER NOT NULL,
    "kmUltimaManut" INTEGER,
    "proximaRevisao" INTEGER NOT NULL,
    "intervaloKm" INTEGER NOT NULL DEFAULT 10000,
    "intervaloMeses" INTEGER NOT NULL DEFAULT 6,
    "dataUltimaManut" TIMESTAMP(3),
    "dataProximaManut" TIMESTAMP(3),
    "isMaquinario" BOOLEAN NOT NULL DEFAULT false,
    "horimetro" DOUBLE PRECISION,
    "horimetroUltimaManut" DOUBLE PRECISION,
    "horimetroProxima" DOUBLE PRECISION,
    "intervaloHoras" INTEGER,
    "fotos" JSONB NOT NULL DEFAULT '[]',
    "localLaudo" TEXT NOT NULL DEFAULT 'BARRO ALTO',
    "laudoPlenas" BOOLEAN NOT NULL DEFAULT true,
    "laudoInspecionado" BOOLEAN NOT NULL DEFAULT true,
    "laudoApto" BOOLEAN NOT NULL DEFAULT true,
    "laudoNaoApto" BOOLEAN NOT NULL DEFAULT false,
    "dataInspecao" TIMESTAMP(3),
    "liberado" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlanoManutencao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanoManutencaoItem" (
    "id" TEXT NOT NULL,
    "planoId" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "objetivo" TEXT NOT NULL,
    "exemplo" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanoManutencaoItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InspecaoSegurancaItem" (
    "id" TEXT NOT NULL,
    "planoId" TEXT NOT NULL,
    "secao" TEXT NOT NULL,
    "componente" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "critico" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'OK',
    "comentario" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "InspecaoSegurancaItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Rota" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "coordenadas" JSONB NOT NULL,
    "empresaId" TEXT NOT NULL,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Rota_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RotaVersao" (
    "id" TEXT NOT NULL,
    "rotaId" TEXT NOT NULL,
    "versao" INTEGER NOT NULL,
    "geoJson" JSONB NOT NULL,
    "distanciaMetros" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RotaVersao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExecucaoRota" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "rotaId" TEXT NOT NULL,
    "frota" TEXT,
    "status" TEXT NOT NULL DEFAULT 'EM_ANDAMENTO',
    "kmInicial" DOUBLE PRECISION NOT NULL,
    "kmFinal" DOUBLE PRECISION,
    "inicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fim" TIMESTAMP(3),
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "driverId" TEXT,

    CONSTRAINT "ExecucaoRota_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Localizacao" (
    "id" TEXT NOT NULL,
    "execucaoId" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "velocidade" DOUBLE PRECISION,
    "heading" DOUBLE PRECISION,
    "precisao" DOUBLE PRECISION,
    "timestampDispositivo" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Localizacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dispositivo" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "ultimoHeartbeat" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Dispositivo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evento" (
    "id" TEXT NOT NULL,
    "execucaoId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Evento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Driver" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "fingerprint" JSONB,
    "score" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Driver_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessaoRastreamento" (
    "id" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "rotaId" TEXT,
    "motoristaId" TEXT NOT NULL,
    "kmInicial" DOUBLE PRECISION NOT NULL,
    "kmFinal" DOUBLE PRECISION,
    "inicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fim" TIMESTAMP(3),
    "historicoGps" JSONB,
    "status" "StatusRastreamento" NOT NULL DEFAULT 'EM_ANDAMENTO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SessaoRastreamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Servico" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "valor" DECIMAL(12,2) NOT NULL,
    "empresaId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Servico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LancamentoFinanceiro" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "servicoId" TEXT,
    "orcamentoId" TEXT,
    "faturamentoId" TEXT,
    "ordemServicoId" TEXT,
    "clienteId" TEXT,
    "origemId" TEXT,
    "origemTipo" TEXT,
    "tipo" "TipoLancamento" NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" DECIMAL(12,2) NOT NULL,
    "data" TIMESTAMP(3) NOT NULL,
    "categoria" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "criadoPorId" TEXT,

    CONSTRAINT "LancamentoFinanceiro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContaReceber" (
    "id" TEXT NOT NULL,
    "cliente" TEXT NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL,
    "parcela" TEXT NOT NULL,
    "vencimento" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL,
    "dataRecebimento" TIMESTAMP(3),

    CONSTRAINT "ContaReceber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Caixa" (
    "id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "referenciaId" TEXT,

    CONSTRAINT "Caixa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PeriodoFinanceiro" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "mes" INTEGER NOT NULL,
    "ano" INTEGER NOT NULL,
    "fechado" BOOLEAN NOT NULL DEFAULT false,
    "fechadoEm" TIMESTAMP(3),
    "fechadoPor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PeriodoFinanceiro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogAuditoriaFinanceira" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "entidade" TEXT NOT NULL,
    "entidadeId" TEXT NOT NULL,
    "acao" TEXT NOT NULL,
    "dadosAntigos" JSONB,
    "dadosNovos" JSONB,
    "usuarioId" TEXT NOT NULL,
    "ip" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LogAuditoriaFinanceira_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChecklistSemanalPneus" (
    "id" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "km" DOUBLE PRECISION NOT NULL,
    "revisao" INTEGER NOT NULL,
    "codigoDocumento" TEXT,
    "revisaoDocumento" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChecklistSemanalPneus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChecklistSemanalPneusItem" (
    "id" TEXT NOT NULL,
    "checklistId" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Verificado',
    "servico" TEXT,
    "observacao" TEXT,

    CONSTRAINT "ChecklistSemanalPneusItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CronogramaRevisao" (
    "id" TEXT NOT NULL,
    "planoId" TEXT NOT NULL,
    "grupo" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "revisao" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDENTE',
    "kmPrevisto" DOUBLE PRECISION,
    "dataPrevista" TIMESTAMP(3),
    "execucoes" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CronogramaRevisao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanoAnexo" (
    "id" TEXT NOT NULL,
    "planoId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "tamanho" INTEGER,
    "mimeType" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanoAnexo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OsItem" (
    "id" TEXT NOT NULL,
    "osId" TEXT NOT NULL,
    "sn" INTEGER NOT NULL,
    "tarefa" TEXT NOT NULL,
    "km" DOUBLE PRECISION,
    "tipo" TEXT NOT NULL,
    "nota" TEXT,

    CONSTRAINT "OsItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OsPeca" (
    "id" TEXT NOT NULL,
    "osId" TEXT NOT NULL,
    "sn" INTEGER NOT NULL,
    "nome" TEXT NOT NULL,
    "quantidade" DOUBLE PRECISION NOT NULL,
    "custoTotal" DOUBLE PRECISION NOT NULL,
    "nota" TEXT,

    CONSTRAINT "OsPeca_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OsMaoDeObra" (
    "id" TEXT NOT NULL,
    "osId" TEXT NOT NULL,
    "sn" INTEGER NOT NULL,
    "nome" TEXT NOT NULL,
    "codigoTrabalho" TEXT,
    "custo" DOUBLE PRECISION NOT NULL,
    "nota" TEXT,

    CONSTRAINT "OsMaoDeObra_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChecklistMecanicoBus" (
    "id" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "km" DOUBLE PRECISION NOT NULL,
    "vistoriador" TEXT NOT NULL,
    "tipoInspecao" TEXT NOT NULL DEFAULT 'MENSAL',
    "codigoDocumento" TEXT,
    "revisaoDocumento" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChecklistMecanicoBus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChecklistMecanicoItem" (
    "id" TEXT NOT NULL,
    "checklistId" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "secao" TEXT NOT NULL,
    "componente" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NA',
    "observacao" TEXT,

    CONSTRAINT "ChecklistMecanicoItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaudoEletroMecanico" (
    "id" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "km" DOUBLE PRECISION NOT NULL,
    "vistoriador" TEXT NOT NULL,
    "codigoDocumento" TEXT,
    "revisaoDocumento" INTEGER NOT NULL DEFAULT 0,
    "fotoDianteira" TEXT,
    "fotoTraseira" TEXT,
    "fotoLateralDir" TEXT,
    "fotoLateralEsq" TEXT,
    "parecer" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LaudoEletroMecanico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaudoEletroItem" (
    "id" TEXT NOT NULL,
    "laudoId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "sistema" TEXT NOT NULL,
    "subItem" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NA',
    "observacao" TEXT,

    CONSTRAINT "LaudoEletroItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotaFiscal" (
    "id" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "serie" TEXT NOT NULL DEFAULT '1',
    "modelo" TEXT NOT NULL DEFAULT 'NFS-e',
    "chaveAcesso" TEXT,
    "cfop" TEXT,
    "dataEmissao" TIMESTAMP(3) NOT NULL,
    "valorTotal" DOUBLE PRECISION NOT NULL,
    "status" "StatusFiscal" NOT NULL DEFAULT 'PENDENTE_EMISSAO',
    "xmlUrl" TEXT,
    "pdfUrl" TEXT,
    "motivoCancel" TEXT,
    "canceladaEm" TIMESTAMP(3),
    "financeLancamentoId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotaFiscal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FaturamentoAnexo" (
    "id" TEXT NOT NULL,
    "faturamentoId" TEXT NOT NULL,
    "tipo" "TipoAnexo" NOT NULL,
    "url" TEXT NOT NULL,
    "nomeOriginal" TEXT,
    "tamanhoBytes" INTEGER,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "pagamentoId" TEXT,
    "notaFiscalId" TEXT,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FaturamentoAnexo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "planos_acao" (
    "id" TEXT NOT NULL,
    "numero" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "documentoId" TEXT,
    "empresaId" TEXT,
    "veiculoId" TEXT,
    "prioridadeSlug" TEXT NOT NULL DEFAULT 'media',
    "categoriaSlug" TEXT,
    "status" "StatusPlanoAcao" NOT NULL DEFAULT 'ABERTO',
    "responsavelId" TEXT,
    "prazo" TIMESTAMP(3),
    "iniciadoEm" TIMESTAMP(3),
    "concluidoEm" TIMESTAMP(3),
    "evidenciaTexto" TEXT,
    "evidenciaUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "planos_acao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categoria_grupos" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categoria_grupos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categoria_itens" (
    "id" TEXT NOT NULL,
    "grupoId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "cor" TEXT,
    "icone" TEXT,
    "codigoExterno" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categoria_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance_lancamentos" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" DECIMAL(12,2) NOT NULL,
    "tipo" "FinanceTipo" NOT NULL,
    "status" "FinanceStatus" NOT NULL DEFAULT 'PENDENTE',
    "dataCompetencia" TIMESTAMP(3) NOT NULL,
    "dataVencimento" TIMESTAMP(3) NOT NULL,
    "dataPagamento" TIMESTAMP(3),
    "categoriaId" TEXT NOT NULL,
    "contaId" TEXT NOT NULL,
    "origemId" TEXT NOT NULL,
    "origemTipo" "OrigemTipo" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "finance_lancamentos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance_categorias" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "FinanceTipo" NOT NULL,
    "dreGrupo" "DreGrupo" NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "finance_categorias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance_contas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "saldoCache" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "finance_contas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TentativaDeLogin" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "sucesso" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TentativaDeLogin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisaoDoVeiculo" (
    "id" TEXT NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "leitura" DOUBLE PRECISION,
    "data" TIMESTAMP(3),
    "status" JSONB NOT NULL DEFAULT '{}',
    "origem" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RevisaoDoVeiculo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_verificacoes" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "modulo" TEXT NOT NULL,
    "dimensao" "QualidadeDimensao" NOT NULL,
    "tipo" "QualidadeTipoVerificacao" NOT NULL DEFAULT 'AUTOMATICA',
    "critica" BOOLEAN NOT NULL DEFAULT false,
    "gravidade" "QualidadeGravidade" NOT NULL DEFAULT 'MEDIA',
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "aplicavel" BOOLEAN NOT NULL DEFAULT true,
    "motivoNaoAplicavel" TEXT,
    "timeoutMs" INTEGER NOT NULL DEFAULT 10000,
    "tentativas" INTEGER NOT NULL DEFAULT 1,
    "validadeDias" INTEGER,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "qualidade_verificacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_planos" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "agendamento" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "qualidade_planos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_plano_itens" (
    "id" TEXT NOT NULL,
    "planoId" TEXT NOT NULL,
    "verificacaoId" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "qualidade_plano_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_execucoes" (
    "id" TEXT NOT NULL,
    "numero" SERIAL NOT NULL,
    "planoId" TEXT NOT NULL,
    "status" "QualidadeStatusExecucao" NOT NULL DEFAULT 'EM_EXECUCAO',
    "resultado" "QualidadeResultadoTipo",
    "origem" "QualidadeOrigemExecucao" NOT NULL,
    "ambiente" TEXT NOT NULL,
    "versao" TEXT,
    "agente" TEXT NOT NULL,
    "iniciadaPorId" TEXT,
    "iniciadaPorNome" TEXT,
    "iniciadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "concluidaEm" TIMESTAMP(3),
    "duracaoMs" INTEGER,
    "total" INTEGER NOT NULL DEFAULT 0,
    "aprovados" INTEGER NOT NULL DEFAULT 0,
    "reprovados" INTEGER NOT NULL DEFAULT 0,
    "pendentes" INTEGER NOT NULL DEFAULT 0,
    "naoAplicaveis" INTEGER NOT NULL DEFAULT 0,
    "erros" INTEGER NOT NULL DEFAULT 0,
    "criticasNaoAprovadas" INTEGER NOT NULL DEFAULT 0,
    "resumo" TEXT,
    "referenciaLog" TEXT,
    "alertaEnviadoEm" TIMESTAMP(3),

    CONSTRAINT "qualidade_execucoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_resultados" (
    "id" TEXT NOT NULL,
    "execucaoId" TEXT NOT NULL,
    "verificacaoId" TEXT,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "modulo" TEXT NOT NULL,
    "dimensao" "QualidadeDimensao" NOT NULL,
    "critica" BOOLEAN NOT NULL,
    "gravidade" "QualidadeGravidade" NOT NULL,
    "resultado" "QualidadeResultadoTipo" NOT NULL,
    "mensagem" TEXT,
    "esperado" TEXT,
    "obtido" TEXT,
    "evidencia" JSONB,
    "duracaoMs" INTEGER,
    "tentativas" INTEGER NOT NULL DEFAULT 1,
    "iniciadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "incidenteId" TEXT,

    CONSTRAINT "qualidade_resultados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_incidentes" (
    "id" TEXT NOT NULL,
    "numero" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "modulo" TEXT NOT NULL,
    "ambiente" TEXT NOT NULL,
    "versao" TEXT,
    "operacao" TEXT,
    "esperado" TEXT,
    "obtido" TEXT,
    "mensagemErro" TEXT,
    "evidencias" TEXT,
    "referenciaLog" TEXT,
    "gravidade" "QualidadeGravidade" NOT NULL,
    "impacto" TEXT,
    "prioridade" "QualidadePrioridade" NOT NULL,
    "status" "QualidadeStatusIncidente" NOT NULL DEFAULT 'ABERTO',
    "causaRaiz" TEXT,
    "causaRaizConfirmada" BOOLEAN NOT NULL DEFAULT false,
    "responsavelId" TEXT,
    "responsavelNome" TEXT,
    "prazo" TIMESTAMP(3),
    "acaoCorretiva" TEXT,
    "acaoPreventiva" TEXT,
    "resultadoReteste" "QualidadeResultadoTipo",
    "retesteEm" TIMESTAMP(3),
    "retesteExecucaoId" TEXT,
    "retesteDescricao" TEXT,
    "evidenciaCorrecao" TEXT,
    "validadoPorId" TEXT,
    "validadoPorNome" TEXT,
    "validadoEm" TIMESTAMP(3),
    "encerradoEm" TIMESTAMP(3),
    "origem" TEXT NOT NULL,
    "verificacaoCodigo" TEXT,
    "impressaoDigital" TEXT NOT NULL,
    "ocorrencias" INTEGER NOT NULL DEFAULT 1,
    "primeiraOcorrenciaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ultimaOcorrenciaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reaberturas" INTEGER NOT NULL DEFAULT 0,
    "registradoPorId" TEXT,
    "registradoPorNome" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "qualidade_incidentes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_ocorrencias" (
    "id" TEXT NOT NULL,
    "incidenteId" TEXT NOT NULL,
    "ocorridaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "origem" TEXT NOT NULL,
    "execucaoId" TEXT,
    "resultadoId" TEXT,
    "mensagem" TEXT,
    "evidencia" TEXT,
    "registradoPorNome" TEXT,

    CONSTRAINT "qualidade_ocorrencias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_incidente_historico" (
    "id" TEXT NOT NULL,
    "incidenteId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuarioId" TEXT,
    "usuarioNome" TEXT NOT NULL,
    "acao" TEXT NOT NULL,
    "alteracoes" JSONB,
    "comentario" TEXT,

    CONSTRAINT "qualidade_incidente_historico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualidade_travas" (
    "chave" TEXT NOT NULL,
    "execucaoId" TEXT,
    "adquiridaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiraEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "qualidade_travas_pkey" PRIMARY KEY ("chave")
);

-- CreateIndex
CREATE UNIQUE INDEX "Empresa_cpfCnpj_key" ON "Empresa"("cpfCnpj");

-- CreateIndex
CREATE UNIQUE INDEX "Veiculo_placa_key" ON "Veiculo"("placa");

-- CreateIndex
CREATE UNIQUE INDEX "Veiculo_chassi_key" ON "Veiculo"("chassi");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Vistoriador_usuarioId_key" ON "Vistoriador"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "VariavelGlobal_codigo_key" ON "VariavelGlobal"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "TipoPneu_codigo_key" ON "TipoPneu"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "PlanoGerenciamentoPneus_codigo_key" ON "PlanoGerenciamentoPneus"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Documento_codigo_key" ON "Documento"("codigo");

-- CreateIndex
CREATE INDEX "DocumentoVeiculo_documentoId_ordem_idx" ON "DocumentoVeiculo"("documentoId", "ordem");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentoVeiculo_documentoId_veiculoId_key" ON "DocumentoVeiculo"("documentoId", "veiculoId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentoCodigo_codigo_key" ON "DocumentoCodigo"("codigo");

-- CreateIndex
CREATE INDEX "DocumentoCodigo_origemTipo_origemId_idx" ON "DocumentoCodigo"("origemTipo", "origemId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentoCodigo_classe_ano_sequencial_key" ON "DocumentoCodigo"("classe", "ano", "sequencial");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentoRevisao_documentoId_revisao_key" ON "DocumentoRevisao"("documentoId", "revisao");

-- CreateIndex
CREATE INDEX "ModeloDocumento_tipo_perfilVeiculoSlug_ativo_idx" ON "ModeloDocumento"("tipo", "perfilVeiculoSlug", "ativo");

-- CreateIndex
CREATE UNIQUE INDEX "OrdemServico_numero_key" ON "OrdemServico"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "Certificado_codigo_key" ON "Certificado"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Aluno_usuarioId_key" ON "Aluno"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "Faturamento_codigoDocumento_key" ON "Faturamento"("codigoDocumento");

-- CreateIndex
CREATE UNIQUE INDEX "Faturamento_notaFiscalId_key" ON "Faturamento"("notaFiscalId");

-- CreateIndex
CREATE INDEX "FaturamentoParcela_faturamentoId_idx" ON "FaturamentoParcela"("faturamentoId");

-- CreateIndex
CREATE UNIQUE INDEX "Orcamento_numero_key" ON "Orcamento"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "Orcamento_numeroFormatado_key" ON "Orcamento"("numeroFormatado");

-- CreateIndex
CREATE UNIQUE INDEX "Orcamento_anoReferencia_numeroSequencial_key" ON "Orcamento"("anoReferencia", "numeroSequencial");

-- CreateIndex
CREATE UNIQUE INDEX "OrcamentoRevisao_orcamentoId_revisao_key" ON "OrcamentoRevisao"("orcamentoId", "revisao");

-- CreateIndex
CREATE UNIQUE INDEX "LinkUpload_token_key" ON "LinkUpload"("token");

-- CreateIndex
CREATE UNIQUE INDEX "Banco_codigo_key" ON "Banco"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Template_caminhoArquivo_key" ON "Template"("caminhoArquivo");

-- CreateIndex
CREATE INDEX "Template_tipoDocumento_idx" ON "Template"("tipoDocumento");

-- CreateIndex
CREATE INDEX "Template_marca_idx" ON "Template"("marca");

-- CreateIndex
CREATE INDEX "Template_modelo_idx" ON "Template"("modelo");

-- CreateIndex
CREATE UNIQUE INDEX "PressaoRecomendada_veiculoId_key" ON "PressaoRecomendada"("veiculoId");

-- CreateIndex
CREATE UNIQUE INDEX "SemiReboque_veiculoId_key" ON "SemiReboque"("veiculoId");

-- CreateIndex
CREATE UNIQUE INDEX "PlanoPneus_documentoId_key" ON "PlanoPneus"("documentoId");

-- CreateIndex
CREATE UNIQUE INDEX "PlanoManutencao_documentoId_key" ON "PlanoManutencao"("documentoId");

-- CreateIndex
CREATE INDEX "InspecaoSegurancaItem_planoId_idx" ON "InspecaoSegurancaItem"("planoId");

-- CreateIndex
CREATE UNIQUE INDEX "RotaVersao_rotaId_versao_key" ON "RotaVersao"("rotaId", "versao");

-- CreateIndex
CREATE INDEX "ExecucaoRota_empresaId_idx" ON "ExecucaoRota"("empresaId");

-- CreateIndex
CREATE INDEX "ExecucaoRota_ativa_idx" ON "ExecucaoRota"("ativa");

-- CreateIndex
CREATE INDEX "Localizacao_execucaoId_idx" ON "Localizacao"("execucaoId");

-- CreateIndex
CREATE INDEX "Localizacao_createdAt_idx" ON "Localizacao"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Dispositivo_veiculoId_key" ON "Dispositivo"("veiculoId");

-- CreateIndex
CREATE INDEX "Evento_execucaoId_idx" ON "Evento"("execucaoId");

-- CreateIndex
CREATE INDEX "LancamentoFinanceiro_empresaId_idx" ON "LancamentoFinanceiro"("empresaId");

-- CreateIndex
CREATE INDEX "LancamentoFinanceiro_servicoId_idx" ON "LancamentoFinanceiro"("servicoId");

-- CreateIndex
CREATE INDEX "LancamentoFinanceiro_orcamentoId_idx" ON "LancamentoFinanceiro"("orcamentoId");

-- CreateIndex
CREATE INDEX "LancamentoFinanceiro_faturamentoId_idx" ON "LancamentoFinanceiro"("faturamentoId");

-- CreateIndex
CREATE INDEX "LancamentoFinanceiro_data_idx" ON "LancamentoFinanceiro"("data");

-- CreateIndex
CREATE UNIQUE INDEX "PeriodoFinanceiro_empresaId_mes_ano_key" ON "PeriodoFinanceiro"("empresaId", "mes", "ano");

-- CreateIndex
CREATE INDEX "LogAuditoriaFinanceira_entidade_entidadeId_idx" ON "LogAuditoriaFinanceira"("entidade", "entidadeId");

-- CreateIndex
CREATE UNIQUE INDEX "ChecklistSemanalPneus_codigoDocumento_key" ON "ChecklistSemanalPneus"("codigoDocumento");

-- CreateIndex
CREATE INDEX "ChecklistSemanalPneus_veiculoId_idx" ON "ChecklistSemanalPneus"("veiculoId");

-- CreateIndex
CREATE INDEX "ChecklistSemanalPneus_empresaId_idx" ON "ChecklistSemanalPneus"("empresaId");

-- CreateIndex
CREATE INDEX "CronogramaRevisao_planoId_idx" ON "CronogramaRevisao"("planoId");

-- CreateIndex
CREATE INDEX "PlanoAnexo_planoId_idx" ON "PlanoAnexo"("planoId");

-- CreateIndex
CREATE INDEX "OsItem_osId_idx" ON "OsItem"("osId");

-- CreateIndex
CREATE INDEX "OsPeca_osId_idx" ON "OsPeca"("osId");

-- CreateIndex
CREATE INDEX "OsMaoDeObra_osId_idx" ON "OsMaoDeObra"("osId");

-- CreateIndex
CREATE UNIQUE INDEX "ChecklistMecanicoBus_codigoDocumento_key" ON "ChecklistMecanicoBus"("codigoDocumento");

-- CreateIndex
CREATE INDEX "ChecklistMecanicoBus_veiculoId_idx" ON "ChecklistMecanicoBus"("veiculoId");

-- CreateIndex
CREATE INDEX "ChecklistMecanicoBus_empresaId_idx" ON "ChecklistMecanicoBus"("empresaId");

-- CreateIndex
CREATE INDEX "ChecklistMecanicoItem_checklistId_idx" ON "ChecklistMecanicoItem"("checklistId");

-- CreateIndex
CREATE UNIQUE INDEX "LaudoEletroMecanico_codigoDocumento_key" ON "LaudoEletroMecanico"("codigoDocumento");

-- CreateIndex
CREATE INDEX "LaudoEletroMecanico_veiculoId_idx" ON "LaudoEletroMecanico"("veiculoId");

-- CreateIndex
CREATE INDEX "LaudoEletroMecanico_empresaId_idx" ON "LaudoEletroMecanico"("empresaId");

-- CreateIndex
CREATE INDEX "LaudoEletroItem_laudoId_idx" ON "LaudoEletroItem"("laudoId");

-- CreateIndex
CREATE UNIQUE INDEX "NotaFiscal_chaveAcesso_key" ON "NotaFiscal"("chaveAcesso");

-- CreateIndex
CREATE UNIQUE INDEX "NotaFiscal_financeLancamentoId_key" ON "NotaFiscal"("financeLancamentoId");

-- CreateIndex
CREATE UNIQUE INDEX "NotaFiscal_numero_serie_key" ON "NotaFiscal"("numero", "serie");

-- CreateIndex
CREATE INDEX "FaturamentoAnexo_faturamentoId_tipo_idx" ON "FaturamentoAnexo"("faturamentoId", "tipo");

-- CreateIndex
CREATE INDEX "planos_acao_status_prazo_idx" ON "planos_acao"("status", "prazo");

-- CreateIndex
CREATE INDEX "planos_acao_prioridadeSlug_status_idx" ON "planos_acao"("prioridadeSlug", "status");

-- CreateIndex
CREATE INDEX "planos_acao_documentoId_idx" ON "planos_acao"("documentoId");

-- CreateIndex
CREATE INDEX "planos_acao_empresaId_idx" ON "planos_acao"("empresaId");

-- CreateIndex
CREATE INDEX "planos_acao_responsavelId_idx" ON "planos_acao"("responsavelId");

-- CreateIndex
CREATE UNIQUE INDEX "categoria_grupos_slug_key" ON "categoria_grupos"("slug");

-- CreateIndex
CREATE INDEX "categoria_grupos_ativo_ordem_idx" ON "categoria_grupos"("ativo", "ordem");

-- CreateIndex
CREATE INDEX "categoria_itens_grupoId_ativo_ordem_idx" ON "categoria_itens"("grupoId", "ativo", "ordem");

-- CreateIndex
CREATE UNIQUE INDEX "categoria_itens_grupoId_slug_key" ON "categoria_itens"("grupoId", "slug");

-- CreateIndex
CREATE INDEX "finance_lancamentos_empresaId_status_dataPagamento_idx" ON "finance_lancamentos"("empresaId", "status", "dataPagamento");

-- CreateIndex
CREATE INDEX "finance_lancamentos_empresaId_dataCompetencia_idx" ON "finance_lancamentos"("empresaId", "dataCompetencia");

-- CreateIndex
CREATE INDEX "finance_lancamentos_empresaId_tipo_categoriaId_idx" ON "finance_lancamentos"("empresaId", "tipo", "categoriaId");

-- CreateIndex
CREATE UNIQUE INDEX "finance_lancamentos_origemId_origemTipo_key" ON "finance_lancamentos"("origemId", "origemTipo");

-- CreateIndex
CREATE INDEX "TentativaDeLogin_email_createdAt_idx" ON "TentativaDeLogin"("email", "createdAt");

-- CreateIndex
CREATE INDEX "RevisaoDoVeiculo_veiculoId_idx" ON "RevisaoDoVeiculo"("veiculoId");

-- CreateIndex
CREATE UNIQUE INDEX "qualidade_verificacoes_codigo_key" ON "qualidade_verificacoes"("codigo");

-- CreateIndex
CREATE INDEX "qualidade_verificacoes_ativa_ordem_idx" ON "qualidade_verificacoes"("ativa", "ordem");

-- CreateIndex
CREATE UNIQUE INDEX "qualidade_planos_codigo_key" ON "qualidade_planos"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "qualidade_plano_itens_planoId_verificacaoId_key" ON "qualidade_plano_itens"("planoId", "verificacaoId");

-- CreateIndex
CREATE UNIQUE INDEX "qualidade_execucoes_numero_key" ON "qualidade_execucoes"("numero");

-- CreateIndex
CREATE INDEX "qualidade_execucoes_iniciadaEm_idx" ON "qualidade_execucoes"("iniciadaEm");

-- CreateIndex
CREATE INDEX "qualidade_execucoes_planoId_iniciadaEm_idx" ON "qualidade_execucoes"("planoId", "iniciadaEm");

-- CreateIndex
CREATE INDEX "qualidade_execucoes_status_idx" ON "qualidade_execucoes"("status");

-- CreateIndex
CREATE INDEX "qualidade_resultados_execucaoId_idx" ON "qualidade_resultados"("execucaoId");

-- CreateIndex
CREATE INDEX "qualidade_resultados_codigo_iniciadoEm_idx" ON "qualidade_resultados"("codigo", "iniciadoEm");

-- CreateIndex
CREATE INDEX "qualidade_resultados_modulo_resultado_idx" ON "qualidade_resultados"("modulo", "resultado");

-- CreateIndex
CREATE UNIQUE INDEX "qualidade_incidentes_numero_key" ON "qualidade_incidentes"("numero");

-- CreateIndex
CREATE INDEX "qualidade_incidentes_status_gravidade_idx" ON "qualidade_incidentes"("status", "gravidade");

-- CreateIndex
CREATE INDEX "qualidade_incidentes_modulo_status_idx" ON "qualidade_incidentes"("modulo", "status");

-- CreateIndex
CREATE INDEX "qualidade_incidentes_impressaoDigital_status_idx" ON "qualidade_incidentes"("impressaoDigital", "status");

-- CreateIndex
CREATE INDEX "qualidade_incidentes_createdAt_idx" ON "qualidade_incidentes"("createdAt");

-- CreateIndex
CREATE INDEX "qualidade_ocorrencias_incidenteId_ocorridaEm_idx" ON "qualidade_ocorrencias"("incidenteId", "ocorridaEm");

-- CreateIndex
CREATE INDEX "qualidade_incidente_historico_incidenteId_criadoEm_idx" ON "qualidade_incidente_historico"("incidenteId", "criadoEm");

-- AddForeignKey
ALTER TABLE "ContatoEmpresa" ADD CONSTRAINT "ContatoEmpresa_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Veiculo" ADD CONSTRAINT "Veiculo_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FotoVeiculo" ADD CONSTRAINT "FotoVeiculo_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HistoricoVeiculo" ADD CONSTRAINT "HistoricoVeiculo_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vistoriador" ADD CONSTRAINT "Vistoriador_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanoGerenciamentoPneus" ADD CONSTRAINT "PlanoGerenciamentoPneus_tipoVeiculoId_fkey" FOREIGN KEY ("tipoVeiculoId") REFERENCES "VariavelGlobal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Documento" ADD CONSTRAINT "Documento_modeloId_fkey" FOREIGN KEY ("modeloId") REFERENCES "ModeloDocumento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Documento" ADD CONSTRAINT "Documento_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "Template"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Documento" ADD CONSTRAINT "Documento_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Documento" ADD CONSTRAINT "Documento_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Documento" ADD CONSTRAINT "Documento_vistoriadorId_fkey" FOREIGN KEY ("vistoriadorId") REFERENCES "Vistoriador"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentoVeiculo" ADD CONSTRAINT "DocumentoVeiculo_documentoId_fkey" FOREIGN KEY ("documentoId") REFERENCES "Documento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentoVeiculo" ADD CONSTRAINT "DocumentoVeiculo_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentoRevisao" ADD CONSTRAINT "DocumentoRevisao_documentoId_fkey" FOREIGN KEY ("documentoId") REFERENCES "Documento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentoInstitucional" ADD CONSTRAINT "DocumentoInstitucional_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdemServico" ADD CONSTRAINT "OrdemServico_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdemServico" ADD CONSTRAINT "OrdemServico_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdemServico" ADD CONSTRAINT "OrdemServico_solicitanteId_fkey" FOREIGN KEY ("solicitanteId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdemServico" ADD CONSTRAINT "OrdemServico_tecnicoId_fkey" FOREIGN KEY ("tecnicoId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdemServico" ADD CONSTRAINT "OrdemServico_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Empresa"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Custo" ADD CONSTRAINT "Custo_ordemServicoId_fkey" FOREIGN KEY ("ordemServicoId") REFERENCES "OrdemServico"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Certificado" ADD CONSTRAINT "Certificado_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aluno" ADD CONSTRAINT "Aluno_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Faturamento" ADD CONSTRAINT "Faturamento_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Faturamento" ADD CONSTRAINT "Faturamento_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Faturamento" ADD CONSTRAINT "Faturamento_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Faturamento" ADD CONSTRAINT "Faturamento_contaBancariaId_fkey" FOREIGN KEY ("contaBancariaId") REFERENCES "ContaBancaria"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Faturamento" ADD CONSTRAINT "Faturamento_notaFiscalId_fkey" FOREIGN KEY ("notaFiscalId") REFERENCES "NotaFiscal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FaturamentoParcela" ADD CONSTRAINT "FaturamentoParcela_faturamentoId_fkey" FOREIGN KEY ("faturamentoId") REFERENCES "Faturamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pagamento" ADD CONSTRAINT "Pagamento_faturamentoId_fkey" FOREIGN KEY ("faturamentoId") REFERENCES "Faturamento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comissao" ADD CONSTRAINT "Comissao_faturamentoId_fkey" FOREIGN KEY ("faturamentoId") REFERENCES "Faturamento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Orcamento" ADD CONSTRAINT "Orcamento_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Orcamento" ADD CONSTRAINT "Orcamento_contaBancariaId_fkey" FOREIGN KEY ("contaBancariaId") REFERENCES "ContaBancaria"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrcamentoRevisao" ADD CONSTRAINT "OrcamentoRevisao_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrcamentoHistorico" ADD CONSTRAINT "OrcamentoHistorico_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrcamentoItem" ADD CONSTRAINT "OrcamentoItem_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LinkUpload" ADD CONSTRAINT "LinkUpload_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Despesa" ADD CONSTRAINT "Despesa_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContaBancaria" ADD CONSTRAINT "ContaBancaria_bancoId_fkey" FOREIGN KEY ("bancoId") REFERENCES "Banco"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContaBancaria" ADD CONSTRAINT "ContaBancaria_instituicaoId_fkey" FOREIGN KEY ("instituicaoId") REFERENCES "Instituicao"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pneu" ADD CONSTRAINT "Pneu_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PressaoRecomendada" ADD CONSTRAINT "PressaoRecomendada_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SemiReboque" ADD CONSTRAINT "SemiReboque_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManutencaoVeiculo" ADD CONSTRAINT "ManutencaoVeiculo_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanoPneus" ADD CONSTRAINT "PlanoPneus_documentoId_fkey" FOREIGN KEY ("documentoId") REFERENCES "Documento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanoPneus" ADD CONSTRAINT "PlanoPneus_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanoPneus" ADD CONSTRAINT "PlanoPneus_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanoPneusItem" ADD CONSTRAINT "PlanoPneusItem_planoId_fkey" FOREIGN KEY ("planoId") REFERENCES "PlanoPneus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanoManutencao" ADD CONSTRAINT "PlanoManutencao_documentoId_fkey" FOREIGN KEY ("documentoId") REFERENCES "Documento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanoManutencao" ADD CONSTRAINT "PlanoManutencao_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanoManutencao" ADD CONSTRAINT "PlanoManutencao_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanoManutencaoItem" ADD CONSTRAINT "PlanoManutencaoItem_planoId_fkey" FOREIGN KEY ("planoId") REFERENCES "PlanoManutencao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspecaoSegurancaItem" ADD CONSTRAINT "InspecaoSegurancaItem_planoId_fkey" FOREIGN KEY ("planoId") REFERENCES "PlanoManutencao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Rota" ADD CONSTRAINT "Rota_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RotaVersao" ADD CONSTRAINT "RotaVersao_rotaId_fkey" FOREIGN KEY ("rotaId") REFERENCES "Rota"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExecucaoRota" ADD CONSTRAINT "ExecucaoRota_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExecucaoRota" ADD CONSTRAINT "ExecucaoRota_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExecucaoRota" ADD CONSTRAINT "ExecucaoRota_rotaId_fkey" FOREIGN KEY ("rotaId") REFERENCES "Rota"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExecucaoRota" ADD CONSTRAINT "ExecucaoRota_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Localizacao" ADD CONSTRAINT "Localizacao_execucaoId_fkey" FOREIGN KEY ("execucaoId") REFERENCES "ExecucaoRota"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispositivo" ADD CONSTRAINT "Dispositivo_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evento" ADD CONSTRAINT "Evento_execucaoId_fkey" FOREIGN KEY ("execucaoId") REFERENCES "ExecucaoRota"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Driver" ADD CONSTRAINT "Driver_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessaoRastreamento" ADD CONSTRAINT "SessaoRastreamento_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessaoRastreamento" ADD CONSTRAINT "SessaoRastreamento_rotaId_fkey" FOREIGN KEY ("rotaId") REFERENCES "Rota"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessaoRastreamento" ADD CONSTRAINT "SessaoRastreamento_motoristaId_fkey" FOREIGN KEY ("motoristaId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Servico" ADD CONSTRAINT "Servico_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LancamentoFinanceiro" ADD CONSTRAINT "LancamentoFinanceiro_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LancamentoFinanceiro" ADD CONSTRAINT "LancamentoFinanceiro_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "Servico"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LancamentoFinanceiro" ADD CONSTRAINT "LancamentoFinanceiro_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LancamentoFinanceiro" ADD CONSTRAINT "LancamentoFinanceiro_faturamentoId_fkey" FOREIGN KEY ("faturamentoId") REFERENCES "Faturamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LancamentoFinanceiro" ADD CONSTRAINT "LancamentoFinanceiro_ordemServicoId_fkey" FOREIGN KEY ("ordemServicoId") REFERENCES "OrdemServico"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PeriodoFinanceiro" ADD CONSTRAINT "PeriodoFinanceiro_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogAuditoriaFinanceira" ADD CONSTRAINT "LogAuditoriaFinanceira_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogAuditoriaFinanceira" ADD CONSTRAINT "LogAuditoriaFinanceira_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistSemanalPneus" ADD CONSTRAINT "ChecklistSemanalPneus_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistSemanalPneus" ADD CONSTRAINT "ChecklistSemanalPneus_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistSemanalPneusItem" ADD CONSTRAINT "ChecklistSemanalPneusItem_checklistId_fkey" FOREIGN KEY ("checklistId") REFERENCES "ChecklistSemanalPneus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CronogramaRevisao" ADD CONSTRAINT "CronogramaRevisao_planoId_fkey" FOREIGN KEY ("planoId") REFERENCES "PlanoManutencao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanoAnexo" ADD CONSTRAINT "PlanoAnexo_planoId_fkey" FOREIGN KEY ("planoId") REFERENCES "PlanoManutencao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OsItem" ADD CONSTRAINT "OsItem_osId_fkey" FOREIGN KEY ("osId") REFERENCES "OrdemServico"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OsPeca" ADD CONSTRAINT "OsPeca_osId_fkey" FOREIGN KEY ("osId") REFERENCES "OrdemServico"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OsMaoDeObra" ADD CONSTRAINT "OsMaoDeObra_osId_fkey" FOREIGN KEY ("osId") REFERENCES "OrdemServico"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistMecanicoBus" ADD CONSTRAINT "ChecklistMecanicoBus_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistMecanicoBus" ADD CONSTRAINT "ChecklistMecanicoBus_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistMecanicoItem" ADD CONSTRAINT "ChecklistMecanicoItem_checklistId_fkey" FOREIGN KEY ("checklistId") REFERENCES "ChecklistMecanicoBus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaudoEletroMecanico" ADD CONSTRAINT "LaudoEletroMecanico_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaudoEletroMecanico" ADD CONSTRAINT "LaudoEletroMecanico_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaudoEletroItem" ADD CONSTRAINT "LaudoEletroItem_laudoId_fkey" FOREIGN KEY ("laudoId") REFERENCES "LaudoEletroMecanico"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotaFiscal" ADD CONSTRAINT "NotaFiscal_financeLancamentoId_fkey" FOREIGN KEY ("financeLancamentoId") REFERENCES "finance_lancamentos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FaturamentoAnexo" ADD CONSTRAINT "FaturamentoAnexo_faturamentoId_fkey" FOREIGN KEY ("faturamentoId") REFERENCES "Faturamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "categoria_itens" ADD CONSTRAINT "categoria_itens_grupoId_fkey" FOREIGN KEY ("grupoId") REFERENCES "categoria_grupos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_lancamentos" ADD CONSTRAINT "finance_lancamentos_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_lancamentos" ADD CONSTRAINT "finance_lancamentos_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "finance_categorias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_lancamentos" ADD CONSTRAINT "finance_lancamentos_contaId_fkey" FOREIGN KEY ("contaId") REFERENCES "finance_contas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisaoDoVeiculo" ADD CONSTRAINT "RevisaoDoVeiculo_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_plano_itens" ADD CONSTRAINT "qualidade_plano_itens_planoId_fkey" FOREIGN KEY ("planoId") REFERENCES "qualidade_planos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_plano_itens" ADD CONSTRAINT "qualidade_plano_itens_verificacaoId_fkey" FOREIGN KEY ("verificacaoId") REFERENCES "qualidade_verificacoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_execucoes" ADD CONSTRAINT "qualidade_execucoes_planoId_fkey" FOREIGN KEY ("planoId") REFERENCES "qualidade_planos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_resultados" ADD CONSTRAINT "qualidade_resultados_execucaoId_fkey" FOREIGN KEY ("execucaoId") REFERENCES "qualidade_execucoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_resultados" ADD CONSTRAINT "qualidade_resultados_verificacaoId_fkey" FOREIGN KEY ("verificacaoId") REFERENCES "qualidade_verificacoes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_resultados" ADD CONSTRAINT "qualidade_resultados_incidenteId_fkey" FOREIGN KEY ("incidenteId") REFERENCES "qualidade_incidentes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_ocorrencias" ADD CONSTRAINT "qualidade_ocorrencias_incidenteId_fkey" FOREIGN KEY ("incidenteId") REFERENCES "qualidade_incidentes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualidade_incidente_historico" ADD CONSTRAINT "qualidade_incidente_historico_incidenteId_fkey" FOREIGN KEY ("incidenteId") REFERENCES "qualidade_incidentes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

