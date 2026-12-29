/**
 * Mock Data for SGI Systems (Gestão de Mudança & Mapeamento de Processo)
 * Designed with a strict multi-tenant schema matching user 'obraId' profiles.
 */

// Esteira padrão (Mapeamento de Processo)
export const DEFAULT_PIPELINE = ['Abertura', 'Planejamento', 'Avaliação', 'Execução', 'Concluído'] as const;
// Esteira específica da Gestão de Mudança (MOC)
export const MOC_PIPELINE = ['Aguardando Aprovação', 'Em Execução', 'Aguardando Eficácia', 'Concluídas'] as const;

export type SgiStatus = typeof DEFAULT_PIPELINE[number] | typeof MOC_PIPELINE[number];

export const getPipeline = (module: string | null | undefined): readonly SgiStatus[] =>
  module === 'mudanca' ? MOC_PIPELINE : DEFAULT_PIPELINE;

// Status considerados "concluídos" para cálculo de resolutividade
export const isDoneStatus = (status: string) =>
  status === 'Concluído' || status === 'Concluídas';

// Converte status legados das MOCs (antiga esteira) para a nova esteira
const LEGACY_MOC_STATUS: Record<string, SgiStatus> = {
  'Abertura': 'Aguardando Aprovação',
  'Abertas': 'Aguardando Aprovação',
  'Planejamento': 'Aguardando Aprovação',
  'Avaliação': 'Aguardando Aprovação',
  'Execução': 'Em Execução',
  'Concluído': 'Concluídas'
};

export const normalizeSgiRecords = (records: SgiRecord[]): SgiRecord[] =>
  records.map(r =>
    r.module === 'mudanca' && LEGACY_MOC_STATUS[r.status]
      ? { ...r, status: LEGACY_MOC_STATUS[r.status] }
      : r
  );

// ---------- Formulário FORM.92 - Gestão de Mudanças ----------
export interface MocCronogramaItem {
  acao: string;
  responsavel: string;
  /** E-mail do responsável pela ação (opcional) */
  email?: string;
  prazo: string;
  status: string;
}

export interface MocFormData {
  // Cabeçalho
  titulo: string;
  solicitadoPor: string;
  setor: string;
  dataSolicitacao: string;
  numeroControle: string; // Preenchido por SGI
  // 1.1 A) Descrição da solicitação
  mudancaSolicitada: string;
  situacaoAtual: string;
  // 1.1 B) Origem da necessidade (múltipla escolha)
  origens: string[];
  origemOutra: string;
  // 1.2 C) Avaliação de riscos e impactos
  riscosImpactos: string;
  // 1.2 D) Atualização do SGI
  atualizacaoSgi: '' | 'Documentos' | 'Não se aplica';
  documentosEspecificar: string;
  // 1.3 E) / F)
  viabilidadeTecnica: string;
  recursos: string;
  // 2. Cronograma
  cronograma: MocCronogramaItem[];
  // 3. Análise (SGI)
  avaliadoPor: string;
  avaliadorFuncao: string;
  dataAnalise: string;
  prioridade: '' | 'Emergencial' | 'Alta' | 'Média' | 'Baixa';
  parecer: '' | 'Aprovada' | 'Aprovada parcialmente' | 'Rejeitada';
  liberacaoRecursos: '' | 'Liberados' | 'Liberados parcialmente' | 'Não liberados' | 'Não aplicável';
  liberacaoJustificativa: string;
  // 4. Validação final
  solicitanteNome: string;
  solicitanteAssinatura: string;
  solicitanteData: string;
  aprovadorEmail: string; // Recebe o aviso por e-mail quando a solicitação é enviada
  aprovadorNome: string;
  aprovadorAssinatura: string;
  aprovadorData: string;
  // 5. Eficácia
  eficaciaObjetivo: '' | 'Sim' | 'Parcialmente' | 'Não';
  eficaciaComunicada: '' | 'Sim, para todos os envolvidos' | 'Parcialmente' | 'Não';
  eficaciaCronograma: '' | 'Sim' | 'Não';
  avaliadorEficacia: string;
  dataEficacia: string;
}

