/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Layers, FileText, ClipboardList, Sliders, LogOut, User, Building, Shield, LayoutGrid } from 'lucide-react';
import { Usuario } from '../types';
import logoImg from '../../img/logomarcaSGI.png';

interface HeaderProps {
  activeTab: 'portal' | 'dashboard' | 'list' | 'maintenance';
  setActiveTab: (tab: 'portal' | 'dashboard' | 'list' | 'maintenance') => void;
  onNewRac: () => void;
  currentUser: Usuario;
  obraName: string;
  profileName: string;
  hasMaintenanceAccess: boolean;
  onLogout: () => void;
  canCreateRac: boolean;
}

export default function Header({ 
  activeTab, 
  setActiveTab, 
  onNewRac,
  currentUser,
  obraName,
  profileName,
  hasMaintenanceAccess,
  onLogout,
  canCreateRac
}: HeaderProps) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 print:hidden" id="sgi-header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-24 items-center">
          {/* Logo & Branding */}
          <div className="flex items-center space-x-4 cursor-pointer" onClick={() => setActiveTab('portal')}>
            <div className="select-none font-sans py-1">
              <img src={logoImg} alt="Grupo ACLF" className="h-[60px] md:h-[72px] w-auto object-contain shrink-0 max-w-full" />
            </div>
            <div className="border-l border-slate-200 pl-4 hidden sm:block py-1">
              <span className="font-sans font-black text-sm tracking-wider block leading-none text-slate-800 uppercase">
                Sistemas SGI
              </span>
              <span className="text-[10px] uppercase tracking-widest font-mono text-slate-400 font-bold mt-1.5 block leading-none">
                Controle de Qualidade
              </span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex space-x-1 sm:space-x-2">
            <button
              id="nav-portal"
              onClick={() => setActiveTab('portal')}
              className={`px-3.5 py-2.5 rounded-lg text-xs uppercase tracking-wider font-bold transition-all duration-150 flex items-center space-x-2 ${
                activeTab === 'portal'
                  ? 'bg-[#1b4324] text-white shadow-xs'
                  : 'text-[#1b4324] bg-emerald-50/55 hover:bg-emerald-50'
              }`}
            >
              <LayoutGrid className="h-4 w-4 shrink-0" />
              <span>Início Portal</span>
            </button>

            {hasMaintenanceAccess && (
              <button
                id="nav-maintenance"
                onClick={() => setActiveTab('maintenance')}
                className={`px-3.5 py-2.5 rounded-lg text-xs uppercase tracking-wider font-semibold transition-all duration-150 flex items-center space-x-2 border ${
                  activeTab === 'maintenance'
                    ? 'bg-[#1b4324]/10 border-[#1b4324]/30 text-[#1b4324] font-bold shadow-xs'
                    : 'bg-white border-transparent text-slate-500 hover:bg-slate-105 hover:bg-slate-100 hover:text-[#1b4324]'
                }`}
                title="Acessar Configurações do Sistema"
              >
                <Sliders className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">Manutenção</span>
              </button>
            )}
          </nav>

          {/* User Session profile and Actions */}
          <div className="flex items-center space-x-4">
            {/* User identification card */}
            <div className="hidden lg:flex flex-col text-right justify-center">
              <span className="text-xs font-black text-slate-900 flex items-center justify-end space-x-1">
                <User className="w-3 h-3 text-[#1b4324] mr-0.5" />
                <span>{currentUser.name}</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium flex items-center justify-end space-x-1 mt-0.5">
                <Building className="w-3 h-3 text-[#1b4324]/40 mr-0.5" />
                <span>Escopo: <strong className="text-slate-600 uppercase">{obraName}</strong></span>
              </span>
            </div>

            {/* Logout Trigger button */}
            <button
              onClick={onLogout}
              className="p-2.5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 hover:border-rose-100 transition-all cursor-pointer flex items-center"
              title="Encerrar Sessão ativa"
              id="header-logout-btn"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
