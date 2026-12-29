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
import ActionPlans from './components/ActionPlans';
import type { ImportacaoRac } from './components/ImportarDocumentoModal';
import { RAC, Usuario, Perfil } from './types';
import { normalizeRacSector, SECTORS } from './data/mockData';
import * as db from './lib/db';
import { sortearSaudacao } from './lib/greeting';
import { useTema } from './lib/tema';
import { avisar, avisarErro } from './lib/dialogo';
import { supabase, ABERTO_POR_LINK_DE_SENHA, LINK_DE_EMAIL_INVALIDO } from './lib/supabase';
import { 
  ShieldCheck, 
  Layers, 
  HelpCircle, 
  FileText, 
  AlertTriangle, 
  RefreshCw,
  X,
  MailCheck,
  MailWarning
} from 'lucide-react';
import { cacheEmailConfig } from './data/emailConfig';

export default function App() {
  const [activeTab, setActiveTab] = useState<'portal' | 'dashboard' | 'list' | 'maintenance' | 'settings' | 'planos'>('portal');
  // Navegação da barra lateral para telas internas do SGIntegra
  const [sgiNav, setSgiNav] = useState<{ target: 'hub' | 'mudanca'; nonce: number } | null>(null);
  const [sgiView, setSgiView] = useState<'hub' | 'mudanca'>('hub');
  const [racList, setRacList] = useState<RAC[]>([]);
  const [selectedRacId, setSelectedRacId] = useState<string | null>(null);
  // RAC criada pelo botão "Nova RAC" que ainda não foi salva no banco
  const [newRacId, setNewRacId] = useState<string | null>(null);
  // RAC aberta a partir de um documento importado: campos que não foram lidos (aviso no formulário)
  const [racImportPendentes, setRacImportPendentes] = useState<string[] | null>(null);

  // Authentication & System Settings State
  // Aviso discreto com o resultado real do e-mail enviado ao SGI
  const [emailToast, setEmailToast] = useState<{ ok: boolean; titulo: string; detalhe: string } | null>(null);
  const emailToastTimer = React.useRef<number | undefined>(undefined);
  const mostrarEmailToast = (t: { ok: boolean; titulo: string; detalhe: string }) => {
    setEmailToast(t);
    window.clearTimeout(emailToastTimer.current);
    emailToastTimer.current = window.setTimeout(() => setEmailToast(null), t.ok ? 5000 : 8000);
  };

  // ---------- Sessão (Supabase Auth) e dados (schema plataforma_rac_sgi) ----------
  const [currentUser, setCurrentUser] = useState<Usuario | null>(null);
  // Muda a cada login ou F5, e fica igual enquanto a pessoa navega
  const greeting = useMemo(() => (currentUser ? sortearSaudacao(currentUser.name) : ''), [currentUser?.id, currentUser?.name]);
  const [authLoading, setAuthLoading] = useState(true);
  const { tema, alternarTema } = useTema(!!currentUser);
  const [loginError, setLoginError] = useState<string | null>(
    LINK_DE_EMAIL_INVALIDO ? 'Este link venceu ou já foi usado. Se sua conta já foi confirmada, é só entrar. Se não, peça um novo e-mail.' : null
  );
  const [recovering, setRecovering] = useState(ABERTO_POR_LINK_DE_SENHA);
  const [perfisList, setPerfisList] = useState<Perfil[]>([]);
  const [usuariosList, setUsuariosList] = useState<Usuario[]>([]);

  const reportError = (e: unknown) => {
    console.error(e);
    avisarErro(e, 'Ocorreu um erro ao comunicar com o banco de dados.');
  };

  /** Carrega o cadastro do usuário logado e todos os dados que ele pode ver */
  const loadSession = async (email: string) => {
    const me = await db.fetchMyUser(email);
    if (!me || me.status !== 'ativo') {
      await db.signOut();
      setCurrentUser(null);
      setLoginError(
        !me
          ? 'Seu e-mail ainda não está liberado no SGIntegra. Solicite o acesso à equipe de SGI.'
          : me.status === 'pendente'
          ? 'Seu cadastro como SGI (administrador) está aguardando a aprovação de alguém da equipe de SGI.'
          : 'Seu pedido de acesso ao SGIntegra foi recusado. Fale com a equipe de SGI.'
      );
      return;
    }
    const data = await db.fetchAll();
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
      setPerfisList(data.perfis);
      setUsuariosList(data.usuarios);
      setRacList(data.racs);
    } catch (e) {
      console.error(e);
    }
  };

  // Cadastros da Manutenção: atualiza a tela na hora e grava no banco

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
    // Rascunho de "Nova RAC" está na lista, mas ainda não existe no banco: é criação, não edição
    const isNewRac = savedRac.id === newRacId;
    const inList = racList.some(r => r.id === savedRac.id);
    const exists = inList && !isNewRac;
    
    if (exists) {
      if (userProfile && !userProfile.canEditRac) {
        avisar('Seu perfil não tem permissão para editar registros de RAC.', { tipo: 'atencao', titulo: 'Acesso negado' });
        return;
      }
    } else {
      if (userProfile && !userProfile.canCreateRac) {
        avisar('Seu perfil não tem permissão para criar registros de RAC.', { tipo: 'atencao', titulo: 'Acesso negado' });
        return;
      }
    }

    let updated: RAC[];
    if (inList) {
      updated = racList.map(r => r.id === savedRac.id ? savedRac : r);
    } else {
      updated = [savedRac, ...racList];
    }
    
    saveRacList(updated);
    setSelectedRacId(savedRac.id); // View the saved document directly in preview mode!
    if (isNewRac) setNewRacId(null);
    setRacImportPendentes(null);
    db.saveRac(savedRac)
      .then(() => {
        // RAC importada (documento antigo): grava sem avisar ninguém
        if (!exists && savedRac.importado) {
          mostrarEmailToast({ ok: true, titulo: 'RAC importada', detalhe: `RAC ${savedRac.controlCode} registrada sem aviso por e-mail` });
          return;
        }
        // RAC nova: avisa a equipe de SGI por e-mail e mostra o resultado
        if (!exists)
          db.notificarPorEmail('rac_aberta', savedRac.id).then(({ ok, enviados }) =>
            mostrarEmailToast(
              ok
                ? {
                    ok,
                    titulo: 'Equipe de SGI avisada por e-mail',
                    detalhe: `RAC ${savedRac.controlCode} • ${enviados} ${enviados === 1 ? 'destinatário' : 'destinatários'}`
                  }
                : { ok, titulo: 'A RAC foi salva, mas o aviso por e-mail não saiu', detalhe: 'Avise a equipe de SGI sobre esta RAC.' }
            )
          );
      })
      .catch(e => { reportError(e); reloadAll(); });
  };

  // Muda o status de uma ação do plano (tela Planos de Ação)
  const handleRacAcaoStatus = async (racId: string, acaoId: string, status: RAC['actionPlan'][number]['status']) => {
    const nova = await db.alterarRac(racId, atual => ({
      ...atual,
      actionPlan: atual.actionPlan.map(a => (a.id === acaoId ? { ...a, status } : a))
    }));
    setRacList(list => list.map(r => (r.id === racId ? nova : r)));
  };

  // Delete an existing RAC
  const handleDeleteRac = (racId: string) => {
    if (userProfile && !userProfile.canDeleteRac) {
      avisar('Seu perfil não tem permissão para excluir registros de RAC.', { tipo: 'atencao', titulo: 'Acesso negado' });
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
  const handleCreateNewRac = (importacao?: ImportacaoRac) => {
    if (userProfile && !userProfile.canCreateRac) {
      avisar('Seu perfil não tem permissão para criar registros de RAC.', { tipo: 'atencao', titulo: 'Acesso negado' });
      return;
    }

    const newEmptyRac: RAC = {
      id: `rac-${Date.now()}`,
      controlCode: '', // o formulário preenche com o próximo nº do setor

      formIdentification: 'FORM.07',
      version: '06',
      emissionDate: '2025-01-02',
      createdAt: new Date().toISOString().split('T')[0],
      openedBy: currentUser?.name || '',
      // Sem obra: a RAC é identificada pelo setor (começa com o setor de quem abre)
      sector: currentUser?.setor && SECTORS.includes(currentUser.setor) ? currentUser.setor : 'SGI',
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

    // Documento importado: os campos lidos substituem os vazios (os não lidos ficam como estão)
    if (importacao) {
      for (const [k, v] of Object.entries(importacao.dados)) {
        if (v === '' || v === undefined || (Array.isArray(v) && v.length === 0)) continue;
        (newEmptyRac as unknown as Record<string, unknown>)[k] = v;
      }
      newEmptyRac.importado = true;
    }
    setRacImportPendentes(importacao ? importacao.pendentes : null);

    // Ainda não vai para o banco: só quando a pessoa clicar em salvar
    setNewRacId(newEmptyRac.id);
    setSelectedRacId(newEmptyRac.id);
    
    // Quick state update so the form can load it
    setRacList([newEmptyRac, ...racList]);
  };

  // Return helper for finding the active RAC selection
  const activeRac = racList.find(r => r.id === selectedRacId) || null;


  const userProfile = perfisList.find(p => p.id === currentUser?.perfilId);
  // Administrador SGI (perfis antigos sem o flag: o perfil SGI padrão)
  const isSgiAdmin = userProfile?.isSgiAdmin ?? userProfile?.id === 'perfil-sgi';
  // RACs não são mais separadas por obra: todos os usuários ativos veem todas
  const visibleRacs = racList.map(normalizeRacSector);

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
        <span className="w-5 h-5 rounded-full border-2 border-[color:var(--brand-fg)]/20 border-t-[color:var(--brand-fg)] animate-spin" />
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
        onNewRac={() => handleCreateNewRac()}
        tema={tema}
        onAlternarTema={alternarTema}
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

        {/* View Router logic */}
        {selectedRacId ? (
          /* View individual detailed form */
          <React.Fragment key={selectedRacId}>
          <RACForm 
            rac={activeRac}
            onSave={handleSaveRac}
            isNew={selectedRacId === newRacId}
            importacaoPendentes={selectedRacId === newRacId ? racImportPendentes : null}
            onCancel={() => {
              // Cancelar uma Nova RAC descarta o rascunho
              if (selectedRacId && selectedRacId === newRacId) {
                setRacList(list => list.filter(r => r.id !== newRacId));
                setNewRacId(null);
                setRacImportPendentes(null);
              }
              setSelectedRacId(null);
            }}
            currentUser={currentUser}
            userProfile={userProfile}
            usuarios={usuariosList}
          />
          </React.Fragment>
        ) : activeTab === 'portal' ? (
          <SgiHub
            greeting={greeting} 
            currentUser={currentUser}
            userProfile={userProfile}
            racList={racList.map(normalizeRacSector)}
            onSelectTab={(tab) => setActiveTab(tab)}
            onNewRac={() => handleCreateNewRac()}
            onImportarRac={r => handleCreateNewRac(r)}
            navRequest={sgiNav}
            onNavConsumed={() => setSgiNav(null)}
            onViewChange={setSgiView}
          />
        ) : activeTab === 'dashboard' ? (
          /* Main Analytical Dashboard with SVG gauges and micro KPI charts */
          <Dashboard 
            racList={visibleRacs}
            onSelectRac={(id) => setSelectedRacId(id)}
            onOpenNewRac={() => handleCreateNewRac()}
            canCreateRac={userProfile?.canCreateRac ?? false}
            onBackToPortal={() => setActiveTab('portal')}
            podeVerTodosSetores={isSgiAdmin}
            setorDoUsuario={currentUser.setor || ''}
          />
        ) : activeTab === 'list' ? (
          /* Digitalized searchable archives */
          <RACList 
            racList={visibleRacs}
            onSelectRac={(id) => setSelectedRacId(id)}
            onDeleteRac={handleDeleteRac}
            onNewRac={() => handleCreateNewRac()}
            canCreateRac={userProfile?.canCreateRac ?? false}
            canDeleteRac={userProfile?.canDeleteRac ?? false}
            onBackToPortal={() => setActiveTab('portal')}
          />
        ) : activeTab === 'planos' ? (
          <ActionPlans
            currentUser={currentUser}
            userProfile={userProfile}
            racList={visibleRacs}
            onSelectRac={(id) => setSelectedRacId(id)}
            onRacAcaoStatus={handleRacAcaoStatus}
            onBack={() => setActiveTab('portal')}
          />
        ) : activeTab === 'settings' ? (
          <UserSettings
            currentUser={currentUser}
            profileName={userProfile?.name || 'Leitor'}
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
          /* Manutenção: usuários, perfis e e-mail */
          <Maintenance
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
            <span>Sistema de Gestão Integrado (SGI) • ACLF Empreendimentos</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Cópia digital autorizada por SGI - Controle Geral de Qualidade • Versão do Formulário FORM.07 - Versão 06 (02/01/2025)
          </p>
        </div>
      </footer>
      </div>
      {/* Resultado do aviso por e-mail */}
      {emailToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 sm:w-[360px] bg-white border border-slate-200 rounded-xl shadow-lg px-4 py-3 flex items-center gap-3 animate-slideUp"
        >
          <span
            className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
              emailToast.ok ? 'bg-emerald-50 text-[color:var(--brand-fg)]' : 'bg-amber-50 text-amber-600'
            }`}
          >
            {emailToast.ok ? <MailCheck className="h-[18px] w-[18px]" /> : <MailWarning className="h-[18px] w-[18px]" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 leading-tight">{emailToast.titulo}</p>
            <p className="text-xs text-slate-500 mt-0.5 truncate">{emailToast.detalhe}</p>
          </div>
          <button
            type="button"
            onClick={() => setEmailToast(null)}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Fechar aviso"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
