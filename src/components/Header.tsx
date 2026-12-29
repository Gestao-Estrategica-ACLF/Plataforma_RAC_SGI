/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Sliders,
  LogOut,
  LayoutGrid,
  BarChart3,
  SquarePen,
  AlertTriangle,
  RefreshCw,
  ListChecks,
  PanelLeft,
  Menu,
  Moon,
  Sun,
  X
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Usuario } from '../types';
import { Avatar } from './UserSettings';
import logoImg from '../../img/logo_aclf_horizontal_cor.png';

type TabId = 'portal' | 'dashboard' | 'list' | 'maintenance' | 'settings' | 'planos';

interface HeaderProps {
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  onNewRac: () => void;
  currentUser: Usuario;
  profileName: string;
  hasMaintenanceAccess: boolean;
  onLogout: () => void;
  canCreateRac: boolean;
  activeSgiView?: 'hub' | 'mudanca' | null;
  onOpenSgi?: (target: 'mudanca') => void;
  tema: 'claro' | 'escuro';
  onAlternarTema: () => void;
}

/**
 * Menu principal em barra lateral (inspirado na barra do ChatGPT).
 * - Desktop: aberta (260px) ou recolhida (só ícones, 60px). Alternar: botão no topo ou Ctrl+Shift+S.
 * - Mobile: barra superior compacta + gaveta lateral.
 */
