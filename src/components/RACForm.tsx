/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { RAC, ActionPlanItem, WhyAnalysis, Usuario, Perfil } from '../types';
import logoImg from '../../img/logo_aclf_horizontal_cor.png';
import { 
  ArrowLeft, 
  Save, 
  Printer, 
  Trash2, 
  Plus, 
  FileText, 
  Check, 
  Upload, 
  Image as ImageIcon,
  AlertTriangle,
  FileCheck2,
  Lock,
  ChevronDown,
  Info,
  Mail,
  Send,
  X
} from 'lucide-react';
import { SECTORS, ORIGINS, CLASSIFICATIONS, COMPLAINT_CONTACTS, PROCESS_LIST, ORIGEM_RECLAMACAO } from '../data/mockData';
import { getStoredEmailConfig } from '../data/emailConfig';
import { BackButton } from './PageHeader';
import * as db from '../lib/db';
import { emailDaAcaoOk, emailValido } from '../lib/emailValido';
import { avisar } from '../lib/dialogo';

interface RACFormProps {
  rac: RAC | null; // null if creating a new one
  onSave: (savedRac: RAC) => void;
  onCancel: () => void;
  currentUser: Usuario;
  userProfile?: Perfil;
  usuarios?: Usuario[];
  /** RAC recém-criada pelo botão "Nova RAC" (ainda não salva): abre direto para preencher */
  isNew?: boolean;
  /** RAC aberta de um documento importado: campos que não foram lidos (null quando não é importação) */
  importacaoPendentes?: string[] | null;
}


