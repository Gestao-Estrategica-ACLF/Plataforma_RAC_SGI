/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { RAC } from '../types';
import { 
  Search, 
  Filter, 
  Calendar, 
  User, 
  ChevronRight, 
  AlertTriangle, 
  CheckCircle2, 
  X, 
  Trash2, 
  Clock, 
  ArrowUpDown,
  SlidersHorizontal,
  Plus,
  Building,
  ArrowLeft
} from 'lucide-react';
import { SECTORS, ORIGINS } from '../data/mockData';
import PageHeader from './PageHeader';
import { confirmar } from '../lib/dialogo';

interface RACListProps {
  racList: RAC[];
  onSelectRac: (racId: string) => void;
  onDeleteRac: (racId: string) => void;
  onNewRac: () => void;
  canCreateRac?: boolean;
  canDeleteRac?: boolean;
  onBackToPortal?: () => void;
}

export default function RACList({ 
  racList, 
  onSelectRac, 
  onDeleteRac, 
  onNewRac,
  canCreateRac = true,
  canDeleteRac = true,
  onBackToPortal
}: RACListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSector, setSelectedSector] = useState('Todos');
  const [selectedOrigin, setSelectedOrigin] = useState('Todos');
  const [selectedEfficacy, setSelectedEfficacy] = useState('Todos');
  const [selectedResponsible, setSelectedResponsible] = useState('Todos');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'code-desc' | 'code-asc'>('date-desc');
  const [showFilters, setShowFilters] = useState(false);

  // Responsáveis presentes nas RACs visíveis
  const availableResponsibles = useMemo(() => {
    const names = new Set<string>();
    racList.forEach(rac => {
      if (rac.openedBy && rac.openedBy.trim()) {
        names.add(rac.openedBy.trim());
      }
      if (rac.immediateResponsible && rac.immediateResponsible.trim()) {
        names.add(rac.immediateResponsible.trim());
      }
      if (rac.actionPlan) {
        rac.actionPlan.forEach(action => {
          if (action.responsible && action.responsible.trim()) {
            names.add(action.responsible.trim());
          }
        });
      }
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [racList]);

  // Filter lists dynamically
  const filteredRacs = useMemo(() => {
    return racList
      .filter(rac => {
        const matchesSearch = 
          rac.controlCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
          rac.openedBy.toLowerCase().includes(searchTerm.toLowerCase()) ||
          rac.problemDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (rac.location && rac.location.toLowerCase().includes(searchTerm.toLowerCase())) ||
          rac.immediateResponsible.toLowerCase().includes(searchTerm.toLowerCase()) ||
          rac.actionPlan.some(action => action.responsible.toLowerCase().includes(searchTerm.toLowerCase()));
        
        const matchesSector = selectedSector === 'Todos' || rac.sector === selectedSector;
        const matchesOrigin = selectedOrigin === 'Todos' || rac.origin === selectedOrigin;
        const matchesEfficacy = selectedEfficacy === 'Todos' || rac.efficacyStatus === selectedEfficacy;
        const matchesResponsible = selectedResponsible === 'Todos' || 
          (rac.openedBy && rac.openedBy.trim() === selectedResponsible) ||
          (rac.immediateResponsible && rac.immediateResponsible.trim() === selectedResponsible) ||
          rac.actionPlan.some(action => action.responsible && action.responsible.trim() === selectedResponsible);

        return matchesSearch && matchesSector && matchesOrigin && matchesEfficacy && matchesResponsible;
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        } else if (sortBy === 'date-asc') {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        } else if (sortBy === 'code-desc') {
          return b.controlCode.localeCompare(a.controlCode);
        } else {
          return a.controlCode.localeCompare(b.controlCode);
        }
      });
  }, [racList, searchTerm, selectedSector, selectedOrigin, selectedEfficacy, selectedResponsible, sortBy]);

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedSector('Todos');
    setSelectedOrigin('Todos');
    setSelectedEfficacy('Todos');
    setSelectedResponsible('Todos');
    setSortBy('date-desc');
  };

  const getEfficacyBadgeClass = (status: 'Eficaz' | 'Ineficaz' | 'Em Avaliação') => {
    switch (status) {
      case 'Eficaz':
        return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200';
      case 'Ineficaz':
        return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200';
      default:
        return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6" id="rac-list-container">
      {/* Search and Main Toolbar */}
      <PageHeader
        icon={AlertTriangle}
        title="Registros (RAC)"
        onBack={onBackToPortal}
        actions={
          <>
              <button
                id="toggle-filters-btn"
                onClick={() => setShowFilters(!showFilters)}
                className={`cursor-pointer px-3.5 py-2 rounded-xl text-sm font-semibold border flex items-center gap-1.5 transition-all ${
                  showFilters || selectedSector !== 'Todos' || selectedOrigin !== 'Todos' || selectedEfficacy !== 'Todos' || selectedResponsible !== 'Todos'
                    ? 'bg-[color:var(--brand)]/[0.07] border-[color:var(--brand-fg)]/30 text-[color:var(--brand-fg)]'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-[color:var(--brand-fg)]/40 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Filtros</span>
                {(selectedSector !== 'Todos' || selectedOrigin !== 'Todos' || selectedEfficacy !== 'Todos' || selectedResponsible !== 'Todos') && (
                  <span className="w-2 h-2 rounded-full bg-[color:var(--brand)]" />
                )}
              </button>

              {canCreateRac && (
                <button
                  id="create-rac-floating-btn"
                  onClick={onNewRac}
                  className="cursor-pointer bg-[color:var(--brand)] hover:bg-[color:var(--brand-light)] text-white px-3.5 py-2 rounded-xl text-sm font-semibold shadow-sm hover:shadow transition-all flex items-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Nova RAC</span>
                </button>
              )}
          </>
        }
      />

      {/* Advanced Filter drawer/section */}
      {showFilters && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4"
          id="filters-drawer"
        >
          {/* Sector Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500 block">Setor/Processo</label>
            <select
              id="filter-sector"
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:border-[color:var(--brand-fg)]/50 focus:outline-none font-medium text-slate-800 cursor-pointer transition-all"
            >
              <option value="Todos">Todos os Setores</option>
              {SECTORS.map(sec => <option key={sec} value={sec}>{sec}</option>)}
            </select>
          </div>

          {/* Origin Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500 block">Origem de Abertura</label>
            <select
              id="filter-origin"
              value={selectedOrigin}
              onChange={(e) => setSelectedOrigin(e.target.value)}
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:border-[color:var(--brand-fg)]/50 focus:outline-none font-medium text-slate-800 cursor-pointer transition-all"
            >
              <option value="Todos">Todas as Origens</option>
              {ORIGINS.map(org => <option key={org} value={org}>{org}</option>)}
            </select>
          </div>

          {/* Responsible Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500 block">Responsável</label>
            <select
              id="filter-responsible"
              value={selectedResponsible}
              onChange={(e) => setSelectedResponsible(e.target.value)}
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:border-[color:var(--brand-fg)]/50 focus:outline-none font-medium text-slate-800 cursor-pointer transition-all"
            >
              <option value="Todos">Todos os Responsáveis</option>
              {availableResponsibles.map(resp => (
                <option key={resp} value={resp}>
                  {resp}
                </option>
              ))}
            </select>
          </div>

          {/* Efficacy Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500 block">Eficácia (SGI)</label>
            <select
              id="filter-efficacy"
              value={selectedEfficacy}
              onChange={(e) => setSelectedEfficacy(e.target.value)}
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:border-[color:var(--brand-fg)]/50 focus:outline-none font-medium text-slate-800 cursor-pointer transition-all"
            >
              <option value="Todos">Todos os Status</option>
              <option value="Em Avaliação">Em Avaliação</option>
              <option value="Eficaz">Eficaz</option>
              <option value="Ineficaz">Ineficaz</option>
            </select>
          </div>

          {/* Sort By Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500 block">Ordenação</label>
            <select
              id="filter-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:border-[color:var(--brand-fg)]/50 focus:outline-none font-medium text-slate-800 cursor-pointer transition-all"
            >
              <option value="date-desc">Data (Recente → Antiga)</option>
              <option value="date-asc">Data (Antiga → Recente)</option>
              <option value="code-desc">Código (Decrescente)</option>
              <option value="code-asc">Código (Crescente)</option>
            </select>
          </div>

          <div className="sm:col-span-2 md:col-span-3 lg:col-span-5 flex justify-end items-center pt-3 border-t border-slate-100">
            <button
              onClick={clearFilters}
              className="text-xs text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors block"
            >
              Limpar filtros
            </button>
          </div>
        </motion.div>
      )}

      {/* Search Input Bar */}
      <div className="relative" id="search-input-wrapper">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-slate-400" />
        </div>
        <input
          type="text"
          id="rac-search-input"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar por código, problema, local ou responsável..."
          className="block w-full pl-11 pr-10 py-3 border border-slate-200/80 rounded-2xl bg-white text-sm text-slate-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.04)] focus:outline-none focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:border-[color:var(--brand-fg)]/50 transition-all"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* RAC Grid/List Output */}
      {filteredRacs.length === 0 ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl py-16 px-4 flex flex-col items-center justify-center text-center space-y-4">
          <div className="bg-[color:var(--brand)]/[0.07] text-[color:var(--brand-fg)]/60 p-4 rounded-2xl">
            <Search className="h-8 w-8" />
          </div>
          <div className="max-w-md space-y-1">
            <h3 className="text-base font-bold text-slate-900">Nenhum registro encontrado</h3>
            <p className="text-slate-500 text-xs leading-relaxed">
              Não encontramos nenhum RAC que corresponda com sua pesquisa atual ou aos filtros selecionados.
            </p>
          </div>
          <button
            onClick={clearFilters}
            className="text-sm font-semibold text-white bg-[color:var(--brand)] hover:bg-[color:var(--brand-light)] px-4 py-2 rounded-xl shadow-sm transition-colors cursor-pointer"
          >
            Limpar filtros e busca
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" id="rac-grid">
          {filteredRacs.map((rac) => {
            // Action plan computations for this individual card
            const totalActions = rac.actionPlan.filter(a => a.status !== 'Cancelada').length;
            const completedActions = rac.actionPlan.filter(a => a.status === 'Concluída').length;
            const progressPct = totalActions ? Math.round((completedActions / totalActions) * 100) : 0;

            return (
              <motion.div
                key={rac.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white border border-slate-200/80 hover:border-[color:var(--brand-fg)]/30 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 ease-out flex flex-col overflow-hidden relative group cursor-pointer"
                onClick={() => onSelectRac(rac.id)}
                title={rac.location ? `Local: ${rac.location}` : undefined}
              >
                {/* Faixa de status (eficácia) */}
                <div className="p-4 flex-1 flex flex-col gap-3">
                  {/* 1. Código + status */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-mono font-bold text-[color:var(--brand-fg)] bg-[color:var(--brand)]/[0.07] px-1.5 py-0.5 rounded-md">
                        {rac.controlCode}
                      </span>
                      {/* Excluir fica longe da seta de abrir, para evitar clique acidental */}
                      {canDeleteRac && (
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            if (await confirmar(`A RAC ${rac.controlCode} será excluída. Esta ação não pode ser desfeita.`, { titulo: 'Excluir RAC?', perigo: true })) {
                              onDeleteRac(rac.id);
                            }
                          }}
                          className="p-1 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                          title="Excluir RAC"
                          aria-label={`Excluir RAC ${rac.controlCode}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${getEfficacyBadgeClass(rac.efficacyStatus)}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      {rac.efficacyStatus}
                    </span>
                  </div>

                  {/* 2. O problema (informação principal) */}
                  <p className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2 min-h-[2.5rem]">
                    {rac.problemDescription || 'Sem descrição do problema'}
                  </p>

                  {/* 3. Contexto em uma linha: setor • data */}
                  <div className="flex items-center gap-x-3 gap-y-1 flex-wrap text-[11px] text-slate-500">
                    <span className="flex items-center gap-1 min-w-0">
                      <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate max-w-[180px]">{rac.sector}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {new Date(rac.createdAt).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>

                {/* 4. Rodapé: responsável + progresso do plano + ações */}
                <div className="px-4 py-3 border-t border-slate-100 flex items-center gap-3">
                  <span
                    className="w-7 h-7 rounded-full bg-[color:var(--brand)]/10 text-[color:var(--brand-fg)] text-[10px] font-black flex items-center justify-center shrink-0"
                    title={`Aberto por: ${rac.openedBy}`}
                  >
                    {(rac.openedBy || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('')}
                  </span>

                  <div className="flex-1 min-w-0" title={`Plano de ação: ${completedActions} de ${totalActions} concluídas`}>
                    <div className="flex items-center justify-between text-[10.5px] text-slate-500 mb-1">
                      <span className="truncate">{rac.openedBy}</span>
                      <span className="font-mono font-semibold shrink-0 ml-2">
                        {totalActions ? `${completedActions}/${totalActions} ações` : 'Sem ações'}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <motion.div
                        className="bg-gradient-to-r from-[color:var(--brand-mid)] to-[color:var(--brand)] h-full rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPct}%` }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => onSelectRac(rac.id)}
                      className="p-1.5 text-slate-400 group-hover:text-[color:var(--brand-fg)] rounded-md transition-colors cursor-pointer"
                      title="Ver detalhes"
                    >
                      <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
