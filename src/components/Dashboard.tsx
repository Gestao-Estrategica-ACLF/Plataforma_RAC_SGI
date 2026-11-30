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
  Calendar,
  Layers,
  ChevronRight,
  ShieldCheck,
  Building2,
  FileCheck2,
  Filter,
  ArrowLeft,
  Plus,
  MapPin,
  PartyPopper
} from 'lucide-react';

interface DashboardProps {
  racList: RAC[];
  onSelectRac: (racId: string) => void;
  onOpenNewRac: () => void;
  obras: Obra[];
  canCreateRac?: boolean;
  onBackToPortal?: () => void;
}

const STATUS = {
  eficaz: { color: '#1b4324', label: 'Eficazes' },
  avaliacao: { color: '#d39b1f', label: 'Em Avaliação' },
  ineficaz: { color: '#dc2626', label: 'Ineficazes' }
};

const cardBase =
  'bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-300 ease-out hover:shadow-md hover:border-[#1b4324]/30';

/** Cabeçalho padrão dos cartões */
const CardHeader = ({
  icon: Icon,
  title,
  subtitle,
  right
}: {
  icon: React.ElementType;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) => (
  <div className="flex items-start justify-between gap-3">
    <div className="flex items-start gap-3 min-w-0">
      <span className="w-9 h-9 rounded-xl bg-[#1b4324]/[0.07] text-[#1b4324] flex items-center justify-center shrink-0">
        <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
      </span>
      <div className="min-w-0">
        <h3 className="font-bold text-slate-900 text-[15px] leading-tight">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
    {right}
  </div>
);

/** Lista de barras horizontais (uma cor, magnitude) */
const BarList = ({ data }: { data: { key: string; name: string; count: number; percentage: number }[] }) => {
  if (data.length === 0) {
    return <div className="text-center py-8 text-slate-400 text-sm">Nenhum registro para este filtro.</div>;
  }
  const max = Math.max(...data.map(d => d.count), 1);
  return (
    <div className="space-y-3">
      {data.map((d, idx) => (
        <div key={d.key} className="group" title={`${d.name}: ${d.count} RAC(s) • ${d.percentage}% do total`}>
          <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
            <span className="font-semibold text-slate-700 truncate group-hover:text-slate-950 transition-colors">{d.name}</span>
            <span className="shrink-0 tabular-nums">
              <span className="font-bold text-slate-900">{d.count}</span>
              <span className="text-slate-400 ml-1">· {d.percentage}%</span>
            </span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-[#1b4324] group-hover:bg-[#2d6a4f] transition-colors"
              initial={{ width: 0 }}
              animate={{ width: `${(d.count / max) * 100}%` }}
              transition={{ duration: 0.7, delay: idx * 0.06, ease: 'easeOut' }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

/** Situação de prazo de uma ação */
const deadlineInfo = (deadline: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(deadline);
  d.setHours(0, 0, 0, 0);
  const days = Math.round((d.getTime() - today.getTime()) / 86400000);
  if (isNaN(days)) return { label: 'Sem prazo', cls: 'bg-slate-100 text-slate-500', bar: 'bg-slate-300' };
  if (days < 0) return { label: `Atrasada ${Math.abs(days)}d`, cls: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200', bar: 'bg-rose-500' };
  if (days === 0) return { label: 'Vence hoje', cls: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200', bar: 'bg-amber-500' };
  if (days <= 7) return { label: `Vence em ${days}d`, cls: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200', bar: 'bg-amber-400' };
  return { label: `Em ${days}d`, cls: 'bg-slate-100 text-slate-600', bar: 'bg-slate-300' };
};

export default function Dashboard({
  racList,
  onSelectRac,
  onOpenNewRac,
  obras,
  canCreateRac = true,
  onBackToPortal
}: DashboardProps) {
  const [selectedSector, setSelectedSector] = useState<string>('Todos');
  const [hoverSeg, setHoverSeg] = useState<keyof typeof STATUS | null>(null);

  const sectors = useMemo(() => {
    const list = new Set<string>();
    racList.forEach(r => {
      if (r.sector) list.add(r.sector);
    });
    return ['Todos', ...Array.from(list)];
  }, [racList]);

  const filteredRacs = useMemo(() => {
    if (selectedSector === 'Todos') return racList;
    return racList.filter(r => r.sector === selectedSector);
  }, [racList, selectedSector]);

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
    const obraCounts: { [key: string]: number } = {};

    const pendingActionItems: { racCode: string; racId: string; item: ActionPlanItem }[] = [];

    filteredRacs.forEach(rac => {
      if (rac.efficacyStatus === 'Eficaz') eficazCount++;
      else if (rac.efficacyStatus === 'Ineficaz') ineficazCount++;
      else emAvaliacaoCount++;

      sectorCounts[rac.sector] = (sectorCounts[rac.sector] || 0) + 1;
      originCounts[rac.origin] = (originCounts[rac.origin] || 0) + 1;
      if (rac.obraId) obraCounts[rac.obraId] = (obraCounts[rac.obraId] || 0) + 1;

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
    const overdueCount = pendingActionItems.filter(p => deadlineInfo(p.item.deadline).label.startsWith('Atrasada')).length;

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
      overdueCount,
      sectorCounts,
      originCounts,
      obraCounts,
      pendingActionList: pendingActionItems.slice(0, 5)
    };
  }, [filteredRacs]);

  const toBars = (counts: { [k: string]: number }, nameOf: (k: string) => string = k => k) =>
    Object.entries(counts)
      .map(([key, count]) => ({
        key,
        name: nameOf(key),
        count: Number(count),
        percentage: stats.total ? Math.round((Number(count) / stats.total) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count);

  const sectorBreakdownData = useMemo(() => toBars(stats.sectorCounts), [stats]);
  const originBreakdownData = useMemo(() => toBars(stats.originCounts), [stats]);
  const obraBreakdownData = useMemo(
    () => toBars(stats.obraCounts, id => obras.find(o => o.id === id)?.name || id),
    [stats, obras]
  );

  // ---------- KPIs ----------
  const kpis = [
    {
      label: 'Total de RACs',
      value: `${stats.total}`,
      icon: Layers,
      foot: <span>Registradas no SGI</span>
    },
    {
      label: 'Taxa de Eficácia',
      value: `${stats.efficacyRate}%`,
      icon: ShieldCheck,
      progress: stats.efficacyRate,
      foot: <span>{stats.eficazCount} de {stats.total} verificadas eficazes</span>
    },
    {
      label: 'Conclusão de Ações',
      value: `${stats.completionRate}%`,
      icon: CheckCircle2,
      progress: stats.completionRate,
      foot: <span>{stats.completedActions} de {stats.totalActions} ações concluídas</span>
    },
    {
      label: 'Ações em Aberto',
      value: `${stats.pendingActions + stats.inProgressActions}`,
      icon: Clock,
      foot: (
        <span className="flex items-center gap-1.5 flex-wrap">
          <span>{stats.inProgressActions} em andamento · {stats.pendingActions} pendentes</span>
          {stats.overdueCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 text-rose-700 ring-1 ring-rose-200 px-1.5 py-px text-[10px] font-bold">
              <AlertTriangle className="h-2.5 w-2.5" />
              {stats.overdueCount} atrasada{stats.overdueCount > 1 ? 's' : ''}
            </span>
          )}
        </span>
      )
    }
  ];

  // ---------- Donut ----------
  const donutSegments = (() => {
    const total = stats.total || 1;
    const r = 52;
    const circ = 2 * Math.PI * r;
    const gap = stats.total > 0 ? 3 : 0;
    const raw: { key: keyof typeof STATUS; count: number }[] = [
      { key: 'eficaz', count: stats.eficazCount },
      { key: 'avaliacao', count: stats.emAvaliacaoCount },
      { key: 'ineficaz', count: stats.ineficazCount }
    ];
    const visible = raw.filter(s => s.count > 0);
    let offset = 0;
    return {
      r,
      circ,
      items: visible.map(s => {
        const len = (s.count / total) * circ;
        const seg = { ...s, dash: Math.max(len - (visible.length > 1 ? gap : 0), 0.5), offset };
        offset += len;
        return seg;
      })
    };
  })();

  const hovered = hoverSeg
    ? {
        label: STATUS[hoverSeg].label,
        count: hoverSeg === 'eficaz' ? stats.eficazCount : hoverSeg === 'avaliacao' ? stats.emAvaliacaoCount : stats.ineficazCount
      }
    : null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6" id="dashboard-container">
      {/* ---------- Cabeçalho ---------- */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          {onBackToPortal && (
            <button
              onClick={onBackToPortal}
              className="inline-flex items-center gap-1.5 bg-[#1b4324] hover:bg-[#245a30] text-white text-sm font-semibold pl-2.5 pr-3.5 py-1.5 rounded-xl shadow-sm hover:shadow cursor-pointer transition-all group mb-3"
            >
              <ArrowLeft className="h-4 w-4 text-white group-hover:-translate-x-0.5 transition-transform" />
              Voltar
            </button>
          )}
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight" id="dashboard-title">
              Dashboard
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 px-2 py-0.5 text-[11px] font-semibold">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60 animate-ping" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              Tempo real
            </span>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Status das tratativas e acompanhamento dos Planos de Ação.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-2 bg-white pl-3 pr-1 py-1 border border-slate-200 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-[#1b4324]/40 transition-colors">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">Setor</span>
            <select
              id="dash-sector-filter"
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="text-sm font-semibold text-slate-800 bg-transparent border-none focus:outline-none focus:ring-0 cursor-pointer py-1 pr-6"
            >
              {sectors.map(sec => (
                <option key={sec} value={sec}>{sec}</option>
              ))}
            </select>
          </label>
          {canCreateRac && (
            <button
              onClick={onOpenNewRac}
              className="inline-flex items-center gap-1.5 bg-[#1b4324] hover:bg-[#245a30] text-white text-sm font-semibold px-3.5 py-2 rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Nova RAC
            </button>
          )}
        </div>
      </div>

      {/* ---------- KPIs ---------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="kpi-grid">
        {kpis.map((k, i) => (
          <motion.div
            key={k.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.05 }}
            className={`${cardBase} hover:-translate-y-0.5 p-5 relative overflow-hidden group`}
          >
            <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-[#1b4324]/[0.04] group-hover:bg-[#1b4324]/[0.07] transition-colors" />
            <div className="relative flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{k.label}</span>
              <span className="w-8 h-8 rounded-lg bg-[#1b4324]/[0.07] text-[#1b4324] flex items-center justify-center">
                <k.icon className="h-4 w-4" strokeWidth={2.1} />
              </span>
            </div>
            <div className="relative mt-3 text-[32px] leading-none font-extrabold text-slate-900 tracking-tight tabular-nums">
              {k.value}
            </div>
            {k.progress !== undefined && (
              <div className="relative w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#2d6a4f] to-[#1b4324]"
                  initial={{ width: 0 }}
                  animate={{ width: `${k.progress}%` }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                />
              </div>
            )}
            <div className="relative text-[11px] text-slate-500 mt-2.5">{k.foot}</div>
          </motion.div>
        ))}
      </div>

      {/* ---------- Distribuições ---------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" id="dashboard-charts-row">
        {/* Eficácia (donut) */}
        <div className={`${cardBase} p-5 flex flex-col`}>
          <CardHeader icon={FileCheck2} title="Eficácia das Ações" subtitle="Verificado pelo time da qualidade" />

          <div className="flex justify-center items-center my-5 relative">
            <svg viewBox="0 0 140 140" className="w-40 h-40 -rotate-90" role="img" aria-label="Distribuição da eficácia das RACs">
              <circle cx="70" cy="70" r={donutSegments.r} fill="none" stroke="#f1f5f9" strokeWidth="14" />
              {donutSegments.items.map(seg => (
                <circle
                  key={seg.key}
                  cx="70"
                  cy="70"
                  r={donutSegments.r}
                  fill="none"
                  stroke={STATUS[seg.key].color}
                  strokeWidth={hoverSeg === seg.key ? 17 : 14}
                  strokeDasharray={`${seg.dash} ${donutSegments.circ}`}
                  strokeDashoffset={-seg.offset}
                  opacity={hoverSeg && hoverSeg !== seg.key ? 0.35 : 1}
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHoverSeg(seg.key)}
                  onMouseLeave={() => setHoverSeg(null)}
                >
                  <title>{`${STATUS[seg.key].label}: ${seg.count}`}</title>
                </circle>
              ))}
            </svg>
            <div className="absolute text-center pointer-events-none">
              <span className="text-[32px] font-extrabold text-slate-900 leading-none tabular-nums block">
                {hovered ? hovered.count : `${stats.efficacyRate}%`}
              </span>
              <span className="text-[11px] font-semibold text-slate-500 mt-1 block">
                {hovered ? hovered.label : 'eficácia'}
              </span>
            </div>
          </div>

          <div className="space-y-1 mt-auto">
            {(Object.keys(STATUS) as (keyof typeof STATUS)[]).map(key => {
              const count = key === 'eficaz' ? stats.eficazCount : key === 'avaliacao' ? stats.emAvaliacaoCount : stats.ineficazCount;
              const pct = stats.total ? Math.round((count / stats.total) * 100) : 0;
              return (
                <div
                  key={key}
                  onMouseEnter={() => setHoverSeg(key)}
                  onMouseLeave={() => setHoverSeg(null)}
                  className={`flex items-center justify-between text-xs rounded-lg px-2 py-1.5 transition-colors cursor-default ${
                    hoverSeg === key ? 'bg-slate-100' : 'hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: STATUS[key].color }} />
                    <span className="font-semibold text-slate-700">{STATUS[key].label}</span>
                  </span>
                  <span className="tabular-nums">
                    <span className="font-bold text-slate-900">{count}</span>
                    <span className="text-slate-400 ml-1">· {pct}%</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`${cardBase} p-5 flex flex-col gap-5`}>
          <CardHeader icon={Building2} title="Por Setor / Processo" subtitle="Ocorrências por macro-área" />
          <BarList data={sectorBreakdownData} />
        </div>

        <div className={`${cardBase} p-5 flex flex-col gap-5`}>
          <CardHeader icon={TrendingUp} title="Origem do Problema" subtitle="Fatores que desencadearam a RAC" />
          <BarList data={originBreakdownData} />
        </div>

        <div className={`${cardBase} p-5 flex flex-col gap-5`}>
          <CardHeader icon={MapPin} title="Por Obra / Filial" subtitle="Ocorrências por unidade" />
          <BarList data={obraBreakdownData} />
        </div>
      </div>

      {/* ---------- Prazos + Fluxo ---------- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" id="dashboard-bottom-row">
        <div className={`${cardBase} lg:col-span-2 p-5`}>
          <CardHeader
            icon={Calendar}
            title="Próximas do Vencimento"
            subtitle="Pendências do Plano de Ação, por prazo"
            right={
              <span className="shrink-0 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold px-2.5 py-1 tabular-nums">
                {stats.pendingActions + stats.inProgressActions} em aberto
              </span>
            }
          />

          {stats.pendingActionList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-400 text-sm gap-2">
              <PartyPopper className="h-8 w-8 text-[#1b4324]/40" />
              Nenhuma ação pendente neste filtro. Parabéns!
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {stats.pendingActionList.map(({ racCode, racId, item }) => {
                const dl = deadlineInfo(item.deadline);
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => onSelectRac(racId)}
                    className="group w-full text-left flex items-center gap-3 rounded-xl border border-slate-100 hover:border-[#1b4324]/30 hover:bg-slate-50/70 pl-0 pr-3 py-2.5 transition-all cursor-pointer overflow-hidden"
                  >
                    <span className={`self-stretch w-1 rounded-r-full ${dl.bar}`} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-bold text-[#1b4324] bg-[#1b4324]/[0.07] px-1.5 py-0.5 rounded-md">
                          {racCode}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                            item.status === 'Em Andamento' ? 'bg-sky-50 text-sky-700' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="font-semibold text-sm text-slate-800 truncate">{item.action}</p>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Users className="h-3 w-3 text-slate-400" />
                        <span className="truncate">{item.responsible}</span>
                        <span className="text-slate-300">•</span>
                        <span className="tabular-nums whitespace-nowrap">{new Date(item.deadline).toLocaleDateString('pt-BR')}</span>
                      </div>
                    </div>
                    <span className={`shrink-0 text-[11px] font-bold px-2 py-1 rounded-lg whitespace-nowrap ${dl.cls}`}>{dl.label}</span>
                    <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-[#1b4324] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Fluxo RAC */}
        <div className="relative overflow-hidden rounded-2xl p-5 text-white shadow-sm bg-gradient-to-br from-[#1f4d2a] via-[#1b4324] to-[#12301a] flex flex-col">
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#97B861]/20 blur-3xl" />
          <div className="absolute -bottom-20 -left-10 w-40 h-40 rounded-full bg-[#5E8545]/25 blur-3xl" />

          <div className="relative">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-white/10 ring-1 ring-white/15 flex items-center justify-center">
                <AlertTriangle className="h-[18px] w-[18px] text-[#c9e3a0]" />
              </span>
              <div>
                <h3 className="font-bold text-[15px] leading-tight">O Fluxo RAC no SGI</h3>
                <p className="text-xs text-white/60 mt-0.5">Como estruturar uma análise eficaz</p>
              </div>
            </div>

            <ol className="relative mt-6 space-y-4 text-xs">
              <span className="absolute left-[11px] top-3 bottom-3 w-px bg-white/15" />
              {[
                ['Identificação', 'Setor, origem, classificação e relato detalhado do problema.'],
                ['Contenção Imediata', 'Estanque o problema e evite que ele se espalhe.'],
                ['Análise dos 5 Porquês', 'Vá até a causa raiz — não pare nas consequências.'],
                ['Plano de Ação & Eficácia', 'Ações com responsável e prazo; avalie o resultado.']
              ].map(([title, desc], i) => (
                <li key={title} className="relative flex items-start gap-3">
                  <span className="relative z-10 w-6 h-6 rounded-full bg-[#12301a] ring-1 ring-[#97B861]/50 text-[#c9e3a0] flex items-center justify-center font-bold text-[11px] shrink-0">
                    {i + 1}
                  </span>
                  <div className="pt-0.5">
                    <h4 className="font-semibold text-white">{title}</h4>
                    <p className="text-white/60 mt-0.5 leading-relaxed">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {canCreateRac && (
            <button
              onClick={onOpenNewRac}
              className="relative mt-6 pt-0 w-full bg-white hover:bg-[#f1f7ea] text-[#1b4324] font-bold py-2.5 px-4 rounded-xl text-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md"
            >
              <Plus className="h-4 w-4" />
              Iniciar Nova Análise (RAC)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