export const emptyMocForm = (): MocFormData => ({
  titulo: '', solicitadoPor: '', setor: '', dataSolicitacao: new Date().toISOString().split('T')[0], numeroControle: '',
  mudancaSolicitada: '', situacaoAtual: '', origens: [], origemOutra: '', riscosImpactos: '',
  atualizacaoSgi: '', documentosEspecificar: '', viabilidadeTecnica: '', recursos: '',
  cronograma: Array.from({ length: 4 }, () => ({ acao: '', responsavel: '', prazo: '', status: '' })),
  avaliadoPor: '', avaliadorFuncao: '', dataAnalise: '', prioridade: '', parecer: '',
  liberacaoRecursos: '', liberacaoJustificativa: '',
  solicitanteNome: '', solicitanteAssinatura: '', solicitanteData: '',
  aprovadorEmail: '', aprovadorNome: '', aprovadorAssinatura: '', aprovadorData: '',
  eficaciaObjetivo: '', eficaciaComunicada: '', eficaciaCronograma: '', avaliadorEficacia: '', dataEficacia: ''
});

// ---------- Etapa automática da Gestão de Mudança ----------
export const acaoConcluida = (status?: string) => /^conclu[ií]d[oa]/i.test((status || '').trim());

/** O aprovador deu o parecer e assinou */
const aprovada = (m?: MocFormData) => !!m && m.parecer === 'Aprovada' && !!m.aprovadorAssinatura;
const rejeitada = (m?: MocFormData) => !!m && m.parecer === 'Rejeitada' && !!m.aprovadorAssinatura;
/** Falta a decisão do aprovador ("Aprovada parcialmente" volta para revisão, então continua pendente) */
export const aprovacaoPendente = (m: MocFormData) => !aprovada(m) && !rejeitada(m);

/** Todas as ações do cronograma concluídas (e existe pelo menos uma) */
export const acoesConcluidas = (m?: MocFormData) => {
  const acoes = (m?.cronograma || []).filter(c => c.acao?.trim());
  return acoes.length > 0 && acoes.every(c => acaoConcluida(c.status));
};

/** O SGI respondeu as três perguntas da eficácia */
const eficaciaFeita = (m?: MocFormData) => !!(m && m.eficaciaObjetivo && m.eficaciaComunicada && m.eficaciaCronograma);

/**
 * Etapa do kanban depois de uma alteração no FORM.92.
 * Só muda quando algo relevante aconteceu nesta alteração (aprovação, ações, eficácia):
 * assim, um card movido à mão fica onde foi colocado até o próximo acontecimento.
 */
export const etapaAposAlteracao = (atual: SgiStatus, antes: MocFormData | undefined, depois: MocFormData): SgiStatus => {
  const mudou = (f: (m?: MocFormData) => boolean) => f(antes) !== f(depois);
  const etapaDasAcoes: SgiStatus = acoesConcluidas(depois) ? 'Aguardando Eficácia' : 'Em Execução';

  if (mudou(eficaciaFeita)) {
    if (eficaciaFeita(depois)) return 'Concluídas';
    if (atual === 'Concluídas') return etapaDasAcoes; // avaliação de eficácia desfeita
  }
  if (mudou(rejeitada) && rejeitada(depois)) return 'Concluídas'; // não será implantada
  if (mudou(aprovada)) {
    if (!aprovada(depois)) return 'Aguardando Aprovação'; // aprovação desfeita
    if (atual === 'Aguardando Aprovação' || rejeitada(antes)) return etapaDasAcoes;
  }
  if (mudou(rejeitada) && atual === 'Concluídas') return 'Aguardando Aprovação'; // rejeição desfeita
  if (mudou(acoesConcluidas)) {
    if (acoesConcluidas(depois) && (atual === 'Em Execução' || (atual === 'Aguardando Aprovação' && aprovada(depois)))) return 'Aguardando Eficácia';
    if (!acoesConcluidas(depois) && atual === 'Aguardando Eficácia') return 'Em Execução'; // ação reaberta ou incluída
  }
  return atual;
};

