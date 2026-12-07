/**
 * Atividades dos Anexos 13 e 14 da NR-15, com o grau que a própria norma
 * atribui a cada uma.
 *
 * ORIGEM: extraídas do texto oficial da NR-15 publicado pelo Ministério do
 * Trabalho e Emprego (arquivo "nr-15-atualizada-2025.pdf", cujo cabeçalho
 * lista as alterações até a Portaria MTE nº 2.021, de 03/12/2025). A extração
 * foi feita lendo o PDF, não de memória: cada linha abaixo é o texto da norma,
 * apenas com as quebras de linha do PDF refeitas e, nas listas, a frase de
 * abertura repetida em cada item para que cada atividade se leia sozinha.
 *
 * POR QUE ISTO EXISTE: os Anexos 13 e 14 caracterizam a insalubridade "por
 * atividade", não por medição. Quem assina o laudo precisa apontar a atividade
 * da norma que descreve o que o trabalhador faz — e é dela que sai o grau.
 * Deixar o perito digitar o texto de cabeça é como se erra o grau.
 *
 * Arquivo gerado a partir do PDF; não edite à mão.
 */

export type GrauDaAtividade = "MINIMO" | "MEDIO" | "MAXIMO";

export interface AtividadeDeAnexo {
    anexo: "13" | "14";
    /** grupo do anexo, ex.: "CHUMBO", "OPERAÇÕES DIVERSAS" */
    grupo: string;
    grau: GrauDaAtividade;
    texto: string;
}