export default function Header({
  activeTab,
  setActiveTab,
  onNewRac,
  currentUser,
  profileName,
  hasMaintenanceAccess,
  onLogout,
  canCreateRac,
  activeSgiView,
  onOpenSgi,
  tema,
  onAlternarTema
}: HeaderProps) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sgi_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('sgi_sidebar_collapsed', collapsed ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  // Atalho Ctrl+Shift+S para alternar a barra
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setCollapsed(c => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navigate = (tab: TabId) => {
    setActiveTab(tab);
    setMobileOpen(false);
  };


  // ---------- Peças ----------
  /** Dica em pílula escura, exibida ao lado do item no modo recolhido */
  const Tooltip = ({ label, shortcut }: { label: string; shortcut?: string }) => (
    <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-2.5 flex items-center gap-2 whitespace-nowrap rounded-full bg-slate-950 pl-3.5 pr-1.5 py-1.5 text-[13px] font-semibold text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100 z-50">
      {label}
      {shortcut ? (
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold">{shortcut}</span>
      ) : (
        <span className="pr-2" />
      )}
    </span>
  );

  const Item = ({
    label,
    icon: Icon,
    active,
    onClick,
    isCollapsed,
    id,
    highlight
  }: {
    label: string;
    icon: React.ElementType;
    active?: boolean;
    onClick: () => void;
    isCollapsed: boolean;
    id?: string;
    highlight?: boolean;
  }) => (
    <button
      id={id}
      type="button"
      onClick={onClick}
      className={`group relative flex items-center rounded-lg text-sm transition-colors cursor-pointer ${
        isCollapsed ? 'w-10 h-10 justify-center mx-auto' : 'w-full h-9 gap-2.5 px-2.5'
      } ${
        highlight
          ? 'text-[color:var(--brand-fg)] font-semibold hover:bg-[color:var(--brand)]/[0.08]'
          : active
          ? 'bg-[color:var(--brand)]/[0.08] text-[color:var(--brand-fg)] font-semibold'
          : 'text-slate-800 hover:bg-slate-200/60'
      }`}
    >
      {highlight ? (
        <span className="w-[22px] h-[22px] -ml-0.5 rounded-md bg-[color:var(--brand)] text-white flex items-center justify-center shrink-0">
          <Icon className="h-3.5 w-3.5" strokeWidth={2.25} />
        </span>
      ) : (
        <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2.1 : 1.75} />
      )}
      {!isCollapsed && <span className="truncate">{label}</span>}
      {isCollapsed && <Tooltip label={label} />}
    </button>
  );

  const renderSidebar = (isCollapsed: boolean, isMobile: boolean) => (
    <div className="flex flex-col h-full">
      {/* Topo: título + alternar barra */}
      <div className="relative flex items-center justify-end shrink-0 h-14 pr-2.5">
        {/* A logo entra e sai deslizando; a área recorta o que passa da barra */}
        <div className="absolute inset-y-0 left-0 right-[52px] overflow-hidden">
          <MotionConfig reducedMotion="user">
            <AnimatePresence initial={false}>
              {(isMobile ? mobileOpen : !isCollapsed) && (
                <motion.button
                  key="logo"
                  type="button"
                  onClick={() => navigate('portal')}
                  initial={{ opacity: 0, x: -28, scale: 0.85 }}
                  animate={{ opacity: 1, x: 0, scale: 1, transition: { duration: 0.35, delay: 0.1, ease: 'easeOut' } }}
                  exit={{ opacity: 0, x: -28, scale: 0.85, transition: { duration: 0.22, ease: 'easeIn' } }}
                  className="absolute inset-y-0 left-4 flex items-center cursor-pointer origin-left"
                  title="Ir para o Menu Inicial"
                >
                  <img src={logoImg} alt="Grupo ACLF Empreendimentos" className="logo-marca h-7 w-auto max-w-none object-contain" />
                </motion.button>
              )}
            </AnimatePresence>
          </MotionConfig>
        </div>
        {!isMobile && (
          <button
            type="button"
            onClick={() => setCollapsed(c => !c)}
            className="group relative w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-200/60 hover:text-slate-800 transition-colors cursor-pointer"
            aria-label="Alternar barra lateral"
          >
            <PanelLeft className="h-5 w-5" strokeWidth={1.75} />
            <Tooltip label="Alternar barra lateral" shortcut="Ctrl+Shift+S" />
          </button>
        )}
      </div>

      {/* Navegação */}
      <nav className={`flex-grow px-2 pb-3 ${isCollapsed ? 'overflow-visible space-y-1' : 'overflow-y-auto space-y-0.5'}`}>
        <Item
          id="nav-portal"
          label="Menu Inicial"
          icon={LayoutGrid}
          active={activeTab === 'portal' && (!activeSgiView || activeSgiView === 'hub')}
          onClick={() => navigate('portal')}
          isCollapsed={isCollapsed}
        />
        <Item id="nav-dashboard" label="Dashboard SGI" icon={BarChart3} active={activeTab === 'dashboard'} onClick={() => navigate('dashboard')} isCollapsed={isCollapsed} />
        <Item id="nav-list" label="Registros (RAC)" icon={AlertTriangle} active={activeTab === 'list'} onClick={() => navigate('list')} isCollapsed={isCollapsed} />
        <Item
          id="nav-mudanca"
          label="Gestão de Mudanças"
          icon={RefreshCw}
          active={activeSgiView === 'mudanca'}
          onClick={() => {
            onOpenSgi?.('mudanca');
            setMobileOpen(false);
          }}
          isCollapsed={isCollapsed}
        />
        <Item id="nav-planos" label="Planos de Ação" icon={ListChecks} active={activeTab === 'planos'} onClick={() => navigate('planos')} isCollapsed={isCollapsed} />
        {hasMaintenanceAccess && (
          <Item
            id="nav-maintenance"
            label="Manutenção"
            icon={Sliders}
            active={activeTab === 'maintenance'}
            onClick={() => navigate('maintenance')}
            isCollapsed={isCollapsed}
          />
        )}

        {canCreateRac && (
          <Item
            label="Nova RAC"
            highlight
            icon={SquarePen}
            onClick={() => {
              onNewRac();
              setMobileOpen(false);
            }}
            isCollapsed={isCollapsed}
          />
        )}
      </nav>

      {/* Rodapé: tema + usuário + sair */}
      <div className={`shrink-0 border-t border-slate-200/80 p-2 ${isCollapsed ? 'flex flex-col items-center gap-1' : ''}`}>
        <div className={isCollapsed ? '' : 'mb-1'}>
          <Item
            id="header-tema-btn"
            label={tema === 'escuro' ? 'Modo claro' : 'Modo escuro'}
            icon={tema === 'escuro' ? Sun : Moon}
            onClick={onAlternarTema}
            isCollapsed={isCollapsed}
          />
        </div>
        {isCollapsed && <Item id="header-logout-btn" label="Sair" icon={LogOut} onClick={onLogout} isCollapsed />}
        <div
          className={`group relative flex items-center rounded-lg transition-colors ${
            activeTab === 'settings' ? 'bg-[color:var(--brand)]/[0.08]' : 'hover:bg-slate-200/60'
          } ${isCollapsed ? 'w-10 h-10 justify-center' : 'gap-2.5 px-2 py-2'}`}
        >
          {/* Clicar na foto/nome abre as Configurações */}
          <button
            id="nav-settings"
            type="button"
            onClick={() => navigate('settings')}
            className={`flex items-center min-w-0 cursor-pointer text-left ${isCollapsed ? 'justify-center' : 'gap-2.5 flex-1'}`}
            aria-label="Configurações da minha conta"
            title={isCollapsed ? undefined : 'Configurações da minha conta'}
          >
            <Avatar user={currentUser} size={32} />
            {!isCollapsed && (
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-900 truncate leading-tight">{currentUser.name}</span>
                <span className="block text-xs text-slate-500 truncate">{profileName}</span>
              </span>
            )}
          </button>
          {!isCollapsed && (
            <button
              id="header-logout-btn"
              type="button"
              onClick={onLogout}
              className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
              title="Sair"
              aria-label="Sair"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
          {isCollapsed && <Tooltip label={`Configurações • ${currentUser.name}`} />}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* ---------- MOBILE: barra superior ---------- */}
      <div className="md:hidden sticky top-0 z-40 bg-white border-b border-slate-200 h-14 px-4 flex items-center justify-between print:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <img src={logoImg} alt="Grupo ACLF" className="logo-marca h-7 w-auto object-contain" />
        <div className="w-9" />
      </div>

      {/* ---------- MOBILE: gaveta ---------- */}
      <div
        className={`md:hidden fixed inset-0 z-50 print:hidden transition-opacity duration-300 ${
          mobileOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
        <aside
          className={`absolute left-0 top-0 h-full w-[260px] bg-[#f9f9f9] shadow-2xl transition-transform duration-300 ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <button
            onClick={() => setMobileOpen(false)}
            className="absolute top-2 right-2 p-2 rounded-lg text-slate-500 hover:bg-slate-200/60 cursor-pointer z-10"
            aria-label="Fechar menu"
          >
            <X className="h-5 w-5" />
          </button>
          {renderSidebar(false, true)}
        </aside>
      </div>

      {/* ---------- DESKTOP: barra lateral fixa ---------- */}
      <aside
        id="sgi-header"
        className={`hidden md:block sticky top-0 h-screen shrink-0 bg-[#f9f9f9] border-r border-slate-200/80 z-40 print:hidden transition-[width] duration-300 ease-in-out ${
          collapsed ? 'w-[60px]' : 'w-[260px]'
        }`}
      >
        {renderSidebar(collapsed, false)}
      </aside>
    </>
  );
}
