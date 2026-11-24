/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { RAC, Obra } from '../types';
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
  Building
} from 'lucide-react';
import { SECTORS, ORIGINS } from '../data/mockData';

interface RACListProps {
  racList: RAC[];
  onSelectRac: (racId: string) => void;
  onDeleteRac: (racId: string) => void;
  onNewRac: () => void;
  obras: Obra[];
  canCreateRac?: boolean;
  canDeleteRac?: boolean;
  onBackToPortal?: () => void;
}

export default function RACList({ 
  racList, 
  onSelectRac, 
  onDeleteRac, 
  onNewRac, 
  obras,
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

  // Extract unique responsible names based on visible racList (this obeys profile and obra restrictions!)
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
        return 'bg-[#1b4324]/10 text-[#1b4324] border-[#1b4324]/40';
      case 'Ineficaz':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-[#cca43b]/10 text-[#cca43b] border-[#cca43b]/40';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6" id="rac-list-container">
      {/* Search and Main Toolbar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        {/* Title and stats summary */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center space-x-2">
            <span>Registros de Análise de Causa (RAC)</span>
            <span className="text-sm font-semibold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full font-mono">
              {filteredRacs.length}
            </span>
          </h2>
          <p className="text-slate-500 text-xs mt-1">Busque, filtre e gerencie todas as não conformidades e problemas detectados.</p>
        </div>

        {/* Buttons */}
        <div className="flex items-center space-x-2">
          {onBackToPortal && (
            <button
              onClick={onBackToPortal}
              className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:text-[#1b4324] bg-white border border-slate-200 hover:border-[#1b4324] rounded-lg shadow-xs transition-all cursor-pointer"
            >
              ← Painel Portal
            </button>
          )}

          <button
            id="toggle-filters-btn"
            onClick={() => setShowFilters(!showFilters)}
            className={`cursor-pointer px-3.5 py-2 rounded-lg text-xs uppercase tracking-wider font-semibold border flex items-center space-x-1.5 transition-all ${
              showFilters || selectedSector !== 'Todos' || selectedOrigin !== 'Todos' || selectedEfficacy !== 'Todos' || selectedResponsible !== 'Todos'
                ? 'bg-[#1b4324] border-[#1b4324] text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filtros</span>
            {(selectedSector !== 'Todos' || selectedOrigin !== 'Todos' || selectedEfficacy !== 'Todos' || selectedResponsible !== 'Todos') && (
              <span className="w-2 h-2 rounded-full bg-white" />
            )}
          </button>

          {canCreateRac && (
            <button
              id="create-rac-floating-btn"
              onClick={onNewRac}
              className="cursor-pointer bg-[#1b4324] hover:bg-[#15341c] text-white px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider shadow-sm flex items-center space-x-1.5"
            >
              <Plus className="h-4.5 w-4.5" />
              <span>Criar RAC</span>
            </button>
          )}
        </div>
      </div>

      {/* Advanced Filter drawer/section */}
      {showFilters && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="bg-slate-50 border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4"
          id="filters-drawer"
        >
          {/* Sector Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block">Setor/Processo</label>
            <select
              id="filter-sector"
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="w-full text-xs bg-white border border-slate-200 rounded p-2 focus:ring-1 focus:ring-slate-900 focus:outline-none font-medium"
            >
              <option value="Todos">Todos os Setores</option>
              {SECTORS.map(sec => <option key={sec} value={sec}>{sec}</option>)}
            </select>
          </div>

          {/* Origin Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block">Origem de Abertura</label>
            <select
              id="filter-origin"
              value={selectedOrigin}
              onChange={(e) => setSelectedOrigin(e.target.value)}
              className="w-full text-xs bg-white border border-slate-200 rounded p-2 focus:ring-1 focus:ring-slate-900 focus:outline-none font-medium"
            >
              <option value="Todos">Todas as Origens</option>
              {ORIGINS.map(org => <option key={org} value={org}>{org}</option>)}
            </select>
          </div>

          {/* Responsible Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block">Responsável</label>
            <select
              id="filter-responsible"
              value={selectedResponsible}
              onChange={(e) => setSelectedResponsible(e.target.value)}
              className="w-full text-xs bg-white border border-slate-200 rounded p-2 focus:ring-1 focus:ring-slate-900 focus:outline-none font-medium"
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
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block">Eficácia (SGI)</label>
            <select
              id="filter-efficacy"
              value={selectedEfficacy}
              onChange={(e) => setSelectedEfficacy(e.target.value)}
              className="w-full text-xs bg-white border border-slate-200 rounded p-2 focus:ring-1 focus:ring-slate-900 focus:outline-none font-medium"
            >
              <option value="Todos">Todos os Status</option>
              <option value="Em Avaliação">Em Avaliação</option>
              <option value="Eficaz">Eficaz</option>
              <option value="Ineficaz">Ineficaz</option>
            </select>
          </div>

          {/* Sort By Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block">Ordenação</label>
            <select
              id="filter-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full text-xs bg-white border border-slate-200 rounded p-2 focus:ring-1 focus:ring-slate-900 focus:outline-none font-medium"
            >
              <option value="date-desc">Data (Recente → Antiga)</option>
              <option value="date-asc">Data (Antiga → Recente)</option>
              <option value="code-desc">Código (Decrescente)</option>
              <option value="code-asc">Código (Crescente)</option>
            </select>
          </div>

          <div className="sm:col-span-2 md:col-span-3 lg:col-span-5 flex justify-end items-center pt-2 border-t border-slate-200">
            <button
              onClick={clearFilters}
              className="text-xs text-rose-600 hover:text-rose-800 font-semibold cursor-pointer underline hover:no-underline transition-colors block"
            >
              Limpar Todos os Ajustes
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
          placeholder="Pesquise por código de controle, descrição do problema, local ou responsável pela abertura..."
          className="block w-full pl-11 pr-4 py-3 border border-slate-200 rounded-lg bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#1b4324] transition-all"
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
        <div className="bg-white border border-slate-200 rounded-xl py-16 px-4 flex flex-col items-center justify-center text-center space-y-4">
          <div className="bg-slate-100 text-slate-400 p-4 rounded-full">
            <Search className="h-8 w-8" />
          </div>
          <div className="max-w-md space-y-1">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Nenhum Registro Encontrado</h3>
            <p className="text-slate-500 text-xs leading-relaxed">
              Não encontramos nenhum RAC que corresponda com sua pesquisa atual ou aos filtros selecionados.
            </p>
          </div>
          <button
            onClick={clearFilters}
            className="text-xs font-bold uppercase tracking-wider text-white bg-[#1b4324] hover:bg-[#15341c] px-4 py-2 rounded-lg transition-colors cursor-pointer"
          >
            Limpar filtros e redefinir busca
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="rac-grid">
          {filteredRacs.map((rac) => {
            // Action plan computations for this individual card
            const totalActions = rac.actionPlan.length;
            const completedActions = rac.actionPlan.filter(a => a.status === 'Concluída').length;
            const progressPct = totalActions ? Math.round((completedActions / totalActions) * 100) : 0;

            return (
              <motion.div
                key={rac.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white border border-slate-200 hover:border-slate-350 rounded-xl shadow-xs hover:shadow-xs transition-all duration-150 flex flex-col justify-between overflow-hidden relative group cursor-pointer"
                onClick={() => onSelectRac(rac.id)}
              >
                {/* Visual Accent bar depending on efficacy */}
                <div className={`h-1.5 w-full ${
                  rac.efficacyStatus === 'Eficaz' ? 'bg-[#1b4324]' : rac.efficacyStatus === 'Ineficaz' ? 'bg-rose-500' : 'bg-[#cca43b]'
                }`} />

                {/* Card Header Body */}
                <div className="p-5 flex-1 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-extrabold text-slate-700 bg-slate-100 px-2.5 py-1 rounded">
                      {rac.controlCode}
                    </span>
                    
                    <span className={`text-[11px] uppercase tracking-wide font-bold px-2 py-0.5 border rounded-full ${getEfficacyBadgeClass(rac.efficacyStatus)}`}>
                      {rac.efficacyStatus === 'Em Avaliação' ? 'Em Avaliação' : `SGI: ${rac.efficacyStatus}`}
                    </span>
                  </div>

                  {/* Metadata line */}
                  <div className="flex items-center space-x-2 text-[11px] text-slate-400 font-medium">
                    <span className="bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded font-mono font-bold leading-none">
                      {rac.sector}
                    </span>
                    <span>•</span>
                    <span className="flex items-center">
                      <Calendar className="w-3 h-3 text-slate-400 mr-1" />
                      {new Date(rac.createdAt).toLocaleDateString('pt-BR')}
                    </span>
                  </div>

                  {/* Problem Description */}
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold uppercase tracking-tight text-slate-900 group-hover:text-slate-950 transition-colors line-clamp-1 leading-tight">
                      Causa Raiz: {rac.causesAnalysis[0]?.cause || 'Não definida'}
                    </h4>
                    <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                      {rac.problemDescription}
                    </p>
                  </div>

                  {/* Obra and Location details */}
                  <div className="text-[11px] text-slate-400 font-medium bg-slate-50/70 p-2 rounded border border-slate-100 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-500">Obra:</span>
                      <span className="text-slate-800 font-bold">{obras?.find(o => o.id === rac.obraId)?.name || rac.obraId}</span>
                    </div>
                    {rac.location && (
                      <div className="flex items-center justify-between border-t border-slate-200/50 pt-1 mt-1">
                        <span className="font-semibold text-slate-500">Local:</span>
                        <span className="text-slate-700 font-medium truncate max-w-[180px]" title={rac.location}>{rac.location}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Progress in Action Plans */}
                <div className="px-5 pb-3 border-t border-slate-50 pt-3 bg-slate-50/20">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-1">
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>Plano de Ação:</span>
                    </span>
                    <span className="font-semibold font-mono">
                      {completedActions}/{totalActions} ({progressPct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-1 rounded overflow-hidden">
                    <motion.div
                      className="bg-[#1b4324] h-full rounded"
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPct}%` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/40">
                  <div className="flex items-center space-x-1.5 text-xs text-slate-400 font-medium">
                    <User className="h-3.5 w-3.5 text-[#1b4324]" />
                    <span className="line-clamp-1 leading-none">Por: {rac.openedBy}</span>
                  </div>

                  <div className="flex items-center space-x-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => onSelectRac(rac.id)}
                      className="text-xs font-bold text-slate-800 hover:text-white bg-white hover:bg-[#1b4324] border border-slate-200 hover:border-[#1b4324] px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      Ver Detalhes
                    </button>
                    {canDeleteRac && (
                      <button
                        onClick={() => {
                          if (confirm(`Tem certeza de que deseja excluir o registro de RAC ${rac.controlCode}?`)) {
                            onDeleteRac(rac.id);
                          }
                        }}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                        title="Excluir RAC"
                      >
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>
                    )}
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