export const ATIVIDADES_DOS_ANEXOS: AtividadeDeAnexo[] = [
    { anexo: "13", grupo: "ARSÊNICO", grau: "MAXIMO", texto: "Extração e manipulação de arsênico e preparação de seus compostos. Fabricação e preparação de tintas à base de arsênico" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MAXIMO", texto: "Fabricação de produtos parasiticidas, inseticidas e raticidas contendo compostos de arsênico" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MAXIMO", texto: "Pintura a pistola com pigmentos de compostos de arsênico, em recintos limitados ou fechados" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MAXIMO", texto: "Preparação do Secret" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MAXIMO", texto: "Produção de trióxido de arsênico" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MEDIO", texto: "Bronzeamento em negro e verde com compostos de arsênico" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MEDIO", texto: "Conservação e peles e plumas; depilação de peles à base de compostos de arsênico" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MEDIO", texto: "Descoloração de vidros e cristais à base de compostos de arsênico" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MEDIO", texto: "Emprego de produtos parasiticidas, inseticidas e raticidas à base de compostos de arsênico" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MEDIO", texto: "Fabricação de cartas de jogar, papéis pintados e flores artificiais à base de compostos de arsênico" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MEDIO", texto: "Metalurgia de minérios arsenicais (ouro, prata, chumbo, zinco, níquel, antimônio, cobalto e ferro)" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MEDIO", texto: "Operações de galvanotécnica à base de compostos de arsênico" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MEDIO", texto: "Pintura manual (pincel, rolo e escova) com pigmentos de compostos de arsênico em recintos limitados ou fechados, exceto com pincel capilar" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MINIMO", texto: "Empalhamento de animais à base de compostos de arsênico" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MINIMO", texto: "Fabricação de tafetá “sire”" },
    { anexo: "13", grupo: "ARSÊNICO", grau: "MINIMO", texto: "Pintura a pistola ou manual com pigmentos de compostos de arsênico ao ar livre" },
    { anexo: "13", grupo: "CARVÃO", grau: "MAXIMO", texto: "Trabalho permanente no subsolo em operações de corte, furação e desmonte, de carregamento no local de desmonte, em atividades de manobra, nos pontos de transferência de carga e de viradores" },
    { anexo: "13", grupo: "CARVÃO", grau: "MEDIO", texto: "Demais atividades permanentes do subsolo compreendendo serviços, tais como: operações de locomotiva, condutores, engatadores, bombeiros, madeireiros, trilheiros e eletricistas" },
    { anexo: "13", grupo: "CARVÃO", grau: "MINIMO", texto: "Atividades permanentes de superfícies nas operações a seco, com britadores, peneiras, classificadores, carga e descarga de silos, de transportadores de correia e de teleférreos" },
    { anexo: "13", grupo: "CHUMBO", grau: "MAXIMO", texto: "Fabricação de compostos de chumbo, carbonato, arseniato, cromato mínio, litargírio e outros" },
    { anexo: "13", grupo: "CHUMBO", grau: "MAXIMO", texto: "Fabricação de esmaltes, vernizes, cores, pigmentos, tintas, ungüentos, óleos, pastas, líquidos e pós à base de compostos de chumbo" },
    { anexo: "13", grupo: "CHUMBO", grau: "MAXIMO", texto: "Fabricação e restauração de acumuladores, pilhas e baterias elétricas contendo compostos de chumbo" },
    { anexo: "13", grupo: "CHUMBO", grau: "MAXIMO", texto: "Fabricação e emprego de chumbo tetraetila e chumbo tetrametila" },
    { anexo: "13", grupo: "CHUMBO", grau: "MAXIMO", texto: "Fundição e laminação de chumbo, de zinco velho cobre e latão" },
    { anexo: "13", grupo: "CHUMBO", grau: "MAXIMO", texto: "Limpeza, raspagem e reparação de tanques de mistura, armazenamento e demais trabalhos com gasolina contendo chumbo tetraetila" },
    { anexo: "13", grupo: "CHUMBO", grau: "MAXIMO", texto: "Pintura a pistola com pigmentos de compostos de chumbo em recintos limitados ou fechados" },
    { anexo: "13", grupo: "CHUMBO", grau: "MAXIMO", texto: "Vulcanização de borracha pelo litargírio ou outros compostos de chumbo" },
    { anexo: "13", grupo: "CHUMBO", grau: "MEDIO", texto: "Aplicação e emprego de esmaltes, vernizes, cores, pigmentos, tintas, ungüentos, óleos, pastas, líquidos e pós à base de compostos de chumbo" },
    { anexo: "13", grupo: "CHUMBO", grau: "MEDIO", texto: "Fabricação de porcelana com esmaltes de compostos de chumbo" },
    { anexo: "13", grupo: "CHUMBO", grau: "MEDIO", texto: "Pintura e decoração manual (pincel, rolo e escova) com pigmentos de compostos de chumbo" },
    { anexo: "13", grupo: "CHUMBO", grau: "MEDIO", texto: "(exceto pincel capilar), em recintos limitados ou fechados" },
    { anexo: "13", grupo: "CHUMBO", grau: "MEDIO", texto: "Tinturaria e estamparia com pigmentos à base de compostos de chumbo" },
    { anexo: "13", grupo: "CHUMBO", grau: "MINIMO", texto: "Pintura a pistola ou manual com pigmentos de compostos de chumbo ao ar livre" },
    { anexo: "13", grupo: "CROMO", grau: "MAXIMO", texto: "Fabricação de cromatos e bicromatos" },
    { anexo: "13", grupo: "CROMO", grau: "MAXIMO", texto: "Pintura a pistola com pigmentos de compostos de cromo, em recintos limitados ou fechados" },
    { anexo: "13", grupo: "CROMO", grau: "MEDIO", texto: "Cromagem eletrolítica dos metais" },
    { anexo: "13", grupo: "CROMO", grau: "MEDIO", texto: "Fabricação de palitos fosfóricos à base de compostos de cromo (preparação da pasta e trabalho nos secadores)" },
    { anexo: "13", grupo: "CROMO", grau: "MEDIO", texto: "Manipulação de cromatos e bicromatos" },
    { anexo: "13", grupo: "CROMO", grau: "MEDIO", texto: "Pintura manual com pigmentos de compostos de cromo em recintos limitados ou fechados" },
    { anexo: "13", grupo: "CROMO", grau: "MEDIO", texto: "(exceto pincel capilar)" },
    { anexo: "13", grupo: "CROMO", grau: "MEDIO", texto: "Preparação por processos fotomecânicos de clichês para impressão à base de compostos de cromo" },
    { anexo: "13", grupo: "CROMO", grau: "MEDIO", texto: "Tanagem a cromo" },
    { anexo: "13", grupo: "FÓSFORO", grau: "MAXIMO", texto: "Extração e preparação de fósforo branco e seus compostos" },
    { anexo: "13", grupo: "FÓSFORO", grau: "MAXIMO", texto: "Fabricação de defensivos fosforados e organofosforados" },
    { anexo: "13", grupo: "FÓSFORO", grau: "MAXIMO", texto: "Fabricação de projéteis incendiários, explosivos e gases asfixiantes à base de fósforo branco" },
    { anexo: "13", grupo: "FÓSFORO", grau: "MEDIO", texto: "Emprego de defensivos organofosforados" },
    { anexo: "13", grupo: "FÓSFORO", grau: "MEDIO", texto: "Fabricação de bronze fosforado" },
    { anexo: "13", grupo: "FÓSFORO", grau: "MEDIO", texto: "Fabricação de mechas fosforadas para lâmpadas de mineiros" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MAXIMO", texto: "Destilação do alcatrão da hulha" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MAXIMO", texto: "Destilação do petróleo" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MAXIMO", texto: "Manipulação de alcatrão, breu, betume, antraceno, óleos minerais, óleo queimado, parafina ou outras substâncias cancerígenas afins" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MAXIMO", texto: "Manipulação do negro de fumo. (Excluído pela Portaria DNSST nº 9, de 09 de outubro de 1992)" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MAXIMO", texto: "Fabricação de fenóis, cresóis, naftóis, nitroderivados, aminoderivados, derivados halogenados e outras substâncias tóxicas derivadas de hidrocarbonetos cíclicos" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MAXIMO", texto: "Pintura a pistola com esmaltes, tintas, vernizes e solventes contendo hidrocarbonetos aromáticos" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MEDIO", texto: "Emprego de defensivos organoclorados: DDT (diclorodifeniltricloretano) DDD" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MEDIO", texto: "(diclorodifenildicloretano), metoxicloro (dimetoxidifeniltricloretano), BHC (hexacloreto de benzeno) e seus compostos e isômeros" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MEDIO", texto: "Emprego de defensivos derivados do ácido carbônico" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MEDIO", texto: "Emprego de aminoderivados de hidrocarbonetos aromáticos (homólogos da anilina)" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MEDIO", texto: "Emprego de cresol, naftaleno e derivados tóxicos" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MEDIO", texto: "Emprego de isocianatos na formação de poliuretanas (lacas de desmoldagem, lacas de dupla composição, lacas protetoras de madeira e metais, adesivos especiais e outros produtos à base de poliisocianetos e poliuretanas)" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MEDIO", texto: "Emprego de produtos contendo hidrocarbonetos aromáticos como solventes ou em limpeza de peças" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MEDIO", texto: "Fabricação de artigos de borracha, de produtos para impermeabilização e de tecidos impermeáveis à base de hidrocarbonetos" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MEDIO", texto: "Fabricação de linóleos, celulóides, lacas, tintas, esmaltes, vernizes, solventes, colas, artefatos de ebonite, guta-percha, chapéus de palha e outros à base de hidrocarbonetos" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MEDIO", texto: "Limpeza de peças ou motores com óleo diesel aplicado sob pressão (nebulização)" },
    { anexo: "13", grupo: "HIDROCARBONETOS E OUTROS COMPOSTOS DE CARBONO", grau: "MEDIO", texto: "Pintura a pincel com esmaltes, tintas e vernizes em solvente contendo hidrocarbonetos aromáticos" },
    { anexo: "13", grupo: "MERCÚRIO", grau: "MAXIMO", texto: "Fabricação e manipulação de compostos orgânicos de mercúrio" },
    { anexo: "13", grupo: "SILICATOS", grau: "MAXIMO", texto: "Operações que desprendam poeira de silicatos em trabalhos permanentes no subsolo, em minas e túneis (operações de corte, furação, desmonte, carregamentos e outras atividades exercidas no local do desmonte e britagem no subsolo)" },
    { anexo: "13", grupo: "SILICATOS", grau: "MAXIMO", texto: "Operações de extração, trituração e moagem de talco" },
    { anexo: "13", grupo: "SILICATOS", grau: "MAXIMO", texto: "Fabricação de material refratário, como refratários para fôrmas, chaminés e cadinhos; recuperação de resíduos" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com cádmio e seus compostos, extração, tratamento, preparação de ligas, fabricação e emprego de seus compostos, solda com cádmio, utilização em fotografia com luz ultravioleta, em fabricação de vidros, como antioxidante, em revestimentos metálicos, e outros produtos" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com manganês e seus compostos: extração, tratamento, trituração, transporte de minério; fabricação de compostos de manganês, fabricação de pilhas secas, fabricação de vidros especiais, indústria de cerâmica e ainda outras operações com exposição prolongada à poeira de pirolusita ou de outros compostos de manganês. (Excluído pela Portaria SNT nº 8, de" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: Éter bis (cloro-metílico)" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: Benzopireno" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: Cloreto de dimetil-carbamila" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: 3,3' - dicloro-benzidina" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: Dióxido de vinil ciclohexano" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: Epicloridrina" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: Hexametilfosforamida" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: 4,4' - metileno bis (2-cloro anilina)" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: 4,4' - metileno dianilina" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: Nitrosaminas" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: Propano sultone" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: Betapropiolactona" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: Produção de trióxido de amônio ustulação de sulfeto de níquel" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Aplicação a pistola de tintas de alumínio" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Fabricação de pós de alumínio (trituração e moagem)" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Fabricação de emetina e pulverização de ipeca" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Fabricação e manipulação de ácido oxálico, nítrico sulfúrico, bromídrico, fosfórico, pícrico" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Metalização a pistola" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Operações com o timbó" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Operações com bagaço de cana nas fases de grande exposição à poeira" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Operações de galvanoplastia: douração, prateação, niquelagem, cromagem, zincagem, cobreagem, anodização de alumínio" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Telegrafia e radiotelegrafia, manipulação em aparelhos do tipo Morse e recepção de sinais em fones" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Trabalhos com escórias de Thomás: remoção, trituração, moagem e acondicionamento" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Trabalho de retirada, raspagem a seco e queima de pinturas" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Trabalhos na extração de sal (salinas)" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Fabricação e manuseio de álcalis cáusticos" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Trabalho em convés de navios. (Revogado pela Portaria SSMT nº 12, de 06 de junho de 1983)" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MINIMO", texto: "Fabricação e transporte de cal e cimento nas fases de grande exposição a poeiras" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MINIMO", texto: "Trabalhos de carregamento, descarregamento ou remoção de enxofre ou sulfitos em geral, em sacos ou a granel" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com cádmio e seus compostos: extração, tratamento, preparação de ligas, fabricação e emprego de seus compostos, solda com cádmio, utilização em fotografia com luz ultravioleta, em fabricação de vidros, como antioxidante em revestimentos metálicos, e outros produtos" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: éterbis (cloro-metílico)" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: benzopireno" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: cloreto de dimetil-carbamila" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: dióxido de venil ciclohexano" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: epicloridrina" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: hexametilfosforamida" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: 4,4'- metileno bis (2-cloro anilina)" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: 4,4'- metileno dianilina" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: nitrosaminas" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: propano sultone" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: beta-propiolactona; e" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MAXIMO", texto: "Operações com as seguintes substâncias: Produção de trióxido de amônio - ustulação de sulfeto de níquel" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Fabricação e manipulação de ácido oxálico, nítrico e sulfúrico, bromídrico, fosfórico, pícrico" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MEDIO", texto: "Trabalhos com escórias de Thomas: remoção, trituração, moagem e acondicionamento" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MINIMO", texto: "Fabricação e transporte de cal e cimento nas fases de grande exposição à poeira" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MINIMO", texto: "Trabalhos de carregamento, descarregamento ou remoção de enxofre ou sulfitos em geral, em sacos ou granel" },
    { anexo: "13", grupo: "OPERAÇÕES DIVERSAS", grau: "MINIMO", texto: "AGENTES BIOLÓGICOS" },
    { anexo: "14", grupo: "AGENTES BIOLÓGICOS", grau: "MAXIMO", texto: "Trabalho ou operações, em contato permanente com: pacientes em isolamento por doenças infecto-contagiosas, bem como objetos de seu uso, não previamente esterilizados" },
    { anexo: "14", grupo: "AGENTES BIOLÓGICOS", grau: "MAXIMO", texto: "Trabalho ou operações, em contato permanente com: carnes, glândulas, vísceras, sangue, ossos, couros, pêlos e dejeções de animais portadores de doenças infecto-contagiosas (carbunculose, brucelose, tuberculose)" },
    { anexo: "14", grupo: "AGENTES BIOLÓGICOS", grau: "MAXIMO", texto: "Trabalho ou operações, em contato permanente com: esgotos (galerias e tanques); e" },
    { anexo: "14", grupo: "AGENTES BIOLÓGICOS", grau: "MAXIMO", texto: "Trabalho ou operações, em contato permanente com: lixo urbano (coleta e industrialização)" },
    { anexo: "14", grupo: "AGENTES BIOLÓGICOS", grau: "MEDIO", texto: "Trabalhos e operações em contato permanente com pacientes, animais ou com material infecto-contagiante, em: hospitais, serviços de emergência, enfermarias, ambulatórios, postos de vacinação e outros estabelecimentos destinados aos cuidados da saúde humana (aplica-se unicamente ao pessoal que tenha contato com os pacientes, bem como aos que manuseiam objetos de uso desses pacientes, não previamente esterilizados)" },
    { anexo: "14", grupo: "AGENTES BIOLÓGICOS", grau: "MEDIO", texto: "Trabalhos e operações em contato permanente com pacientes, animais ou com material infecto-contagiante, em: hospitais, ambulatórios, postos de vacinação e outros estabelecimentos destinados ao atendimento e tratamento de animais (aplica-se apenas ao pessoal que tenha contato com tais animais)" },
    { anexo: "14", grupo: "AGENTES BIOLÓGICOS", grau: "MEDIO", texto: "Trabalhos e operações em contato permanente com pacientes, animais ou com material infecto-contagiante, em: contato em laboratórios, com animais destinados ao preparo de soro, vacinas e outros produtos" },
    { anexo: "14", grupo: "AGENTES BIOLÓGICOS", grau: "MEDIO", texto: "Trabalhos e operações em contato permanente com pacientes, animais ou com material infecto-contagiante, em: laboratórios de análise clínica e histopatologia (aplica-se tão-só ao pessoal técnico)" },
    { anexo: "14", grupo: "AGENTES BIOLÓGICOS", grau: "MEDIO", texto: "Trabalhos e operações em contato permanente com pacientes, animais ou com material infecto-contagiante, em: gabinetes de autópsias, de anatomia e histoanatomopatologia (aplica-se somente ao pessoal técnico)" },
    { anexo: "14", grupo: "AGENTES BIOLÓGICOS", grau: "MEDIO", texto: "Trabalhos e operações em contato permanente com pacientes, animais ou com material infecto-contagiante, em: cemitérios (exumação de corpos)" },
    { anexo: "14", grupo: "AGENTES BIOLÓGICOS", grau: "MEDIO", texto: "Trabalhos e operações em contato permanente com pacientes, animais ou com material infecto-contagiante, em: estábulos e cavalariças; e" },
    { anexo: "14", grupo: "AGENTES BIOLÓGICOS", grau: "MEDIO", texto: "Trabalhos e operações em contato permanente com pacientes, animais ou com material infecto-contagiante, em: resíduos de animais deteriorados" },
];

/**
 * Anexo 13, grupo SUBSTÂNCIAS CANCERÍGENAS: aqui a norma não gradua, proíbe.
 * "Para as substâncias ou processos a seguir relacionados, não deve ser
 * permitida nenhuma exposição ou contato, por qualquer via" — e, sempre que o
 * processo não for hermetizado, a situação é de risco grave e iminente. Não é
 * caso de adicional: é caso de parar. Para o benzeno, vale o Anexo 13-A.
 */
export const SEM_EXPOSICAO_PERMITIDA = [
    "4 - amino difenil (p-xenilamina)",
    "Produção de benzidina",
    "Betanaftilamina",
    "4 - nitrodifenil",
] as const;

/** grupos do Anexo 13, na ordem em que a norma os traz */
export const GRUPOS_DO_ANEXO_13 = [...new Set(ATIVIDADES_DOS_ANEXOS.filter((a) => a.anexo === "13").map((a) => a.grupo))];
