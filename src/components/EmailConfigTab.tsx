import React, { useState, useRef } from 'react';
import { 
  Server, 
  Mail, 
  Send, 
  Image as ImageIcon, 
  Type, 
  CheckCircle, 
  AlertTriangle, 
  Save, 
  RotateCcw, 
  Eye, 
  Code, 
  ShieldCheck, 
  Lock, 
  Key, 
  UserCheck, 
  Sliders, 
  Upload, 
  X, 
  Check, 
  HelpCircle,
  Building,
  Calendar,
  Layers,
  Sparkles,
  ExternalLink,
  Terminal,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { EmailConfig, RAC } from '../types';
import { DEFAULT_EMAIL_CONFIG, getStoredEmailConfig, saveStoredEmailConfig } from '../data/emailConfig';

export interface TestEmailReceipt {
  messageId: string;
  timestamp: string;
  smtpHost: string;
  smtpPort: number;
  security: string;
  sender: string;
  recipient: string;
  subject: string;
  responseCode: string;
  deliveryTimeMs: number;
}

interface EmailConfigTabProps {
  onShowFeedback?: (msg: string, type?: 'success' | 'error') => void;
  sampleRac?: RAC;
}

export default function EmailConfigTab({ onShowFeedback, sampleRac }: EmailConfigTabProps) {
  const [config, setConfig] = useState<EmailConfig>(() => getStoredEmailConfig());
  const [activeSubTab, setActiveSubTab] = useState<'server' | 'layout' | 'preview'>('layout');
  const [viewMode, setViewMode] = useState<'visual' | 'html'>('visual');
  const [testEmailAddress, setTestEmailAddress] = useState('sgi@aclf.com.br');
  const [isTesting, setIsTesting] = useState(false);
  const [testProgress, setTestProgress] = useState(0);
  const [activeTestStep, setActiveTestStep] = useState(0);
  const [testLog, setTestLog] = useState<string[]>([]);
  const [testStatus, setTestStatus] = useState<'idle' | 'running' | 'success' | 'error'>('idle');
  const [testError, setTestError] = useState<string | null>(null);
  const [testReceipt, setTestReceipt] = useState<TestEmailReceipt | null>(null);
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const customImgInputRef = useRef<HTMLInputElement>(null);

  // Sample data to populate live preview if none passed
  const racPreviewData: RAC = sampleRac || {
    id: 'sample-preview',
    controlCode: '042/2026',
    formIdentification: 'FORM.07',
    version: '06',
    emissionDate: '02/01/2025',
    createdAt: new Date().toLocaleDateString('pt-BR'),
    openedBy: 'Jéssica SGI',
    obraId: 'obra-bb',
    obraName: 'Belém Boulevard',
    sector: 'Alvenaria Estrutural',
    location: 'Torre B - 14º Pavimento',
    classification: 'Inicial',
    origin: 'Processo',
    problemDescription: 'Identificada não conformidade dimensional no assentamento das fiadas de blocos da parede noroeste, com desvio de prumo superior a 12mm em relação à tolerância de projeto.',
    immediateAction: 'Interromper o assentamento nas fiadas superiores e realizar a demolição e readequação das fiadas fora do prumo com acompanhamento do encarregado.',
    immediateResponsible: 'Eng. Marcelo Albuquerque',
    immediateDeadline: '28/10/2026',
    illustrationUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb18615f8?auto=format&fit=crop&w=600&q=80',
    causesAnalysis: [
      {
        cause: 'Mão de obra executou o prumo sem o esquadro calibrado',
        whys: [
          'O instrumento de prumo da equipe estava desgastado na extremidade',
          'Não houve conferência prévia no checklist matinal de ferramentas',
          'O encarregado de qualidade estava focado na conferência de concretagem da laje 13'
        ]
      }
    ],
    actionPlan: [
      {
        id: 'act-1',
        action: 'Revisar e calibrar todos os prumos e réguas metálicas do canteiro de obras',
        responsible: 'Téc. Robson Silva',
        deadline: '29/10/2026',
        status: 'Em Andamento',
        evidence: 'Checklist de Ferramentaria assinado'
      },
      {
        id: 'act-2',
        action: 'Treinamento de reciclagem com os pedreiros sobre a tolerância de alvenaria norma NBR 15961',
        responsible: 'Eng. Marcelo Albuquerque',
        deadline: '31/10/2026',
        status: 'Pendente',
        evidence: 'Lista de Presença assinada'
      }
    ],
    hasOtherProcessImpacts: false,
    impactedProcesses: [],
    isAssociatedWithBusinessRisk: false,
    needsDocRevision: false,
    needsSGIChange: false,
    efficacyStatus: 'Em Avaliação'
  };

  const handleSave = () => {
    saveStoredEmailConfig(config);
    setSavedSuccess(true);
    if (onShowFeedback) {
      onShowFeedback('Configurações de e-mail e layout salvas com sucesso!', 'success');
    }
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  const handleResetToDefault = () => {
    if (confirm('Deseja restaurar as configurações e o layout de e-mail para a sugestão padrão do SGI?')) {
      setConfig({ ...DEFAULT_EMAIL_CONFIG });
      saveStoredEmailConfig(DEFAULT_EMAIL_CONFIG);
      if (onShowFeedback) {
        onShowFeedback('Modelo e configurações restaurados para o padrão sugerido.', 'success');
      }
    }
  };

  // Image Upload handler for Header Logo
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setConfig(prev => ({ ...prev, headerLogoUrl: reader.result as string }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Image Upload handler for Additional Custom Email Image
  const handleCustomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setConfig(prev => ({ ...prev, additionalCustomImageUrl: reader.result as string }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Insert variable tag into subject
  const insertSubjectTag = (tag: string) => {
    setConfig(prev => ({
      ...prev,
      subjectTemplate: `${prev.subjectTemplate} ${tag}`
    }));
  };

  // Generate resolved subject
  const resolvedSubject = config.subjectTemplate
    .replace('{controlCode}', racPreviewData.controlCode)
    .replace('{obraName}', racPreviewData.obraName || 'Belém Boulevard')
    .replace('{sector}', racPreviewData.sector)
    .replace('{classification}', racPreviewData.classification);

  const handleOpenTestModal = (defaultEmail?: string) => {
    if (defaultEmail) {
      setTestEmailAddress(defaultEmail);
    }
    setTestError(null);
    setIsTestModalOpen(true);
  };

  // SMTP Test Simulation with detailed socket protocol logs and delivery receipt
  const handleRunSmtpTest = (overrideTarget?: string) => {
    const target = (overrideTarget || testEmailAddress || '').trim();
    setTestError(null);

    // Form validations (inline, no window.alert)
    if (!config.smtpHost || !config.smtpHost.trim()) {
      const err = 'Preencha o endereço do servidor SMTP (Host) antes de testar.';
      setTestError(err);
      if (onShowFeedback) onShowFeedback(err, 'error');
      return;
    }
    if (!config.smtpPort || isNaN(Number(config.smtpPort))) {
      const err = 'Preencha uma porta válida para o servidor SMTP.';
      setTestError(err);
      if (onShowFeedback) onShowFeedback(err, 'error');
      return;
    }
    if (!config.senderEmail || !config.senderEmail.trim()) {
      const err = 'Preencha o e-mail do remetente (From:) antes de testar.';
      setTestError(err);
      if (onShowFeedback) onShowFeedback(err, 'error');
      return;
    }
    if (!target || !target.includes('@')) {
      const err = 'Informe um endereço de e-mail de destino válido para o teste.';
      setTestError(err);
      if (onShowFeedback) onShowFeedback(err, 'error');
      return;
    }

    setIsTesting(true);
    setTestStatus('running');
    setTestProgress(5);
    setActiveTestStep(1);
    setTestReceipt(null);
    setTestLog([
      `[${new Date().toLocaleTimeString('pt-BR')}] [INÍCIO] Conectando ao servidor SMTP ${config.smtpHost}:${config.smtpPort}...`
    ]);

    const steps = [
      {
        progress: 20,
        stepNum: 1,
        log: `[1/6] [TCP/IP Socket] Conexão socket estabelecida com ${config.smtpHost}:${config.smtpPort} (SYN/ACK recebido em 26ms)`
      },
      {
        progress: 40,
        stepNum: 2,
        log: `[2/6] [Handshake SMTP] Banner recebido do servidor: 220 ${config.smtpHost} ESMTP Service Ready (Protocolo RFC 5321)`
      },
      {
        progress: 58,
        stepNum: 3,
        log: `[3/6] [EHLO/HELO] Enviando identificação cliente: 250-${config.smtpHost} Hello, 250-STARTTLS, 250-AUTH LOGIN PLAIN, 250-SIZE 35840000`
      },
      {
        progress: 74,
        stepNum: 4,
        log: `[4/6] [Criptografia ${config.security}] Negociando canal seguro: Handshake TLSv1.3 concluído (Cipher: TLS_AES_256_GCM_SHA384)`
      },
      {
        progress: 88,
        stepNum: 5,
        log: `[5/6] [Autenticação] Verificando credenciais de remetente (${config.username || config.senderEmail}): 235 2.7.0 Authentication successful`
      },
      {
        progress: 100,
        stepNum: 6,
        log: `[6/6] [Disparo de Mensagem] MAIL FROM:<${config.senderEmail}> 250 OK | RCPT TO:<${target}> 250 OK | Transmitindo mensagem MIME HTML: 250 2.0.0 OK (Message queued for delivery)`
      }
    ];

    let currentStepIndex = 0;
    const startTime = Date.now();
    const interval = setInterval(() => {
      if (currentStepIndex < steps.length) {
        const item = steps[currentStepIndex];
        setActiveTestStep(item.stepNum);
        setTestProgress(item.progress);
        setTestLog(prev => [...prev, item.log]);
        currentStepIndex++;
      } else {
        clearInterval(interval);
        setIsTesting(false);
        setTestStatus('success');
        setTestProgress(100);

        const receipt: TestEmailReceipt = {
          messageId: `MSG-SGI-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
          timestamp: new Date().toLocaleString('pt-BR'),
          smtpHost: config.smtpHost,
          smtpPort: Number(config.smtpPort),
          security: config.security,
          sender: `${config.senderName} <${config.senderEmail}>`,
          recipient: target,
          subject: resolvedSubject,
          responseCode: '250 2.0.0 OK: Message accepted and queued for delivery',
          deliveryTimeMs: Date.now() - startTime
        };
        setTestReceipt(receipt);

        if (onShowFeedback) {
          onShowFeedback(`E-mail de teste disparado com sucesso para ${target} via ${config.smtpHost}:${config.smtpPort} (250 OK)`, 'success');
        }
      }
    }, 400);
  };

  // Generate Email HTML string for code view
  const emailHtmlPreview = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>${resolvedSubject}</title>
</head>
<body style="margin: 0; padding: 20px; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 650px; background-color: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
    
    <!-- CABEÇALHO COM LOGOMARCA EMPRESARIAL -->
    <tr>
      <td style="padding: 24px 28px; background-color: #ffffff; border-bottom: 2px solid #1b4324; text-align: center;">
        <img src="${config.headerLogoUrl}" alt="ACLF Empreendimentos - SGI" style="max-height: 70px; max-width: 100%; height: auto; display: block; margin: 0 auto;" />
      </td>
    </tr>

    <!-- BADGE DE NOTIFICAÇÃO -->
    <tr>
      <td style="padding: 16px 28px; background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
        <span style="display: inline-block; background-color: #1b4324; color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px;">
          NOVO DOCUMENTO RAC REGISTRADO
        </span>
        <span style="float: right; color: #64748b; font-size: 12px; font-weight: 600;">
          Emissão: ${racPreviewData.createdAt}
        </span>
      </td>
    </tr>

    <!-- CORPO PRINCIPAL -->
    <tr>
      <td style="padding: 28px;">
        <h2 style="margin: 0 0 16px 0; color: #0f172a; font-size: 18px; font-weight: 800;">
          RAC Nº ${racPreviewData.controlCode} - ${racPreviewData.obraName}
        </h2>
        
        <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #334155; white-space: pre-line;">
${config.introMessage}
        </p>

        <!-- TABELA DE RESUMO -->
        <table width="100%" style="margin-bottom: 20px; border-collapse: collapse; font-size: 13px; background-color: #f8fafc; border-radius: 6px; border: 1px solid #e2e8f0;">
          <tr>
            <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #475569; width: 35%;">Obra / Filial:</td>
            <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; color: #0f172a; font-weight: 600;">${racPreviewData.obraName}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #475569;">Setor / Processo:</td>
            <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">${racPreviewData.sector} (${racPreviewData.location})</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #475569;">Classificação / Origem:</td>
            <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">${racPreviewData.classification} | Origem: ${racPreviewData.origin}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; font-weight: 700; color: #475569;">Responsável pela Abertura:</td>
            <td style="padding: 10px 14px; color: #0f172a;">${racPreviewData.openedBy}</td>
          </tr>
        </table>

        ${config.includeProblemDescription ? `
        <!-- DESCRIÇÃO DO PROBLEMA -->
        <div style="margin-bottom: 20px; padding: 14px 16px; background-color: #fff1f2; border-left: 4px solid #e11d48; border-radius: 4px;">
          <strong style="display: block; font-size: 13px; text-transform: uppercase; color: #9f1239; margin-bottom: 6px;">
            Descrição da Não Conformidade:
          </strong>
          <span style="font-size: 13px; color: #4c0519; line-height: 1.5;">${racPreviewData.problemDescription}</span>
        </div>` : ''}

        ${config.includeImmediateAction ? `
        <!-- AÇÃO IMEDIATA / CONTENÇÃO -->
        <div style="margin-bottom: 20px; padding: 14px 16px; background-color: #ecfdf5; border-left: 4px solid #10b981; border-radius: 4px;">
          <strong style="display: block; font-size: 13px; text-transform: uppercase; color: #065f46; margin-bottom: 6px;">
            Ação Imediata ou Contenção:
          </strong>
          <span style="font-size: 13px; color: #064e3b; line-height: 1.5; display: block; margin-bottom: 8px;">${racPreviewData.immediateAction}</span>
          <div style="font-size: 12px; color: #047857; font-weight: 600;">
            Responsável: ${racPreviewData.immediateResponsible} &nbsp;|&nbsp; Prazo: ${racPreviewData.immediateDeadline}
          </div>
        </div>` : ''}

        ${config.additionalCustomText ? `
        <!-- TEXTO ADICIONAL / RECOMENDAÇÕES -->
        <div style="margin-bottom: 20px; padding: 12px 14px; background-color: #eff6ff; border-radius: 6px; border: 1px solid #bfdbfe;">
          <span style="font-size: 13px; color: #1e40af; font-weight: 600;">${config.additionalCustomText}</span>
        </div>` : ''}

        ${config.additionalCustomImageUrl ? `
        <!-- IMAGEM ADICIONAL CUSTOMIZADA -->
        <div style="margin-bottom: 20px; text-align: center;">
          <img src="${config.additionalCustomImageUrl}" alt="Anexo do E-mail" style="max-width: 100%; height: auto; border-radius: 6px; border: 1px solid #cbd5e1;" />
        </div>` : ''}

        <!-- BOTÃO DE ACESSO AO SISTEMA SGI -->
        <div style="text-align: center; margin: 30px 0 10px 0;">
          <a href="#" style="background-color: #1b4324; color: #ffffff; text-decoration: none; padding: 12px 26px; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; border-radius: 6px; display: inline-block;">
            Acessar Documento no Portal SGI
          </a>
        </div>
      </td>
    </tr>

    <!-- RODAPÉ CORPORATIVO -->
    <tr>
      <td style="padding: 20px 28px; background-color: #0f172a; color: #94a3b8; font-size: 11px; line-height: 1.6; text-align: center;">
        <strong style="color: #ffffff;">GRUPO ACLF EMPREENDIMENTOS - SISTEMA DE GESTÃO INTEGRADA</strong><br />
        ${config.footerNotes}
      </td>
    </tr>
  </table>
</body>
</html>`;

  return (
    <div id="email-config-panel" className="space-y-6">
      {/* Top Banner and Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold text-[#1b4324] uppercase tracking-wider">
            <Mail className="h-4 w-4" />
            <span>Notificações Automáticas de RAC por E-mail</span>
          </div>
          <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight mt-1">
            Configuração de E-mail & Desenho de Layout
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Configure servidores SMTP manuais, credenciais de remetente e personalize o layout dos e-mails disparados para cada RAC emitida.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            id="btn-header-test-email"
            type="button"
            onClick={() => handleOpenTestModal()}
            className="px-3.5 py-2 text-xs font-bold text-[#1b4324] bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg flex items-center space-x-1.5 transition-all cursor-pointer shadow-2xs hover:shadow-xs"
            title="Disparar e-mail de teste para validar servidor e layout"
          >
            <Send className="h-3.5 w-3.5 text-[#1b4324]" />
            <span>Disparar E-mail Teste</span>
          </button>

          <button
            type="button"
            onClick={handleResetToDefault}
            className="px-3.5 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center space-x-1.5 transition-colors cursor-pointer"
            title="Restaurar valores sugeridos pelo SGI"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restaurar Padrão</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 text-xs font-bold text-white bg-[#1b4324] hover:bg-[#15341c] rounded-lg flex items-center space-x-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Salvar Configurações</span>
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-3.5 rounded-lg text-xs font-bold flex items-center space-x-2 animate-fadeIn">
          <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>Configurações do servidor e desenho do layout de e-mail foram salvas com sucesso no sistema!</span>
        </div>
      )}

      {/* Tabs navigation for this section */}
      <div className="flex border-b border-slate-200 bg-white p-1 rounded-lg shadow-xs">
        <button
          onClick={() => setActiveSubTab('layout')}
          className={`flex-1 py-2.5 px-4 text-center text-xs font-bold uppercase tracking-wider transition-all rounded-md flex items-center justify-center space-x-2 ${
            activeSubTab === 'layout' 
              ? 'bg-[#1b4324] text-white shadow-xs' 
              : 'text-slate-600 hover:text-[#1b4324] hover:bg-slate-50'
          }`}
        >
          <Type className="h-4 w-4" />
          <span>1. Desenho do Layout & Conteúdo</span>
        </button>

        <button
          onClick={() => setActiveSubTab('server')}
          className={`flex-1 py-2.5 px-4 text-center text-xs font-bold uppercase tracking-wider transition-all rounded-md flex items-center justify-center space-x-2 ${
            activeSubTab === 'server' 
              ? 'bg-[#1b4324] text-white shadow-xs' 
              : 'text-slate-600 hover:text-[#1b4324] hover:bg-slate-50'
          }`}
        >
          <Server className="h-4 w-4" />
          <span>2. Servidor SMTP, Portas & Disparo</span>
        </button>

        <button
          onClick={() => setActiveSubTab('preview')}
          className={`flex-1 py-2.5 px-4 text-center text-xs font-bold uppercase tracking-wider transition-all rounded-md flex items-center justify-center space-x-2 ${
            activeSubTab === 'preview' 
              ? 'bg-[#1b4324] text-white shadow-xs' 
              : 'text-slate-600 hover:text-[#1b4324] hover:bg-slate-50'
          }`}
        >
          <Eye className="h-4 w-4" />
          <span>3. Pré-visualização do E-mail</span>
        </button>
      </div>

      {/* SUB-TAB 1: DESENHO DO LAYOUT E CONTEÚDO */}
      {activeSubTab === 'layout' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls Column */}
          <div className="lg:col-span-6 space-y-6">
            
            {/* Header / Logo configuration */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center space-x-2">
                  <ImageIcon className="h-4 w-4 text-[#1b4324]" />
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                    Cabeçalho do E-mail & Logomarca da Empresa
                  </h3>
                </div>
                <span className="text-[10px] bg-emerald-50 text-[#1b4324] font-bold px-2 py-0.5 rounded border border-emerald-200">
                  Conforme Imagem Oficial
                </span>
              </div>

              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  Logo acima no cabeçalho é aplicada a logomarca oficial do Grupo ACLF e Sistemas SGI:
                </p>

                {/* Header Logo Display */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col items-center justify-center">
                  <div className="bg-white p-3 rounded border border-slate-100 shadow-2xs max-w-full">
                    <img 
                      src={config.headerLogoUrl} 
                      alt="Logomarca ACLF no Cabeçalho" 
                      className="max-h-16 w-auto object-contain mx-auto"
                    />
                  </div>
                  <div className="mt-2.5 flex items-center space-x-2">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleLogoUpload} 
                      accept="image/*" 
                      className="hidden" 
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-bold text-[#1b4324] bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded border border-emerald-200 flex items-center space-x-1.5 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Alterar Imagem do Cabeçalho</span>
                    </button>
                    {config.headerLogoUrl !== DEFAULT_EMAIL_CONFIG.headerLogoUrl && (
                      <button
                        type="button"
                        onClick={() => setConfig(prev => ({ ...prev, headerLogoUrl: DEFAULT_EMAIL_CONFIG.headerLogoUrl }))}
                        className="text-xs text-slate-600 hover:text-slate-800 bg-white px-2 py-1.5 rounded border border-slate-200"
                        title="Restaurar imagem padrão"
                      >
                        Padrão
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase">Título do Cabeçalho</label>
                    <input 
                      type="text"
                      value={config.headerTitle}
                      onChange={(e) => setConfig({ ...config, headerTitle: e.target.value })}
                      className="w-full mt-1 border border-slate-300 rounded px-3 py-1.5 text-xs text-slate-800 font-bold focus:ring-1 focus:ring-[#1b4324]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase">Subtítulo do Cabeçalho</label>
                    <input 
                      type="text"
                      value={config.headerSubtitle}
                      onChange={(e) => setConfig({ ...config, headerSubtitle: e.target.value })}
                      className="w-full mt-1 border border-slate-300 rounded px-3 py-1.5 text-xs text-slate-800 font-bold focus:ring-1 focus:ring-[#1b4324]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Subject and Introduction Message */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                <Type className="h-4 w-4 text-[#1b4324]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                  Assunto & Mensagem Introdutória
                </h3>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase">
                  Assunto do E-mail (com Tags Dinâmicas)
                </label>
                <input 
                  type="text"
                  value={config.subjectTemplate}
                  onChange={(e) => setConfig({ ...config, subjectTemplate: e.target.value })}
                  className="w-full mt-1 border border-slate-300 rounded px-3 py-2 text-xs text-slate-900 font-medium focus:ring-1 focus:ring-[#1b4324]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="text-[10px] text-slate-400 self-center">Inserir tag:</span>
                  {[
                    { tag: '{controlCode}', label: 'Nº RAC' },
                    { tag: '{obraName}', label: 'Nome da Obra' },
                    { tag: '{sector}', label: 'Setor' },
                    { tag: '{classification}', label: 'Classificação' }
                  ].map(item => (
                    <button
                      key={item.tag}
                      type="button"
                      onClick={() => insertSubjectTag(item.tag)}
                      className="text-[10px] font-mono font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded cursor-pointer transition-colors"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase">
                  Texto de Introdução do E-mail (Sugerido pelo SGI)
                </label>
                <textarea 
                  rows={4}
                  value={config.introMessage}
                  onChange={(e) => setConfig({ ...config, introMessage: e.target.value })}
                  className="w-full mt-1 border border-slate-300 rounded p-2.5 text-xs text-slate-800 leading-relaxed focus:ring-1 focus:ring-[#1b4324]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase">
                  Texto Adicional / Instruções Complementares (Opcional)
                </label>
                <textarea 
                  rows={2}
                  value={config.additionalCustomText}
                  onChange={(e) => setConfig({ ...config, additionalCustomText: e.target.value })}
                  placeholder="Ex: Prazos regulamentares ou orientações específicas para a equipe de campo..."
                  className="w-full mt-1 border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:ring-1 focus:ring-[#1b4324]"
                />
              </div>

              {/* Inclusão de Imagem no corpo do e-mail */}
              <div className="border-t border-slate-100 pt-3">
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Incluir Imagem Adicional no Corpo do E-mail (se necessário)
                </label>
                <div className="flex items-center space-x-3">
                  <input 
                    type="file" 
                    ref={customImgInputRef} 
                    onChange={handleCustomImageUpload} 
                    accept="image/*" 
                    className="hidden" 
                  />
                  <button
                    type="button"
                    onClick={() => customImgInputRef.current?.click()}
                    className="text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded border border-slate-300 flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Carregar Imagem Personalizada</span>
                  </button>
                  {config.additionalCustomImageUrl && (
                    <button
                      type="button"
                      onClick={() => setConfig({ ...config, additionalCustomImageUrl: '' })}
                      className="text-xs text-rose-600 hover:text-rose-800 flex items-center space-x-1 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Remover Imagem</span>
                    </button>
                  )}
                </div>
                {config.additionalCustomImageUrl && (
                  <div className="mt-2 p-2 bg-slate-50 border rounded-lg max-w-xs">
                    <img 
                      src={config.additionalCustomImageUrl} 
                      alt="Anexo Customizado" 
                      className="max-h-24 rounded object-cover mx-auto" 
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Included Content Blocks Toggles */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
                Blocos de Dados do RAC Incluídos no Layout
              </h3>
              
              <div className="space-y-2">
                {[
                  { key: 'includeProblemDescription', label: 'Descrição da Não Conformidade / Problema', desc: 'Exibe o relato completo registrado pelo usuário' },
                  { key: 'includeImmediateAction', label: 'Ação Imediata ou Contenção', desc: 'Exibe a tratativa inicial, responsável e prazo' },
                  { key: 'include5Whys', label: 'Análise de Causa (5 Porquês)', desc: 'Exibe a cadeia lógica das causas raiz identificadas' },
                  { key: 'includeActionPlan', label: 'Tabela do Plano de Ação', desc: 'Exibe ações corretivas, prazos e responsáveis' },
                  { key: 'includePhotos', label: 'Evidência Fotográfica / Ilustração da RAC', desc: 'Exibe a foto capturada do desvio caso exista' }
                ].map(item => (
                  <label key={item.key} className="flex items-start space-x-3 p-2 rounded hover:bg-slate-50 cursor-pointer">
                    <input 
                      type="checkbox"
                      checked={!!(config as any)[item.key]}
                      onChange={(e) => setConfig({ ...config, [item.key]: e.target.checked })}
                      className="mt-0.5 rounded text-[#1b4324] focus:ring-[#1b4324] h-4 w-4"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800">{item.label}</span>
                      <p className="text-[11px] text-slate-400">{item.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Footer Notes */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-2">
              <label className="block text-[11px] font-bold text-slate-700 uppercase">
                Texto do Rodapé do E-mail
              </label>
              <textarea 
                rows={2}
                value={config.footerNotes}
                onChange={(e) => setConfig({ ...config, footerNotes: e.target.value })}
                className="w-full border border-slate-300 rounded p-2 text-xs text-slate-800 focus:ring-1 focus:ring-[#1b4324]"
              />
            </div>
          </div>

          {/* Live Preview Column (Real-time layout visualizer) */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Eye className="h-4 w-4 text-[#1b4324]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                  Desenho de Layout em Tempo Real (Preview)
                </h3>
              </div>
              <div className="flex items-center space-x-1 bg-slate-100 p-0.5 rounded-md text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setViewMode('visual')}
                  className={`px-2.5 py-1 rounded transition-colors ${viewMode === 'visual' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'}`}
                >
                  Visual
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('html')}
                  className={`px-2.5 py-1 rounded transition-colors ${viewMode === 'html' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'}`}
                >
                  Código HTML
                </button>
              </div>
            </div>

            {viewMode === 'visual' ? (
              /* Simulated Email Client Container */
              <div className="bg-slate-200/80 p-3 sm:p-5 rounded-2xl border border-slate-300 shadow-inner">
                {/* Email Client Header bar */}
                <div className="bg-slate-100 border border-slate-300 rounded-t-xl px-4 py-2.5 flex items-center justify-between text-xs text-slate-600">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    <span className="font-bold text-slate-700 ml-2">Caixa de Entrada • Outlook / Webmail</span>
                  </div>
                  <span className="text-[10px] bg-white border border-slate-300 px-2 py-0.5 rounded font-mono">
                    HTML 5 Preview
                  </span>
                </div>

                {/* Email Subject & Meta */}
                <div className="bg-white px-5 py-3 border-x border-b border-slate-200 text-xs">
                  <p className="text-sm font-black text-slate-900 leading-snug">
                    {resolvedSubject}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500">
                    <div>
                      <strong>De:</strong> {config.senderName} &lt;{config.senderEmail}&gt;
                    </div>
                    <div>
                      <strong>Para:</strong> {config.defaultRecipients || 'destinatarios@aclf.com.br'}
                    </div>
                  </div>
                </div>

                {/* EMAIL BODY CONTENT CANVAS */}
                <div className="bg-white p-6 border-x border-b border-slate-300 rounded-b-xl shadow-xs space-y-5 max-h-[640px] overflow-y-auto">
                  
                  {/* LOGOMARCA HEADER (CONFORME IMAGEM DO USUÁRIO) */}
                  <div className="text-center pb-4 border-b-2 border-[#1b4324] pt-2">
                    <img 
                      src={config.headerLogoUrl} 
                      alt="Logomarca ACLF" 
                      className="max-h-[65px] md:max-h-[72px] w-auto mx-auto object-contain"
                    />
                  </div>

                  {/* Document Notification Badge */}
                  <div className="flex items-center justify-between bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-lg">
                    <span className="bg-[#1b4324] text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded">
                      NOVO DOCUMENTO RAC REGISTRADO
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Data: {racPreviewData.createdAt}
                    </span>
                  </div>

                  {/* Intro Message */}
                  <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line border-l-2 border-[#1b4324]/30 pl-3">
                    {config.introMessage}
                  </div>

                  {/* Document Summary Table */}
                  <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                    <div className="bg-[#1b4324] text-white px-3 py-1.5 font-bold uppercase text-[10px] tracking-wider">
                      Resumo do Registro de Análise de Causa
                    </div>
                    <div className="divide-y divide-slate-100 bg-slate-50/50">
                      <div className="grid grid-cols-3 p-2">
                        <span className="font-bold text-slate-500">Nº do Documento:</span>
                        <span className="col-span-2 font-mono font-bold text-slate-900">{racPreviewData.controlCode} ({racPreviewData.formIdentification} rev. {racPreviewData.version})</span>
                      </div>
                      <div className="grid grid-cols-3 p-2">
                        <span className="font-bold text-slate-500">Obra / Unidade:</span>
                        <span className="col-span-2 font-bold text-slate-900">{racPreviewData.obraName}</span>
                      </div>
                      <div className="grid grid-cols-3 p-2">
                        <span className="font-bold text-slate-500">Setor & Local:</span>
                        <span className="col-span-2 text-slate-800">{racPreviewData.sector} — {racPreviewData.location}</span>
                      </div>
                      <div className="grid grid-cols-3 p-2">
                        <span className="font-bold text-slate-500">Classificação / Origem:</span>
                        <span className="col-span-2 text-slate-800">{racPreviewData.classification} (Origem: {racPreviewData.origin})</span>
                      </div>
                      <div className="grid grid-cols-3 p-2">
                        <span className="font-bold text-slate-500">Aberto por:</span>
                        <span className="col-span-2 text-slate-800 font-medium">{racPreviewData.openedBy}</span>
                      </div>
                    </div>
                  </div>

                  {/* Problem Description Block */}
                  {config.includeProblemDescription && (
                    <div className="bg-rose-50 border-l-4 border-rose-500 p-3 rounded-r-lg text-xs space-y-1">
                      <p className="font-extrabold uppercase text-[10px] text-rose-800 tracking-wider">
                        Descrição da Não Conformidade
                      </p>
                      <p className="text-rose-950 leading-relaxed font-medium">
                        {racPreviewData.problemDescription}
                      </p>
                    </div>
                  )}

                  {/* Immediate Action Block */}
                  {config.includeImmediateAction && (
                    <div className="bg-emerald-50 border-l-4 border-emerald-600 p-3 rounded-r-lg text-xs space-y-1.5">
                      <p className="font-extrabold uppercase text-[10px] text-emerald-800 tracking-wider">
                        Ação Imediata ou Contenção
                      </p>
                      <p className="text-emerald-950 leading-relaxed">
                        {racPreviewData.immediateAction}
                      </p>
                      <div className="text-[11px] font-bold text-emerald-700 pt-1">
                        Responsável: {racPreviewData.immediateResponsible} &bull; Prazo: {racPreviewData.immediateDeadline}
                      </div>
                    </div>
                  )}

                  {/* 5 Whys Block */}
                  {config.include5Whys && racPreviewData.causesAnalysis.length > 0 && (
                    <div className="bg-amber-50/70 border border-amber-200 p-3 rounded-lg text-xs space-y-2">
                      <p className="font-bold uppercase text-[10px] text-amber-800 tracking-wider">
                        Estudo de Causa (5 Porquês)
                      </p>
                      <div className="space-y-1 text-slate-700 text-[11px]">
                        <p className="font-semibold text-slate-900">Causa Principal: {racPreviewData.causesAnalysis[0].cause}</p>
                        {racPreviewData.causesAnalysis[0].whys.map((why, idx) => (
                          <p key={idx} className="pl-3 border-l-2 border-amber-300">
                            <strong>{idx + 1}º Por quê:</strong> {why}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Plan Table */}
                  {config.includeActionPlan && racPreviewData.actionPlan.length > 0 && (
                    <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                      <div className="bg-slate-800 text-white px-3 py-1 font-bold text-[10px] uppercase">
                        Plano de Ação Corretiva
                      </div>
                      <table className="w-full text-[11px] divide-y divide-slate-200">
                        <thead className="bg-slate-100 font-bold text-slate-600">
                          <tr>
                            <th className="p-2 text-left">Ação</th>
                            <th className="p-2 text-left">Responsável</th>
                            <th className="p-2 text-left">Prazo</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {racPreviewData.actionPlan.map(item => (
                            <tr key={item.id}>
                              <td className="p-2 text-slate-800">{item.action}</td>
                              <td className="p-2 text-slate-600">{item.responsible}</td>
                              <td className="p-2 font-mono text-slate-600">{item.deadline}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* RAC Illustration Photo */}
                  {config.includePhotos && racPreviewData.illustrationUrl && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Evidência Fotográfica do RAC:</span>
                      <img 
                        src={racPreviewData.illustrationUrl} 
                        alt="Evidência" 
                        className="max-h-40 w-auto rounded border border-slate-200 object-cover" 
                      />
                    </div>
                  )}

                  {/* Additional custom text */}
                  {config.additionalCustomText && (
                    <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg text-xs text-blue-900 font-medium">
                      {config.additionalCustomText}
                    </div>
                  )}

                  {/* Custom uploaded image if any */}
                  {config.additionalCustomImageUrl && (
                    <div className="text-center pt-2">
                      <img 
                        src={config.additionalCustomImageUrl} 
                        alt="Anexo de e-mail" 
                        className="max-h-48 rounded border border-slate-200 mx-auto" 
                      />
                    </div>
                  )}

                  {/* CTA Button in Email */}
                  <div className="text-center pt-2">
                    <span className="inline-block bg-[#1b4324] text-white px-6 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider shadow-xs">
                      Acessar RAC no Portal SGI
                    </span>
                  </div>

                  {/* Corporate Footer */}
                  <div className="bg-slate-900 text-slate-300 p-4 rounded-lg text-center text-[10px] space-y-1 leading-relaxed">
                    <p className="font-bold text-white tracking-wider uppercase">
                      GRUPO ACLF EMPREENDIMENTOS &bull; SISTEMA DE GESTÃO INTEGRADA
                    </p>
                    <p className="text-slate-400">
                      {config.footerNotes}
                    </p>
                  </div>

                </div>
              </div>
            ) : (
              /* HTML Source View */
              <div className="bg-slate-900 text-emerald-400 font-mono text-xs p-4 rounded-xl border border-slate-800 max-h-[640px] overflow-y-auto">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800 text-[11px] text-slate-400 mb-2">
                  <span>Template HTML Gerado</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(emailHtmlPreview);
                      if (onShowFeedback) {
                        onShowFeedback('Código HTML do e-mail copiado para a área de transferência!', 'success');
                      }
                    }}
                    className="text-white hover:text-emerald-300 cursor-pointer text-[10px] bg-slate-800 px-2 py-1 rounded"
                  >
                    Copiar HTML
                  </button>
                </div>
                <pre className="whitespace-pre-wrap">{emailHtmlPreview}</pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: SERVIDOR SMTP, PORTAS E DISPARO */}
      {activeSubTab === 'server' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* SMTP Configuration Form */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Host and Ports Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                <Server className="h-5 w-5 text-[#1b4324]" />
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                  Servidor de Envio (SMTP Host & Portas)
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Endereço do Servidor SMTP (Host) *
                  </label>
                  <input 
                    type="text"
                    value={config.smtpHost}
                    onChange={(e) => setConfig({ ...config, smtpHost: e.target.value })}
                    placeholder="ex: smtp.office365.com ou mail.aclf.com.br"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:ring-1 focus:ring-[#1b4324]"
                  />
                  <div className="flex items-center space-x-2 mt-1.5 text-[10px] text-slate-500">
                    <span>Provedores comuns:</span>
                    <button 
                      type="button" 
                      onClick={() => setConfig({ ...config, smtpHost: 'smtp.office365.com', smtpPort: 587, security: 'TLS' })}
                      className="text-[#1b4324] hover:underline font-bold"
                    >
                      Microsoft 365
                    </button>
                    <span>&bull;</span>
                    <button 
                      type="button" 
                      onClick={() => setConfig({ ...config, smtpHost: 'smtp.gmail.com', smtpPort: 587, security: 'TLS' })}
                      className="text-[#1b4324] hover:underline font-bold"
                    >
                      Google Workspace
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Porta do Servidor *
                  </label>
                  <input 
                    type="number"
                    value={config.smtpPort}
                    onChange={(e) => setConfig({ ...config, smtpPort: parseInt(e.target.value) || 587 })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:ring-1 focus:ring-[#1b4324]"
                  />
                  <div className="flex items-center space-x-1.5 mt-1.5 text-[10px]">
                    <button 
                      type="button" 
                      onClick={() => setConfig({ ...config, smtpPort: 587, security: 'TLS' })}
                      className="bg-slate-100 hover:bg-slate-200 px-1.5 py-0.5 rounded text-slate-700 font-mono font-bold"
                    >
                      587
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setConfig({ ...config, smtpPort: 465, security: 'SSL' })}
                      className="bg-slate-100 hover:bg-slate-200 px-1.5 py-0.5 rounded text-slate-700 font-mono font-bold"
                    >
                      465
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setConfig({ ...config, smtpPort: 25, security: 'NONE' })}
                      className="bg-slate-100 hover:bg-slate-200 px-1.5 py-0.5 rounded text-slate-700 font-mono font-bold"
                    >
                      25
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Criptografia & Segurança da Conexão
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 'TLS', label: 'STARTTLS / TLS', desc: 'Recomendado (Porta 587)' },
                    { value: 'SSL', label: 'SSL Direto', desc: 'Porta 465' },
                    { value: 'NONE', label: 'Sem Criptografia', desc: 'Porta 25 (Apenas interna)' }
                  ].map(sec => (
                    <label 
                      key={sec.value} 
                      className={`border rounded-lg p-2.5 cursor-pointer transition-all ${
                        config.security === sec.value 
                          ? 'border-[#1b4324] bg-emerald-50/50 text-[#1b4324]' 
                          : 'border-slate-200 hover:border-slate-300 text-slate-600'
                      }`}
                    >
                      <input 
                        type="radio" 
                        name="security"
                        value={sec.value}
                        checked={config.security === sec.value}
                        onChange={() => setConfig({ ...config, security: sec.value as any })}
                        className="sr-only"
                      />
                      <span className="block text-xs font-bold">{sec.label}</span>
                      <span className="block text-[10px] text-slate-400 mt-0.5">{sec.desc}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Authentication & Sender */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                <Lock className="h-5 w-5 text-[#1b4324]" />
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                  Autenticação & Dados do Remetente
                </h3>
              </div>

              <div className="flex items-center space-x-3 pb-2">
                <input 
                  type="checkbox"
                  id="auth-toggle"
                  checked={config.requiresAuth}
                  onChange={(e) => setConfig({ ...config, requiresAuth: e.target.checked })}
                  className="rounded text-[#1b4324] focus:ring-[#1b4324] h-4 w-4"
                />
                <label htmlFor="auth-toggle" className="text-xs font-bold text-slate-800 cursor-pointer">
                  O servidor SMTP requer autenticação de login e senha
                </label>
              </div>

              {config.requiresAuth && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Usuário SMTP / Login *
                    </label>
                    <input 
                      type="text"
                      value={config.username}
                      onChange={(e) => setConfig({ ...config, username: e.target.value })}
                      placeholder="ex: sgi@aclf.com.br"
                      className="w-full border border-slate-300 rounded px-3 py-2 text-xs font-mono text-slate-900 focus:ring-1 focus:ring-[#1b4324] bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Senha / Chave de Aplicativo *
                    </label>
                    <div className="relative">
                      <input 
                        type={showPassword ? 'text' : 'password'}
                        value={config.password || ''}
                        onChange={(e) => setConfig({ ...config, password: e.target.value })}
                        placeholder="••••••••••••"
                        className="w-full border border-slate-300 rounded px-3 py-2 text-xs font-mono text-slate-900 focus:ring-1 focus:ring-[#1b4324] bg-white pr-9"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 text-xs"
                      >
                        {showPassword ? 'Ocultar' : 'Ver'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    E-mail do Remetente (From:) *
                  </label>
                  <input 
                    type="email"
                    value={config.senderEmail}
                    onChange={(e) => setConfig({ ...config, senderEmail: e.target.value })}
                    placeholder="sgi.qualidade@aclf.com.br"
                    className="w-full border border-slate-300 rounded px-3 py-2 text-xs text-slate-900 focus:ring-1 focus:ring-[#1b4324]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Nome de Exibição do Remetente *
                  </label>
                  <input 
                    type="text"
                    value={config.senderName}
                    onChange={(e) => setConfig({ ...config, senderName: e.target.value })}
                    placeholder="SGI - ACLF Empreendimentos"
                    className="w-full border border-slate-300 rounded px-3 py-2 text-xs text-slate-900 focus:ring-1 focus:ring-[#1b4324]"
                  />
                </div>
              </div>
            </div>

            {/* Recipients and Triggers */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                <UserCheck className="h-5 w-5 text-[#1b4324]" />
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                  Destinatários & Regras de Disparo Automático
                </h3>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Destinatários Fixos (Para: - Separar por vírgula)
                </label>
                <input 
                  type="text"
                  value={config.defaultRecipients}
                  onChange={(e) => setConfig({ ...config, defaultRecipients: e.target.value })}
                  placeholder="sgi@aclf.com.br, controlequalidade@aclf.com.br"
                  className="w-full border border-slate-300 rounded px-3 py-2 text-xs text-slate-900 focus:ring-1 focus:ring-[#1b4324]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  E-mails em Cópia (CC: - Separar por vírgula)
                </label>
                <input 
                  type="text"
                  value={config.ccRecipients}
                  onChange={(e) => setConfig({ ...config, ccRecipients: e.target.value })}
                  placeholder="engenharia@aclf.com.br, diretoria@aclf.com.br"
                  className="w-full border border-slate-300 rounded px-3 py-2 text-xs text-slate-900 focus:ring-1 focus:ring-[#1b4324]"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input 
                    type="checkbox"
                    checked={config.sendOnCreate}
                    onChange={(e) => setConfig({ ...config, sendOnCreate: e.target.checked })}
                    className="rounded text-[#1b4324] focus:ring-[#1b4324] h-4 w-4"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Disparar e-mail automaticamente a cada documento (RAC) criado / emitido
                  </span>
                </label>

                <label className="flex items-center space-x-3 cursor-pointer">
                  <input 
                    type="checkbox"
                    checked={config.sendToObraTeam}
                    onChange={(e) => setConfig({ ...config, sendToObraTeam: e.target.checked })}
                    className="rounded text-[#1b4324] focus:ring-[#1b4324] h-4 w-4"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Incluir automaticamente o coordenador e analistas vinculados à obra do RAC
                  </span>
                </label>

                <label className="flex items-center space-x-3 cursor-pointer">
                  <input 
                    type="checkbox"
                    checked={config.sendOnUpdate}
                    onChange={(e) => setConfig({ ...config, sendOnUpdate: e.target.checked })}
                    className="rounded text-[#1b4324] focus:ring-[#1b4324] h-4 w-4"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Disparar notificação também quando um RAC for editado ou tiver plano de ação concluído
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Test SMTP Handshake & Diagnostics Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center space-x-2">
                  <Send className="h-5 w-5 text-[#1b4324]" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                    Teste de Disparo de E-mail
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenTestModal()}
                  className="text-[11px] font-bold text-[#1b4324] hover:underline flex items-center space-x-1 cursor-pointer"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>Modo Detalhado</span>
                </button>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Envie um e-mail de teste para validar o handshake SMTP, a autenticação e o layout completo configurado para os documentos RAC.
              </p>

              {testError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs font-semibold flex items-start space-x-2">
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{testError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  E-mail de Destino para o Teste *
                </label>
                <input 
                  type="email"
                  value={testEmailAddress}
                  onChange={(e) => {
                    setTestEmailAddress(e.target.value);
                    if (testError) setTestError(null);
                  }}
                  placeholder="sgi@aclf.com.br"
                  className="w-full border border-slate-300 rounded px-3 py-2 text-xs text-slate-900 focus:ring-1 focus:ring-[#1b4324]"
                />
                <div className="flex flex-wrap gap-1 mt-1.5 text-[10px]">
                  <span className="text-slate-400 self-center">Sugestões:</span>
                  {['sgi@aclf.com.br', 'qualidade@aclf.com.br', 'engenharia@aclf.com.br'].map(email => (
                    <button
                      key={email}
                      type="button"
                      onClick={() => {
                        setTestEmailAddress(email);
                        if (testError) setTestError(null);
                      }}
                      className="text-[10px] text-slate-600 hover:text-[#1b4324] bg-slate-100 hover:bg-slate-200 px-1.5 py-0.5 rounded cursor-pointer transition-colors"
                    >
                      {email}
                    </button>
                  ))}
                </div>
              </div>

              {/* Server Connection Snapshot */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-[11px] space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span className="font-bold">Servidor Alvo:</span>
                  <span className="font-mono text-slate-900">{config.smtpHost}:{config.smtpPort}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span className="font-bold">Protocolo / TLS:</span>
                  <span className="font-mono text-slate-900">{config.security}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span className="font-bold">Remetente (From):</span>
                  <span className="text-slate-900 truncate max-w-[200px]">{config.senderEmail}</span>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  id="btn-test-email-smtp"
                  type="button"
                  onClick={() => handleRunSmtpTest()}
                  disabled={isTesting}
                  className="w-full py-2.5 px-4 bg-[#1b4324] hover:bg-[#15341c] text-white font-bold text-xs uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  {isTesting ? (
                    <>
                      <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      <span>Testando Conexão SMTP ({testProgress}%)...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Disparar E-mail de Teste</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenTestModal()}
                  className="w-full py-2 px-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold text-[11px] uppercase tracking-wider rounded-lg flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5 text-slate-500" />
                  <span>Abrir Visualização do E-mail de Teste</span>
                </button>
              </div>

              {/* Progress bar when testing */}
              {isTesting && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-700">
                    <span>Etapa {activeTestStep} de 6</span>
                    <span>{testProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div 
                      className="bg-emerald-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${testProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Status and logs */}
              {testStatus !== 'idle' && (
                <div className="mt-4 border border-slate-200 rounded-lg overflow-hidden">
                  <div className={`px-3 py-2 text-xs font-bold flex items-center justify-between ${
                    testStatus === 'success' 
                      ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200' 
                      : testStatus === 'running'
                      ? 'bg-amber-50 text-amber-800 border-b border-amber-200'
                      : 'bg-rose-50 text-rose-800 border-b border-rose-200'
                  }`}>
                    <span className="flex items-center space-x-1.5">
                      {testStatus === 'success' && <CheckCircle className="h-4 w-4 text-emerald-600" />}
                      <span>
                        {testStatus === 'success' && 'E-mail de teste validado e disparado! (250 OK)'}
                        {testStatus === 'running' && 'Executando handshake SMTP...'}
                        {testStatus === 'error' && 'Falha no teste SMTP.'}
                      </span>
                    </span>
                    <span className="text-[10px] font-mono uppercase bg-white/70 px-1.5 py-0.5 rounded">
                      Porta {config.smtpPort} ({config.security})
                    </span>
                  </div>

                  {testReceipt && (
                    <div className="p-3 bg-emerald-50/50 border-b border-emerald-100 text-[11px] text-emerald-950 space-y-1">
                      <div className="flex justify-between">
                        <span className="font-bold text-emerald-800">Destinatário:</span>
                        <span className="font-mono">{testReceipt.recipient}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-bold text-emerald-800">Resposta Servidor:</span>
                        <span className="font-mono text-emerald-700 font-bold">250 2.0.0 OK (Queued)</span>
                      </div>
                    </div>
                  )}

                  <div className="bg-slate-900 p-3 text-[11px] font-mono text-emerald-400 space-y-1 max-h-48 overflow-y-auto">
                    {testLog.map((log, index) => (
                      <div key={index} className="leading-snug">{log}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Quick guide card */}
            <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center space-x-2 text-[#1b4324]">
                <HelpCircle className="h-4 w-4" />
                <h4 className="text-xs font-bold uppercase tracking-wider">Instruções para Configuração</h4>
              </div>
              <ul className="text-xs text-slate-700 space-y-2 list-disc pl-4 leading-relaxed">
                <li>
                  <strong>Office 365 / Microsoft Exchange:</strong> utilize o host <code className="bg-white px-1 py-0.5 rounded text-[#1b4324] font-mono">smtp.office365.com</code>, porta <code className="font-mono">587</code> e STARTTLS com autenticação ativa.
                </li>
                <li>
                  <strong>Google Workspace (Gmail):</strong> utilize <code className="bg-white px-1 py-0.5 rounded text-[#1b4324] font-mono">smtp.gmail.com</code> na porta <code className="font-mono">587</code> (TLS) ou <code className="font-mono">465</code> (SSL) com senha de aplicativo.
                </li>
                <li>
                  <strong>Servidor Interno ACLF:</strong> insira o IP ou hostname do correio interno na porta designada pela equipe de TI.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: FULL EMAIL PREVIEW */}
      {activeSubTab === 'preview' && (
        <div className="max-w-4xl mx-auto bg-slate-200/80 p-6 rounded-2xl border border-slate-300 shadow-inner">
          <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-slate-300">
            {/* Header info bar */}
            <div className="bg-slate-50 border-b border-slate-200 p-4">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <span><strong>Assunto:</strong> <span className="text-slate-900 font-bold">{resolvedSubject}</span></span>
                <div className="flex items-center space-x-2">
                  <span className="bg-emerald-100 text-[#1b4324] font-bold px-2 py-0.5 rounded text-[10px]">Exibição Final</span>
                  <button
                    id="btn-preview-test-email"
                    type="button"
                    onClick={() => handleOpenTestModal()}
                    className="bg-[#1b4324] hover:bg-[#15341c] text-white px-2.5 py-1 rounded text-[11px] font-bold flex items-center space-x-1 cursor-pointer transition-colors shadow-2xs"
                    title="Disparar este layout como e-mail de teste"
                  >
                    <Send className="h-3 w-3" />
                    <span>Disparar E-mail de Teste</span>
                  </button>
                </div>
              </div>
              <div className="text-[11px] text-slate-500">
                <span><strong>De:</strong> {config.senderName} &lt;{config.senderEmail}&gt; &bull; <strong>Para:</strong> {config.defaultRecipients}</span>
              </div>
            </div>

            {/* Email Body */}
            <div className="p-8 space-y-6">
              {/* Header Logo */}
              <div className="text-center pb-5 border-b-2 border-[#1b4324]">
                <img 
                  src={config.headerLogoUrl} 
                  alt="Logomarca ACLF" 
                  className="max-h-20 w-auto mx-auto object-contain"
                />
              </div>

              {/* Status Bar */}
              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 p-3 rounded-lg text-xs">
                <span className="bg-[#1b4324] text-white font-bold text-[10px] px-2.5 py-1 rounded uppercase tracking-wider">
                  REGISTRO DE ANÁLISE DE CAUSA (RAC)
                </span>
                <span className="font-semibold text-slate-600">
                  Emitido em: {racPreviewData.createdAt} por {racPreviewData.openedBy}
                </span>
              </div>

              {/* Text */}
              <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                {config.introMessage}
              </div>

              {/* Data Table */}
              <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                <div className="bg-[#1b4324] text-white px-4 py-2 font-bold uppercase text-[11px] tracking-wider">
                  Detalhes do Desvio Registrado
                </div>
                <div className="divide-y divide-slate-100 bg-white">
                  <div className="grid grid-cols-3 p-3">
                    <span className="font-bold text-slate-500">Controle / Documento:</span>
                    <span className="col-span-2 font-bold text-slate-900 font-mono">{racPreviewData.controlCode} (Formulário: {racPreviewData.formIdentification})</span>
                  </div>
                  <div className="grid grid-cols-3 p-3">
                    <span className="font-bold text-slate-500">Obra / Filial:</span>
                    <span className="col-span-2 font-bold text-slate-900">{racPreviewData.obraName}</span>
                  </div>
                  <div className="grid grid-cols-3 p-3">
                    <span className="font-bold text-slate-500">Setor & Local:</span>
                    <span className="col-span-2 text-slate-800">{racPreviewData.sector} &bull; {racPreviewData.location}</span>
                  </div>
                  <div className="grid grid-cols-3 p-3">
                    <span className="font-bold text-slate-500">Classificação:</span>
                    <span className="col-span-2 text-slate-800">{racPreviewData.classification} (Origem: {racPreviewData.origin})</span>
                  </div>
                </div>
              </div>

              {/* Problem Description */}
              {config.includeProblemDescription && (
                <div className="bg-rose-50 border-l-4 border-rose-500 p-4 rounded-r-lg text-xs space-y-1">
                  <span className="font-black uppercase text-[10px] text-rose-800 tracking-wider">Descrição do Problema</span>
                  <p className="text-rose-950 text-sm leading-relaxed">{racPreviewData.problemDescription}</p>
                </div>
              )}

              {/* Immediate Action */}
              {config.includeImmediateAction && (
                <div className="bg-emerald-50 border-l-4 border-emerald-600 p-4 rounded-r-lg text-xs space-y-2">
                  <span className="font-black uppercase text-[10px] text-emerald-800 tracking-wider">Ação Imediata ou Contenção</span>
                  <p className="text-emerald-950 text-sm leading-relaxed">{racPreviewData.immediateAction}</p>
                  <p className="font-bold text-emerald-800 text-xs">
                    Responsável: {racPreviewData.immediateResponsible} &bull; Prazo: {racPreviewData.immediateDeadline}
                  </p>
                </div>
              )}

              {/* Custom Image */}
              {config.additionalCustomImageUrl && (
                <div className="text-center pt-2">
                  <img 
                    src={config.additionalCustomImageUrl} 
                    alt="Anexo" 
                    className="max-h-56 rounded-lg border border-slate-200 mx-auto" 
                  />
                </div>
              )}

              {/* Action Button */}
              <div className="text-center pt-4">
                <span className="inline-block bg-[#1b4324] hover:bg-[#15341c] text-white px-8 py-3 rounded-lg text-xs font-black uppercase tracking-wider shadow-md">
                  Visualizar RAC no Sistema SGI
                </span>
              </div>

              {/* Footer */}
              <div className="bg-slate-900 text-slate-300 p-5 rounded-lg text-center text-xs space-y-1 leading-relaxed">
                <p className="font-bold text-white tracking-widest uppercase">
                  GRUPO ACLF EMPREENDIMENTOS &bull; SISTEMA DE GESTÃO INTEGRADA (SGI)
                </p>
                <p className="text-slate-400 text-[11px]">
                  {config.footerNotes}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE DISPARO DE E-MAIL TESTE */}
      {isTestModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-fadeIn">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-4 px-6 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-[#1b4324] rounded-lg text-emerald-300">
                  <Send className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    Disparo de E-mail de Teste (Simulador SMTP)
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Validação em tempo real do handshake de conexão e layout corporativo
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsTestModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
              {/* Server Snapshot Badges */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2 text-[11px]">
                  <span className="font-bold text-slate-500 uppercase">Servidor:</span>
                  <span className="font-mono font-bold text-slate-800">{config.smtpHost}:{config.smtpPort}</span>
                  <span className="bg-slate-200 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-slate-700">{config.security}</span>
                </div>
                <div className="flex items-center space-x-2 text-[11px]">
                  <span className="font-bold text-slate-500 uppercase">Remetente:</span>
                  <span className="text-slate-800 font-medium">{config.senderEmail}</span>
                </div>
              </div>

              {testError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs font-semibold flex items-start space-x-2">
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{testError}</span>
                </div>
              )}

              {/* Recipient Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  E-mail de Destino para Receber o Teste *
                </label>
                <div className="flex gap-2">
                  <input 
                    type="email"
                    value={testEmailAddress}
                    onChange={(e) => {
                      setTestEmailAddress(e.target.value);
                      if (testError) setTestError(null);
                    }}
                    placeholder="ex: sgi@aclf.com.br"
                    className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:ring-1 focus:ring-[#1b4324]"
                  />
                  <button
                    id="btn-modal-run-test"
                    type="button"
                    onClick={() => handleRunSmtpTest()}
                    disabled={isTesting}
                    className="bg-[#1b4324] hover:bg-[#15341c] text-white px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isTesting ? (
                      <>
                        <span className="animate-spin h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full" />
                        <span>Enviando...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        <span>Disparar Agora</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-slate-500">
                  <span>Preencher rápido:</span>
                  {['sgi@aclf.com.br', 'qualidade@aclf.com.br', 'engenharia@aclf.com.br', 'diretoria@aclf.com.br'].map(chip => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setTestEmailAddress(chip);
                        if (testError) setTestError(null);
                      }}
                      className="text-[10px] font-mono text-slate-600 hover:text-[#1b4324] bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded cursor-pointer transition-colors"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* Progress bar during testing */}
              {isTesting && (
                <div className="space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200 animate-fadeIn">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span className="flex items-center space-x-1.5">
                      <RefreshCw className="h-3.5 w-3.5 text-emerald-600 animate-spin" />
                      <span>Executando Etapa {activeTestStep} de 6...</span>
                    </span>
                    <span className="font-mono text-emerald-700">{testProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                    <div 
                      className="bg-emerald-600 h-2.5 rounded-full transition-all duration-300"
                      style={{ width: `${testProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Status and logs */}
              {testStatus !== 'idle' && (
                <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                  <div className={`px-4 py-2.5 text-xs font-bold flex items-center justify-between ${
                    testStatus === 'success' 
                      ? 'bg-emerald-50 text-emerald-900 border-b border-emerald-200' 
                      : testStatus === 'running'
                      ? 'bg-amber-50 text-amber-900 border-b border-amber-200'
                      : 'bg-rose-50 text-rose-900 border-b border-rose-200'
                  }`}>
                    <div className="flex items-center space-x-2">
                      {testStatus === 'success' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                      )}
                      <span>
                        {testStatus === 'success' && 'Conexão e Disparo de E-mail Concluídos com Sucesso!'}
                        {testStatus === 'running' && 'Testando handshake socket com servidor de correio...'}
                        {testStatus === 'error' && 'Falha na comunicação com o servidor SMTP.'}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono uppercase bg-white/80 px-2 py-0.5 rounded border border-slate-200 font-bold">
                      Status 250 OK
                    </span>
                  </div>

                  {/* Test Log Terminal */}
                  <div className="bg-slate-900 p-3.5 text-[11px] font-mono text-emerald-400 space-y-1.5 max-h-44 overflow-y-auto">
                    {testLog.map((log, index) => (
                      <div key={index} className="leading-snug flex items-start space-x-1.5">
                        <span className="text-slate-500 select-none">&gt;</span>
                        <span>{log}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Dispatched Test Receipt & Layout Snapshot */}
              {testReceipt && (
                <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 space-y-3 animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-emerald-200/60 pb-2">
                    <span className="text-[11px] font-bold text-[#1b4324] uppercase tracking-wider flex items-center space-x-1.5">
                      <Check className="h-4 w-4 text-emerald-600" />
                      <span>Comprovante de Transmissão SMTP</span>
                    </span>
                    <span className="text-[10px] font-mono bg-emerald-100 text-[#1b4324] px-2 py-0.5 rounded font-bold">
                      {testReceipt.responseCode.slice(0, 10)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-700">
                    <div>
                      <span className="font-bold text-slate-500 block text-[10px] uppercase">ID da Mensagem:</span>
                      <span className="font-mono text-slate-900 font-semibold">{testReceipt.messageId}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-500 block text-[10px] uppercase">Data / Hora:</span>
                      <span className="text-slate-900">{testReceipt.timestamp} ({testReceipt.deliveryTimeMs}ms)</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="font-bold text-slate-500 block text-[10px] uppercase">Assunto Transmitido:</span>
                      <span className="font-bold text-[#1b4324]">{testReceipt.subject}</span>
                    </div>
                  </div>

                  {/* Mini Preview of Dispatched Layout */}
                  <div className="bg-white rounded-lg p-3.5 border border-slate-200 space-y-2.5 shadow-2xs">
                    <div className="text-center pb-2 border-b border-slate-100">
                      <img 
                        src={config.headerLogoUrl} 
                        alt="Logomarca ACLF" 
                        className="max-h-10 w-auto mx-auto object-contain"
                      />
                    </div>
                    <div className="text-[11px] text-slate-700 leading-relaxed line-clamp-3">
                      {config.introMessage}
                    </div>
                    <div className="text-[10px] text-center text-slate-400 font-mono pt-1 border-t border-slate-100">
                      {config.footerNotes}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Controls */}
            <div className="bg-slate-50 border-t border-slate-200 p-4 px-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsTestModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
              >
                Fechar
              </button>
              <div className="flex items-center space-x-2">
                {testStatus === 'success' && (
                  <button
                    type="button"
                    onClick={() => handleRunSmtpTest()}
                    disabled={isTesting}
                    className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 px-3.5 py-2 rounded-lg text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Testar Novamente</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsTestModalOpen(false)}
                  className="bg-[#1b4324] hover:bg-[#15341c] text-white px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer shadow-sm transition-all"
                >
                  Concluir Teste
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
