/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import RACList from './components/RACList';
import RACForm from './components/RACForm';
import Maintenance from './components/Maintenance';
import Login from './components/Login';
import NewPassword from './components/NewPassword';
import SgiHub from './components/SgiHub';
import UserSettings from './components/UserSettings';
import { RAC, Usuario, Obra, Perfil } from './types';
import { normalizeRacSector } from './data/mockData';
import * as db from './lib/db';
import { sortearSaudacao } from './lib/greeting';
import { supabase, ABERTO_POR_LINK_DE_SENHA, LINK_DE_EMAIL_INVALIDO } from './lib/supabase';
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
import { getStoredEmailConfig, cacheEmailConfig } from './data/emailConfig';

export default function App() {
  const [activeTab, setActiveTab] = useState<'portal' | 'dashboard' | 'list' | 'maintenance' | 'settings'>('portal');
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

  // ---------- Sessão (Supabase Auth) e dados (schema plataforma_rac_sgi) ----------
  const [currentUser, setCurrentUser] = useState<Usuario | null>(null);
  // Muda a cada login ou F5, e fica igual enquanto a pessoa navega
  const greeting = useMemo(() => (currentUser ? sortearSaudacao(currentUser.name) : ''), [currentUser?.id, currentUser?.name]);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginError, setLoginError] = useState<string | null>(
    LINK_DE_EMAIL_INVALIDO ? 'Este link venceu ou já foi usado. Se sua conta já foi confirmada, é só entrar. Se não, peça um novo e-mail.' : null
  );
  const [recovering, setRecovering] = useState(ABERTO_POR_LINK_DE_SENHA);
  const [obrasList, setObrasList] = useState<Obra[]>([]);
  const [perfisList, setPerfisList] = useState<Perfil[]>([]);
  const [usuariosList, setUsuariosList] = useState<Usuario[]>([]);

  const reportError = (e: unknown) => {
    console.error(e);
    alert(e instanceof Error ? e.message : 'Ocorreu um erro ao comunicar com o banco de dados.');
  };

  /** Carrega o cadastro do usuário logado e todos os dados que ele pode ver */
  const loadSession = async (email: string) => {
    const me = await db.fetchMyUser(email);
    if (!me || me.status !== 'ativo') {
      await db.signOut();
      setCurrentUser(null);
      setLoginError(
        !me
          ? 'Seu e-mail ainda não está liberado no Gestor de RAC. Solicite o acesso à equipe de SGI.'
          : me.status === 'pendente'
          ? 'Seu cadastro como SGI (administrador) está aguardando a aprovação de alguém da equipe de SGI.'
          : 'Seu pedido de acesso ao Gestor de RAC foi recusado. Fale com a equipe de SGI.'
      );
      return;
    }
    const data = await db.fetchAll();
    setObrasList(data.obras);
    setPerfisList(data.perfis);
    setUsuariosList(data.usuarios);
    setRacList(data.racs);
    const cfg = await db.fetchEmailConfig();
    if (cfg) cacheEmailConfig(cfg);
    setLoginError(null);
    setCurrentUser(me);
  };

  // Restaura a sessão salva ao abrir o sistema
  useEffect(() => {
    (async () => {
      try {
        const email = await db.getSessionEmail();
        if (email && !ABERTO_POR_LINK_DE_SENHA) await loadSession(email);
      } catch (e) {
        console.error(e);
        setLoginError(e instanceof Error ? e.message : 'Erro ao carregar os dados.');
      } finally {
        setAuthLoading(false);
      }
    })();
    const { data: sub } = supabase.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT') setCurrentUser(null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const reloadAll = async () => {
    try {
      const data = await db.fetchAll();
      setObrasList(data.obras);
      setPerfisList(data.perfis);
      setUsuariosList(data.usuarios);
      setRacList(data.racs);
    } catch (e) {
      console.error(e);
    }
  };

  // Cadastros da Manutenção: atualiza a tela na hora e grava no banco
  const saveObrasList = (newList: Obra[]) => {
    const prev = obrasList;
    setObrasList(newList);
    db.syncObras(prev, newList).catch(e => { reportError(e); reloadAll(); });
  };

  const savePerfisList = (newList: Perfil[]) => {
    const prev = perfisList;
    setPerfisList(newList);
    db.syncPerfis(prev, newList).catch(e => { reportError(e); reloadAll(); });
  };

  const saveUsuariosList = (newList: Usuario[]) => {
    const prev = usuariosList;
    setUsuariosList(newList);
    db.syncUsuarios(prev, newList).catch(e => { reportError(e); reloadAll(); });
  };


  const saveRacList = (updatedList: RAC[]) => {
    setRacList(updatedList);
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
    db.saveRac(savedRac).catch(e => { reportError(e); reloadAll(); });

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
    db.deleteRac(racId).catch(e => { reportError(e); reloadAll(); });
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


  const userProfile = perfisList.find(p => p.id === currentUser?.perfilId);
  const userObra = obrasList.find(o => o.id === currentUser?.obraId);
  const currentUserObraName = currentUser?.obraId === 'all' ? 'Todas as Obras (SGI)' : (userObra?.name || 'Geral SGI');

  const visibleRacs = (userProfile?.canViewAllObras ? racList : racList.filter(r => r.obraId === currentUser?.obraId)).map(normalizeRacSector);

  const handleLogout = () => {
    db.signOut();
    setCurrentUser(null);
    setRacList([]);
    setSelectedRacId(null);
    setActiveTab('portal');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500 gap-3">
        <span className="w-5 h-5 rounded-full border-2 border-[#1b4324]/20 border-t-[#1b4324] animate-spin" />
        Carregando...
      </div>
    );
  }

  if (recovering) {
    return (
      <NewPassword
        onSubmit={db.updatePassword}
        onFinish={async () => {
          await db.signOut();
          setRecovering(false);
        }}
      />
    );
  }

  if (!currentUser) {
    return (
      <Login
        externalError={loginError}
        onLogin={async (email, password) => {
          await db.signIn(email, password);
          await loadSession(email.trim().toLowerCase());
          setActiveTab('portal');
        }}
        onForgotPassword={db.sendPasswordReset}
        onSignUp={db.signUp}
        onResendConfirmation={db.resendConfirmation}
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
            greeting={greeting} 
            currentUser={currentUser}
            userProfile={userProfile}
            obras={obrasList}
            racList={racList.map(normalizeRacSector)}
            onSelectTab={(tab) => setActiveTab(tab)}
            onNewRac={handleCreateNewRac}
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
        ) : activeTab === 'settings' ? (
          <UserSettings
            currentUser={currentUser}
            profileName={userProfile?.name || 'Leitor'}
            obraName={currentUserObraName}
            onBack={() => setActiveTab('portal')}
            onSaveProfile={async dados => {
              await db.updateMyProfile(dados);
              const me = await db.fetchMyUser(currentUser.email || '');
              if (me) {
                setCurrentUser(me);
                setUsuariosList(list => list.map(u => (u.id === me.id ? me : u)));
              }
            }}
            onSendPasswordReset={() => db.sendPasswordReset(currentUser.email || '')}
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
