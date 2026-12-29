/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RAC } from '../types';

export const INITIAL_RACS: RAC[] = [
  {
    id: 'rac-001',
    controlCode: '001/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-01-21',
    openedBy: 'Jéssica',
    obraId: 'obra-bb',
    sector: 'SGI',
    location: '', // "Não necessário o preenchimento do local para esse processo"
    classification: 'Inicial',
    origin: 'Processo',
    problemDescription: 'Verificado atraso no recebimento dos resultados de rompimento dos corpos de prova submetidos a ensaio de compressão no laboratório tecnológico referente às obras Belém Boulevard e Boa Vista Boulevard.\n\n*Análise realizada em conjunto com a equipe técnica do laboratório contratado.',
    immediateAction: 'Contato direto para com o laboratório responsável afim de encontrar resolutividade',
    immediateResponsible: 'Marcio',
    immediateDeadline: '2026-01-21',
    illustrationUrl: 'concrete_test_delay',
    causesAnalysis: [
      {
        cause: 'Corpos de prova ficaram na obra além do prazo ideal para envio.',
        whys: [
          'A equipe da obra não acompanhou a data prevista de envio ao laboratório.',
          'Ausência de controle automatizado no sistema para acompanhamento dos prazos de ensaio.',
          'Erro na programação de rompimento',
          '',
          ''
        ]
      },
      {
        cause: 'Análise TECOMAT: O laboratório não realizou o ensaio e emissão do relatório dentro do prazo esperado',
        whys: [
          'Perda de informação dos rompimentos realizados',
          'O laboratório estava com excesso de demanda e/ou equipe reduzida.',
          'Houve aumento temporário da demanda sem ampliação da equipe técnica.',
          'Não houve planejamento prévio de capacidade operacional compatível com o volume de obras atendidas.',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-1',
        action: 'Levantamento das pendências quanto aos resultados - Obras BB e BVB',
        responsible: 'Jackson / Glaucia',
        deadline: '2026-02-13',
        status: 'Concluída',
        evidence: 'E-mail'
      },
      {
        id: 'ap-2',
        action: 'Coleta de informação, na Usina ACLF, dos resultados de rompimento dos corpos de prova',
        responsible: 'TECOMAT',
        deadline: '2025-02-09',
        status: 'Concluída',
        evidence: 'E-mail'
      },
      {
        id: 'ap-3',
        action: 'Compilação das informações pendentes e contato imediato com a prestadora de serviço',
        responsible: 'Jéssica / Fink',
        deadline: '2026-02-16',
        status: 'Concluída',
        evidence: 'E-mail'
      },
      {
        id: 'ap-4',
        action: 'Verificar abrangência do problema para todas as obras',
        responsible: 'Jéssica',
        deadline: '2026-02-16',
        status: 'Concluída',
        evidence: '-'
      },
      {
        id: 'ap-5',
        action: 'Acompanhamento quanto ao recebimento dos relatórios com os resultados pendentes',
        responsible: 'Kamilla',
        deadline: '2026-02-16',
        status: 'Concluída',
        evidence: 'Relatórios emitidos'
      },
      {
        id: 'ap-6',
        action: 'Atualização das planilhas de rastreabilidade e arquivamento dos resultados para controle interno das obras BB e BVB',
        responsible: 'Lays / Glaucia',
        deadline: '2026-02-20',
        status: 'Concluída',
        evidence: 'Planilhas atualizadas'
      },
      {
        id: 'ap-7',
        action: 'Análise dos resultados recebidos com atraso para avaliar necessidade de contato com o projetista calculista',
        responsible: 'Alexandre / Glaucia',
        deadline: '2026-02-20',
        status: 'Concluída',
        evidence: 'Solicitações realizadas'
      },
      {
        id: 'ap-8',
        action: 'Automação do sistema do laboratório de controle tecnológico de concreto (ACLF) - GM 19.2025',
        responsible: 'Márcio',
        deadline: '2026-04-30',
        status: 'Pendente',
        evidence: ''
      },
      {
        id: 'ap-9',
        action: 'Automatização do processo de solicitação, recebimento e rastreabilidade de concreto - GM 10.2025',
        responsible: 'Laura',
        deadline: '2026-04-30',
        status: 'Pendente',
        evidence: ''
      },
      {
        id: 'ap-10',
        action: 'Implantação de rotina para disparo de informação para a obra partindo imediatamente da usina nos casos em que o resultado do rompimento for abaixo dos 10% do FCK de projeto',
        responsible: 'Márcio',
        deadline: '2026-03-20',
        status: 'Pendente',
        evidence: ''
      }
    ],
    hasOtherProcessImpacts: true,
    impactedProcesses: ['Engenharia', 'Usina'],
    impactDescription: 'Impacto na gestão do processo',
    isAssociatedWithBusinessRisk: true,
    associatedRiskDetails: 'Atraso do rompimento dos corpos de prova',
    needsDocRevision: true,
    docRevisionDetails: 'PS25',
    needsSGIChange: false,
    efficacyStatus: 'Em Avaliação',
    efficacyEvidence: '',
    verifierName: '',
    verifierRole: '',
    verificationDate: ''
  },
  {
    id: 'rac-002',
    controlCode: '002/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-02-05',
    openedBy: 'Alexandre',
    obraId: 'obra-bb',
    sector: 'Usina e Manutenção',
    location: 'Obra Belém Boulevard - Bloco A',
    classification: 'Reclamação de Cliente',
    origin: 'Reclamação',
    customerComplaintContactForm: 'Portal de Clientes',
    problemDescription: 'Cliente reportou o surgimento de fissuras superficiais no reboco interno da sala e do corredor da unidade 402 do Bloco A, cerca de 15 dias após o recebimento das chaves.',
    immediateAction: 'Agendamento e execução de visita técnica emergencial para avaliação de estabilidade estrutural da parede e elaboração de laudo inicial.',
    immediateResponsible: 'Jackson',
    immediateDeadline: '2026-02-07',
    illustrationUrl: 'wall_crack',
    causesAnalysis: [
      {
        cause: 'Retração plástica excessiva do reboco durante a etapa de cura do revestimento interno.',
        whys: [
          'Falta de cura úmida contínua (molhamento) da argamassa nos 3 dias seguintes à sua aplicação.',
          'Falta de acompanhamento e fiscalização deste procedimento específico por parte do técnico responsável.',
          'Falta de instrução de trabalho clara fixada nas frentes de trabalho para as equipes terceirizadas de alvenaria.',
          'Metodologia de onboarding de subempreiteiros foca apenas em prazos, sem checagem robusta de boas práticas de cura.',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-201',
        action: 'Reparo localizado das fissuras com argamassa elástica e pintura reparadora para entrega ao cliente',
        responsible: 'Jackson / Edilson',
        deadline: '2026-02-12',
        status: 'Concluída',
        evidence: 'Registro fotográfico anexado no portal'
      },
      {
        id: 'ap-202',
        action: 'Elaboração e condução de treinamento prático intensivo sobre cura úmida e controle de fissuras para todos os encarregados',
        responsible: 'Jackson',
        deadline: '2026-02-18',
        status: 'Concluída',
        evidence: 'Lista de presença assinada e fotos do treinamento SGI'
      },
      {
        id: 'ap-203',
        action: 'Revisão do procedimento PR.08 de revestimento rígido, tornando obrigatório o checklist de início e término de cura registrado em diário de obras',
        responsible: 'Jéssica / Glaucia',
        deadline: '2026-02-28',
        status: 'Concluída',
        evidence: 'Procedimento PR.08 Revisão 2 publicado e disparado via SGI'
      }
    ],
    hasOtherProcessImpacts: false,
    impactedProcesses: [],
    isAssociatedWithBusinessRisk: false,
    needsDocRevision: true,
    docRevisionDetails: 'PR.08 (Procedimento de Revestimento)',
    needsSGIChange: false,
    efficacyStatus: 'Eficaz',
    efficacyEvidence: 'Vistoria de acompanhamento de 30 dias efetuada na unidade 402. O reboco mantém-se íntegro, sem novas manifestações patológicas ou reincidências relatadas pelo cliente.',
    verifierName: 'Glaucia',
    verifierRole: 'Coordenadora de SGI',
    verificationDate: '2026-03-20'
  },
  {
    id: 'rac-003',
    controlCode: '003/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-02-12',
    openedBy: 'Lays',
    obraId: 'obra-usina',
    sector: 'Belém Boulevard',
    location: 'Usina ACLF Concreto',
    classification: 'Recorrente',
    origin: 'Auditoria Interna',
    problemDescription: 'Identificada divergência média recorrente de 6.2% entre o volume/peso de agregado graúdo (brita) faturado pelo fornecedor principal e o peso real conferido na balança rodoviária de entrada da usina.',
    immediateAction: 'Calibração imediata com pesos-padrão e teste de repetibilidade da balança rodoviária da usina.',
    immediateResponsible: 'Laura',
    immediateDeadline: '2026-02-14',
    illustrationUrl: 'scales_calibration',
    causesAnalysis: [
      {
        cause: 'Descalibração mecânica de duas células de carga do lado esquerdo da balança de entrada da usina.',
        whys: [
          'Deformação microscópica devido a picos de sobrecarga na pesagem de carretas bi-trem.',
          'Ausência de limitadores físicos de altura e sinalização de velocidade no acesso à plataforma de pesagem.',
          'Inexistência do projeto civil de proteção periférica para entrada de caminhonetes de alta tonelagem.',
          '',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-301',
        action: 'Troca contratada de células de carga danificadas e emissão de laudo técnico de calibração RBC',
        responsible: 'Laura',
        deadline: '2026-02-20',
        status: 'Concluída',
        evidence: 'Certificado de calibração nº Cal-225-2026'
      },
      {
        id: 'ap-302',
        action: 'Instalação de sonorizadores, pintura de faixas limitadoras de velocidade (max 10km/h) na rampa de acesso e guias laterais de concreto',
        responsible: 'Márcio',
        deadline: '2026-03-10',
        status: 'Em Andamento',
        evidence: ''
      },
      {
        id: 'ap-303',
        action: 'Alteração do contrato de manutenção de balanças para visitas trimestrais com verificação por pesagem cruzada intercooperativa',
        responsible: 'Lays',
        deadline: '2026-04-05',
        status: 'Pendente',
        evidence: ''
      }
    ],
    hasOtherProcessImpacts: true,
    impactedProcesses: ['Suprimentos', 'Engenharia'],
    impactDescription: 'Incongruências em faturamentos de fornecedores e controle físico de insumos para produção de traços de concreto.',
    isAssociatedWithBusinessRisk: true,
    associatedRiskDetails: 'Diferenças de estoque físico em auditoria fiscal e financeira.',
    needsDocRevision: false,
    needsSGIChange: true,
    efficacyStatus: 'Em Avaliação',
    efficacyEvidence: '',
    verifierName: '',
    verifierRole: '',
    verificationDate: ''
  },
  {
    id: 'rac-004',
    controlCode: '004/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-02-18',
    openedBy: 'Kamilla',
    obraId: 'obra-bvb',
    sector: 'Engenharia',
    location: 'Obra Boa Vista Boulevard - Bloco C',
    classification: 'Inicial',
    origin: 'Auditoria Interna',
    problemDescription: 'Identificados desvios sistemáticos no prumo, dimensões e esquadro das janelas de alumínio instaladas no Bloco C da Obra Boa Vista Boulevard. Os desvios estão gerando frestas de estanqueidade quando submetidas a rajadas de vento e fortes chuvas, acarretando infiltrações localizadas nos dormitórios compartilhados.',
    immediateAction: 'Suspensão voluntária do recebimento físico e instalação de novas esquadrias do lote fornecido até averiguação de causas raiz e adequação técnica.',
    immediateResponsible: 'Kamilla',
    immediateDeadline: '2026-02-22',
    causesAnalysis: [
      {
        cause: 'Falta de conferência periódica preventiva do gabarito milimétrico de fabricação das esquadrias por parte da indústria contratada.',
        whys: [
          'A chapa reguladora do posicionador deslizante afrouxou devido à vibração da ranhuradora mecânica.',
          'O operador da linha de usinagem fabril não realizava o ensaio de repetibilidade por amostragem regulamentar.',
          'Ausência de processo formalizado de homologação e inspeção de controle de qualidade na saída de fábrica por parte da SGI.',
          'Foco excessivo nos prazos acelerados de entrega física rodoviária interestadual.',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-401',
        action: 'Desenvolver e validar gabarito metálico rígido para teste dimensional direto no recebimento físico de cargas no almoxarifado de Boa Vista',
        responsible: 'Kamilla',
        deadline: '2026-03-01',
        status: 'Concluída',
        evidence: 'Registro fotográfico das aferições e aprovação do gabarito móvel'
      },
      {
        id: 'ap-402',
        action: 'Auditar presencialmente a indústria fornecedora de esquadrias em sua sede fabril e exigir calibragem e laudo RBC mensal de maquinários',
        responsible: 'Jéssica SGI',
        deadline: '2026-03-25',
        status: 'Em Andamento',
        evidence: ''
      },
      {
        id: 'ap-403',
        action: 'Substituição das peças afetadas no Bloco C e vedação complementar com mastique elástico estrutural de poliuretano',
        responsible: 'Encarregado Técnico',
        deadline: '2026-03-15',
        status: 'Concluída',
        evidence: 'Teste de estanqueidade pressurizada aprovado sem infiltrações'
      }
    ],
    hasOtherProcessImpacts: false,
    impactedProcesses: [],
    isAssociatedWithBusinessRisk: true,
    associatedRiskDetails: 'Multas contratuais decorrentes de atraso no cronograma de acabamentos internos e entrega de chaves.',
    needsDocRevision: true,
    docRevisionDetails: 'PR.12 (Checklist de Inspeção e Recebimento Extrusados de Alumínio)',
    needsSGIChange: false,
    efficacyStatus: 'Em Avaliação',
    efficacyEvidence: '',
    verifierName: '',
    verifierRole: '',
    verificationDate: ''
  },
  {
    id: 'rac-005',
    controlCode: '005/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-02-24',
    openedBy: 'Jackson',
    obraId: 'obra-rj',
    sector: 'Suprimentos',
    location: 'Residencial Jardins - Periferia do Bloco B',
    classification: 'Recorrente',
    origin: 'Processo',
    problemDescription: 'Constatada ausência pontual de proteção coletiva externa de periferia (guarda-corpos metálicos regulamentares) no 3º e 4º pavimentos do Bloco B da obra Residencial Jardins, gerando grave risco iminente de queda em altura e desconformidade expressa com a NR-18.',
    immediateAction: 'Interdição emergencial imediata do trabalho lindeiro nas bordas sem proteção física e alocação de equipe móvel para fixação imediata de montantes rígidos modelo sargento.',
    immediateResponsible: 'Edilson (Técnico em Segurança do Trabalho)',
    immediateDeadline: '2026-02-24',
    causesAnalysis: [
      {
        cause: 'Incompatibilidade física no cronograma interno entre a equipe terceirizada de desformas de estrutura e a equipe de segurança para montagem de barreiras metálicas.',
        whys: [
          'A desforma da laje é feita em ritmo noturno e acelerado para cumprir as metas mensais de produção.',
          'O engenheiro de campo e mestre de obra liberam frentes subsequentes de fôrmas sem preencher o checklist de segurança perimetral.',
          'Não havia guarda-corpos do modelo prático de encaixe rápido suficiente disponíveis na central de insumos da obra.',
          'Ausência de painel operacional visual na sala técnica indicando status de frentes bloqueadas até homologação da segurança do trabalho.',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-501',
        action: 'Implementar a rotina diária de Liberação de Área Elevada (PET), condicionando as desformas e movimentações de carga à assinatura prévia e física do Técnico de Segurança',
        responsible: 'Carlos (Eng. de Campo)',
        deadline: '2026-03-02',
        status: 'Concluída',
        evidence: 'Fichas de PET digitalizadas e assinadas em anexo ao diário de obras'
      },
      {
        id: 'ap-502',
        action: 'Compra emergencial de 180 metros lineares de guarda-corpos reforçados sargento com travamento roscado rápido para manter almoxarifado de contingência abastecido',
        responsible: 'Suprimentos',
        deadline: '2026-03-08',
        status: 'Concluída',
        evidence: 'Nota Fiscal de Compra nº NF-8842 emitida e atestada pela Obra RJ'
      },
      {
        id: 'ap-503',
        action: 'Realização de DDS (Diálogo Diário de Segurança) focado exclusivamente na NR-18 e no protocolo de interrupção de atividades de risco por falta de EPC',
        responsible: 'Técnico de Segurança',
        deadline: '2026-02-25',
        status: 'Concluída',
        evidence: 'Lista de presença assinada por 100% dos operários de estrutura'
      }
    ],
    hasOtherProcessImpacts: true,
    impactedProcesses: ['Produção', 'Qualidade'],
    impactDescription: 'Paralisações breves da frentes de concreto gerando variações marginais nos ciclos planejados de cura e desforma.',
    isAssociatedWithBusinessRisk: true,
    associatedRiskDetails: 'Risco iminente de autuações do Ministério do Trabalho e acidentes operacionais graves de queda.',
    needsDocRevision: false,
    needsSGIChange: true,
    efficacyStatus: 'Eficaz',
    efficacyEvidence: 'Rondas consecutivas de auditoria móvel de segurança realizadas durante semanas subsequentes comprovaram conformidade total das períferias lajeadas. 100% de dispositivos montantes sargento instalados e rotina de PET implantada com absoluto rigor.',
    verifierName: 'Carlos (Eng. de Campo)',
    verifierRole: 'Engenheiro Residente',
    verificationDate: '2026-03-15'
  },
  {
    id: 'rac-006',
    controlCode: '006/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-03-02',
    openedBy: 'Laura',
    obraId: 'obra-usina',
    sector: 'Usina e Manutenção',
    location: 'Usina ACLF Concreto - Baia de Agregados',
    classification: 'Inicial',
    origin: 'Processo',
    problemDescription: 'Identificada flutuação excessiva nos resultados de umidade de areia média/fina utilizada para dosagem de traços estruturais na Usina de Concreto. O desvio decorre de acúmulo de águas pluviais na base da baia de agregados sem drenagem adequada.',
    immediateAction: 'Lona geotêxtil impermeável sobre o estoque exposto de agregados e ajuste manual imediato da correção de água em painel conforme ensaio rápido de frigideira.',
    immediateResponsible: 'Laura',
    immediateDeadline: '2026-03-02',
    causesAnalysis: [
      {
        cause: 'Dificuldade na estabilização de umidade nos agregados finos após eventos de fortes chuvas.',
        whys: [
          'Agregado fica depositado em baia totalmente aberta exposto às condições do clima.',
          'Inexistência de cobertura metálica ou de lona de fechamento automático projetada para as baias.',
          'Ausência de dreno de fundo funcional sob o piso de concreto da baia de agregados.',
          'A base pavimentada da baia foi executada com inclinação contrária em relação à canaleta perimetral de drenagem.',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-601',
        action: 'Substituição das lonas de proteção manual e instalação de painel de ensaios rápidos (secagem expressa) na cabine do operador da usina',
        responsible: 'Laura',
        deadline: '2026-03-10',
        status: 'Concluída',
        evidence: 'Lonas novas operacionais e termômetro infravermelho comprado'
      },
      {
        id: 'ap-602',
        action: 'Reforma e correção do caimento de piso de concreto e instalação de drenos de rachão sob o agregado fino',
        responsible: 'Manutenção Usina',
        deadline: '2026-03-28',
        status: 'Pendente',
        evidence: ''
      }
    ],
    hasOtherProcessImpacts: true,
    impactedProcesses: ['Qualidade', 'Produção'],
    impactDescription: 'Pode afetar a consistência (slump test) e resistência de projeto do concreto (FCK).',
    isAssociatedWithBusinessRisk: true,
    associatedRiskDetails: 'Desconformidades de resistência estrutural nas peças de concreto entregues nas obras.',
    needsDocRevision: true,
    docRevisionDetails: 'IT-USN-03 (Controle de Umidade e Ajuste de Lances de Concreto)',
    needsSGIChange: false,
    efficacyStatus: 'Em Avaliação'
  },
  {
    id: 'rac-007',
    controlCode: '007/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-03-15',
    openedBy: 'Laura',
    obraId: 'obra-usina',
    sector: 'Boa Vista Boulevard',
    location: 'Usina ACLF Concreto - Central de Dosagem',
    classification: 'Recorrente',
    origin: 'Auditoria Interna',
    problemDescription: 'Constatada variação de até 15% na dosagem eletrônica de aditivo superplastificante na misturadora automatizada. Verificou-se que o bocal dispensador e o fluxômetro apresentavam cristalização residual de produto químico, impedindo a precisão da leitura eletrônica.',
    immediateAction: 'Limpeza química interna sob pressão no duto alimentador e calibração por proveta graduada externa para verificação volumétrica das batidas.',
    immediateResponsible: 'Laura',
    immediateDeadline: '2026-03-15',
    causesAnalysis: [
      {
        cause: 'Cristalização/Entupimento de aditivo na tubulação de polietileno de alimentação.',
        whys: [
          'Acúmulo de película seca pela pouca circulação de ar limpo e ausência de ciclo de purga de água ao final do turno diário.',
          'Procedimento de limpeza e manutenção da central dosadora não contempla flushing de água nas linhas químicas de aditivo.',
          'Ausência de validação deste checklist preventivo no fechamento diário do sistema.',
          '',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-701',
        action: 'Implementar procedimento de flushing com água morna na tubulação de aditivo a cada encerramento de lote ou fim de expediente',
        responsible: 'Laura',
        deadline: '2026-03-20',
        status: 'Concluída',
        evidence: 'Livro de registro SGI preenchido diariamente pelos operadores'
      },
      {
        id: 'ap-702',
        action: 'Instalar sistema bypass auxiliar de fluxômetros com válvula de amostragem rápida externa para verificação visual quinzenal',
        responsible: 'Manutenção Usina',
        deadline: '2026-04-10',
        status: 'Em Andamento',
        evidence: ''
      }
    ],
    hasOtherProcessImpacts: false,
    impactedProcesses: [],
    isAssociatedWithBusinessRisk: true,
    associatedRiskDetails: 'Variação na trabalhabilidade e aceleração ou retardo indesejado de pega do concreto.',
    needsDocRevision: true,
    docRevisionDetails: 'PR-USN-02 (Manutenção Preventiva e Operação de Central Dosadora)',
    needsSGIChange: false,
    efficacyStatus: 'Em Avaliação'
  },
  {
    id: 'rac-008',
    controlCode: '008/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-03-22',
    openedBy: 'Jackson',
    obraId: 'obra-bb',
    sector: 'Planejamento',
    location: 'Obra Belém Boulevard - Pavilhão de Lazer e Áreas Comuns',
    classification: 'Inicial',
    origin: 'Processo',
    problemDescription: 'Identificado descolamento prematuro em lote de revestimento cerâmico (porcelanato 80x80cm) aplicado no piso do pavilhão de jogos. A retirada forçada por cinzel de teste evidenciou secagem antecipada (estiramento de pele) da argamassa AC-III antes do posicionamento das peças.',
    immediateAction: 'Interdição completa do piso adjacente, remoção de todas as placas com som cavo e raspagem completa da argamassa fresca carbonatada do contrapiso.',
    immediateResponsible: 'Jackson',
    immediateDeadline: '2026-03-24',
    causesAnalysis: [
      {
        cause: 'Argamassa colante perdeu o tempo em aberto (open time) recomendado devido à alta temperatura local no ambiente confinado.',
        whys: [
          'Aplicação de panos de argamassa muito extensos (superiores a 1.5m²) antes do assentamento direto.',
          'Profissionais aplicadores utilizaram técnica inadequada em clima quente sem ajustar a área do espalhamento.',
          'Falta de integração das novas equipes terceirizadas de revestimento sobre as condições térmicas da região.',
          'Falta de controle formal da temperatura ambiente em áreas internas fechadas sem ventilação forçada.',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-801',
        action: 'Treinar 100% dos azulejistas terceirizados sobre o teste de dedo para verificação visual e tátil do open time da argamassa colante',
        responsible: 'Jackson',
        deadline: '2026-04-01',
        status: 'Concluída',
        evidence: 'Treinamento ministrado com registro fotográfico e lista de presenças'
      },
      {
        id: 'ap-802',
        action: 'Limitar o espalhamento de filetes de argamassa no contrapiso a panos de no máximo 1 metro quadrado por vez em condições de calor acima de 30ºC',
        responsible: 'Encarregado Produção',
        deadline: '2026-03-25',
        status: 'Concluída',
        evidence: 'Checklist de vistoria de revestimento atualizado'
      }
    ],
    hasOtherProcessImpacts: false,
    impactedProcesses: [],
    isAssociatedWithBusinessRisk: false,
    needsDocRevision: true,
    docRevisionDetails: 'PR-OBR-09 (Execução de Revestimentos Cerâmicos)',
    needsSGIChange: false,
    efficacyStatus: 'Em Avaliação'
  },
  {
    id: 'rac-009',
    controlCode: '009/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-04-05',
    openedBy: 'Jackson',
    obraId: 'obra-bb',
    sector: 'Engenharia',
    location: 'Obra Belém Boulevard - Subsolo 2 e Poço de Recalque',
    classification: 'Inicial',
    origin: 'Processo',
    problemDescription: 'Atraso crítico de 15 dias na entrega e posicionamento físico dos cavaletes e suportes metálicos industriais previstos para ancoragem contra golpes de ariete das tubulações principais de ferro fundido de recalque de esgoto e águas pluviais.',
    immediateAction: 'Escoramento provisório rígido utilizando estroncas de madeira resinada e cintas de nylon de alta capacidade para anular movimentações de partida das bombas.',
    immediateResponsible: 'Jackson',
    immediateDeadline: '2026-04-07',
    causesAnalysis: [
      {
        cause: 'Fornecedor de serralheria industrial pesada atrasou a galvanização a fogo das peças contratadas.',
        whys: [
          'Demora administrativa na assinatura e liberação do pedido de faturamento de compras na matriz do SGI.',
          'Suprimentos iniciou a cotação de compras apenas 10 dias antes do prazo de montagem de campo.',
          'Planejamento físico de utilidades hidráulicas não contava com lead time adequado para fornecedores de estrutura metálica sob medida.',
          '',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-901',
        action: 'Execução do reforço provisório hidráulico e teste de vibração sob pressão de pico na hidráulica do subsolo',
        responsible: 'Jackson',
        deadline: '2026-04-12',
        status: 'Concluída',
        evidence: 'Relatório de teste hidráulico com escoras atestado'
      },
      {
        id: 'ap-902',
        action: 'Alinhamento com Suprimentos para emissão de pedidos de materiais complexos com frequência de 45 dias para as próximas torres',
        responsible: 'Planejamento Engenharia',
        deadline: '2026-04-30',
        status: 'Pendente',
        evidence: ''
      }
    ],
    hasOtherProcessImpacts: true,
    impactedProcesses: ['Suprimentos'],
    impactDescription: 'Prazos de compras de faturamentos de serralheria sob medida alterados',
    isAssociatedWithBusinessRisk: true,
    associatedRiskDetails: 'Atraso na liberação das vistorias da concessionária de saneamento de águas e Habite-se da obra.',
    needsDocRevision: false,
    needsSGIChange: false,
    efficacyStatus: 'Em Avaliação'
  },
  {
    id: 'rac-010',
    controlCode: '010/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-04-12',
    openedBy: 'Kamilla',
    obraId: 'obra-bvb',
    sector: 'Projetos',
    location: 'Obra Boa Vista Boulevard - Reservatório Superior Bloco B',
    classification: 'Inicial',
    origin: 'Auditoria Interna',
    problemDescription: 'Detectado início de vazamento pontual por capilaridade e umidade ascendente na base estrutural externa do reservatório superior do Bloco B. A falha ocorreu após 48 horas de teste de carga, evidenciando microfissuração na argamassa polimérica de impermeabilização.',
    immediateAction: 'Esvaziamento parcial controlado do reservatório, registro e mapeamento de fissuração na argamassa interna e aplicação de cristalizante osmótico de penetração profunda.',
    immediateResponsible: 'Kamilla',
    immediateDeadline: '2026-04-15',
    causesAnalysis: [
      {
        cause: 'Microfissuras na impermeabilização interna por movimentação térmica da estrutura sob testes de carga.',
        whys: [
          'A argamassa polimérica utilizada não dispõe de flexibilidade adequada para reservatórios de elevada capacidade sujeitos a deformação mecânica elástica da laje de fundo.',
          'Especificação inadequada do produto impermeabilizante no memorial descritivo original do projeto básico de hidráulica.',
          'Falta de comitê de engenharia interdisciplinar para validação cruzada entre memorial de impermeabilização e cálculo estrutural das lajes elevadas.',
          '',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-1001',
        action: 'Remoção pontual da argamassa polimérica fissurada e recomposição da impermeabilização com membrana elastomérica flexível reforçada com tela de poliéster estrutural na base',
        responsible: 'Fornecedor de Impermeabilização',
        deadline: '2026-04-25',
        status: 'Concluída',
        evidence: 'Teste de estanqueidade 72 horas aprovado sem vazamento secundário'
      },
      {
        id: 'ap-1002',
        action: 'Revisar a planilha padrão de diretrizes de impermeabilização do SGI com obrigatoriedade de membrana elástica em caixas elevadas',
        responsible: 'Jéssica SGI',
        deadline: '2026-05-15',
        status: 'Pendente',
        evidence: ''
      }
    ],
    hasOtherProcessImpacts: true,
    impactedProcesses: ['Engenharia'],
    impactDescription: 'Necessidade de atualizar memorial descritivo genérico e planilhas orçamentárias de impermeabilização.',
    isAssociatedWithBusinessRisk: true,
    associatedRiskDetails: 'Manifestações patológicas graves com corrosão prematura da armadura de ferro da laje de cobertura.',
    needsDocRevision: true,
    docRevisionDetails: 'PR-OBR-15 (Impermeabilização de Estruturas de Contenção de Água)',
    needsSGIChange: false,
    efficacyStatus: 'Em Avaliação'
  },
  {
    id: 'rac-011',
    controlCode: '011/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-04-20',
    openedBy: 'Kamilla',
    obraId: 'obra-bvb',
    sector: 'Belém Boulevard',
    location: 'Obra Boa Vista Boulevard - 8º Pavimento Bloco A',
    classification: 'Recorrente',
    origin: 'Processo',
    problemDescription: 'Identificado desalinhamento vertical (desaprumo) de até 1.8cm em painéis estruturais de gesso acartonado (drywall) instalados no hall do 8º pavimento. O desvio impede o esquadro e nivelamento para fixação de guias de marcenaria decorativa e portas balcão.',
    immediateAction: 'Paralisação das frentes de massa corrida e pintura no 8º andar e refixação emergencial de montantes utilizando prumo de face e calços niveladores adicionais.',
    immediateResponsible: 'Kamilla',
    immediateDeadline: '2026-04-22',
    causesAnalysis: [
      {
        cause: 'Falta de conferência de balizamento e nível de laser no início do plano de montagem dos painéis de gesso.',
        whys: [
          'O operador responsável utilizou mangueira de nível pneumática que continha bolhas de ar internas.',
          'Inexistência do processo de inspeção física imediata subsequente à fixação das guias de teto e piso.',
          'Nenhum profissional de campo dispunha do nível a laser autonivelador recalibrado em almoxarifado.',
          '',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-1101',
        action: 'Desmontagem dos perfis afetados e remontagem completa sob estrito controle com prumo de centro aferido',
        responsible: 'Gesso-Drywall Terceirizados',
        deadline: '2026-04-28',
        status: 'Concluída',
        evidence: 'Liberação de esquadro assinada em diário de obras'
      },
      {
        id: 'ap-1102',
        action: 'Aquisição de 3 novos níveis digitais a laser autonivelantes de alta precisão para uso exclusivo nas frentes de drywall',
        responsible: 'Almoxarifado BVB',
        deadline: '2026-05-10',
        status: 'Concluída',
        evidence: 'Comprovante de entrega de equipamento eletrônico patrimonial'
      }
    ],
    hasOtherProcessImpacts: false,
    impactedProcesses: [],
    isAssociatedWithBusinessRisk: false,
    needsDocRevision: true,
    docRevisionDetails: 'PR-OBR-11 (Montagem e Acabamento de Divisórias Drywall)',
    needsSGIChange: false,
    efficacyStatus: 'Em Avaliação'
  },
  {
    id: 'rac-012',
    controlCode: '012/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-04-25',
    openedBy: 'Carlos (Eng. de Campo)',
    obraId: 'obra-rj',
    sector: 'Pós Obra',
    location: 'Residencial Jardins - Bloco A, Pilares C12 a C15',
    classification: 'Inicial',
    origin: 'Processo',
    problemDescription: 'Dificuldade de adensamento na concretagem de pilares de seção reduzida (seção 15x40cm), resultando no surgimento de bicheiras de concretagem (segregação do agregado graúdo) na base dos elementos estruturais.',
    immediateAction: 'Escariação manual mecânica do concreto não íntegro, limpeza com jato de ar e aplicação de graute estrutural de alta fluidez de desempenho (Graute ACLF-60).',
    immediateResponsible: 'Edilson',
    immediateDeadline: '2026-04-27',
    causesAnalysis: [
      {
        cause: 'Falta de compatibilidade entre a granulometria máxima da brita e o espaçamento apertado das ferragens nos pilares esbeltos.',
        whys: [
          'Utilização de concreto comercial com brita tipo 1 em elementos de alta densidade de armadura.',
          'Falta de especificação prévia do traço no plano de concretagem de pilares de seção delgada.',
          'Ausência de conferência de cobrimento de armadura antes do fechamento das fôrmas.',
          'Falta de fluxograma de dosagem compatível compartilhada Usina-Obra no sistema de controle.',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-1201',
        action: 'Reparo com grauteamento sob supervisão direta do engenheiro calculista',
        responsible: 'Carlos (Eng. de Campo)',
        deadline: '2026-04-30',
        status: 'Concluída',
        evidence: 'Laudo de esclerometria do pilar e fotos de campo'
      },
      {
        id: 'ap-1202',
        action: 'Revisar matriz de dosagem especificando brita do tipo 0 (pedrisco) para pilares com largura inferior a 15cm',
        responsible: 'Laura (Usina)',
        deadline: '2026-05-15',
        status: 'Concluída',
        evidence: 'Tabela de traços SGI revisada e homologada'
      }
    ],
    hasOtherProcessImpacts: true,
    impactedProcesses: ['Usina', 'Qualidade'],
    impactDescription: 'Impacto na receita de traços despachados pela usina',
    isAssociatedWithBusinessRisk: true,
    associatedRiskDetails: 'Riscos de perda de estabilidade estrutural local.',
    needsDocRevision: true,
    docRevisionDetails: 'PR-OBR-03 (Preparação e Concretagem de Sistemas Estruturais)',
    needsSGIChange: false,
    efficacyStatus: 'Eficaz',
    efficacyEvidence: 'Inspeções subsequentes em mais de 45 pilares executados com brita tipo 0 comprovam ausência total de ninhos de brita ou vazios de concretagem. Taxa de conformidade de acabamento em 100%.',
    verifierName: 'Carlos (Eng. de Campo)',
    verifierRole: 'Engenheiro Residente',
    verificationDate: '2026-05-20'
  },
  {
    id: 'rac-013',
    controlCode: '013/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-05-02',
    openedBy: 'Jéssica',
    obraId: 'obra-rj',
    sector: 'Mirante dos Corais',
    location: 'Residencial Jardins - Bloco B, Prumadas de Instalações',
    classification: 'Inicial',
    origin: 'Processo',
    problemDescription: 'Desvio de espessura de revestimento interno de argamassa (reboco de teto e paredes), ultrapassando a margem de 2.5cm recomendada no projeto executivo e gerando denteado visível no acabamento dos shafts.',
    immediateAction: 'Desbaste mecânico dos pontos salientes da argamassa e reinstalação de mestras de referência adicionais.',
    immediateResponsible: 'Edilson',
    immediateDeadline: '2026-05-06',
    causesAnalysis: [
      {
        cause: 'Falta de prumo e alinhamento na alvenaria de vedação estrutural que serviu de substrato.',
        whys: [
          'Os blocos cerâmicos foram assentados sem o devido acompanhamento do prumo de face pelo oficial terceirizado.',
          'Ausência de conferência de prumo intermediário após a terceira fiada da alvenaria.',
          'Uso de réguas de alumínio empenadas pelo longo tempo de uso em canteiro de obras.',
          '',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-1301',
        action: 'Descarte e substituição de qualquer régua metálica de reboco com empeno superior a 1mm',
        responsible: 'Carlos (Eng. de Campo)',
        deadline: '2026-05-15',
        status: 'Concluída',
        evidence: 'Termo de entrega de 15 novas réguas calibradas'
      },
      {
        id: 'ap-1302',
        action: 'Instalação de mestras adicionais e aferição obrigatória em 100% dos banheiros e prumadas antes do chapisco',
        responsible: 'Edilson',
        deadline: '2026-05-25',
        status: 'Em Andamento',
        evidence: ''
      }
    ],
    hasOtherProcessImpacts: false,
    impactedProcesses: [],
    isAssociatedWithBusinessRisk: false,
    needsDocRevision: true,
    docRevisionDetails: 'PR-OBR-08 (Execução de Revestimentos de Alvenarias)',
    needsSGIChange: false,
    efficacyStatus: 'Em Avaliação'
  },
  {
    id: 'rac-014',
    controlCode: '014/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-05-12',
    openedBy: 'Kamilla',
    obraId: 'obra-bvb',
    sector: 'Suprimentos',
    location: 'Obra Boa Vista Boulevard - Central de Armação',
    classification: 'Recorrente',
    origin: 'Processo',
    problemDescription: 'Atraso crítico sistemático de 12 dias na entrega física de lotes de aço cortado e dobrado (bitolas de 10mm e 12.5mm CA-50) pelo fornecedor siderúrgico homologado para a fundação do Bloco D.',
    immediateAction: 'Aquisição emergencial de vergalhões retos de bitolas equivalentes no mercado varejista local e montagem direta na central da obra.',
    immediateResponsible: 'Kamilla',
    immediateDeadline: '2026-05-15',
    causesAnalysis: [
      {
        cause: 'Saturação de pedidos na fábrica fornecedora localizada fora do estado das obras.',
        whys: [
          'A siderúrgica de corte e dobra concentrou as remessa físicas interestaduais sem considerar a restrição logística da travessia de balsas do rio local.',
          'Inexistência de notificação automática de status de trânsito no painel de acompanhamento de recebimento físico.',
          'Prazos de compras de armaduras foram emitidos sem margem de flutuação de trânsito fluvial.',
          '',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-1401',
        action: 'Realização de pesquisa cadastral de fornecedores locais de aço CA-50 para atuar como backup do contrato corporativo',
        responsible: 'Suprimentos SGI',
        deadline: '2026-05-28',
        status: 'Concluída',
        evidence: 'Tabela de fornecedores cadastrados na região norte'
      },
      {
        id: 'ap-1402',
        action: 'Revisar os prazos mínimos (lead time) de solicitação de aço na fundação, acrescentando 15 dias de segurança logística',
        responsible: 'Kamilla',
        deadline: '2026-06-15',
        status: 'Concluída',
        evidence: 'Ficha de Planejamento Logístico homologada'
      }
    ],
    hasOtherProcessImpacts: true,
    impactedProcesses: ['Suprimentos', 'Engenharia'],
    impactDescription: 'Ajuste de cronograma físico de faturamento e fluxo de pagamentos de suprimentos',
    isAssociatedWithBusinessRisk: true,
    associatedRiskDetails: 'Atraso no cronograma de pavimentação e infraestrutura da fundação do Bloco D.',
    needsDocRevision: false,
    needsSGIChange: false,
    efficacyStatus: 'Em Avaliação'
  },
  {
    id: 'rac-015',
    controlCode: '015/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-05-18',
    openedBy: 'Kamilla',
    obraId: 'obra-bvb',
    sector: 'Star Concept Living',
    location: 'Obra Boa Vista Boulevard - Junta de Dilatação Bloco B/C',
    classification: 'Reclamação de Cliente',
    origin: 'Reclamação',
    customerComplaintContactForm: 'WhatsApp',
    problemDescription: 'Infiltração de água pluvial sob vento forte através da junta de dilatação vertical no 5º pavimento entre os Blocos B e C, penetrando sob o rodapé cerâmico do corredor comum de acesso.',
    immediateAction: 'Instalação provisória de chapa defletora metálica externa para conduzir fluxo dágua e calafetação interna temporária de silicone.',
    immediateResponsible: 'Kamilla',
    immediateDeadline: '2026-05-20',
    causesAnalysis: [
      {
        cause: 'Ressecamento precoce e rasgadura na fita elastomérica selante instalada na junta de dilatação externa.',
        whys: [
          'A fita foi instalada sem o preenchimento de cordão de apoio cilíndrico (tarugo de polietileno), acumulando estresse mecânico de tração térmica.',
          'Ausência de fiscalização visual detalhada pré-fechamento do painel das frestas verticais por parte da engenharia.',
          'Procedimento de vedações de junta não possuía checklist documentado no SGI referente às larguras mínimas do berço selante.',
          'Onboarding técnico de pedreiros não aborda o tensionamento máximo admissível de resinas em poliuretano.',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-1501',
        action: 'Substituição integral da fita selante e impermeabilização da junta vertical com sistema epóxi flexibilizado',
        responsible: 'Especialista em Selamentos',
        deadline: '2026-05-25',
        status: 'Concluída',
        evidence: 'Atestado de execução física de serviço com garantia'
      },
      {
        id: 'ap-1502',
        action: 'Revisão da IT de juntas de dilatação, tornando obrigatório o uso de mastique de PU de alto módulo em sanduíche com tarucel',
        responsible: 'Jéssica SGI',
        deadline: '2026-06-05',
        status: 'Concluída',
        evidence: 'IT-OBR-14 Publicada no repositório de documentos'
      }
    ],
    hasOtherProcessImpacts: false,
    impactedProcesses: [],
    isAssociatedWithBusinessRisk: true,
    associatedRiskDetails: 'Risco de multas contratuais e reclamação repetitiva de clientes em massa na entrega das torres.',
    needsDocRevision: true,
    docRevisionDetails: 'IT-OBR-14 (Projeto e Selamento de Juntas de Dilatação Vertical)',
    needsSGIChange: false,
    efficacyStatus: 'Eficaz',
    efficacyEvidence: 'Teste de aspersão pressurizada contínua por 120 minutos realizado na face externa da junta do 5º pavimento comprovou ausência absoluta de infiltração dágua. Não houve novas queixas após chuvas torrenciais.',
    verifierName: 'Kamilla (Qual. Boa Vista)',
    verifierRole: 'Analista de Qualidade Local',
    verificationDate: '2026-06-12'
  },
  {
    id: 'rac-016',
    controlCode: '016/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-05-25',
    openedBy: 'Jackson',
    obraId: 'obra-bb',
    sector: 'SGI',
    location: 'Obra Belém Boulevard - Banheiro Social da Unidade 1202',
    classification: 'Inicial',
    origin: 'Processo',
    problemDescription: 'Falha grave no teste de estanqueidade (teste hidráulico das 72 horas) no chuveiro e área de banho da unidade 1202 do Bloco A, resultando em gotejamento de água através da laje sobre o teto do apartamento 1102.',
    immediateAction: 'Esvaziamento imediato da represa de água e instalação de desumidificador térmico na unidade inferior para evitar danos à pintura do teto.',
    immediateResponsible: 'Jackson',
    immediateDeadline: '2026-05-27',
    causesAnalysis: [
      {
        cause: 'Arredondamento deficiente (falha na meia-cana) e furos de agulha na camada de membrana asfáltica fria nos ralo e cantos vivos.',
        whys: [
          'A argamassa polimérica foi aplicada sem reforço de tela nas transições horizontais e verticais.',
          'Pressão excessiva exercida pela equipe de aplicação para acelerar o tempo de cura antes do reteste.',
          'O encarregado e os aplicadores ignoraram o protocolo de inspeção visual detalhada de cantos rígidos.',
          'Falta de treinamento de boas-práticas de assentamento impermeável para equipes novas em campo terceirizado.',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-1601',
        action: 'Aplicação localizada de argamassa polimérica em camada extra de proteção nos cantos vivos e transição do ralo',
        responsible: 'Jackson',
        deadline: '2026-05-29',
        status: 'Concluída',
        evidence: 'Registro fotográfico básico de reparação'
      },
      {
        id: 'ap-1602',
        action: 'Revisar ficha de frentes de impermeabilização para incluir obrigatoriedade absoluta de fita de poliéster em ralos e cantos',
        responsible: 'Jéssica SGI',
        deadline: '2026-06-30',
        status: 'Pendente',
        evidence: ''
      }
    ],
    hasOtherProcessImpacts: false,
    impactedProcesses: [],
    isAssociatedWithBusinessRisk: false,
    needsDocRevision: true,
    docRevisionDetails: 'PR-OBR-15 (Impermeabilização de Áreas Molhadas)',
    needsSGIChange: false,
    efficacyStatus: 'Ineficaz',
    efficacyEvidence: 'Re-teste de estanqueidade realizado no banheiro piloto do apartamento 1202 apresentou gotejamento reincidente de água sob a soleira de entrada, evidenciando que a pintura impermeabilizante não cobriu perfeitamente os cantos vivos devido a lixamento e arredondamento insuficientes dos cantos físicos de gesso.',
    verifierName: 'Jackson (Coord. Belém)',
    verifierRole: 'Coordenador de Obra',
    verificationDate: '2026-06-10'
  },
  {
    id: 'rac-017',
    controlCode: '017/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '2025-01-02',
    createdAt: '2026-06-01',
    openedBy: 'Laura',
    obraId: 'obra-usina',
    sector: 'Gestão Estratégica',
    location: 'Usina ACLF Concreto - Central de Tintas e Aditivos',
    classification: 'Recorrente',
    origin: 'Auditoria Interna',
    problemDescription: 'Identificado descolamento prematuro do rótulo e flutuação nas propriedades térmicas de tambores de adjuvante aditivo químico expostos à luz solar direta e intempérie contínua na face leste do pátio.',
    immediateAction: 'Transferência imediata de 15 tambores químicos para galpão sombreado e ventilado da usina de concreto.',
    immediateResponsible: 'Laura',
    immediateDeadline: '2026-06-03',
    causesAnalysis: [
      {
        cause: 'Armazenamento inadequado de produtos químicos sensíveis à radiação UV e oscilação térmica.',
        whys: [
          'A central sombreada de insumos estocado estava saturada de pallets de brita ensacada e cinza volante.',
          'Falta de planejamento e reserva de espaço com base em ordens de compras volumosas disparadas pela Usina.',
          'Ausência de inspeção nas condições físicas de recebimento e acondicionamento de insumos químicos controlados.',
          '',
          ''
        ]
      }
    ],
    actionPlan: [
      {
        id: 'ap-1701',
        action: 'Adequação física de espaço fechado (galpão industrial ventilado) para estoque estrito de aditivos químicos',
        responsible: 'Manutenção Usina',
        deadline: '2026-06-08',
        status: 'Concluída',
        evidence: 'Fotos do almoxarifado químico com placas de sinalização de segurança'
      },
      {
        id: 'ap-1702',
        action: 'Instalar termohigrômetro digital calibrado com alarmes luminosos de limite de temperatura ambiente de 35ºC',
        responsible: 'Laura',
        deadline: '2026-06-15',
        status: 'Concluída',
        evidence: 'Equipamento instalado e atestado em planilha de inspeção diária'
      }
    ],
    hasOtherProcessImpacts: false,
    impactedProcesses: [],
    isAssociatedWithBusinessRisk: true,
    associatedRiskDetails: 'Eventual ineficácia do aditivo plastificante acelerando ou reduzindo a trabalhabilidade do concreto e resistência de projeto.',
    needsDocRevision: true,
    docRevisionDetails: 'PR-USN-01 (Recebimento, Armazenamento e Ensaio de Insumos da Usina)',
    needsSGIChange: false,
    efficacyStatus: 'Eficaz',
    efficacyEvidence: 'Ronda técnica realizada após 15 dias de realocação. Verificado controle estrito térmico com máxima de 28ºC estável. Análise química dos aditivos confirmou parâmetros ideais de viscosidade, dosagem e estabilidade.',
    verifierName: 'Laura (Usina ACLF)',
    verifierRole: 'Coordenadora de Usina',
    verificationDate: '2026-06-15'
  }
];

/** Setores da ACLF (usados na RAC e na Gestão de Mudança) */
export const SECTORS = [
  'Alameda dos Corais',
  'Belém Boulevard',
  'Boa Vista Boulevard',
  'Comercial',
  'Corporativo',
  'Engenharia',
  'Financeiro',
  'Gerência Técnica',
  'Gestão Estratégica',
  'Ilha do Retiro Boulevard',
  'Legalização',
  'Marketing',
  'Mirante das Paineiras',
  'Mirante dos Corais',
  'Pessoas e Cultura',
  'Planejamento',
  'PNWS',
  'Pós Obra',
  'Projetos',
  'Recepção',
  'SGI',
  'Star Concept Living',
  'Suprimentos',
  'TI',
  'Usina e Manutenção'
];

/** Sigla de cada setor, usada no código da RAC (SIGLA_NN_ANO, ex.: FIN_01_2026) */
export const SECTOR_SIGLAS: Record<string, string> = {
  'Alameda dos Corais': 'AC',
  'Belém Boulevard': 'BB',
  'Boa Vista Boulevard': 'BVB',
  'Comercial': 'COM',
  'Corporativo': 'CORP',
  'Engenharia': 'ENG',
  'Financeiro': 'FIN',
  'Gerência Técnica': 'GT',
  'Gestão Estratégica': 'GE',
  'Ilha do Retiro Boulevard': 'IRB',
  'Legalização': 'LEG',
  'Marketing': 'MKT',
  'Mirante das Paineiras': 'MP',
  'Mirante dos Corais': 'MC',
  'Pessoas e Cultura': 'PC',
  'Planejamento': 'PLAN',
  'PNWS': 'PNWS',
  'Pós Obra': 'PO',
  'Projetos': 'PROJ',
  'Recepção': 'REC',
  'SGI': 'SGI',
  'Star Concept Living': 'SCL',
  'Suprimentos': 'SUP',
  'TI': 'TI',
  'Usina e Manutenção': 'UM'
};

/** Sigla do setor; para setor fora da lista, usa as iniciais das palavras (sem "de", "da", "e"...) */
export function siglaSetor(setor: string): string {
  const nome = (setor || '').trim();
  if (SECTOR_SIGLAS[nome]) return SECTOR_SIGLAS[nome];
  const iniciais = nome
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .split(/\s+/)
    .filter(p => p && !/^(d[aeo]s?|e)$/i.test(p))
    .map(p => p[0].toUpperCase())
    .join('');
  return iniciais || 'RAC';
}

// Listas do FORM.07 - Registro de Análise de Causa (RAC), versão 07
export const ORIGINS = [
  'Ação melhoria',
  'SST/M.A',
  'Processo',
  'Auditoria',
  'Não atingimento de Metas',
  'Planejamento de Mudança',
  'Mapeamento de processo',
  'Produto acabado',
  'Planejamento Estratégico',
  'Reclamação do cliente',
  'Outros'
];
export const CLASSIFICATIONS = ['Inicial', 'Reincidente'];
export const COMPLAINT_CONTACTS = ['Pesquisa Pós entrega', 'Pesquisa Assistência Técnica', 'Site/Redes Sociais', 'Outros'];
export const ORIGEM_RECLAMACAO = 'Reclamação do cliente';

/** Converte valores das listas antigas da RAC para as do FORM.07 v07 (só na tela; grava ao salvar) */
export function normalizeRacListas<T extends { classification: string; origin: string }>(rac: T): T {
  let { classification, origin } = rac;
  if (classification === 'Recorrente') classification = 'Reincidente';
  if (classification === 'Reclamação de Cliente') {
    classification = 'Inicial';
    origin = ORIGEM_RECLAMACAO;
  }
  if (origin === 'Auditoria Interna' || origin === 'Auditoria Externa') origin = 'Auditoria';
  if (origin === 'Reclamação') origin = ORIGEM_RECLAMACAO;
  return classification === rac.classification && origin === rac.origin ? rac : { ...rac, classification, origin };
}
export const PROCESS_LIST = ['SGI', 'Engenharia', 'Usina', 'Suprimentos', 'Produção', 'Qualidade', 'Comercial', 'Financeiro'];


/** Garante que a RAC use um dos setores atuais (migra setores antigos/genéricos). */
export function normalizeRacSector<T extends { id: string; sector: string }>(rac: T): T {
  if (SECTORS.includes(rac.sector)) return rac;
  const preset = INITIAL_RACS.find(p => p.id === rac.id);
  const hash = Array.from(rac.id || '').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return { ...rac, sector: preset && SECTORS.includes(preset.sector) ? preset.sector : SECTORS[hash % SECTORS.length] };
}
