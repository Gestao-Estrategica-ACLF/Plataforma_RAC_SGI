/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ActionPlanItem {
  id: string;
  action: string;
  responsible: string;
  /** E-mail do responsável pela ação (opcional) */
  responsibleEmail?: string;
  deadline: string;
  status: 'Pendente' | 'Em Andamento' | 'Concluída' | 'Cancelada';
  evidence: string;
}

export interface WhyAnalysis {
  cause: string;
  whys: string[]; // up to 5 elements representing 1º Por que to 5º Por que
}

export interface RAC {
  id: string;
  controlCode: string; // Ex: FIN_01_2026
  formIdentification: string; // FORM.07
  version: string; // 06
  emissionDate: string; // 02/01/2025
  createdAt: string; // Data de Abertura (21/01/2026)
  openedBy: string; // Responsável pela Abertura (Jéssica)
  /** Legado: a RAC não é mais vinculada a uma obra (o setor identifica a origem) */
  obraId?: string;
  obraName?: string;

  // Identificação do Problema
  sector: string; // Processo/Setor
  location: string; // Local
  /** Listas do FORM.07 v07: ver CLASSIFICATIONS e ORIGINS em mockData */
  classification: string;
  origin: string;
  originOtherDetails?: string; // Em caso de Outros (Descrever)
  customerComplaintContactForm?: string; // Forma de contato em caso de Reclamação
  
  // Descrição do problema
  problemDescription: string;
  
  // Ação Imediata ou Contenção
  immediateAction: string;
  immediateResponsible: string;
  immediateDeadline: string;
  
  // Ilustração do Problema
  illustrationUrl?: string; // base64 or placeholder image
  
  // Estudo de Causa (5 Porquês)
  causesAnalysis: WhyAnalysis[];
  
  // Plano de Ação
  actionPlan: ActionPlanItem[];
  
  // Avaliação da Abrangência
  hasOtherProcessImpacts: boolean;
  impactedProcesses: string[]; // e.g. ["Engenharia", "Usina"]
  impactDescription?: string;
  
  // Análise de Risco
  isAssociatedWithBusinessRisk: boolean;
  associatedRiskDetails?: string;
  
  // Padronização
  needsDocRevision: boolean;
  docRevisionDetails?: string; // e.g. "PS25"
  
  // Mudança SGI
  needsSGIChange: boolean;
  
  // Verificação de Eficácia
  efficacyStatus: 'Em Avaliação' | 'Eficaz' | 'Ineficaz';
  efficacyEvidence?: string;
  verifierName?: string;
  verifierRole?: string;
  verificationDate?: string;

  /** Registro trazido de um documento feito fora da aplicação (Importar documento) */
  importado?: boolean;
}

export interface Obra {
  id: string;
  name: string;
  code: string;
  location?: string;
}

export interface Perfil {
  id: string;
  name: string;
  canViewAllObras: boolean;
  canCreateRac: boolean;
  canEditRac: boolean;
  canDeleteRac: boolean;
  canVerifyEfficacy: boolean;
  canAccessMaintenance: boolean;
  isSgiAdmin?: boolean; // Visão de Administrador SGI (vê todas as abas da Gestão de Mudança)
}

export interface Usuario {
  id: string;
  username: string;
  name: string;
  email?: string; // E-mail Corporativo
  perfilId: string;
  obraId: string; // Reference to Obra.id, or 'all'
  password?: string;
  setor?: string; // Setor informado no cadastro
  status?: 'ativo' | 'pendente' | 'recusado'; // pendente = aguardando aprovação do SGI
  avatar?: string; // Foto (data URL), alterada pelo próprio usuário em Configurações
}

export interface EmailConfig {
  // SMTP Server Settings
  smtpHost: string;
  smtpPort: number;
  security: 'TLS' | 'SSL' | 'NONE';
  requiresAuth: boolean;
  username: string;
  password?: string;

  // Sender Details
  senderEmail: string;
  senderName: string;

  // Recipients & Triggers
  defaultRecipients: string;
  ccRecipients: string;
  sendToObraTeam: boolean;
  sendOnCreate: boolean;
  sendOnUpdate: boolean;

  // Layout / Drawing & Template
  subjectTemplate: string;
  headerLogoUrl: string;
  headerTitle: string;
  headerSubtitle: string;
  introMessage: string;
  includeProblemDescription: boolean;
  includeImmediateAction: boolean;
  include5Whys: boolean;
  includeActionPlan: boolean;
  includePhotos: boolean;
  additionalCustomText: string;
  additionalCustomImageUrl?: string;
  footerNotes: string;
}

