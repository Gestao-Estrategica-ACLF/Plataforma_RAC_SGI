/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { RAC, ActionPlanItem, Obra } from '../types';
import { 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  TrendingUp, 
  Users, 
  BarChart, 
  Calendar,
  Layers,
  ChevronRight,
  ShieldCheck,
  Building2,
  FileCheck2
} from 'lucide-react';

interface DashboardProps {
  racList: RAC[];
  onSelectRac: (racId: string) => void;
  onOpenNewRac: () => void;
  obras: Obra[];
  canCreateRac?: boolean;
  onBackToPortal?: () => void;
}

export default function Dashboard({ 
  racList, 
  onSelectRac, 
  onOpenNewRac, 
  obras, 
  canCreateRac = true,
  onBackToPortal
}: DashboardProps) {
  const [selectedSector, setSelectedSector] = useState<string>('Todos');

  // Available sectors from list
  const sectors = useMemo(() => {
    const list = new Set<string>();
    racList.forEach(r => {
      if (r.sector) list.add(r.sector);
    });
    return ['Todos', ...Array.from(list)];
  }, [racList]);

  // Filtered RACs for statistical calculation
  const filteredRacs = useMemo(() => {
    if (selectedSector === 'Todos') return racList;
    return racList.filter(r => r.sector === selectedSector);
  }, [racList, selectedSector]);

  // Calculations
  const stats = useMemo(() => {
    const total = filteredRacs.length;
    let eficazCount = 0;
    let emAvaliacaoCount = 0;
    let ineficazCount = 0;

    let totalActions = 0;
    let completedActions = 0;
    let pendingActions = 0;
    let inProgressActions = 0;

    const sectorCounts: { [key: string]: number } = {};
    const originCounts: { [key: string]: number } = {};
    const classificationCounts: { [key: string]: number } = {};
    const obraCounts: { [key: string]: number } = {};

    const pendingActionItems: { racCode: string; racId: string; item: ActionPlanItem }[] = [];

    filteredRacs.forEach(rac => {
      // SGI Efficacy Status
      if (rac.efficacyStatus === 'Eficaz') eficazCount++;
      else if (rac.efficacyStatus === 'Ineficaz') ineficazCount++;
      else emAvaliacaoCount++;

      // Sector Counts
      sectorCounts[rac.sector] = (sectorCounts[rac.sector] || 0) + 1;
      originCounts[rac.origin] = (originCounts[rac.origin] || 0) + 1;
      classificationCounts[rac.classification] = (classificationCounts[rac.classification] || 0) + 1;
      
      // Obra Counts
      if (rac.obraId) {
        obraCounts[rac.obraId] = (obraCounts[rac.obraId] || 0) + 1;
      }

      // Action plans
      rac.actionPlan.forEach(action => {
        totalActions++;
        if (action.status === 'Concluída') completedActions++;
        else if (action.status === 'Em Andamento') {
          inProgressActions++;
          pendingActionItems.push({ racCode: rac.controlCode, racId: rac.id, item: action });
        } else {
          pendingActions++;
          pendingActionItems.push({ racCode: rac.controlCode, racId: rac.id, item: action });
        }
      });
    });

    const completionRate = totalActions ? Math.round((completedActions / totalActions) * 100) : 0;
    const efficacyRate = total ? Math.round((eficazCount / total) * 100) : 0;

    // Sort pending actions by deadline (earliest first)
    pendingActionItems.sort((a, b) => new Date(a.item.deadline).getTime() - new Date(b.item.deadline).getTime());

    return {
      total,
      eficazCount,
      emAvaliacaoCount,
      ineficazCount,
      totalActions,
      completedActions,
      pendingActions,
      inProgressActions,
      completionRate,
      efficacyRate,
      sectorCounts,
      originCounts,
      classificationCounts,
      obraCounts,
      pendingActionList: pendingActionItems.slice(0, 5) // top 5 soonest
    };
  }, [filteredRacs]);

  // Sector Bars styling
  const sectorBreakdownData = useMemo(() => {
    return Object.entries(stats.sectorCounts)
      .map(([name, count]) => ({
        name,
        count: Number(count),
        percentage: stats.total ? Math.round((Number(count) / stats.total) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count);
  }, [stats]);

  // Origin breakout styling
  const originBreakdownData = useMemo(() => {
    return Object.entries(stats.originCounts)
      .map(([name, count]) => ({
        name,
        count: Number(count),
        percentage: stats.total ? Math.round((Number(count) / stats.total) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count);
  }, [stats]);

  // Obra breakout styling
  const obraBreakdownData = useMemo(() => {
    return Object.entries(stats.obraCounts || {})
      .map(([id, count]) => {
        const name = obras.find(o => o.id === id)?.name || id;
        return {
          id,
          name,
          count: Number(count),
          percentage: stats.total ? Math.round((Number(count) / stats.total) * 100) : 0
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [stats, obras]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6" id="dashboard-container">
      {/* Dashboard Top Navigation & Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 pb-2 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-black text-[#1b4324] uppercase tracking-wider" id="dashboard-title">
            DASHBOARD
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Análises em tempo real, status das tratativas e acompanhamento dos Planos de Ação.
          </p>
        </div>

        {/* Sector quick selector and Back button */}
        <div className="flex flex-wrap items-center gap-3">
          {onBackToPortal && (
            <button
              onClick={onBackToPortal}
              className="px-3.5 py-1.5 text-xs font-bold text-slate-600 hover:text-[#1b4324] bg-white border border-slate-200 hover:border-[#1b4324] rounded-lg shadow-xs transition-all cursor-pointer"
            >
              ← Painel Portal
            </button>
          )}

          <div className="flex items-center space-x-3 bg-white px-3 py-1.5 border border-slate-200 rounded-lg shadow-xs">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">Filtrar Setor:</span>
            <select
              id="dash-sector-filter"
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="text-sm font-medium text-slate-700 bg-transparent border-none focus:outline-none focus:ring-0 cursor-pointer pr-8"
            >
              {sectors.map(sec => (
                <option key={sec} value={sec}>{sec}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" id="kpi-grid">
        {/* Total RACs */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4"
        >
          <div className="p-3 bg-slate-100 rounded-lg text-slate-600">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Total de RACs</span>
            <span className="text-2xl font-bold text-slate-950 mt-1 block leading-none">{stats.total}</span>
            <span className="text-[11px] text-slate-500 mt-1 block">Registrados no sistema SGI</span>
          </div>
        </motion.div>

        {/* Efficacy Rate */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="bg-white p-5 rounded border border-slate-200 shadow-xs flex items-center space-x-4"
        >
          <div className="p-3 bg-slate-100 rounded text-slate-800">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Taxa de Eficácia</span>
            <span className="text-2xl font-bold text-slate-900 mt-1 block leading-none">{stats.efficacyRate}%</span>
            <div className="w-full bg-slate-100 h-1.5 rounded mt-2 relative overflow-hidden">
              <motion.div 
                className="bg-[#1b4324] h-1.5 rounded"
                initial={{ width: 0 }}
                animate={{ width: `${stats.efficacyRate}%` }}
                transition={{ duration: 0.8 }}
              />
            </div>
          </div>
        </motion.div>

        {/* Action Completion Rate */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="bg-white p-5 rounded border border-slate-200 shadow-xs flex items-center space-x-4"
        >
          <div className="p-3 bg-slate-100 rounded text-slate-800">
            <CheckCircle2 className="h-6 w-6 text-[#1b4324]" />
          </div>
          <div className="flex-1">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Conclusão de Ações</span>
            <span className="text-2xl font-bold text-slate-900 mt-1 block leading-none">{stats.completionRate}%</span>
            <div className="w-full bg-slate-100 h-1.5 rounded mt-2 relative overflow-hidden">
              <motion.div 
                className="bg-[#2d6a4f] h-1.5 rounded"
                initial={{ width: 0 }}
                animate={{ width: `${stats.completionRate}%` }}
                transition={{ duration: 0.8 }}
              />
            </div>
          </div>
        </motion.div>

        {/* Pending Actions */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.15 }}
          className="bg-white p-5 rounded border border-slate-200 shadow-xs flex items-center space-x-4"
        >
          <div className="p-3 bg-slate-100 rounded text-slate-600">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Ações em Aberto</span>
            <span className="text-2xl font-bold text-slate-900 mt-1 block leading-none">
              {stats.pendingActions + stats.inProgressActions}
            </span>
            <span className="text-[11px] text-slate-500 mt-1 block font-mono">
              {stats.inProgressActions} em andamento / {stats.pendingActions} pendentes
            </span>
          </div>
        </motion.div>
      </div>

      {/* Charts & Distributions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6" id="dashboard-charts-row">
        {/* Efficacy Status Donut / Breakdown Chart */}
        <div className="bg-white p-5 rounded border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-slate-900 text-base flex items-center space-x-2">
              <FileCheck2 className="h-4 w-4 text-slate-900" />
              <span>Eficácia das Ações (SGI)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">Status verificado pelo time da qualidade.</p>
          </div>

          {/* Custom SVG Donut Component */}
          <div className="flex justify-center items-center my-6 relative">
            <svg className="w-36 h-36 transform -rotate-90">
              {(() => {
                const total = stats.total || 1;
                const r = 50;
                const circ = 2 * Math.PI * r;
                const efStroke = (stats.eficazCount / total) * circ;
                const avStroke = (stats.emAvaliacaoCount / total) * circ;
                const infStroke = (stats.ineficazCount / total) * circ;

                return (
                  <>
                    {/* Background circle */}
                    <circle cx="72" cy="72" r={r} fill="transparent" stroke="#f1f5f9" strokeWidth="12" />
                    {/* Eficaz */}
                    <circle 
                      cx="72" cy="72" r={r} fill="transparent" stroke="#1b4324" strokeWidth="12" 
                      strokeDasharray={`${efStroke} ${circ}`}
                      strokeDashoffset="0"
                      strokeLinecap="round"
                    />
                    {/* Em Avaliacao */}
                    <circle 
                      cx="72" cy="72" r={r} fill="transparent" stroke="#cca43b" strokeWidth="12" 
                      strokeDasharray={`${avStroke} ${circ}`}
                      strokeDashoffset={-efStroke}
                      strokeLinecap="round"
                    />
                    {/* Ineficaz */}
                    <circle 
                      cx="72" cy="72" r={r} fill="transparent" stroke="#ef4444" strokeWidth="12" 
                      strokeDasharray={`${infStroke} ${circ}`}
                      strokeDashoffset={-(efStroke + avStroke)}
                      strokeLinecap="round"
                    />
                  </>
                );
              })()}
            </svg>
            <div className="absolute text-center">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest block">Taxa</span>
              <span className="text-2xl font-extrabold text-slate-900">{stats.efficacyRate}%</span>
            </div>
          </div>

          {/* Legend list */}
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs font-medium">
              <div className="flex items-center space-x-2 text-slate-650">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1b4324] block animate-pulse" />
                <span className="font-bold text-slate-700">Eficazes</span>
              </div>
              <span className="text-slate-800 font-extrabold">{stats.eficazCount} RACs ({stats.total ? Math.round((stats.eficazCount / stats.total) * 100) : 0}%)</span>
            </div>
            <div className="flex items-center justify-between text-xs font-medium">
              <div className="flex items-center space-x-2 text-slate-650">
                <span className="w-2.5 h-2.5 rounded-full bg-[#cca43b] block" />
                <span className="font-bold text-slate-700">Em Avaliação</span>
              </div>
              <span className="text-slate-800 font-extrabold">{stats.emAvaliacaoCount} RACs ({stats.total ? Math.round((stats.emAvaliacaoCount / stats.total) * 100) : 0}%)</span>
            </div>
            <div className="flex items-center justify-between text-xs font-medium">
              <div className="flex items-center space-x-2 text-slate-650">
                <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444] block" />
                <span className="font-bold text-slate-700">Ineficazes</span>
              </div>
              <span className="text-slate-800 font-extrabold">{stats.ineficazCount} RACs ({stats.total ? Math.round((stats.ineficazCount / stats.total) * 100) : 0}%)</span>
            </div>
          </div>
        </div>

        {/* Sector Distribution List Bar-Chart style */}
        <div className="bg-white p-5 rounded border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-slate-900 text-base flex items-center space-x-2">
              <Building2 className="h-4 w-4 text-slate-900" />
              <span>Distribuição por Setor / Processo</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">Ocorrências iniciadas por cada macro-área</p>
          </div>

          <div className="my-4 space-y-3.5 flex-1 flex flex-col justify-center">
            {sectorBreakdownData.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-sm">Nenhum registro para este filtro.</div>
            ) : (
              sectorBreakdownData.map((sec, idx) => (
                <div key={sec.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{sec.name}</span>
                    <span className="text-slate-500 font-mono font-medium">{sec.count} ({sec.percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded overflow-hidden">
                    <motion.div 
                      className={`h-full rounded ${
                        idx === 0 ? 'bg-[#1b4324]' : idx === 1 ? 'bg-[#2d6a4f]' : 'bg-[#52b788]'
                      }`}
                      initial={{ width: 0 }}
                      animate={{ width: `${sec.percentage}%` }}
                      transition={{ duration: 0.6, delay: idx * 0.1 }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 text-center">
            <span className="text-[11px] text-slate-400 font-medium">As áreas com mais causas mapeadas demandam maior vigilância de processos.</span>
          </div>
        </div>

        {/* Origin breakout Card */}
        <div className="bg-white p-5 rounded border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-slate-900 text-base flex items-center space-x-2">
              <TrendingUp className="h-4 w-4 text-slate-900" />
              <span>Canais de Origem do Problema</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">Principais fatores desencadeadores da RAC</p>
          </div>

          <div className="my-4 space-y-3.5 flex-1 flex flex-col justify-center">
            {originBreakdownData.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-sm">Nenhum registro para este filtro.</div>
            ) : (
              originBreakdownData.map((ori, idx) => (
                <div key={ori.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{ori.name}</span>
                    <span className="text-slate-500 font-mono font-medium">{ori.count} ({ori.percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded overflow-hidden">
                    <motion.div 
                      className={`h-full rounded ${
                        ori.name === 'Processo' ? 'bg-[#1b4324]' : ori.name === 'Auditoria Interna' ? 'bg-[#2d6a4f]' : 'bg-[#74c69d]'
                      }`}
                      initial={{ width: 0 }}
                      animate={{ width: `${ori.percentage}%` }}
                      transition={{ duration: 0.6, delay: idx * 0.1 }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 text-center">
            <span className="text-[11px] text-slate-400 font-medium">Auditorias atuam prevenindo anomalias antes que clientes as detectem.</span>
          </div>
        </div>

        {/* Obra distribution Card */}
        <div className="bg-white p-5 rounded border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-slate-900 text-base flex items-center space-x-2">
              <Building2 className="h-4.5 w-4.5 text-slate-950" />
              <span>Distribuição por Obra / Filial</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">Ocorrências registradas por filial da empresa</p>
          </div>

          <div className="my-4 space-y-3.5 flex-1 flex flex-col justify-center">
            {obraBreakdownData.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-sm italic">Nenhum registro para este filtro.</div>
            ) : (
              obraBreakdownData.map((obr, idx) => (
                <div key={obr.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{obr.name}</span>
                    <span className="text-slate-500 font-mono font-medium">{obr.count} ({obr.percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded overflow-hidden">
                    <motion.div 
                      className={`h-full rounded ${
                        idx === 0 ? 'bg-[#1b4324]' : idx === 1 ? 'bg-[#2d6a4f]' : 'bg-[#52b788]'
                      }`}
                      initial={{ width: 0 }}
                      animate={{ width: `${obr.percentage}%` }}
                      transition={{ duration: 0.6, delay: idx * 0.1 }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 text-center">
            <span className="text-[11px] text-slate-400 font-medium">Assegura a transparência e controle de qualidade descentralizado.</span>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Action Plan Items Due + Quick Process flow */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-bottom-row">
        {/* Pending Actions List - Highly Practical! */}
        <div className="lg:col-span-2 bg-white p-5 rounded border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 text-base flex items-center space-x-2">
                <Calendar className="h-4.5 w-4.5 text-slate-900" />
                <span>Tratativas Próximas do Vencimento</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Pendências imediatas do Plano de Ação das RACs.</p>
            </div>
            <span className="bg-slate-100 text-slate-600 text-xs font-semibold px-2.5 py-1 rounded">
              Prazos Ordenados
            </span>
          </div>

          {stats.pendingActionList.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-sm italic">
              Não há ações pendentes nas RACs deste filtro. Parabêntes!
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.pendingActionList.map(({ racCode, racId, item }) => (
                <div key={item.id} className="py-3 flex items-start justify-between space-x-3 text-sm hover:bg-slate-50/50 p-2 rounded transition-colors">
                  <div className="space-y-1">
                    <span 
                      onClick={() => onSelectRac(racId)}
                      className="text-xs font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded cursor-pointer hover:bg-slate-200 transition-colors"
                    >
                      {racCode}
                    </span>
                    <p className="font-medium text-slate-800 line-clamp-1 leading-snug">{item.action}</p>
                    <div className="flex items-center space-x-3 text-xs text-slate-500">
                      <span className="flex items-center space-x-1">
                        <Users className="h-3 w-3 text-slate-400" />
                        <span>{item.responsible}</span>
                      </span>
                      <span>•</span>
                      <span className="font-semibold">Prazo: {new Date(item.deadline).toLocaleDateString('pt-BR')}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                      item.status === 'Em Andamento' 
                        ? 'bg-slate-100 text-slate-800 border border-slate-200' 
                        : 'bg-slate-50 text-slate-500 border border-slate-200'
                    }`}>
                      {item.status}
                    </span>
                    <button
                      onClick={() => onSelectRac(racId)}
                      className="p-1 text-slate-400 hover:text-slate-900 rounded hover:bg-slate-100 transition-colors"
                      title="Ir para o Registro"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Intuitive Process Flow Steps Helper card */}
        <div className="bg-[#1b4324] text-white p-5 rounded-xl border border-emerald-900 shadow-sm flex flex-col justify-between relative overflow-hidden">
          {/* Subtle glowing element in corner to make it look incredibly crafted */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-750/10 rounded-full blur-3xl -mr-10 -mt-10" />
          
          <div>
            <h3 className="font-semibold text-white text-base flex items-center space-x-2">
              <AlertTriangle className="h-4.5 w-4.5 text-emerald-350" />
              <span>O Fluxo RAC no SGI</span>
            </h3>
            <p className="text-xs text-emerald-100 mt-1">Como estruturar um Registro de Análise de Causa eficaz:</p>
            
            <div className="space-y-4 mt-6 text-xs text-slate-100">
              <div className="flex items-start space-x-2.5">
                <span className="font-mono bg-[#15341c] text-emerald-350 w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  <h4 className="font-bold text-white">Identificação</h4>
                  <p className="text-emerald-100/80">Insira setor, origem, classificação e relate o problema detalhadamente.</p>
                </div>
              </div>

              <div className="flex items-start space-x-2.5">
                <span className="font-mono bg-[#15341c] text-emerald-350 w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                  2
                </span>
                <div>
                  <h4 className="font-bold text-white">Contenção Imediata</h4>
                  <p className="text-emerald-100/80">Ação imediata para estancar o problema e evitar a proliferação.</p>
                </div>
              </div>

              <div className="flex items-start space-x-2.5">
                <span className="font-mono bg-[#15341c] text-emerald-350 w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                  3
                </span>
                <div>
                  <h4 className="font-bold text-white">Análise dos 5 Porquês</h4>
                  <p className="text-emerald-100/80">Escave até a verdadeira causa primária. Não pare nas consequências.</p>
                </div>
              </div>

              <div className="flex items-start space-x-2.5">
                <span className="font-mono bg-[#15341c] text-emerald-350 w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                  4
                </span>
                <div>
                  <h4 className="font-bold text-white">Plano de Ação & Eficácia</h4>
                  <p className="text-emerald-100/80">Crie ações com responsáveis e prazos. Avalie o resultado após conclusão.</p>
                </div>
              </div>
            </div>
          </div>

          {canCreateRac && (
            <div className="pt-4 mt-6 border-t border-emerald-800">
              <button
                onClick={onOpenNewRac}
                className="w-full bg-white hover:bg-emerald-50 text-[#1b4324] font-black py-2.5 px-4 rounded-lg text-xs transition-colors cursor-pointer block text-center uppercase tracking-wider"
              >
                Iniciar Nova Análise (RAC)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
