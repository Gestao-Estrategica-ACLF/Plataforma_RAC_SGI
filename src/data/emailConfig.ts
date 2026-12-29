import { EmailConfig } from '../types';
import defaultLogo from '../../img/cabecalho_email_aclf.png';
import { saveEmailConfig } from '../lib/db';
import { avisarErro } from '../lib/dialogo';

export const DEFAULT_EMAIL_CONFIG: EmailConfig = {
  // Configuração Manual do Servidor SMTP
  smtpHost: 'smtp.office365.com',
  smtpPort: 587,
  security: 'TLS',
  requiresAuth: true,
  username: 'sgi.notificacoes@aclf.com.br',
  password: '••••••••••••',

  // Remetente
  senderEmail: 'sgi.notificacoes@aclf.com.br',
  senderName: 'SGI - ACLF Empreendimentos',

  // Destinatários e Gatilhos
  defaultRecipients: 'sgi@aclf.com.br, controlequalidade@aclf.com.br',
  ccRecipients: 'engenharia@aclf.com.br',
  sendToObraTeam: true,
  sendOnCreate: true,
  sendOnUpdate: false,

  // Desenho e Layout do E-mail
  subjectTemplate: '[RAC #{controlCode}] Nova Não Conformidade Registrada - {sector}',
  headerLogoUrl: defaultLogo,
  headerTitle: 'SISTEMAS SGI',
  headerSubtitle: 'CONTROLE DE QUALIDADE',
  introMessage: 'Prezados colaboradores,\n\nInformamos que foi registrado um novo documento de Registro de Análise de Causa (RAC) no Sistema de Gestão Integrado (SGI) do Grupo ACLF Empreendimentos. Solicitamos especial atenção às ações imediatas e prazos do plano de ação vinculados abaixo.',
  includeProblemDescription: true,
  includeImmediateAction: true,
  include5Whys: true,
  includeActionPlan: true,
  includePhotos: true,
  additionalCustomText: 'Importante: As tratativas de causas e os planos de ação devem ser atualizados no SGIntegra até a data estipulada para verificação de eficácia.',
  additionalCustomImageUrl: '',
  footerNotes: 'Mensagem gerada automaticamente pelo Sistema de Gestão Integrado (SGI) - ACLF Empreendimentos. Não responda a este e-mail. Para dúvidas, contate o setor de Qualidade.'
};

export const STORAGE_KEY_EMAIL_CONFIG = 'sgi_email_config';

export function getStoredEmailConfig(): EmailConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_EMAIL_CONFIG);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Logo local (caminho do build/dev) é sempre trocado pela logo atual do sistema
      if (!parsed.headerLogoUrl || parsed.headerLogoUrl.includes('/assets/aistudio/') || /^\/(?!\/)/.test(parsed.headerLogoUrl)) {
        parsed.headerLogoUrl = defaultLogo;
      }
      return { ...DEFAULT_EMAIL_CONFIG, ...parsed };
    }
  } catch (e) {
    console.error('Error loading email config from localStorage:', e);
  }
  return DEFAULT_EMAIL_CONFIG;
}

/** Guarda uma cópia local da configuração (carregada do banco no login). */
export function cacheEmailConfig(config: Partial<EmailConfig>): void {
  try {
    localStorage.setItem(STORAGE_KEY_EMAIL_CONFIG, JSON.stringify({ ...DEFAULT_EMAIL_CONFIG, ...config }));
  } catch (e) {
    console.error('Error caching email config:', e);
  }
}

/** Salva a configuração localmente e no banco (Supabase). */
export function saveStoredEmailConfig(config: EmailConfig): void {
  cacheEmailConfig(config);
  saveEmailConfig(config).catch(e => {
    console.error(e);
    avisarErro(e, 'Erro ao salvar a configuração de e-mail no banco.');
  });
}