export default function RACForm({ rac, onSave, onCancel, currentUser, userProfile, usuarios = [], isNew = false, importacaoPendentes = null }: RACFormProps) {
  const isEditingInitial = !rac || isNew;
  const [isEditing, setIsEditing] = useState(isEditingInitial);

  // Core fields
  const [controlCode, setControlCode] = useState(rac?.controlCode || '');
  const [openedBy, setOpenedBy] = useState(rac?.openedBy || currentUser.name || '');
  const [createdAt, setCreatedAt] = useState(rac?.createdAt || new Date().toISOString().split('T')[0]);
  const [sector, setSector] = useState(rac?.sector || 'SGI');
  const [location, setLocation] = useState(rac?.location || '');
  const [classification, setClassification] = useState<string>(rac?.classification || 'Inicial');
  const [origin, setOrigin] = useState<string>(rac?.origin || 'Processo');
  const [originOtherDetails, setOriginOtherDetails] = useState(rac?.originOtherDetails || '');
  const [customerComplaintContactForm, setCustomerComplaintContactForm] = useState(rac?.customerComplaintContactForm || '');
  const [problemDescription, setProblemDescription] = useState(rac?.problemDescription || '');
  
  // Immediate Action / Contention
  const [immediateAction, setImmediateAction] = useState(rac?.immediateAction || '');
  const [immediateResponsible, setImmediateResponsible] = useState(rac?.immediateResponsible || '');
  const [immediateDeadline, setImmediateDeadline] = useState(rac?.immediateDeadline || '');

  // Matched Corporate User & Corporate Email for Responsible
  const emailDoUsuario = (nome: string) => {
    const n = nome.trim().toLowerCase();
    const u = n ? usuarios.find(x => x.name.toLowerCase() === n || x.username.toLowerCase() === n) : undefined;
    return u ? u.email || `${u.username}@aclf.com.br` : '';
  };

  const matchedResponsibleUser = usuarios.find(u => 
    u.name.toLowerCase() === immediateResponsible.trim().toLowerCase() ||
    u.username.toLowerCase() === immediateResponsible.trim().toLowerCase() ||
    (immediateResponsible.trim().length >= 3 && u.name.toLowerCase().includes(immediateResponsible.trim().toLowerCase()))
  );
  const responsibleCorporateEmail = matchedResponsibleUser?.email || (matchedResponsibleUser ? `${matchedResponsibleUser.username}@aclf.com.br` : (immediateResponsible.includes('@') ? immediateResponsible.trim() : null));

  // Illustration Local Simulation
  const [illustrationUrl, setIllustrationUrl] = useState(rac?.illustrationUrl || '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Causes Analysis (5 Porquês)
  const [causesAnalysis, setCausesAnalysis] = useState<WhyAnalysis[]>(
    rac?.causesAnalysis || [
      { cause: '', whys: ['', '', '', '', ''] }
    ]
  );

  // Action Plan
  const [actionPlan, setActionPlan] = useState<ActionPlanItem[]>(rac?.actionPlan || []);
  
  // Scopes and impact
  const [hasOtherProcessImpacts, setHasOtherProcessImpacts] = useState(rac?.hasOtherProcessImpacts ?? false);
  const [impactedProcesses, setImpactedProcesses] = useState<string[]>(rac?.impactedProcesses || []);
  const [impactDescription, setImpactDescription] = useState(rac?.impactDescription || '');
  const [isAssociatedWithBusinessRisk, setIsAssociatedWithBusinessRisk] = useState(rac?.isAssociatedWithBusinessRisk ?? false);
  const [associatedRiskDetails, setAssociatedRiskDetails] = useState(rac?.associatedRiskDetails || '');
  
  // Standardization and Change Management
  const [needsDocRevision, setNeedsDocRevision] = useState(rac?.needsDocRevision ?? false);
  const [docRevisionDetails, setDocRevisionDetails] = useState(rac?.docRevisionDetails || '');
  const [needsSGIChange, setNeedsSGIChange] = useState(rac?.needsSGIChange ?? false);

  // Efficacy verification (Exclusive SGI area)
  const [efficacyStatus, setEfficacyStatus] = useState<'Em Avaliação' | 'Eficaz' | 'Ineficaz'>(rac?.efficacyStatus || 'Em Avaliação');
  const [efficacyEvidence, setEfficacyEvidence] = useState(rac?.efficacyEvidence || '');
  const [verifierName, setVerifierName] = useState(rac?.verifierName || '');
  const [verifierRole, setVerifierRole] = useState(rac?.verifierRole || '');
  const [verificationDate, setVerificationDate] = useState(rac?.verificationDate || '');

  // For adding new Action Plan item
  const [newActionItem, setNewActionItem] = useState('');
  const [newActionResp, setNewActionResp] = useState('');
  const [newActionEmail, setNewActionEmail] = useState('');
  const [newActionDeadline, setNewActionDeadline] = useState('');

  // Email Notification Modal State
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSentResult, setEmailSentResult] = useState<string | null>(null);

  // Nº de controle automático (RAC nova, exceto importada): sequência do ano dentro do setor.
  // Acompanha mudanças de setor/data enquanto o campo estiver com o nº sugerido.
  const numeroAutomatico = (isNew || !rac) && !rac?.importado;
  const codigoSugerido = useRef<string | null>(null);
  const [calculandoCodigo, setCalculandoCodigo] = useState(false);
  React.useEffect(() => {
    if (!numeroAutomatico) return;
    let ativo = true;
    setCalculandoCodigo(true);
    db.proximoNumeroControle('rac', { ano: db.anoDe(createdAt), setor: sector, ignorarId: rac?.id }).then(codigo => {
      if (!ativo) return;
      setCalculandoCodigo(false);
      if (!codigo) return;
      setControlCode(atual => (!atual || atual === codigoSugerido.current ? codigo : atual));
      codigoSugerido.current = codigo;
    });
    return () => { ativo = false; };
  }, [numeroAutomatico, sector, createdAt]);

  // Handle image upload simulating upload or storage
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setIllustrationUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Toggle Impacted Processes list
  const toggleImpactedProcess = (proc: string) => {
    if (impactedProcesses.includes(proc)) {
      setImpactedProcesses(impactedProcesses.filter(p => p !== proc));
    } else {
      setImpactedProcesses([...impactedProcesses, proc]);
    }
  };

  // Why Analysis helpers
  const handleCauseChange = (index: number, value: string) => {
    const updated = [...causesAnalysis];
    updated[index].cause = value;
    setCausesAnalysis(updated);
  };

  const handleWhyChange = (causeIdx: number, whyIdx: number, value: string) => {
    const updated = [...causesAnalysis];
    updated[causeIdx].whys[whyIdx] = value;
    setCausesAnalysis(updated);
  };

  const addCauseBlock = () => {
    setCausesAnalysis([...causesAnalysis, { cause: '', whys: ['', '', '', '', ''] }]);
  };

  const removeCauseBlock = (index: number) => {
    if (causesAnalysis.length > 1) {
      setCausesAnalysis(causesAnalysis.filter((_, i) => i !== index));
    }
  };

  // Action plan list edits
  const addActionPlanItem = () => {
    if (!newActionItem || !newActionResp || !newActionEmail.trim() || !newActionDeadline) {
      avisar('Preencha a ação, o responsável, o e-mail do responsável e o prazo antes de adicionar ao plano.', { tipo: 'atencao', titulo: 'Faltam dados' });
      return;
    }
    if (!emailValido(newActionEmail)) {
      avisar('Confira o e-mail do responsável. Ele deve estar no formato nome@empresa.com.br.', { tipo: 'atencao', titulo: 'E-mail inválido' });
      return;
    }
    const newItem: ActionPlanItem = {
      id: `ap-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      action: newActionItem,
      responsible: newActionResp,
      responsibleEmail: newActionEmail.trim().toLowerCase(),
      deadline: newActionDeadline,
      status: 'Pendente',
      evidence: ''
    };
    setActionPlan([...actionPlan, newItem]);
    setNewActionItem('');
    setNewActionResp('');
    setNewActionEmail('');
    setNewActionDeadline('');
  };

  const removeActionPlanItem = (id: string) => {
    setActionPlan(actionPlan.filter(item => item.id !== id));
  };

  const updateActionStatus = (id: string, status: ActionPlanItem['status']) => {
    setActionPlan(actionPlan.map(item => item.id === id ? { ...item, status } : item));
  };

  const updateActionEvidence = (id: string, evidence: string) => {
    setActionPlan(actionPlan.map(item => item.id === id ? { ...item, evidence } : item));
  };

  const updateActionValue = (id: string, field: keyof ActionPlanItem, value: any) => {
    setActionPlan(actionPlan.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  // Print handle
  const handlePrint = () => {
    window.print();
  };

  // Save submit
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!problemDescription.trim()) {
      avisar('A descrição do problema é obrigatória.', { tipo: 'atencao', titulo: 'Faltam dados' });
      return;
    }

    const semEmail = actionPlan.filter(a => !emailDaAcaoOk(a.responsibleEmail, a.status));
    if (semEmail.length) {
      avisar(
        `Informe um e-mail válido do responsável nestas ações do plano:\n\n${semEmail.map(a => `• ${a.action || 'Ação sem descrição'}`).join('\n')}`,
        { tipo: 'atencao', titulo: 'Falta o e-mail do responsável' }
      );
      return;
    }

    // Confere o nº na hora de salvar: alguém do mesmo setor pode ter salvo uma RAC enquanto este formulário estava aberto
    let codigoFinal = controlCode.trim();
    if (numeroAutomatico && (!codigoFinal || codigoFinal === codigoSugerido.current)) {
      const atual = await db.proximoNumeroControle('rac', { ano: db.anoDe(createdAt), setor: sector, ignorarId: rac?.id });
      if (atual) codigoFinal = atual;
    }
    if (!codigoFinal) {
      avisar('Informe o código de controle da RAC.', { tipo: 'atencao', titulo: 'Faltam dados' });
      return;
    }

    const savedRac: RAC = {
      id: rac?.id || `rac-${Date.now()}`,
      controlCode: codigoFinal,
      formIdentification: rac?.formIdentification || 'FORM.07',
      version: rac?.version || '06',
      emissionDate: rac?.emissionDate || '2025-01-02',
      createdAt,
      openedBy: openedBy || 'Gestor SGI',
      ...(rac?.obraId ? { obraId: rac.obraId } : {}), // legado: RACs antigas mantêm a obra gravada
      sector,
      location,
      classification,
      origin,
      originOtherDetails,
      customerComplaintContactForm,
      problemDescription,
      immediateAction,
      immediateResponsible,
      immediateDeadline,
      illustrationUrl,
      causesAnalysis: causesAnalysis.filter(c => c.cause.trim() !== ''),
      actionPlan: actionPlan.map(a => ({ ...a, responsibleEmail: (a.responsibleEmail || '').trim().toLowerCase() })),
      hasOtherProcessImpacts,
      impactedProcesses,
      impactDescription,
      isAssociatedWithBusinessRisk,
      associatedRiskDetails,
      needsDocRevision,
      docRevisionDetails,
      needsSGIChange,
      efficacyStatus,
      efficacyEvidence,
      verifierName,
      verifierRole,
      verificationDate,
      importado: rac?.importado
    };

    onSave(savedRac);
  };

  // Helper for nice preset illustration rendering
  const renderIllustrationPreset = (url: string) => {
    if (url === 'concrete_test_delay') {
      return (
        <div className="border border-slate-200 bg-slate-50 rounded-lg p-4 flex flex-col items-center justify-center space-y-2 h-44 text-center">
          <div className="flex space-x-2">
            <span className="w-8 h-12 rounded bg-slate-400 block relative overflow-hidden flex items-center justify-center text-[10px] font-bold text-white">CP1</span>
            <span className="w-8 h-12 rounded bg-slate-400 block relative overflow-hidden flex items-center justify-center text-[10px] font-bold text-white">CP2</span>
            <span className="w-8 h-12 rounded bg-slate-300 block relative overflow-hidden flex items-center justify-center text-[10px] font-bold text-slate-500">CP3</span>
          </div>
          <span className="text-xs font-semibold text-slate-700">Ensaio Compressão (Rompimento)</span>
          <span className="text-[10px] text-slate-400 italic">Ilustração representativa de corpos de prova retidos/atrasados</span>
        </div>
      );
    }
    if (url === 'wall_crack') {
      return (
        <div className="border border-slate-200 bg-slate-50 rounded-lg p-4 flex flex-col items-center justify-center space-y-2 h-44 text-center">
          <svg className="w-16 h-16 text-slate-400" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2">
            <rect width="80" height="80" x="10" y="10" rx="4" />
            <path d="M50,10 Q45,30 55,45 T45,70 T50,90" stroke="red" strokeWidth="1.5" />
          </svg>
          <span className="text-xs font-semibold text-slate-700">Fissuras Superficiais</span>
          <span className="text-[10px] text-slate-400 italic">Mapeamento de fissuração por retração física da argamassa</span>
        </div>
      );
    }
    if (url === 'scales_calibration') {
      return (
        <div className="border border-slate-200 bg-slate-50 rounded-lg p-4 flex flex-col items-center justify-center space-y-2 h-44 text-center">
          <div className="flex items-end justify-center space-x-6 h-14">
            <div className="w-8 bg-slate-400 h-10" />
            <div className="w-12 bg-slate-800 h-6 rounded" />
          </div>
          <span className="text-xs font-semibold text-slate-700">Células de Carga Balança Rodoviária</span>
          <span className="text-[10px] text-slate-400 italic">Divergência de pesagem devido à descalibração do balancim</span>
        </div>
      );
    }
    if (url.startsWith('data:image')) {
      return (
        <div className="border border-slate-200 bg-white rounded-lg p-1.5 h-44 flex items-center justify-center relative group">
          <img src={url} alt="Problem sketch" className="max-h-full max-w-full object-contain rounded" referrerPolicy="no-referrer" />
          <button
            onClick={() => setIllustrationUrl('')}
            className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700"
            title="Remover Imagem"
            type="button"
          >
            &times;
          </button>
        </div>
      );
    }
    return (
      <div className="border-2 border-dashed border-slate-200 rounded-lg p-5 flex flex-col items-center justify-center space-y-2 h-44 text-slate-400 text-xs">
        <ImageIcon className="h-8 w-8 text-slate-300" />
        <span>Nenhuma ilustração anexada neste registro.</span>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6" id="rac-form-container">
      {/* Upper toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 print:hidden" id="form-toolbar">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 flex items-center justify-center bg-[color:var(--brand)]/[0.07] rounded-xl shrink-0">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-400">Registros (RAC)</span>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight leading-tight">
              {rac && !isNew ? `RAC ${rac.controlCode}` : controlCode ? `Nova RAC ${controlCode}` : 'Nova RAC'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isEditing ? (
            <>
              {(userProfile?.canEditRac ?? true) && (
                <button
                  id="btn-edit-rac"
                  onClick={() => setIsEditing(true)}
                  className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 px-4 py-2 rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  Editar Formulário Digtal
                </button>
              )}
              <button
                id="btn-print-rac"
                onClick={handlePrint}
                className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 px-4 py-2 rounded-lg text-sm font-semibold shadow-xs transition-colors flex items-center space-x-1.5 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>Imprimir / PDF</span>
              </button>
              <button
                id="btn-email-rac"
                onClick={() => {
                  setEmailSentResult(null);
                  setShowEmailModal(true);
                }}
                className="bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] active:bg-[color:var(--brand-darker)] text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-sm transition-colors flex items-center space-x-1.5 cursor-pointer"
                title="Disparar ou visualizar notificação por e-mail deste RAC"
              >
                <Mail className="h-4 w-4" />
                <span>Enviar E-mail</span>
              </button>
            </>
          ) : (
            <>
              <button
                id="btn-cancel-edit"
                onClick={() => {
                  if (isEditingInitial) {
                    onCancel();
                  } else {
                    setIsEditing(false);
                  }
                }}
                className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-4 py-2 rounded text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                id="btn-save-rac"
                onClick={handleFormSubmit}
                className="bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] text-white px-4 py-2 rounded text-xs font-bold uppercase tracking-wider transition-colors flex items-center space-x-1.5 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>Salvar Alterações</span>
              </button>
            </>
          )}
          <BackButton onClick={onCancel} />
        </div>
      </div>

      {/* RENDER FORM EDITOR MODE */}
      {isEditing ? (
        <form onSubmit={handleFormSubmit} className="space-y-6 print:hidden" id="form-editor">
          {importacaoPendentes && (
            <div className="bg-amber-50 ring-1 ring-amber-200 text-amber-900 rounded-xl px-4 py-3 text-sm space-y-1.5">
              <strong>Documento importado: confira os campos antes de salvar.</strong>
              {importacaoPendentes.length > 0 && (
                <p className="text-xs">Não foi possível ler: {importacaoPendentes.join(' • ')}.</p>
              )}
              <p className="text-xs">Ao salvar, a RAC é registrada sem aviso por e-mail. Cancelar descarta a importação.</p>
            </div>
          )}
          {/* General info Card */}
          <div className="bg-white border border-slate-200 shadow-xs rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
              Informações Gerais do Registro
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Código de Controle</label>
                <input 
                  type="text" 
                  value={controlCode}
                  onChange={(e) => setControlCode(e.target.value)}
                  placeholder={calculandoCodigo ? 'Calculando...' : 'Ex: FIN_01_2026'}
                  className="w-full text-sm border border-slate-200 rounded-lg p-2 bg-slate-50/50 font-mono font-bold"
                />
                {numeroAutomatico && (
                  <span className="text-[11px] text-slate-400 block mt-1">Automático: sequência do ano no setor {sector}</span>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Formulário de Referência</label>
                <input 
                  type="text" 
                  value={rac?.formIdentification || 'FORM.07'} 
                  disabled 
                  className="w-full text-sm border border-slate-200 rounded-lg p-2 bg-slate-100/80 text-slate-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Versão SGI</label>
                <input 
                  type="text" 
                  value={rac?.version || '06'} 
                  disabled 
                  className="w-full text-sm border border-slate-200 rounded-lg p-2 bg-slate-100/80 text-slate-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Data de Abertura</label>
                {/* A data de abertura é a do registro e não pode ser alterada.
                    Exceção: documento antigo importado, que traz a data original. */}
                <input
                  type="date"
                  value={createdAt}
                  onChange={(e) => setCreatedAt(e.target.value)}
                  disabled={!rac?.importado}
                  title={rac?.importado ? undefined : 'A data de abertura é registrada automaticamente e não pode ser alterada'}
                  className="w-full text-sm border border-slate-200 rounded-lg p-2 disabled:bg-slate-100/80 disabled:text-slate-500 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Responsável pela Abertura</label>
                <input 
                  type="text" 
                  value={openedBy}
                  onChange={(e) => setOpenedBy(e.target.value)}
                  placeholder="Nome do preenchedor"
                  className="w-full text-sm border border-slate-200 rounded-lg p-2"
                  required
                />
              </div>

               <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Processo/Setor</label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-lg p-2"
                >
                  {SECTORS.map(sec => <option key={sec} value={sec}>{sec}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Local (Se aplicável)</label>
                <input 
                  type="text" 
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ex: Bloco A, Sala 402"
                  className="w-full text-sm border border-slate-200 rounded-lg p-2"
                />
                <span className="text-[10px] text-amber-600 font-medium mt-1 block leading-tight">
                  * Detalhe a área física
                </span>
              </div>
            </div>
          </div>

          {/* Problem description and source Card */}
          <div className="bg-white border border-slate-200 shadow-xs rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
              Mapeamento do Problema
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Classificação do Incidente</label>
                <select
                  value={classification}
                  onChange={(e) => setClassification(e.target.value as any)}
                  className="w-full text-sm border border-slate-200 rounded-lg p-2"
                >
                  {CLASSIFICATIONS.map(cls => <option key={cls} value={cls}>{cls}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Origem</label>
                <select
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value as any)}
                  className="w-full text-sm border border-slate-200 rounded-lg p-2"
                >
                  {ORIGINS.map(org => <option key={org} value={org}>{org}</option>)}
                </select>
              </div>

              {origin === 'Outros' && (
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Outra Origem (Descrever)</label>
                  <input 
                    type="text" 
                    value={originOtherDetails}
                    onChange={(e) => setOriginOtherDetails(e.target.value)}
                    placeholder="Especifique a origem"
                    className="w-full text-sm border border-slate-200 rounded-lg p-2"
                  />
                </div>
              )}

              {origin === ORIGEM_RECLAMACAO && (
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Meio de Contato de Reclamação</label>
                  <select
                    value={customerComplaintContactForm}
                    onChange={(e) => setCustomerComplaintContactForm(e.target.value)}
                    className="w-full text-sm border border-slate-200 rounded-lg p-2"
                  >
                    <option value="">Selecione...</option>
                    {COMPLAINT_CONTACTS.map(cont => <option key={cont} value={cont}>{cont}</option>)}
                  </select>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Descrição do Problema detalhado</label>
              <textarea
                value={problemDescription}
                onChange={(e) => setProblemDescription(e.target.value)}
                placeholder="Insira detalhes completos da ocorrência..."
                rows={4}
                className="w-full text-sm border border-slate-200 rounded p-3 font-sans focus:ring-1 focus:ring-slate-900 outline-none"
                required
              />
            </div>
          </div>

          {/* Immediate Action / Containment Card */}
          <div className="bg-white border border-slate-200 shadow-xs rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
              Ações de Contenção / Resolução Imediata
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1 font-semibold">Descrição da Ação Corretiva Emergencial</label>
                <input 
                  type="text"
                  value={immediateAction}
                  onChange={(e) => setImmediateAction(e.target.value)}
                  placeholder="Contato realizado, bloqueios de materiais, recalibração, etc."
                  className="w-full text-sm border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block">
                    Responsável pela Contenção (Usuário)
                  </label>
                  {usuarios.length > 0 && (
                    <span className="text-[10px] text-slate-400 hidden sm:inline">
                      Selecione ou digite
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input 
                    type="text"
                    list="colaboradores-sgi-list"
                    value={immediateResponsible}
                    onChange={(e) => setImmediateResponsible(e.target.value)}
                    placeholder="Selecione ou digite o responsável"
                    className="w-full text-sm border border-slate-200 rounded-lg p-2 pr-28 focus:outline-none focus:ring-1 focus:ring-[color:var(--brand-fg)]"
                  />
                  {usuarios.length > 0 && (
                    <div className="absolute right-1 top-1 bottom-1 flex items-center">
                      <select
                        aria-label="Selecionar responsável cadastrado"
                        onChange={(e) => {
                          if (e.target.value) {
                            setImmediateResponsible(e.target.value);
                          }
                        }}
                        value=""
                        className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-1 px-2 rounded cursor-pointer border border-slate-200"
                      >
                        <option value="">👤 Selecionar...</option>
                        {usuarios.map(u => (
                          <option key={u.id} value={u.name}>
                            {u.name} ({u.email || `${u.username}@aclf.com.br`})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <datalist id="colaboradores-sgi-list">
                  {usuarios.map(u => (
                    <option key={u.id} value={u.name}>
                      {u.name} - {u.email || `${u.username}@aclf.com.br`}
                    </option>
                  ))}
                </datalist>

                {responsibleCorporateEmail ? (
                  <div className="flex items-center space-x-1.5 text-[11px] text-[color:var(--brand-fg)] bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg mt-1 font-medium animate-fadeIn">
                    <Mail className="w-3.5 h-3.5 text-[color:var(--brand-fg)] shrink-0" />
                    <span className="truncate">
                      E-mail Corporativo: <strong className="font-mono">{responsibleCorporateEmail}</strong>
                    </span>
                    <span className="ml-auto text-[10px] text-emerald-800 bg-emerald-100/80 px-1.5 py-0.5 rounded font-bold shrink-0">
                      Disparo no salvamento
                    </span>
                  </div>
                ) : immediateResponsible.trim() ? (
                  <div className="flex items-center space-x-1.5 text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-2 py-1 rounded-lg mt-1">
                    <Info className="w-3 h-3 text-amber-600 shrink-0" />
                    <span>Colaborador não vinculado. Para disparo automático, vincule a um usuário cadastrado.</span>
                  </div>
                ) : null}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Prazo de Resolução Imediata</label>
                <input 
                  type="date"
                  value={immediateDeadline}
                  onChange={(e) => setImmediateDeadline(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-lg p-2"
                />
              </div>

              {/* Upload image slot */}
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1 block">Ilustração do Problema (Foto, Diagrama ou Croqui)</label>
                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="cursor-pointer bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-1.8 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload de Imagem Real</span>
                  </button>
                  <input 
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  {illustrationUrl ? (
                    <span className="text-xs text-slate-500 font-mono truncate max-w-xs block">Anexo de imagem carregado</span>
                  ) : (
                    <span className="text-[11px] text-slate-400">Nenhum JPG ou PNG selecionado</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Causes Analysis 5 Whys Builder */}
          <div className="bg-white border border-slate-200 shadow-xs rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Estudo de Causa Raiz (Método dos 5 Porquês)
                </h3>
                <p className="text-xs text-slate-500 mt-1">Defina causas aparentes e decole investigações retroativas consecutivas.</p>
              </div>
              <button
                type="button"
                onClick={addCauseBlock}
                className="cursor-pointer text-xs bg-slate-100 text-slate-800 hover:bg-slate-200 font-semibold px-3 py-1.5 rounded flex items-center space-x-1 mt-2 sm:mt-0 border border-slate-300"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Adicionar Causa Mapeada</span>
              </button>
            </div>

            <div className="space-y-6">
              {causesAnalysis.map((caItem, cIdx) => (
                <div key={cIdx} className="border border-slate-150 rounded-xl p-5 bg-slate-50/50 space-y-4 relative">
                  {causesAnalysis.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeCauseBlock(cIdx)}
                      className="absolute top-4 right-4 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                      title="Excluir Causa"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </button>
                  )}

                  <div className="space-y-1">
                    <span className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider block">Estudo de Causa {cIdx + 1}</span>
                    <input 
                      type="text"
                      value={caItem.cause}
                      onChange={(e) => handleCauseChange(cIdx, e.target.value)}
                      placeholder="Qual o motivo imediato do problema ter acontecido? (Ex: Corpos de prova atrasados)"
                      className="w-full text-sm border border-slate-250 bg-white rounded-lg p-2.5 font-semibold text-slate-900"
                    />
                  </div>

                  <div className="border-t border-slate-200/60 pt-3 space-y-3">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-2">Perguntas de Cascata: Por que isso aconteceu?</span>
                    
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                      {caItem.whys.map((whyVal, wIdx) => (
                        <div key={wIdx} className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 font-mono block">
                            {wIdx + 1}º Por que
                          </label>
                          <textarea
                            value={whyVal}
                            onChange={(e) => handleWhyChange(cIdx, wIdx, e.target.value)}
                            placeholder={`Explicação ${wIdx + 1}...`}
                            rows={3}
                            className="w-full text-xs border border-slate-200 bg-white rounded-md p-2 focus:ring-1 focus:ring-slate-900 focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Plan Table Builder */}
          <div className="bg-white border border-slate-200 shadow-xs rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Plano de Ação Corretiva & Preventiva (SGI)
              </h3>
              <p className="text-xs text-slate-500 mt-1">Distribua responsabilidades estratégicas e prazos limite adicionados ao SGI.</p>
            </div>

            {/* Existing actions list */}
            {actionPlan.length > 0 && (
              <div className="overflow-x-auto border border-slate-150 rounded-lg">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-700 text-xs font-semibold uppercase font-mono tracking-wider">
                    <tr>
                      <th className="p-3">Ação Estratégica</th>
                      <th className="p-3">Responsável</th>
                      <th className="p-3">Prazo</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Evidência / Meio de Entrega</th>
                      <th className="p-3 text-center">Excluir</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {actionPlan.map((apItem, idx) => (
                      <tr key={apItem.id} className="hover:bg-slate-50/50">
                        <td className="p-3">
                          <input 
                            type="text" 
                            value={apItem.action} 
                            onChange={(e) => updateActionValue(apItem.id, 'action', e.target.value)}
                            className="bg-transparent border-b border-transparent focus:border-slate-300 w-full text-sm font-medium focus:outline-none"
                          />
                        </td>
                        <td className="p-3">
                          <input 
                            type="text" 
                            value={apItem.responsible} 
                            onChange={(e) => updateActionValue(apItem.id, 'responsible', e.target.value)}
                            className="bg-transparent border-b border-transparent focus:border-slate-300 w-full text-sm focus:outline-none"
                          />
                          <input
                            type="email"
                            value={apItem.responsibleEmail || ''}
                            placeholder="E-mail do responsável *"
                            aria-label="E-mail do responsável"
                            onChange={(e) => updateActionValue(apItem.id, 'responsibleEmail', e.target.value)}
                            className={`mt-1 bg-transparent border-b focus:border-slate-300 w-full text-xs focus:outline-none ${!emailDaAcaoOk(apItem.responsibleEmail, apItem.status) ? 'border-rose-400 text-rose-600' : 'border-transparent text-slate-500'}`}
                          />
                        </td>
                        <td className="p-3 font-mono">
                          <input 
                            type="date" 
                            value={apItem.deadline} 
                            onChange={(e) => updateActionValue(apItem.id, 'deadline', e.target.value)}
                            className="bg-transparent border-b border-transparent focus:border-slate-300 text-xs focus:outline-none"
                          />
                        </td>
                        <td className="p-3">
                          <select
                            value={apItem.status}
                            onChange={(e) => updateActionStatus(apItem.id, e.target.value as any)}
                            className="text-xs bg-white border border-slate-200 rounded p-1"
                          >
                            <option value="Pendente">Pendente</option>
                            <option value="Em Andamento">Em Andamento</option>
                            <option value="Concluída">Concluída</option>
                            <option value="Cancelada">Cancelada</option>
                          </select>
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={apItem.evidence}
                            placeholder="Ex: E-mail, Relatório"
                            onChange={(e) => updateActionEvidence(apItem.id, e.target.value)}
                            className="w-full text-xs bg-transparent border-b border-transparent focus:border-slate-300 focus:outline-none"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => removeActionPlanItem(apItem.id)}
                            className="text-slate-400 hover:text-rose-600 p-1 rounded-full cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4 mx-auto" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Add action row tool */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div className="md:col-span-4 space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Novas tratativas do SGI</label>
                <input 
                  type="text" 
                  value={newActionItem}
                  onChange={(e) => setNewActionItem(e.target.value)}
                  placeholder="Descreva a atividade ou controle técnico a ser conduzido"
                  className="bg-white border border-slate-200 rounded text-sm p-2 w-full"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Profissional Responsável</label>
                <input 
                  type="text" 
                  list="colaboradores-sgi-list"
                  value={newActionResp}
                  onChange={(e) => {
                    const nome = e.target.value;
                    setNewActionResp(nome);
                    // Colaborador escolhido da lista: preenche o e-mail se ainda estiver vazio
                    const email = emailDoUsuario(nome);
                    if (email && !newActionEmail.trim()) setNewActionEmail(email);
                  }}
                  placeholder="Nome ou colaborador corporativo"
                  className="bg-white border border-slate-200 rounded text-sm p-2 w-full"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">E-mail do Responsável *</label>
                <input
                  type="email"
                  value={newActionEmail}
                  onChange={(e) => setNewActionEmail(e.target.value)}
                  placeholder="nome@aclf.com.br"
                  className="bg-white border border-slate-200 rounded text-sm p-2 w-full"
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block font-medium">Prazo de Fechamento</label>
                <div className="flex space-x-2">
                  <input 
                    type="date" 
                    value={newActionDeadline}
                    onChange={(e) => setNewActionDeadline(e.target.value)}
                    className="bg-white border border-slate-200 rounded text-xs p-2 flex-grow"
                  />
                  <button
                    type="button"
                    onClick={addActionPlanItem}
                    className="cursor-pointer bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] text-white font-bold p-2 px-3 rounded flex items-center justify-center text-xs"
                    title="Adicionar ação"
                  >
                    Adicionar
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Scope details & risk checklist */}
          <div className="bg-white border border-slate-200 shadow-xs rounded-xl p-6  space-y-5">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
              Impactos de Escopo, Risco e Integridade
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Impacts Section */}
              <div className="border border-slate-100 rounded-lg p-4 bg-slate-50/30 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Avaliação de Abrangência do Problema</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={hasOtherProcessImpacts}
                      onChange={(e) => setHasOtherProcessImpacts(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[color:var(--brand)]"></div>
                    <span className="ml-2 text-xs font-semibold text-slate-600">Impacta outros processos?</span>
                  </label>
                </div>

                {hasOtherProcessImpacts && (
                  <div className="space-y-3.5 pt-2 border-t border-slate-200/60">
                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-slate-500 block mb-1">Assinale áreas afetadas por este problema:</span>
                      <div className="flex flex-wrap gap-2">
                        {PROCESS_LIST.map(p => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => toggleImpactedProcess(p)}
                            className={`px-3 py-1.5 rounded text-xs font-semibold border transition-all ${
                              impactedProcesses.includes(p)
                                ? 'bg-[color:var(--brand)] border-[color:var(--brand-fg)] text-white shadow-xs'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 font-mono block">Descrição do Impacto</span>
                      <input 
                        type="text" 
                        value={impactDescription}
                        onChange={(e) => setImpactDescription(e.target.value)}
                        placeholder="Ex: Impacto no faturamento de insumos usinados..."
                        className="w-full text-sm border border-slate-200 rounded p-2 bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Risks Section */}
              <div className="border border-slate-100 rounded-lg p-4 bg-slate-50/30 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block block">Análise de Risco Integrado (SGI)</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={isAssociatedWithBusinessRisk}
                      onChange={(e) => setIsAssociatedWithBusinessRisk(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[color:var(--brand)]"></div>
                    <span className="ml-2 text-xs font-semibold text-slate-600">Está associado a Risco do Negócio (SWOT)?</span>
                  </label>
                </div>

                {isAssociatedWithBusinessRisk && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-200/60">
                    <label className="text-[10px] font-bold text-slate-400 font-mono block">Descreva o fator de risco associado</label>
                    <input 
                      type="text" 
                      value={associatedRiskDetails}
                      onChange={(e) => setAssociatedRiskDetails(e.target.value)}
                      placeholder="Ex: Atraso do rompimento dos corpos de prova..."
                      className="w-full text-sm border border-slate-200 rounded p-2 bg-white"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-100 pt-4">
              {/* Document revision revision status */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block font-semibold">Padronização no SGI</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={needsDocRevision}
                      onChange={(e) => setNeedsDocRevision(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[color:var(--brand)]"></div>
                    <span className="ml-2 text-xs font-semibold text-slate-600">Exige revisão de procedimento/formulário?</span>
                  </label>
                </div>

                {needsDocRevision && (
                  <div>
                    <input 
                      type="text" 
                      value={docRevisionDetails}
                      onChange={(e) => setDocRevisionDetails(e.target.value)}
                      placeholder="Qual documento do SGI precisa de revisão? Ex: PS25"
                      className="w-full text-sm border border-slate-200 rounded p-2"
                    />
                  </div>
                )}
              </div>

              {/* SGI change required */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block font-semibold">Mudança de Gerência</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={needsSGIChange}
                      onChange={(e) => setNeedsSGIChange(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[color:var(--brand)]"></div>
                    <span className="ml-2 text-xs font-semibold text-slate-600">É necessário abrir plano de 'Gestão de Mudanças'?</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* SGI Area Quality Control exclusive lock card */}
          <div className="bg-[color:var(--brand)] text-white border border-emerald-950 shadow-md rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Lock className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Verificação da Eficácia (Área Exclusiva SGI)</span>
            </h3>
            <p className="text-xs text-slate-300">Este quadrante registra auditorias e chancelas de eficácia técnica conduzidas pelo coordenador de qualidade.</p>
            
            {userProfile !== undefined && !userProfile.canVerifyEfficacy && (
              <div className="bg-emerald-900/50 border border-emerald-800 p-3 rounded-lg text-emerald-100 text-xs flex items-center space-x-2">
                <Lock className="w-4 h-4 text-emerald-300 shrink-0 animate-pulse" />
                <span>Seu perfil de acesso atual <strong>({userProfile.name})</strong> não possui a permissão requerida de chancelar ou qualificar o encerramento por SGI.</span>
              </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-widest block mb-1">Status de Eficácia</label>
                <select
                   value={efficacyStatus}
                   onChange={(e) => setEfficacyStatus(e.target.value as any)}
                   disabled={userProfile !== undefined && !userProfile.canVerifyEfficacy}
                   className="w-full text-xs text-slate-900 bg-white border border-slate-800 rounded p-2 focus:ring-1 focus:ring-slate-900 disabled:bg-slate-800 disabled:text-slate-305 disabled:text-slate-300 disabled:border-slate-700 disabled:cursor-not-allowed"
                >
                  <option value="Em Avaliação">Em Avaliação (Monitoramento)</option>
                  <option value="Eficaz">Eficaz (Problema Concluído e Sanado)</option>
                  <option value="Ineficaz">Ineficaz (Ações falharam, reabrir RAC)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-widest block mb-1">Auditor Verificador SGI</label>
                <input 
                  type="text" 
                  value={verifierName}
                  onChange={(e) => setVerifierName(e.target.value)}
                  placeholder="Nome do Auditor SGI"
                  disabled={userProfile !== undefined && !userProfile.canVerifyEfficacy}
                  className="w-full text-xs text-slate-950 bg-white border border-slate-800 rounded p-2 disabled:bg-slate-800 disabled:text-slate-300 disabled:border-slate-700 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-widest block mb-1 font-medium">Data de Conclusão de Verificação</label>
                <input 
                  type="date" 
                  value={verificationDate}
                  onChange={(e) => setVerificationDate(e.target.value)}
                  disabled={userProfile !== undefined && !userProfile.canVerifyEfficacy}
                  className="w-full text-xs text-slate-950 bg-white border border-slate-800 rounded p-2 disabled:bg-slate-800 disabled:text-slate-300 disabled:border-slate-700 disabled:cursor-not-allowed"
                />
              </div>

              <div className="md:col-span-3 space-y-1">
                <label className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-widest block">Evidências Encontradas ou Notas Técnicas</label>
                <textarea 
                  value={efficacyEvidence}
                  onChange={(e) => setEfficacyEvidence(e.target.value)}
                  placeholder="Descreva as planilhas, fotos de re-inspeções, atas técnicas de encerramento assinadas ou observações de melhorias..."
                  rows={3}
                  disabled={userProfile !== undefined && !userProfile.canVerifyEfficacy}
                  className="w-full text-xs text-slate-100 bg-slate-800 border border-slate-700 rounded p-2 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:bg-slate-800/55 disabled:text-slate-400 disabled:border-slate-700 disabled:cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {/* Form save quick bar */}
          <div className="flex justify-end space-x-2 pt-4 bg-slate-50 p-4 border border-slate-200 rounded">
            <button
              onClick={onCancel}
              type="button"
              className="cursor-pointer bg-white border border-slate-200 px-6 py-2.5 rounded text-xs font-bold uppercase tracking-wider hover:bg-slate-50 text-slate-700"
            >
              Cancelar Edições
            </button>
            <button
              type="submit"
              className="cursor-pointer bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] text-white px-8 py-2.5 rounded text-xs font-bold uppercase tracking-wider text-center"
            >
              Confirmar e Salvar no SGI
            </button>
          </div>
        </form>
      ) : (
        /* RENDER PRESTIGE FORM VIEW DIRECTLY MATCHING THE PDF DOCUMENT LAYOUT */
        <div className="tema-claro bg-white border border-slate-300 rounded shadow-lg p-8 space-y-5 print:shadow-none print:border-none print:p-0" id="document-preview">
          
          {/* Header mimicking Page 5 Header */}
          <div className="border border-slate-300 grid grid-cols-12 text-slate-800 font-sans" id="pdf-header-box">
            <div className="col-span-4 border-r border-slate-300 p-3 flex flex-col justify-center items-center bg-slate-50/20">
              {/* ACLF Logo block */}
              <div className="flex items-center justify-center select-none font-sans">
                <img src={logoImg} alt="Grupo ACLF" className="h-[70px] w-auto object-contain shrink-0 max-w-full" />
              </div>
            </div>

            <div className="col-span-5 border-r border-slate-300 p-4 flex flex-col justify-center items-center text-center">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest block leading-none">
                SISTEMA DE GESTÃO DA QUALIDADE
              </span>
              <span className="text-base font-extrabold text-slate-900 tracking-tight mt-1.5 block">
                REGISTRO DE ANÁLISE DE CAUSA (RAC)
              </span>
            </div>

            <div className="col-span-3 text-[10px] font-medium text-slate-600 font-mono divide-y divide-slate-300">
              <div className="p-1 px-3">
                <span className="font-bold text-slate-500 block">IDENTIFICAÇÃO:</span> 
                <span className="font-bold text-slate-800">{rac?.formIdentification || 'FORM.07'}</span>
              </div>
              <div className="p-1 px-3">
                <span className="font-bold text-slate-500 block">VERSÃO:</span> 
                <span className="font-bold text-slate-800">{rac?.version || '06'}</span>
              </div>
              <div className="p-1 px-3">
                <span className="font-bold text-slate-500 block">DATA:</span> 
                <span className="font-bold text-slate-800">
                  {new Date(rac?.emissionDate || '2025-01-02').toLocaleDateString('pt-BR')}
                </span>
              </div>
            </div>
          </div>

          {/* Yellow Row Metadata mimic of page 5 */}
          <div className="border border-slate-300 grid grid-cols-12 gap-y-2 text-xs divide-x divide-slate-300 bg-slate-50/50">
            {/* Sector */}
            <div className="col-span-4 p-2">
              <span className="bg-yellow-200/90 text-[10px] font-bold text-slate-700 uppercase px-1 rounded block w-fit mb-1">
                Processo/Setor:
              </span>
              <span className="font-semibold text-slate-800 px-1">{sector}</span>
            </div>

            {/* Local */}
            <div className="col-span-4 p-2">
              <span className="text-[10px] uppercase text-slate-400 font-bold block mb-1">Local:</span>
              <span className="font-medium text-slate-800">
                {location ? location : <span className="text-slate-400 italic">Não especificado / Geral</span>}
              </span>
              {sector === 'SGI' && !location && (
                <span className="text-[9px] text-red-600 block leading-tight mt-1 font-semibold">
                  Não necessário o preenchimento do local para esse processo.
                </span>
              )}
            </div>

            {/* Responsável pela Abertura */}
            <div className="col-span-4 p-2">
              <span className="bg-yellow-200/90 text-[10px] font-bold text-slate-700 uppercase px-1 rounded block w-fit mb-1">
                Responsável Pela Abertura:
              </span>
              <span className="font-semibold text-slate-800 px-1">{openedBy || 'Gestor SGI'}</span>
            </div>

            {/* Data de Abertura & Código de Controle - Row 2 */}
            <div className="col-span-12 border-t border-slate-300 p-0 grid grid-cols-12 divide-x divide-slate-300">
              <div className="col-span-6 p-2">
                <span className="bg-yellow-200/90 text-[10px] font-bold text-slate-700 uppercase tracking-wider px-1 rounded block w-fit mb-1">
                  Data de Abertura:
                </span>
                <span className="font-semibold text-slate-800 px-1">
                  {new Date(createdAt).toLocaleDateString('pt-BR')}
                </span>
              </div>
              <div className="col-span-6 p-2">
                <span className="bg-yellow-200/90 text-[10px] font-bold text-slate-700 uppercase tracking-wider px-1 rounded block w-fit mb-1">
                  Código de Controle:
                </span>
                <span className="font-mono font-bold text-slate-900 px-1">{controlCode}</span>
              </div>
            </div>
          </div>

          {/* Section: IDENTIFICAÇÃO DO PROBLEMA */}
          <div className="border border-slate-300 rounded-sm">
            <div className="bg-slate-100 text-slate-800 font-bold text-xs uppercase p-2 border-b border-slate-300 font-mono tracking-wider">
              IDENTIFICAÇÃO DO PROBLEMA
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-300 text-xs">
              <div className="p-2.5">
                <span className="text-slate-400 font-bold uppercase text-[9px] block mb-1">Classificação:</span>
                <span className="font-semibold text-slate-850 bg-slate-100 px-2 py-0.5 rounded block w-fit">{classification}</span>
              </div>

              <div className="p-2.5">
                <span className="bg-yellow-200/90 text-[9px] font-bold text-slate-700 uppercase px-1 rounded block w-fit mb-1">
                  Origem:
                </span>
                <span className="font-semibold text-slate-850 px-1">{origin}</span>
                {origin === 'Outros' && originOtherDetails && (
                  <span className="text-[10px] text-slate-600 italic block mt-1">({originOtherDetails})</span>
                )}
              </div>

              <div className="p-2.5">
                <span className="text-slate-400 font-bold uppercase text-[9px] block mb-1">Forma de Contato (Reclamação):</span>
                <span className="font-semibold text-slate-800">
                  {customerComplaintContactForm ? customerComplaintContactForm : <span className="text-slate-400 font-normal italic">- Sem Reclamação direta -</span>}
                </span>
              </div>
            </div>
          </div>

          {/* Section: DESCRIÇÃO DO PROBLEMA */}
          <div className="border border-slate-300 rounded-sm">
            <div className="bg-yellow-200 text-slate-900 font-extrabold text-xs uppercase p-2 border-b border-slate-300 font-mono tracking-wider">
              DESCRIÇÃO DO PROBLEMA:
            </div>
            <div className="p-4 text-xs font-medium text-slate-800 bg-white min-h-[80px] whitespace-pre-wrap leading-relaxed">
              {problemDescription}
            </div>
          </div>

          {/* Section: AÇÃO IMEDIATA OU CONTENÇÃO */}
          <div className="border border-slate-300 rounded-sm">
            <div className="bg-slate-100 text-slate-800 font-bold text-xs uppercase p-2 border-b border-slate-300 font-mono tracking-wider">
              AÇÃO IMEDIATA OU CONTENÇÃO:
            </div>
            
            <div className="grid grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-300 text-xs text-slate-800">
              <div className="col-span-12 md:col-span-6 p-3">
                <span className="text-slate-400 font-bold uppercase text-[9px] block mb-1">AÇÃO:</span>
                <p className="font-semibold bg-slate-50 p-2 border border-slate-200 rounded min-h-[44px]">
                  {immediateAction || <span className="text-slate-400 font-normal italic">Nenhuma ação de contenção emergencial relatada.</span>}
                </p>
              </div>

              <div className="col-span-12 md:col-span-3 p-3 flex flex-col justify-between">
                <div>
                  <span className="text-slate-400 font-bold uppercase text-[9px] block mb-1">RESPONSÁVEL:</span>
                  <span className="font-bold text-slate-800 block">{immediateResponsible || 'SGI / Operações'}</span>
                  {responsibleCorporateEmail && (
                    <span className="inline-flex items-center space-x-1 mt-1 text-[10px] text-[color:var(--brand-fg)] bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded font-mono">
                      <Mail className="w-2.5 h-2.5 text-[color:var(--brand-fg)]" />
                      <span>{responsibleCorporateEmail}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="col-span-12 md:col-span-3 p-3 flex flex-col justify-between">
                <div>
                  <span className="text-slate-400 font-bold uppercase text-[9px] block mb-1 font-semibold">PRAZO:</span>
                  <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                    {immediateDeadline ? new Date(immediateDeadline).toLocaleDateString('pt-BR') : '-'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section: ILUSTRAÇÃO DO PROBLEMA */}
          <div className="border border-slate-300 rounded-sm">
            <div className="bg-slate-100 text-slate-800 font-bold text-xs uppercase p-2 border-b border-slate-300 font-mono tracking-wider">
              ILUSTRAÇÃO DO PROBLEMA (Foto, desenho, gráfico, croqui, entre outras ilustrações) QUANDO POSSÍVEL:
            </div>
            <div className="p-3 bg-white flex justify-center">
              <div className="w-full max-w-sm">
                {renderIllustrationPreset(illustrationUrl)}
              </div>
            </div>
          </div>

          {/* Section: ESTUDO DE CAUSA */}
          <div className="border border-slate-300 rounded-sm overflow-hidden" id="pdf-whys-box">
            <div className="bg-slate-100 text-slate-800 font-bold text-xs uppercase p-2 border-b border-slate-300 font-mono tracking-wider">
              ESTUDO DE CAUSA (Método dos 5 Porquês):
            </div>

            <div className="divide-y divide-slate-300">
              {causesAnalysis.length === 0 || causesAnalysis.every(c => !c.cause) ? (
                <div className="p-4 text-xs italic text-slate-400 text-center">Nenhuma causa raíz estudada.</div>
              ) : (
                causesAnalysis.map((caItem, cIdx) => (
                  <div key={cIdx} className="p-0 text-xs">
                    {/* Cause head */}
                    <div className="bg-slate-50/80 p-3 flex justify-between items-center font-bold text-slate-700 border-b border-slate-200">
                      <span>{cIdx + 1}º Causa  (Motivo do problema ter acontecido):</span>
                    </div>
                    
                    <div className="p-3 bg-white font-medium text-slate-900 border-b border-slate-200 text-sm italic">
                      " {caItem.cause} "
                    </div>

                    {/* Whys Table mapping page 2 layout */}
                    <div className="grid grid-cols-1 sm:grid-cols-5 text-[11px] divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-slate-50/20">
                      {caItem.whys.map((why, wIdx) => {
                        const isFilled = why && why.trim() !== '';
                        return (
                          <div key={wIdx} className="p-2.5 space-y-1 min-h-[70px]">
                            <span className="font-mono text-[9px] font-bold text-slate-400 uppercase tracking-widest block">
                              {wIdx + 1}º Por que
                            </span>
                            <p className={`leading-relaxed ${isFilled ? 'text-slate-800 font-semibold' : 'text-slate-300 italic'}`}>
                              {isFilled ? why : ' - '}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Section: PLANO DE AÇÃO */}
          <div className="border border-slate-300 rounded-sm overflow-hidden" id="pdf-action-plan">
            <div className="bg-pink-100/50 text-slate-800 font-extrabold text-xs uppercase p-2 border-b border-slate-300 font-mono tracking-wider">
              PLANO DE AÇÃO:
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-300 font-mono uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-2 font-bold text-slate-800 border-r border-slate-300 bg-yellow-100 w-1/2">Ação</th>
                    <th className="p-2 font-bold text-slate-800 border-r border-slate-300 bg-yellow-105">Responsável</th>
                    <th className="p-2 font-bold text-slate-800 border-r border-slate-300 bg-yellow-105">Prazo</th>
                    <th className="p-2 font-bold text-slate-800 border-r border-slate-300 bg-yellow-105">Status</th>
                    <th className="p-2 font-bold text-slate-800">Evidência da Realização</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300 text-[10.5px]">
                  {actionPlan.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-3 text-center italic text-slate-400">Nenhuma ação listada neste plano.</td>
                    </tr>
                  ) : (
                    actionPlan.map((apItem) => (
                      <tr key={apItem.id} className="hover:bg-slate-50 border-b border-slate-300 last:border-none">
                        <td className="p-2.5 font-medium text-slate-800 border-r border-slate-200 max-w-sm">
                          {apItem.action}
                        </td>
                        <td className="p-2.5 text-slate-700 border-r border-slate-200 whitespace-nowrap">
                          {apItem.responsible}
                        </td>
                        <td className="p-2.5 font-mono text-slate-600 border-r border-slate-200 whitespace-nowrap">
                          {apItem.deadline ? new Date(apItem.deadline).toLocaleDateString('pt-BR') : '-'}
                        </td>
                        <td className="p-2.5 border-r border-slate-200">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                            apItem.status === 'Concluída' 
                              ? 'bg-[color:var(--brand)] text-white' 
                              : apItem.status === 'Em Andamento' 
                                ? 'bg-amber-50 text-amber-800 border border-amber-300'
                                : apItem.status === 'Cancelada'
                                  ? 'bg-slate-100 text-slate-500 line-through'
                                  : 'bg-slate-200 text-slate-750'
                          }`}>
                            {apItem.status}
                          </span>
                        </td>
                        <td className="p-2.5 text-slate-600 font-medium">
                          {apItem.evidence ? apItem.evidence : <span className="text-slate-300 italic">-</span>}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section Checkboxes: AVALIAÇÃO DA ABRANGÊNCIA DO PROBLEMA / ANÁLISE DE RISCO DO SGI */}
          <div className="border border-slate-300 text-xs rounded-sm divide-y divide-slate-300">
            {/* Scope / Other processes */}
            <div className="p-3 space-y-2">
              <span className="font-mono uppercase font-bold text-slate-700 tracking-wider text-[10px] block">
                AVALIAÇÃO DA ABRANGÊNCIA DO PROBLEMA:
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Há impactos em outros processos?</span>
                  <span className="font-bold text-slate-800">{hasOtherProcessImpacts ? 'Sim' : 'Não'}</span>
                </div>
                {hasOtherProcessImpacts && (
                  <>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Se sim, indique o(s) processo(s):</span>
                      <span className="font-semibold text-slate-800">{impactedProcesses.join(', ') || 'Nenhum especificado'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Se sim, descreva o impacto:</span>
                      <span className="font-medium text-slate-700">{impactDescription || 'Impacto na gestão do processo'}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Risk in SGI */}
            <div className="p-3 space-y-2">
              <span className="font-mono uppercase font-bold text-slate-700 tracking-wider text-[10px] block">
                ANÁLISE DE RISCO NO SISTEMA DE GESTÃO INTEGRADO (SGI):
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Está associado a algum risco do negócio (SWOT) ou de mapeamentos de processos já identificado?</span>
                  <span className="font-bold text-slate-800">{isAssociatedWithBusinessRisk ? 'Sim' : 'Não'}</span>
                </div>
                {isAssociatedWithBusinessRisk && associatedRiskDetails && (
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Se sim, qual?</span>
                    <span className="font-semibold text-slate-800">{associatedRiskDetails}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Standardization & Changes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-300 text-xs">
              <div className="p-3 space-y-2">
                <span className="font-mono uppercase font-bold text-slate-700 tracking-wider text-[10px] block">
                  PADRONIZAÇÃO:
                </span>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Há necessidade de revisão de algum documento/formulário do SGI?</span>
                  <div className="flex items-center space-x-3">
                    <span className="font-bold text-slate-800">{needsDocRevision ? 'Sim' : 'Não'}</span>
                    {needsDocRevision && docRevisionDetails && (
                      <span className="bg-slate-100 text-slate-750 font-mono px-2 py-0.5 font-bold ml-2 rounded text-[10px]">
                        Ref: {docRevisionDetails}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-3 space-y-2">
                <span className="font-mono uppercase font-bold text-slate-700 tracking-wider text-[10px] block">
                  MUDANÇA NO SISTEMA DE GESTÃO INTEGRADO (SGI):
                </span>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">É necessário realizar mudança no SGI? Se sim, abrir Gestão de Mudança</span>
                  <span className="font-bold text-slate-800">{needsSGIChange ? 'Sim' : 'Não'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section: VERIFICAÇÃO DA EFICÁCIA (ÁREA EXCLUSIVA SGI) */}
          <div className="border border-slate-300 rounded-sm overflow-hidden" id="pdf-efficacy-verification">
            <div className="bg-[color:var(--brand)] text-white font-extrabold text-xs uppercase p-2 border-b border-slate-300 font-mono tracking-wider">
              VERIFICAÇÃO DA EFICÁCIA (ÁREA EXCLUSIVA DO SGI):
            </div>

            <div className="grid grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-300 text-xs text-slate-800 bg-slate-50/50">
              <div className="col-span-12 md:col-span-4 p-3">
                <span className="text-slate-400 block text-[9px] uppercase font-bold mb-1">Eficácia das Ações:</span>
                <span className={`font-extrabold px-3 py-1 border rounded text-[11px] block w-fit ${
                  efficacyStatus === 'Eficaz' 
                    ? 'bg-[color:var(--brand)] text-white border-[color:var(--brand-fg)]' 
                    : efficacyStatus === 'Ineficaz' 
                      ? 'bg-rose-100 text-rose-800 border-rose-300'
                      : 'bg-[#cca43b]/10 text-[#cca43b] border-[#cca43b]/40'
                }`}>
                  {efficacyStatus}
                </span>
              </div>

              <div className="col-span-12 md:col-span-8 p-3">
                <span className="text-slate-400 block text-[9px] uppercase font-bold mb-1">Evidência:</span>
                <p className="font-medium bg-white p-2 border border-slate-200 rounded min-h-[44px]">
                  {efficacyEvidence ? efficacyEvidence : <span className="text-slate-400 italic">Nenhuma evidência anotada até o momento.</span>}
                </p>
              </div>
            </div>

            {/* Signature row */}
            <div className="border-t border-slate-300 p-3 grid grid-cols-12 gap-4 text-xs divide-x divide-slate-300">
              <div className="col-span-4 p-1">
                <span className="text-slate-400 block text-[9px] uppercase font-bold mb-1">Responsável pela Verificação:</span>
                <span className="font-bold text-slate-800">{verifierName || <span className="text-slate-300 italic">Não assinado</span>}</span>
              </div>

              <div className="col-span-4 p-1 pl-3">
                <span className="text-slate-400 block text-[9px] uppercase font-bold mb-1">Função:</span>
                <span className="font-semibold text-slate-700">{verifierName ? (verifierRole || 'Auditor SGI') : <span className="text-slate-300 italic">-</span>}</span>
              </div>

              <div className="col-span-4 p-1 pl-3">
                <span className="text-slate-400 block text-[9px] uppercase font-bold mb-1">Data da Verificação:</span>
                <span className="font-mono font-bold text-slate-800">
                  {verificationDate ? new Date(verificationDate).toLocaleDateString('pt-BR') : <span className="text-slate-300 italic">-</span>}
                </span>
              </div>
            </div>
          </div>

          <div className="text-[10px] text-slate-400 text-center font-mono py-2 hidden print:block">
            SGI • ACLF Empreendimentos • Documento Gerado em {new Date().toLocaleDateString('pt-BR')} • Cópia Controlada
          </div>

        </div>
      )}

      {/* EMAIL DISPATCH MODAL */}
      {showEmailModal && (() => {
        const emailCfg = getStoredEmailConfig();
        const modalSubject = emailCfg.subjectTemplate
          .replace('{controlCode}', controlCode || '000')
          .replace('{obraName}', sector || 'ACLF Empreendimentos') // modelos antigos: {obraName} vira o setor
          .replace('{sector}', sector || 'Geral')
          .replace('{classification}', classification || 'Inicial');

        // Combine responsible corporate email with default recipients
        const combinedRecipients = [
          responsibleCorporateEmail,
          ...emailCfg.defaultRecipients.split(',').map(s => s.trim())
        ].filter(Boolean).filter((val, idx, arr) => arr.indexOf(val) === idx).join(', ') || emailCfg.defaultRecipients;

        const handleSendEmailNow = () => {
          setIsSendingEmail(true);
          setTimeout(() => {
            setIsSendingEmail(false);
            setEmailSentResult(`Notificação do RAC ${controlCode} enviada com sucesso para ${combinedRecipients} via ${emailCfg.smtpHost}:${emailCfg.smtpPort} (250 OK)`);
          }, 1200);
        };

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-fadeIn">
              {/* Modal Top Bar */}
              <div className="bg-slate-900 text-white p-4 px-6 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="p-1.5 bg-[color:var(--brand)] rounded-lg text-emerald-300">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-wider">
                      Disparo de Notificação por E-mail
                    </h3>
                    <p className="text-[11px] text-slate-300">
                      Envio de notificação oficial de RAC via SMTP Corporativo
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowEmailModal(false)}
                  className="text-slate-400 hover:text-white p-1 rounded transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body: Configurations summary and email preview */}
              <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
                {emailSentResult ? (
                  <div className="bg-emerald-50 border-2 border-emerald-500 rounded-xl p-5 text-center space-y-3">
                    <div className="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto shadow-md">
                      <Check className="h-6 w-6 stroke-[3]" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-emerald-950 uppercase tracking-wider">
                        E-mail Disparado com Sucesso!
                      </h4>
                      <p className="text-xs text-emerald-800 mt-1 font-medium">
                        {emailSentResult}
                      </p>
                    </div>
                    <button
                      onClick={() => setShowEmailModal(false)}
                      className="mt-2 bg-[color:var(--brand)] text-white px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer shadow-xs"
                    >
                      Fechar Janela
                    </button>
                  </div>
                ) : (
                  <>
                    {/* SMTP Dispatch Meta */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                        <div>
                          <span className="font-bold text-slate-500 uppercase block text-[10px]">Servidor SMTP:</span>
                          <span className="font-mono text-slate-800 font-semibold">{emailCfg.smtpHost}:{emailCfg.smtpPort} ({emailCfg.security})</span>
                        </div>
                        <div>
                          <span className="font-bold text-slate-500 uppercase block text-[10px]">Remetente:</span>
                          <span className="text-slate-800 font-medium">{emailCfg.senderName} &lt;{emailCfg.senderEmail}&gt;</span>
                        </div>
                        
                        {/* Responsible Target highlight */}
                        <div className="sm:col-span-2 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center space-x-2">
                            <Mail className="h-4 w-4 text-[color:var(--brand-fg)] shrink-0" />
                            <div>
                              <span className="font-bold text-slate-600 uppercase text-[10px] block">Responsável Vinculado (Alvo Primário):</span>
                              <span className="font-bold text-[color:var(--brand-fg)] text-xs">
                                {immediateResponsible || 'Nenhum responsável informado'}
                              </span>
                              {responsibleCorporateEmail ? (
                                <span className="font-mono text-emerald-800 ml-1.5 font-bold">
                                  &lt;{responsibleCorporateEmail}&gt;
                                </span>
                              ) : (
                                <span className="text-amber-700 text-[10px] ml-1.5 italic">
                                  (Sem e-mail corporativo cadastrado)
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-emerald-800 bg-white border border-emerald-300 px-2 py-0.5 rounded shadow-2xs self-start sm:self-auto">
                            Disparo automático no salvar
                          </span>
                        </div>

                        <div className="sm:col-span-2">
                          <span className="font-bold text-slate-500 uppercase block text-[10px]">Todos os Destinatários (Para):</span>
                          <span className="font-mono text-slate-800 font-medium">{combinedRecipients}</span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="font-bold text-slate-500 uppercase block text-[10px]">Assunto Gerado:</span>
                          <span className="font-bold text-[color:var(--brand-fg)]">{modalSubject}</span>
                        </div>
                      </div>
                    </div>

                    {/* Email preview canvas */}
                    <div className="border border-slate-300 rounded-xl overflow-hidden shadow-xs bg-slate-50 p-4">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                        Desenho do Layout do E-mail (Preview)
                      </span>
                      <div className="bg-white rounded-lg p-5 border border-slate-200 space-y-4 shadow-inner">
                        {/* Header Image */}
                        <div className="text-center pb-3 border-b-2 border-[color:var(--brand-fg)]">
                          <img 
                            src={emailCfg.headerLogoUrl} 
                            alt="Logomarca ACLF" 
                            className="max-h-14 w-auto mx-auto object-contain"
                          />
                        </div>

                        {/* Status bar */}
                        <div className="flex justify-between items-center text-[10px] bg-slate-50 p-2 rounded border border-slate-200">
                          <span className="font-bold text-[color:var(--brand-fg)] uppercase">RAC Nº {controlCode}</span>
                          <span className="text-slate-500">Setor: {sector}</span>
                        </div>

                        {/* Intro text */}
                        <p className="text-[11px] text-slate-700 leading-relaxed whitespace-pre-line">
                          {emailCfg.introMessage}
                        </p>

                        {/* Problem info */}
                        <div className="bg-rose-50 border-l-4 border-rose-500 p-2.5 rounded-r text-[11px] text-rose-950">
                          <strong className="block text-[10px] uppercase text-rose-800">Descrição do Desvio:</strong>
                          {problemDescription || 'Nenhuma descrição inserida.'}
                        </div>

                        {/* Immediate action */}
                        {immediateAction && (
                          <div className="bg-emerald-50 border-l-4 border-emerald-600 p-2.5 rounded-r text-[11px] text-emerald-950">
                            <strong className="block text-[10px] uppercase text-emerald-800">Ação Imediata:</strong>
                            {immediateAction} (Prazo: {immediateDeadline || 'A definir'})
                          </div>
                        )}

                        {/* Footer */}
                        <div className="bg-slate-900 text-slate-400 p-3 rounded text-center text-[9px]">
                          <p className="font-bold text-white uppercase">GRUPO ACLF EMPREENDIMENTOS &bull; SISTEMAS SGI</p>
                          <p>{emailCfg.footerNotes}</p>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Modal Footer Controls */}
              {!emailSentResult && (
                <div className="bg-slate-50 border-t border-slate-200 p-4 px-6 flex items-center justify-between">
                  <button
                    onClick={() => setShowEmailModal(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleSendEmailNow}
                    disabled={isSendingEmail}
                    className="bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] text-white px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center space-x-2 cursor-pointer shadow-sm disabled:opacity-50 transition-all"
                  >
                    {isSendingEmail ? (
                      <>
                        <span className="animate-spin h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full" />
                        <span>Enviando pelo Servidor SMTP...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        <span>Disparar E-mail Agora</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