export interface SgiRecord {
  id: string;
  /** Legado: os registros não são mais vinculados a uma obra */
  obraId?: string;
  module: 'mudanca' | 'processo_fluxo' | 'processo_riscos' | 'processo_oportunidades' | 'processo_indicadores' | 'processo_acoes';
  title: string;
  description: string;
  status: SgiStatus;
  responsible: string;
  date: string;
  priority?: 'Baixa' | 'Média' | 'Alta' | 'Crítica';
  impactArea?: string;
  targetValue?: string;
  currentValue?: string;
  moc?: MocFormData; // Dados completos do FORM.92 (apenas módulo 'mudanca')
  importado?: boolean; // Trazido de um documento feito fora da aplicação
}

export const INITIAL_SGI_RECORDS: SgiRecord[] = [
  // --- GESTÃO DE MUDANÇA (MOC) ---
  {
    id: "moc-1",
    obraId: "obra-bb", // Obra Boa Viagem
    module: "mudanca",
    title: "Alteração de Layout da Central de Formas",
    description: "Reorganização das bancadas de corte e estoque de chapas de compensado para otimização do fluxo operacional e redução de movimentação de carga com a grua.",
    status: "Execução",
    responsible: "Eng. Marcos Silva",
    date: "2026-06-10",
    priority: "Média",
    impactArea: "Produção / Segurança"
  },
  {
    id: "moc-2",
    obraId: "obra-bb",
    module: "mudanca",
    title: "Substituição do Aditivo do Concreto (Plastificante)",
    description: "Laudo técnico para substituição do aditivo Plastificante-A pela nova marca homologada Plast-Plus devido ao tempo de pega e resistência à compressão de 28 dias.",
    status: "Avaliação",
    responsible: "Valéria Mendes (Lab)",
    date: "2026-06-15",
    priority: "Alta",
    impactArea: "Qualidade de Materiais"
  },
  {
    id: "moc-3",
    obraId: "obra-usina", // Usina ACLF Concreto
    module: "mudanca",
    title: "Novo Procedimento de Limpeza do Silo de Cimento 02",
    description: "Modernização do protocolo de segurança para entrada técnica em espaço confinado visando a manutenção corretiva dos filtros de manga superiores.",
    status: "Concluído",
    responsible: "Sérgio Nascimento",
    date: "2026-05-20",
    priority: "Crítica",
    impactArea: "Segurança / SGI"
  },
  {
    id: "moc-4",
    obraId: "obra-piedade", // Enseada Piedade
    module: "mudanca",
    title: "Alteração do Tipo de Escoramento Metálico",
    description: "Transição do fornecedor de escoras manuais para torres de escoras rápidas nas lajes do 15º ao 22º pavimento corporativo.",
    status: "Planejamento",
    responsible: "Rodrigo Almeida",
    date: "2026-06-12",
    priority: "Alta",
    impactArea: "Engenharia / Estrutura"
  },

  // --- MAPEAMENTO DE PROCESSO: GESTÃO DE RISCOS (SGR) ---
  {
    id: "risk-1",
    obraId: "obra-usina", // Usina ACLF Concreto
    module: "processo_riscos",
    title: "Contaminação de Agregados por Poeira de Britagem",
    description: "Risco de redução da aderência da pasta de cimento devido ao excesso de material pulverulento na baia de areia industrial.",
    status: "Avaliação",
    responsible: "Téc. Roberto Costa",
    date: "2026-06-14",
    priority: "Média",
    impactArea: "Qualidade"
  },
  {
    id: "risk-2",
    obraId: "obra-bb", // Obra Boa Viagem
    module: "processo_riscos",
    title: "Queda de Materiais em Altura durante Desforma",
    description: "Possibilidade de projeção de resíduos de madeira e pregos na periferia externa do balanço devido a falhas na fixação da rede de proteção tipo fan.",
    status: "Abertura",
    responsible: "Téc. Sandra Lemos",
    date: "2026-06-16",
    priority: "Crítica",
    impactArea: "Segurança do Trabalho"
  },

  // --- MAPEAMENTO DE PROCESSO: GESTÃO DE OPORTUNIDADES ---
  {
    id: "opp-1",
    obraId: "obra-bb", // Obra Boa Viagem
    module: "processo_oportunidades",
    title: "Reciclagem de Sobras de Gesso de Revestimento",
    description: "Parceria com fornecedor local para logística reversa do gesso descartado, transformando resíduo em insumo para gesso agrícola.",
    status: "Planejamento",
    responsible: "Amanda Xavier",
    date: "2026-06-08",
    priority: "Média",
    impactArea: "Sustentabilidade"
  },
  {
    id: "opp-2",
    obraId: "obra-usina",
    module: "processo_oportunidades",
    title: "Aproveitamento de Água de Reuso na Lavagem de Balões",
    description: "Instalação de canaletas dedicadas e bacia de decantação para reaproveitar a água cinza alcalina na lavagem interna dos caminhões betoneira.",
    status: "Execução",
    responsible: "Sérgio Nascimento",
    date: "2026-06-01",
    priority: "Alta",
    impactArea: "Meio Ambiente"
  },

  // --- MAPEAMENTO DE PROCESSO: INDICADORES ---
  {
    id: "kpi-1",
    obraId: "obra-usina",
    module: "processo_indicadores",
    title: "Índice de Dispersão da Resistência (Fck)",
    description: "Metas de desvio padrão do concreto produzido na usina abaixo de 2.5 MPa para otimização de consumo de clínquer.",
    status: "Concluído",
    responsible: "Valéria Mendes (Lab)",
    date: "2026-06-01",
    targetValue: "≤ 2.5 MPa",
    currentValue: "2.3 MPa",
    priority: "Média"
  },
  {
    id: "kpi-2",
    obraId: "obra-bb",
    module: "processo_indicadores",
    title: "Perda de Argamassa em Revestimento Interno",
    description: "Monitoramento semanal do desperdício de argamassa ensacada aplicada por projeção mecânica nas paredes internas.",
    status: "Execução",
    responsible: "Marcos Silva",
    date: "2026-06-11",
    targetValue: "≤ 5.0%",
    currentValue: "6.2%",
    priority: "Alta"
  },
  {
    id: "kpi-3",
    obraId: "obra-bvb",
    module: "processo_indicadores",
    title: "Tempo de Atendimento de Reclamações de Clientes",
    description: "Meta de resposta e vistoria técnica nas unidades em até 7 dias úteis a partir do registro do chamado.",
    status: "Execução",
    responsible: "Kamilla",
    date: "2026-06-15",
    targetValue: "≤ 7 dias",
    currentValue: "5.4 dias",
    priority: "Alta"
  },
  {
    id: "kpi-4",
    obraId: "obra-rj",
    module: "processo_indicadores",
    title: "Índice de Concretagens Conformes (Fck real vs Fck projeto)",
    description: "Porcentagem de corpos de prova de pilares e lajes rompidos em laboratório que atingiram mais de 100% da resistência especificada.",
    status: "Concluído",
    responsible: "Carlos (Eng. de Campo)",
    date: "2026-06-14",
    targetValue: "≥ 98.0%",
    currentValue: "99.1%",
    priority: "Crítica"
  },

  // --- MAPEAMENTO DE PROCESSO: AÇÕES DE MELHORIA ---
  {
    id: "act-1",
    obraId: "obra-bb",
    module: "processo_acoes",
    title: "Sinalização Visual de Estocagem Segura de Vergalhões",
    description: "Pintura termoplástica limitadora de altura e instalação de placas informativas por bitola de aço na central de armação.",
    status: "Execução",
    responsible: "Téc. Cleber Santos",
    date: "2026-06-05",
    priority: "Baixa"
  },
  {
    id: "act-2",
    obraId: "obra-usina",
    module: "processo_acoes",
    title: "Instalação de Sensores Pneumáticos nas Mangas dos Silos",
    description: "Implementação de alarmes luminosos de sobrepressão para evitar acidentes durante a descarga de cimento a granel por carretas.",
    status: "Concluído",
    responsible: "Antônio Santos",
    date: "2026-05-18",
    priority: "Crítica"
  },
  {
    id: "act-3",
    obraId: "obra-bvb",
    module: "processo_acoes",
    title: "Calibração Preventiva Trimestral de Níveis a Laser",
    description: "Envio de equipamentos de prumo e nível a laser ao laboratório metrológico acreditado para emissão de laudo RBC.",
    status: "Concluído",
    responsible: "Kamilla",
    date: "2026-06-12",
    priority: "Alta"
  },
  {
    id: "act-4",
    obraId: "obra-rj",
    module: "processo_acoes",
    title: "Instalação Adicional de Redes de Segurança Coleiras de Periferia",
    description: "Fixação mecânica de redes tipo forca e sargentos adicionais nos novos pavimentos concretados do Residencial Jardins.",
    status: "Execução",
    responsible: "Edilson",
    date: "2026-06-16",
    priority: "Crítica"
  },

  // --- EXTRAS: GESTÃO DE MUDANÇA (MOC) ---
  {
    id: "moc-5",
    obraId: "obra-bvb",
    module: "mudanca",
    title: "Otimização de Fluxo Logístico de Cargas Pesadas",
    description: "Substituição do itinerário interno das carretas de areias e cimentos na entrada do canteiro para afastar trânsito das frentes de pavimentação ativa.",
    status: "Execução",
    responsible: "Kamilla",
    date: "2026-06-13",
    priority: "Média",
    impactArea: "Produção / Planejamento"
  },
  {
    id: "moc-6",
    obraId: "obra-bvb",
    module: "mudanca",
    title: "Alteração de Produto Selante de Junta Vertical",
    description: "Introdução da fita selante elastomérica impermeável com berço tarugo especial de poliuretano em substituição ao poliuretano puro antigo.",
    status: "Concluído",
    responsible: "Kamilla",
    date: "2026-06-08",
    priority: "Alta",
    impactArea: "Qualidade / Engenharia"
  },
  {
    id: "moc-7",
    obraId: "obra-rj",
    module: "mudanca",
    title: "Nova Metodologia de Grauteamento Estrutural de Pilares",
    description: "Homologação de traço exclusivo utilizando argamassa de alta adensabilidade tipo graute fluído e brita pedrisco para pilares delgados.",
    status: "Concluído",
    responsible: "Carlos (Eng. de Campo)",
    date: "2026-05-30",
    priority: "Alta",
    impactArea: "Produção / Qualidade"
  },

  // --- EXTRAS: MAPEAMENTO DE PROCESSO - RISCOS (SGR) ---
  {
    id: "risk-3",
    obraId: "obra-bvb",
    module: "processo_riscos",
    title: "Risco de Atraso na Travessia de Balsas de Aço",
    description: "Possibilidade de retardamento no ciclo de armações devido ao tempo de trânsito fluvial interestadual em épocas de secas de rios.",
    status: "Planejamento",
    responsible: "Kamilla",
    date: "2026-06-14",
    priority: "Alta",
    impactArea: "Suprimentos / Planejamento"
  },
  {
    id: "risk-4",
    obraId: "obra-rj",
    module: "processo_riscos",
    title: "Instabilidade e Segregação na concretagem",
    description: "Probabilidade de pequenos ninhos de brita em pilares esbeltos de cobrimento reduzido ou armadura de elevada densidade.",
    status: "Concluído",
    responsible: "Carlos (Eng. de Campo)",
    date: "2026-05-28",
    priority: "Crítica",
    impactArea: "Qualidade / Engenharia"
  },

  // --- EXTRAS: MAPEAMENTO DE PROCESSO - OPORTUNIDADES ---
  {
    id: "opp-3",
    obraId: "obra-bvb",
    module: "processo_oportunidades",
    title: "Aproveitamento Sustentável de Retalhos de Alumínio",
    description: "Logística reversa com a indústria metalúrgica fornecedora para recompra e refusão de rebarbas de garras e esquadrias de janelas.",
    status: "Avaliação",
    responsible: "Kamilla",
    date: "2026-06-10",
    priority: "Média",
    impactArea: "Sustentabilidade"
  },
  {
    id: "opp-4",
    obraId: "obra-rj",
    module: "processo_oportunidades",
    title: "Logística Reversa de Papel Kraft de Ensacados",
    description: "Organização e enfardamento das sacas vazias de cimentos e rebocos para direcionamento de reciclagem por cooperativas parceiras locais.",
    status: "Planejamento",
    responsible: "Edilson",
    date: "2026-06-14",
    priority: "Baixa",
    impactArea: "Meio Ambiente"
  }
];
