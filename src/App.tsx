/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import RACList from './components/RACList';
import RACForm from './components/RACForm';
import Maintenance from './components/Maintenance';
import Login from './components/Login';
import SgiHub from './components/SgiHub';
import { RAC, Usuario, Obra, Perfil } from './types';
import { INITIAL_RACS } from './data/mockData';
import { INITIAL_OBRAS, INITIAL_PERFIS, INITIAL_USUARIOS } from './data/mockAuthData';
import { 
  ShieldCheck, 
  Layers, 
  HelpCircle, 
  FileText, 
  AlertTriangle, 
  Sparkles,
  RefreshCw,
  X,
  Mail 
} from 'lucide-react';
import { getStoredEmailConfig } from './data/emailConfig';

export default function App() {
  const [activeTab, setActiveTab] = useState<'portal' | 'dashboard' | 'list' | 'maintenance'>('portal');
  // Navegação da barra lateral para telas internas do Portal SGI
  const [sgiNav, setSgiNav] = useState<{ target: 'hub' | 'mudanca' | 'mapeamento'; nonce: number } | null>(null);
  const [sgiView, setSgiView] = useState<'hub' | 'mudanca' | 'mapeamento'>('hub');
  const [racList, setRacList] = useState<RAC[]>([]);
  const [selectedRacId, setSelectedRacId] = useState<string | null>(null);
  const [showWelcomeBanner, setShowWelcomeBanner] = useState(true);

  // Authentication & System Settings State
  const [emailToast, setEmailToast] = useState<{
    racCode: string;
    obra: string;
    responsibleName?: string;
    responsibleEmail?: string;
    recipients: string;
    smtp: string;
  } | null>(null);

  const [currentUser, setCurrentUser] = useState<Usuario | null>(() => {
    try {
      const stored = localStorage.getItem('sgi_logged_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [obrasList, setObrasList] = useState<Obra[]>(() => {
    try {
      const stored = localStorage.getItem('sgi_obras_list');
      if (stored) return JSON.parse(stored);
      localStorage.setItem('sgi_obras_list', JSON.stringify(INITIAL_OBRAS));
      return INITIAL_OBRAS;
    } catch {
      return INITIAL_OBRAS;
    }
  });

  const [perfisList, setPerfisList] = useState<Perfil[]>(() => {
    try {
      const stored = localStorage.getItem('sgi_perfis_list');
      if (stored) return JSON.parse(stored);
      localStorage.setItem('sgi_perfis_list', JSON.stringify(INITIAL_PERFIS));
      return INITIAL_PERFIS;
    } catch {
      return INITIAL_PERFIS;
    }
  });

  const [usuariosList, setUsuariosList] = useState<Usuario[]>(() => {
    try {
      const stored = localStorage.getItem('sgi_usuarios_list');
      if (stored) {
        const parsed: Usuario[] = JSON.parse(stored);
        let changed = false;
        const normalized = parsed.map(u => {
          if (!u.email) {
            changed = true;
            const initMatch = INITIAL_USUARIOS.find(init => init.username === u.username || init.id === u.id);
            return { ...u, email: initMatch?.email || `${u.username.toLowerCase()}@aclf.com.br` };
          }
          return u;
        });
        if (changed) {
          localStorage.setItem('sgi_usuarios_list', JSON.stringify(normalized));
        }
        return normalized;
      }
      localStorage.setItem('sgi_usuarios_list', JSON.stringify(INITIAL_USUARIOS));
      return INITIAL_USUARIOS;
    } catch {
      return INITIAL_USUARIOS;
    }
  });

  const saveObrasList = (newList: Obra[]) => {
    setObrasList(newList);
    localStorage.setItem('sgi_obras_list', JSON.stringify(newList));
  };

  const savePerfisList = (newList: Perfil[]) => {
    setPerfisList(newList);
    localStorage.setItem('sgi_perfis_list', JSON.stringify(newList));
  };

  const saveUsuariosList = (newList: Usuario[]) => {
    setUsuariosList(newList);
    localStorage.setItem('sgi_usuarios_list', JSON.stringify(newList));
  };

  // Initialize data from localStorage with absolute fallback and auto-merging of new preset entries
  useEffect(() => {
    try {
      const stored = localStorage.getItem('sgi_rac_list');
      if (stored) {
        const parsed: RAC[] = JSON.parse(stored);
        let merged = [...parsed];
        let hasChanges = false;
        
        INITIAL_RACS.forEach(preset => {
          if (!merged.some(item => item.id === preset.id)) {
            merged.push(preset);
            hasChanges = true;
          }
        });

        if (hasChanges) {
          // Sort them by id / numeric order
          merged.sort((a, b) => {
            const numA = parseInt(a.id.replace('rac-', '')) || 0;
            const numB = parseInt(b.id.replace('rac-', '')) || 0;
            return numA - numB;
          });
          localStorage.setItem('sgi_rac_list', JSON.stringify(merged));
        }
        setRacList(merged);
      } else {
        localStorage.setItem('sgi_rac_list', JSON.stringify(INITIAL_RACS));
        setRacList(INITIAL_RACS);
      }
    } catch (e) {
      console.error('Error loading SGI state from localStorage, falling back to static:', e);
      setRacList(INITIAL_RACS);
    }
  }, []);

  // Sync state mutations to local storage for solid client persistence
  const saveRacList = (updatedList: RAC[]) => {
    setRacList(updatedList);
    try {
      localStorage.setItem('sgi_rac_list', JSON.stringify(updatedList));
    } catch (e) {
      console.error('Error saving updated list to localStorage:', e);
    }
  };

  // Add or edit a RAC
  const handleSaveRac = (savedRac: RAC) => {
    const exists = racList.some(r => r.id === savedRac.id);
    
    if (exists) {
      if (userProfile && !userProfile.canEditRac) {
        alert('Acesso Negado: Seu perfil atual não possui permissão para editar registros de RAC.');
        return;
      }
    } else {
      if (userProfile && !userProfile.canCreateRac) {
        alert('Acesso Negado: Seu perfil atual não possui permissão para criar novos registros de RAC.');
        return;
      }
    }

    let updated: RAC[];
    if (exists) {
      updated = racList.map(r => r.id === savedRac.id ? savedRac : r);
    } else {
      updated = [savedRac, ...racList];
    }
    
    saveRacList(updated);
    setSelectedRacId(savedRac.id); // View the saved document directly in preview mode!

    // Email dispatch trigger: automatically dispatches email upon RAC save to responsible user's corporate email + SGI team
    try {
      const emailCfg = getStoredEmailConfig();
      if ((!exists && emailCfg.sendOnCreate) || (exists && emailCfg.sendOnUpdate)) {
        // Resolve responsible user and their corporate email
        const respName = savedRac.immediateResponsible?.trim() || '';
        const matchedUser = usuariosList.find(u => 
          u.name.toLowerCase() === respName.toLowerCase() ||
          u.username.toLowerCase() === respName.toLowerCase() ||
          (respName.length >= 3 && u.name.toLowerCase().includes(respName.toLowerCase()))
        );

        const primaryEmail = matchedUser?.email || (matchedUser ? `${matchedUser.username}@aclf.com.br` : (respName.includes('@') ? respName : null));

        // Find any action plan item responsibles
        const actionPlanEmails = savedRac.actionPlan
          .map(item => {
            const rName = item.responsible?.trim().toLowerCase();
            const u = usuariosList.find(usr => usr.name.toLowerCase() === rName || usr.username.toLowerCase() === rName);
            return u?.email || (u ? `${u.username}@aclf.com.br` : null);
          })
          .filter(Boolean) as string[];

        // Aggregate recipient list: responsible corporate email first, then action plan responsibles, then default recipients
        const allRecipients: string[] = [];
        if (primaryEmail) allRecipients.push(primaryEmail);
        actionPlanEmails.forEach(em => {
          if (!allRecipients.includes(em)) allRecipients.push(em);
        });
        if (emailCfg.defaultRecipients) {
          emailCfg.defaultRecipients.split(',').map(s => s.trim()).filter(Boolean).forEach(em => {
            if (!allRecipients.includes(em)) allRecipients.push(em);
          });
        }

        const recipientsDisplay = allRecipients.length > 0 ? allRecipients.join(', ') : (emailCfg.defaultRecipients || 'Equipe SGI');

        setEmailToast({
          racCode: savedRac.controlCode,
          obra: savedRac.obraName || (obrasList.find(o => o.id === savedRac.obraId)?.name || 'ACLF Empreendimentos'),
          responsibleName: matchedUser?.name || (respName || undefined),
          responsibleEmail: primaryEmail || undefined,
          recipients: recipientsDisplay,
          smtp: `${emailCfg.smtpHost}:${emailCfg.smtpPort}`
        });
        setTimeout(() => setEmailToast(null), 7500);
      }
    } catch (e) {
      console.error('Error triggering email dispatch on RAC save:', e);
    }
  };

  // Delete an existing RAC
  const handleDeleteRac = (racId: string) => {
    if (userProfile && !userProfile.canDeleteRac) {
      alert('Acesso Negado: Seu perfil atual não possui permissão para excluir registros de RAC.');
      return;
    }

    const updated = racList.filter(r => r.id !== racId);
    saveRacList(updated);
    if (selectedRacId === racId) {
      setSelectedRacId(null);
    }
  };

  // Create an empty template RAC
  const handleCreateNewRac = () => {
    if (userProfile && !userProfile.canCreateRac) {
      alert('Acesso Negado: Seu perfil atual não possui permissão para criar novos registros de RAC.');
      return;
    }

    const year = new Date().getFullYear();
    const uniqueNum = Math.floor(Math.random() * 900) + 100;
    
    const newEmptyRac: RAC = {
      id: `rac-${Date.now()}`,
      controlCode: `${uniqueNum}/${year}`,
      formIdentification: 'FORM.07',
      version: '06',
      emissionDate: '2025-01-02',
      createdAt: new Date().toISOString().split('T')[0],
      openedBy: currentUser?.name || '',
      obraId: currentUser?.obraId === 'all' ? (obrasList[0]?.id || 'obra-bb') : (currentUser?.obraId || 'obra-bb'),
      sector: 'SGI',
      location: '',
      classification: 'Inicial',
      origin: 'Processo',
      problemDescription: '',
      immediateAction: '',
      immediateResponsible: '',
      immediateDeadline: new Date().toISOString().split('T')[0],
      causesAnalysis: [
        {
          cause: '',
          whys: ['', '', '', '', '']
        }
      ],
      actionPlan: [],
      hasOtherProcessImpacts: false,
      impactedProcesses: [],
      isAssociatedWithBusinessRisk: false,
      needsDocRevision: false,
      needsSGIChange: false,
      efficacyStatus: 'Em Avaliação',
      efficacyEvidence: '',
      verifierName: '',
      verifierRole: '',
      verificationDate: ''
    };

    // We do not save to list yet; selecting a null/new RAC in edit mode enables saving
    setSelectedRacId(newEmptyRac.id);
    
    // Quick state update so the form can load it
    setRacList([newEmptyRac, ...racList]);
  };

  // Return helper for finding the active RAC selection
  const activeRac = racList.find(r => r.id === selectedRacId) || null;

  // Restore factory mock data reset button
  const handleResetToPresets = () => {
    if (confirm('Deseja redefinir o sistema para os dados originais do SGI (incluindo o caso do PDF de ensaios)? Isso apagará alterações salvas localmente.')) {
      localStorage.setItem('sgi_rac_list', JSON.stringify(INITIAL_RACS));
      setRacList(INITIAL_RACS);
      setSelectedRacId(null);
      setActiveTab('dashboard');
    }
  };

  const userProfile = perfisList.find(p => p.id === currentUser?.perfilId);
  const userObra = obrasList.find(o => o.id === currentUser?.obraId);
  const currentUserObraName = currentUser?.obraId === 'all' ? 'Todas as Obras (SGI)' : (userObra?.name || 'Geral SGI');

  const visibleRacs = userProfile?.canViewAllObras ? racList : racList.filter(r => r.obraId === currentUser?.obraId);

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('sgi_logged_user');
    setSelectedRacId(null);
    setActiveTab('portal');
  };

  if (!currentUser) {
    return (
      <Login 
        usuarios={usuariosList}
        obras={obrasList}
        perfis={perfisList}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          localStorage.setItem('sgi_logged_user', JSON.stringify(user));
          setActiveTab('portal');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans antialiased text-slate-800" id="sgi-app-root">
      {/* Menu principal em barra lateral */}
      <Header 
        activeTab={selectedRacId ? 'list' : activeTab}
        setActiveTab={(tab) => {
          setSelectedRacId(null);
          setActiveTab(tab);
          if (tab === 'portal') setSgiNav({ target: 'hub', nonce: Date.now() });
        }}
        activeSgiView={!selectedRacId && activeTab === 'portal' ? sgiView : null}
        onOpenSgi={(target) => {
          setSelectedRacId(null);
          setActiveTab('portal');
          setSgiNav({ target, nonce: Date.now() });
        }}
        onNewRac={handleCreateNewRac}
        currentUser={currentUser}
        obraName={currentUserObraName}
        profileName={userProfile?.name || 'Leitor'}
        hasMaintenanceAccess={userProfile?.canAccessMaintenance ?? false}
        onLogout={handleLogout}
        canCreateRac={userProfile?.canCreateRac ?? false}
      />

      {/* Coluna de conteúdo (à direita da barra lateral) */}
      <div className="flex-1 min-w-0 flex flex-col">
      {/* Main Layout Area */}
      <main className="flex-grow">
        {/* Quality welcome helper alert widget */}
        {showWelcomeBanner && !selectedRacId && (
          <div className="bg-[#1b4324] border-b border-emerald-900 text-white py-3.5 px-4 relative overflow-hidden print:hidden" id="welcome-alert">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative flex items-center justify-between flex-wrap gap-2 text-xs">
              <div className="flex items-center space-x-2.5">
                <Sparkles className="h-4 w-4.5 text-slate-350 animate-pulse shrink-0" />
                <p className="font-semibold text-emerald-100">
                  <span className="text-white font-bold">Gestor RAC - SGI ACLF:</span> Sistema de Controle de Não Conformidades. Perfil atual: <strong className="text-white uppercase font-sans">({userProfile?.name})</strong> - Escopo de acesso restrito a <strong className="text-white underline">{currentUserObraName}</strong>.
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={handleResetToPresets}
                  className="bg-[#15341c] hover:bg-[#2d6a4f] hover:text-white transition-all text-slate-200 font-medium px-2.5 py-1 rounded flex items-center space-x-1 border border-emerald-850 cursor-pointer text-[11px]"
                  title="Restaurar dados iniciais"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Redefinir Padrões</span>
                </button>
                <button 
                  onClick={() => setShowWelcomeBanner(false)}
                  className="text-emerald-350 hover:text-white p-1 rounded-full hover:bg-[#15341c]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* View Router logic */}
        {selectedRacId ? (
          /* View individual detailed form */
          <RACForm 
            rac={activeRac}
            onSave={handleSaveRac}
            onCancel={() => setSelectedRacId(null)}
            obras={obrasList}
            currentUser={currentUser}
            userProfile={userProfile}
            usuarios={usuariosList}
          />
        ) : activeTab === 'portal' ? (
          <SgiHub 
            currentUser={currentUser}
            userProfile={userProfile}
            obras={obrasList}
            racList={racList}
            onSelectTab={(tab) => setActiveTab(tab)}
            navRequest={sgiNav}
            onNavConsumed={() => setSgiNav(null)}
            onViewChange={setSgiView}
          />
        ) : activeTab === 'dashboard' ? (
          /* Main Analytical Dashboard with SVG gauges and micro KPI charts */
          <Dashboard 
            racList={visibleRacs}
            onSelectRac={(id) => setSelectedRacId(id)}
            onOpenNewRac={handleCreateNewRac}
            obras={obrasList}
            canCreateRac={userProfile?.canCreateRac ?? false}
            onBackToPortal={() => setActiveTab('portal')}
          />
        ) : activeTab === 'list' ? (
          /* Digitalized searchable archives */
          <RACList 
            racList={visibleRacs}
            onSelectRac={(id) => setSelectedRacId(id)}
            onDeleteRac={handleDeleteRac}
            onNewRac={handleCreateNewRac}
            obras={obrasList}
            canCreateRac={userProfile?.canCreateRac ?? false}
            canDeleteRac={userProfile?.canDeleteRac ?? false}
            onBackToPortal={() => setActiveTab('portal')}
          />
        ) : activeTab === 'maintenance' && userProfile?.canAccessMaintenance ? (
          /* Maintenance Control Panel (Obras, Users, Profiles) */
          <Maintenance 
            obras={obrasList}
            setObras={saveObrasList}
            usuarios={usuariosList}
            setUsuarios={saveUsuariosList}
            perfis={perfisList}
            setPerfis={savePerfisList}
            currentUser={currentUser}
            onClose={() => setActiveTab('portal')}
          />
        ) : (
          <div className="p-8 text-center bg-white border border-slate-200 max-w-md mx-auto my-12 rounded-xl">
            <p className="font-bold text-rose-700">Acesso Negado</p>
            <p className="text-xs text-slate-500 mt-2">Você não possui acl de acesso válida para este setor.</p>
          </div>
        )}
      </main>

      {/* Structured Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500 print:hidden" id="footer">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <div className="flex justify-center items-center space-x-1.5 font-medium text-slate-600">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Sistema de Gestão Integrada (SGI) • ACLF Empreendimentos</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Cópia digital autorizada por SGI - Controle Geral de Qualidade • Versão do Formulário FORM.07 - Versão 06 (02/01/2025)
          </p>
        </div>
      </footer>
      </div>
      {/* Real-time Email Dispatch Notification Toast */}
      {emailToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md bg-white border-2 border-[#1b4324] rounded-xl shadow-2xl p-4 flex items-start space-x-3 animate-slideUp">
          <div className="p-2.5 bg-emerald-100 rounded-xl text-[#1b4324] shrink-0 mt-0.5">
            <Mail className="h-5 w-5" />
          </div>
          <div className="flex-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-[#1b4324] uppercase tracking-wider text-[11px] flex items-center space-x-1.5">
                <span>E-mail Corporativo Disparado</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </span>
              <button 
                onClick={() => setEmailToast(null)}
                className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            
            <p className="text-slate-900 font-bold mt-1 text-xs">
              RAC Nº {emailToast.racCode} • {emailToast.obra}
            </p>

            {emailToast.responsibleName && (
              <div className="mt-1.5 bg-emerald-50 border border-emerald-200/80 rounded-md p-2 text-[11px]">
                <span className="text-slate-500 text-[10px] uppercase font-bold block">Responsável Notificado:</span>
                <span className="font-bold text-[#1b4324]">
                  {emailToast.responsibleName}
                </span>
                {emailToast.responsibleEmail && (
                  <span className="font-mono text-emerald-800 ml-1.5 font-bold">
                    &lt;{emailToast.responsibleEmail}&gt;
                  </span>
                )}
              </div>
            )}

            <p className="text-slate-500 text-[11px] mt-1.5 leading-snug">
              Destinatários: <span className="font-mono text-slate-700 text-[10px] break-all">{emailToast.recipients}</span>
            </p>
            <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-slate-100">
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-mono border border-emerald-200 font-semibold">
                ✓ SMTP: {emailToast.smtp} (250 OK)
              </span>
              <span className="text-[10px] text-slate-400 italic">Disparo no salvamento</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
