import React, { useEffect, useMemo, useState } from 'react';
import {
  Lock,
  Plus,
  Trash2,
  Send,
  Save,
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardEdit,
  FileText,
  AlertTriangle,
  CalendarRange,
  ShieldCheck,
  BadgeCheck,
  PenLine,
  Sparkles,
  CircleDot
} from 'lucide-react';
import { MocFormData, MocCronogramaItem, emptyMocForm } from '../data/mockSgiModules';
import { SECTORS } from '../data/mockData';
import MocPdfButton from './MocPdfButton';

/**
 * FORM.92 - Gestão de Mudanças (versão assistente).
 * Mantém todos os campos do documento oficial, organizados em etapas rápidas:
 *  Solicitante: 1 Identificação · 2 A Mudança · 3 Impactos e Recursos · 4 Cronograma e Envio
 *  SGI:         5 Análise SGI · 6 Aprovação e Eficácia
 */

export const SETORES = SECTORS;

// [rótulo curto do chip, texto completo do FORM.92]
export const ORIGENS: [string, string][] = [
  ['Riscos e Oportunidades', 'Riscos e Oportunidades'],
  ['Mudança em Projeto (produto final)', 'Mudanças significativas em Projeto com alteração do produto final que será entregue ao cliente'],
  ['Conhecimento Organizacional', 'Conhecimento Organizacional'],
  ['Plano de ataque / cronograma', 'Alteração de plano de ataque (alteração nas etapas do cronograma)'],
  ['Planejamento e Controle Operacional', 'Planejamento e Controle Operacional'],
  ['Processo construtivo', 'Alteração do processo construtivo que pode ou não ter alteração para o cliente'],
  ['Requisitos / Manifestações de Clientes', 'Requisitos e Manifestações de Clientes'],
  ['Atribuições de colaborador crítico', 'Alteração de atribuições e responsabilidades de colaborador crítico'],
  ['Procedimentos Operacionais (obra)', 'Procedimentos Operacionais – Execução de obra'],
  ['Estruturação / Reestruturação do setor', 'Estruturação / Reestruturação do setor'],
  ['Ações corretivas ou de Melhoria', 'Ações corretivas ou de Melhoria'],
  ['Nova plataforma / ferramenta', 'Contratação de plataforma ou ferramenta que altere a sistemática do processo'],
  ['Projeto Estratégico', 'Projeto Estratégico'],
  ['Outra', 'Outra']
];

const DRAFT_KEY = 'sgi_moc_form_draft';
const today = () => new Date().toISOString().split('T')[0];

interface MocFormProps {
  initialData?: MocFormData;
  isSgiAdmin: boolean;
  isEditing: boolean;
  currentUserName?: string;
  onSubmit: (data: MocFormData) => void;
  onCancel?: () => void;
}

type StepId = 'ident' | 'mudanca' | 'impactos' | 'cronograma' | 'analise' | 'eficacia';

// ---------------- UI helpers ----------------
const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1b4324]/15 focus:border-[#1b4324] disabled:bg-slate-50 disabled:text-slate-500 transition-colors';

const Field: React.FC<{ label: string; hint?: string; required?: boolean; error?: boolean; children: React.ReactNode; className?: string }> = ({
  label,
  hint,
  required,
  error,
  children,
  className = ''
}) => (
  <label className={`block space-y-1.5 ${className}`}>
    <span className="flex items-baseline justify-between gap-2">
      <span className={`text-xs font-bold uppercase tracking-wide ${error ? 'text-rose-600' : 'text-slate-600'}`}>
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
      {error && <span className="text-[10px] font-bold text-rose-600">Obrigatório</span>}
    </span>
    {children}
    {hint && <span className="block text-[11px] text-slate-400 leading-snug">{hint}</span>}
  </label>
);

/** Controle segmentado (escolha única). Clicar de novo desmarca. */
function Segmented<T extends string>({
  options,
  value,
  onChange,
  colors,
  disabled
}: {
  options: readonly T[];
  value: T | '';
  onChange: (v: T | '') => void;
  colors?: Partial<Record<T, string>>;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => {
        const active = value === o;
        return (
          <button
            key={o}
            type="button"
            disabled={disabled}
            onClick={() => onChange(active ? '' : o)}
            className={`px-3.5 py-2 rounded-lg border text-xs font-bold transition-all cursor-pointer disabled:cursor-not-allowed ${
              active
                ? colors?.[o] || 'bg-[#1b4324] border-[#1b4324] text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-600 hover:border-[#1b4324]/40 hover:bg-emerald-50/50'
            }`}
          >
            {active && <Check className="inline w-3.5 h-3.5 mr-1 -mt-0.5" />}
            {o}
          </button>
        );
      })}
    </div>
  );
}

const SgiLockNotice = () => (
  <div className="flex items-center gap-2 rounded-lg bg-slate-100 border border-slate-200 px-3 py-2 text-xs text-slate-600">
    <Lock className="w-3.5 h-3.5 shrink-0" />
    Esta etapa é preenchida pela equipe de SGI após o envio da solicitação.
  </div>
);

export default function MocForm({ initialData, isSgiAdmin, isEditing, currentUserName, onSubmit, onCancel }: MocFormProps) {
  const isNew = !isEditing;
  const sgiLocked = !isSgiAdmin;
  const requesterLocked = isEditing && !isSgiAdmin;

  const [data, setData] = useState<MocFormData>(() => {
    const base = { ...emptyMocForm(), ...(initialData || {}) };
    if (isNew) {
      try {
        const draft = localStorage.getItem(DRAFT_KEY);
        if (draft) return { ...base, ...JSON.parse(draft) };
      } catch {
        /* ignore */
      }
      if (!base.solicitadoPor && currentUserName) base.solicitadoPor = currentUserName;
    }
    return base;
  });
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [newAction, setNewAction] = useState<MocCronogramaItem>({ acao: '', responsavel: '', prazo: '', status: 'Não iniciado' });

  // Rascunho automático (somente nova solicitação)
  useEffect(() => {
    if (!isNew) return;
    const hasContent = !!(data.titulo || data.mudancaSolicitada || data.situacaoAtual || data.origens.length);
    if (!hasContent) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
        setDraftSavedAt(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
      } catch {
        /* ignore */
      }
    }, 600);
    return () => clearTimeout(t);
  }, [data, isNew]);

  const set = <K extends keyof MocFormData>(key: K, value: MocFormData[K]) => setData(d => ({ ...d, [key]: value }));
  const toggleOrigem = (o: string) =>
    setData(d => ({ ...d, origens: d.origens.includes(o) ? d.origens.filter(x => x !== o) : [...d.origens, o] }));

  // ---------------- Etapas ----------------
  const steps = useMemo(() => {
    const list: { id: StepId; title: string; subtitle: string; icon: React.ElementType; sgi?: boolean }[] = [
      { id: 'ident', title: 'Identificação', subtitle: 'Quem solicita e quando', icon: ClipboardEdit },
      { id: 'mudanca', title: 'A Mudança', subtitle: 'O quê, por quê e origem', icon: FileText },
      { id: 'impactos', title: 'Impactos e Recursos', subtitle: 'Riscos, SGI, viabilidade e custos', icon: AlertTriangle },
      { id: 'cronograma', title: 'Cronograma e Envio', subtitle: 'Ações, prazos e assinatura', icon: CalendarRange }
    ];
    if (isSgiAdmin || isEditing) {
      list.push(
        { id: 'analise', title: 'Análise SGI', subtitle: 'Avaliador, prioridade e parecer', icon: ShieldCheck, sgi: true },
        { id: 'eficacia', title: 'Eficácia', subtitle: 'Avaliação da mudança implementada', icon: BadgeCheck, sgi: true }
      );
    }
    return list;
  }, [isSgiAdmin, isEditing]);

  const [stepIdx, setStepIdx] = useState(() => (isEditing && isSgiAdmin ? 4 : 0));
  const step = steps[Math.min(stepIdx, steps.length - 1)];

  // Todos os campos do solicitante são obrigatórios.
  // (Quem só visualiza uma solicitação já enviada não pode editar, então não é bloqueado.)
  const enforce = !requesterLocked;
  const filled = (v: string) => !!v && !!v.trim();
  const errors = {
    titulo: enforce && !filled(data.titulo),
    solicitadoPor: enforce && !filled(data.solicitadoPor),
    dataSolicitacao: enforce && !data.dataSolicitacao,
    setor: enforce && !data.setor,
    mudancaSolicitada: enforce && !filled(data.mudancaSolicitada),
    situacaoAtual: enforce && !filled(data.situacaoAtual),
    origens: enforce && (data.origens.length === 0 || (data.origens.includes('Outra') && !filled(data.origemOutra))),
    riscosImpactos: enforce && !filled(data.riscosImpactos),
    atualizacaoSgi: enforce && (!data.atualizacaoSgi || (data.atualizacaoSgi === 'Documentos' && !filled(data.documentosEspecificar))),
    viabilidadeTecnica: enforce && !filled(data.viabilidadeTecnica),
    recursos: enforce && !filled(data.recursos),
    cronograma: enforce && !data.cronograma.some(c => filled(c.acao)),
    // Em uma nova solicitação, a assinatura precisa ser do usuário logado
    // (evita um rascunho assinado por outra pessoa no mesmo computador)
    assinatura:
      enforce &&
      (!filled(data.solicitanteAssinatura) || (isNew && !!currentUserName && data.solicitanteAssinatura !== currentUserName))
  };
  const stepErrors: Record<StepId, boolean> = {
    ident: errors.titulo || errors.solicitadoPor || errors.setor || errors.dataSolicitacao,
    mudanca: errors.mudancaSolicitada || errors.situacaoAtual || errors.origens,
    impactos: errors.riscosImpactos || errors.atualizacaoSgi || errors.viabilidadeTecnica || errors.recursos,
    cronograma: errors.cronograma || errors.assinatura,
    analise: false,
    eficacia: false
  };
  const stepDone: Record<StepId, boolean> = {
    ident: !stepErrors.ident,
    mudanca: !stepErrors.mudanca,
    impactos: !stepErrors.impactos,
    cronograma: !stepErrors.cronograma,
    analise: !!(data.parecer && data.prioridade),
    eficacia: !!data.eficaciaObjetivo
  };
  const requiredCount = Object.keys(errors).length;
  const requiredOk = Object.values(errors).filter(e => !e).length;

  const goTo = (i: number) => {
    setStepIdx(Math.max(0, Math.min(steps.length - 1, i)));
    document.getElementById('moc-wizard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const firstErr = steps.findIndex(s => stepErrors[s.id]);
    if (firstErr >= 0) {
      setShowErrors(true);
      goTo(firstErr);
      return;
    }
    const cronograma = data.cronograma.filter(c => c.acao || c.responsavel || c.prazo);
    if (isNew) {
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore */
      }
    }
    onSubmit({ ...data, cronograma });
  };

  const discardDraft = () => {
    if (!confirm('Descartar o rascunho e limpar o formulário?')) return;
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
    onCancel?.();
  };

  // Ctrl+Enter avança / envia
  const onKeyDown = (e: React.KeyboardEvent) => {
    // Enter em campo de texto simples não envia o formulário
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && (e.target as HTMLElement).tagName === 'INPUT') {
      e.preventDefault();
      return;
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      stepIdx < steps.length - 1 ? goTo(stepIdx + 1) : handleSubmit();
    }
  };

  const newActionOk = !!(newAction.acao.trim() && newAction.responsavel.trim() && newAction.prazo);
  const addAction = () => {
    if (!newActionOk) return;
    setData(d => ({ ...d, cronograma: [...d.cronograma.filter(c => c.acao || c.responsavel || c.prazo), newAction] }));
    setNewAction({ acao: '', responsavel: '', prazo: '', status: 'Não iniciado' });
    document.getElementById('moc-new-action')?.focus();
  };

  const err = (k: keyof typeof errors) => showErrors && errors[k];
  // A assinatura do solicitante é sempre o nome do usuário logado
  const signerName = currentUserName || '';

  // ---------------- Render das etapas ----------------
  const renderStep = () => {
    switch (step.id) {
      case 'ident':
        return (
          <fieldset disabled={requesterLocked} className="space-y-5">
            <Field label="Mudança - Título" required error={err('titulo')} hint="Um nome curto que identifique a mudança.">
              <input
                autoFocus
                className={inputCls}
                placeholder="Ex: Alteração do layout da central de formas"
                value={data.titulo}
                onChange={e => set('titulo', e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Field label="Solicitado por" required error={err('solicitadoPor')}>
                <input className={inputCls} value={data.solicitadoPor} onChange={e => set('solicitadoPor', e.target.value)} />
              </Field>
              <Field label="Data da solicitação" required error={err('dataSolicitacao')}>
                <input type="date" className={inputCls} value={data.dataSolicitacao} onChange={e => set('dataSolicitacao', e.target.value)} />
              </Field>
            </div>
            <Field label="Setor do solicitante" required error={err('setor')}>
              <div className="flex flex-wrap gap-2 pt-0.5">
                {SETORES.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => set('setor', data.setor === s ? '' : s)}
                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                      data.setor === s
                        ? 'bg-[#1b4324] border-[#1b4324] text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-[#1b4324]/40'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </Field>
          </fieldset>
        );

      case 'mudanca':
        return (
          <fieldset disabled={requesterLocked} className="space-y-5">
            <Field
              label="Mudança solicitada e sua justificativa"
              required
              error={err('mudancaSolicitada')}
              hint="Descreva de forma completa, ressaltando o ganho esperado após a implantação."
            >
              <textarea
                autoFocus
                rows={5}
                className={inputCls}
                value={data.mudancaSolicitada}
                onChange={e => set('mudancaSolicitada', e.target.value)}
              />
            </Field>
            <Field label="Situação atual" required error={err('situacaoAtual')} hint="Como funciona hoje o que será mudado (ou se ainda não existe na empresa).">
              <textarea rows={3} className={inputCls} value={data.situacaoAtual} onChange={e => set('situacaoAtual', e.target.value)} />
            </Field>
            <Field label="Origem da necessidade" required error={err('origens')} hint="Selecione uma ou mais opções.">
              <div className="flex flex-wrap gap-2 pt-0.5">
                {ORIGENS.map(([short, full]) => {
                  const active = data.origens.includes(full);
                  return (
                    <button
                      key={full}
                      type="button"
                      title={full}
                      onClick={() => toggleOrigem(full)}
                      className={`px-3 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#1b4324] border-[#1b4324] text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-[#1b4324]/40'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {short}
                    </button>
                  );
                })}
              </div>
              {data.origens.includes('Outra') && (
                <input
                  className={`${inputCls} mt-2`}
                  placeholder="Especifique a outra origem"
                  value={data.origemOutra}
                  onChange={e => set('origemOutra', e.target.value)}
                />
              )}
            </Field>
          </fieldset>
        );

      case 'impactos':
        return (
          <fieldset disabled={requesterLocked} className="space-y-5">
            <Field
              label="Avaliação de riscos e impactos"
              required
              error={err('riscosImpactos')}
              hint="Impactos negativos ou positivos, inclusive para as partes interessadas. Monitorar no mapeamento de processo."
            >
              <textarea autoFocus rows={3} className={inputCls} value={data.riscosImpactos} onChange={e => set('riscosImpactos', e.target.value)} />
            </Field>
            <Field label="A mudança requer atualização do SGI?" required error={err('atualizacaoSgi')}>
              <Segmented
                options={['Documentos', 'Não se aplica'] as const}
                value={data.atualizacaoSgi}
                onChange={v => set('atualizacaoSgi', v)}
              />
              {data.atualizacaoSgi === 'Documentos' && (
                <input
                  className={`${inputCls} mt-2`}
                  placeholder="Especifique os documentos (ex: IT-OBR-05, PO-SGI-02...)"
                  value={data.documentosEspecificar}
                  onChange={e => set('documentosEspecificar', e.target.value)}
                />
              )}
            </Field>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Field label="Viabilidade técnica" required error={err('viabilidadeTecnica')} hint="Conhecimentos e treinamentos necessários; há necessidade de novas capacitações?">
                <textarea rows={4} className={inputCls} value={data.viabilidadeTecnica} onChange={e => set('viabilidadeTecnica', e.target.value)} />
              </Field>
              <Field label="Recursos / custos" required error={err('recursos')} hint="Equipamentos, mão de obra, treinamentos, software etc.">
                <textarea rows={4} className={inputCls} value={data.recursos} onChange={e => set('recursos', e.target.value)} />
              </Field>
            </div>
          </fieldset>
        );

      case 'cronograma': {
        const rows = data.cronograma.filter(c => c.acao || c.responsavel || c.prazo);
        return (
          <div className="space-y-6">
            <fieldset disabled={requesterLocked} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Cronograma da mudança <span className="text-rose-500">*</span>
                </span>
                {err('cronograma') && <span className="text-[10px] font-bold text-rose-600">Adicione pelo menos uma ação</span>}
              </div>
              {!requesterLocked && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2 rounded-xl bg-emerald-50/50 border border-emerald-100 p-3">
                  <input
                    id="moc-new-action"
                    className={`${inputCls} md:col-span-5`}
                    placeholder="Nova ação (Enter para adicionar)"
                    value={newAction.acao}
                    onChange={e => setNewAction({ ...newAction, acao: e.target.value })}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !e.ctrlKey) {
                        e.preventDefault();
                        addAction();
                      }
                    }}
                  />
                  <input
                    className={`${inputCls} md:col-span-3`}
                    placeholder="Responsável"
                    value={newAction.responsavel}
                    onChange={e => setNewAction({ ...newAction, responsavel: e.target.value })}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !e.ctrlKey) {
                        e.preventDefault();
                        addAction();
                      }
                    }}
                  />
                  <input
                    type="date"
                    className={`${inputCls} md:col-span-3`}
                    value={newAction.prazo}
                    onChange={e => setNewAction({ ...newAction, prazo: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={addAction}
                    disabled={!newActionOk}
                    className="md:col-span-1 rounded-lg bg-[#1b4324] text-white flex items-center justify-center py-2.5 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    title={newActionOk ? 'Adicionar ação' : 'Preencha ação, responsável e prazo'}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              )}
              {rows.length === 0 ? (
                <p className={`text-xs italic px-1 ${err('cronograma') ? 'text-rose-600' : 'text-slate-400'}`}>
                  Nenhuma ação adicionada ainda. Preencha ação, responsável e prazo e clique em +.
                </p>
              ) : (
                <ul className="space-y-2">
                  {data.cronograma.map((c, idx) =>
                    !(c.acao || c.responsavel || c.prazo) ? null : (
                      <li key={idx} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2">
                        <span className="w-6 h-6 rounded-full bg-emerald-100 text-[#1b4324] text-[11px] font-black flex items-center justify-center shrink-0">
                          {rows.indexOf(c) + 1}
                        </span>
                        <span className="flex-1 min-w-0 basis-full sm:basis-auto text-sm font-semibold text-slate-800 break-words">{c.acao}</span>
                        <span className="text-xs text-slate-500">👤 {c.responsavel || '—'}</span>
                        <span className="text-xs text-slate-500">
                          📅 {c.prazo ? new Date(c.prazo + 'T00:00').toLocaleDateString('pt-BR') : '—'}
                        </span>
                        <select
                          className="text-xs rounded-md border border-slate-200 px-2 py-1 bg-white"
                          value={c.status || 'Não iniciado'}
                          disabled={requesterLocked}
                          onChange={e =>
                            setData(d => ({ ...d, cronograma: d.cronograma.map((x, i) => (i === idx ? { ...x, status: e.target.value } : x)) }))
                          }
                        >
                          <option>Não iniciado</option>
                          <option>Em andamento</option>
                          <option>Concluído</option>
                          <option>Atrasado</option>
                        </select>
                        {!requesterLocked && (
                          <button
                            type="button"
                            onClick={() => setData(d => ({ ...d, cronograma: d.cronograma.filter((_, i) => i !== idx) }))}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Remover"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </li>
                    )
                  )}
                </ul>
              )}
            </fieldset>

            {/* Validação final: solicitante + aprovador lado a lado */}
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-600 block">Validação final</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Solicitante */}
                <fieldset
                  disabled={requesterLocked}
                  className={`rounded-lg border p-3 space-y-2.5 min-w-0 ${err('assinatura') ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200 bg-slate-50/50'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] uppercase font-bold text-slate-500">
                      Solicitante da Mudança <span className="text-rose-500">*</span>
                    </span>
                    {err('assinatura') && <span className="text-[10px] font-bold text-rose-600">Assinatura obrigatória</span>}
                  </div>
                  {data.solicitanteAssinatura ? (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-serif italic text-xl text-[#1b4324] block truncate">{data.solicitanteAssinatura}</span>
                        <span className="block text-[11px] text-slate-500 truncate">
                          {data.solicitanteNome || 'Solicitante da Mudança'} •{' '}
                          {data.solicitanteData ? new Date(data.solicitanteData + 'T00:00').toLocaleDateString('pt-BR') : ''}
                        </span>
                      </div>
                      {!requesterLocked && (
                        <button
                          type="button"
                          onClick={() => setData(d => ({ ...d, solicitanteAssinatura: '', solicitanteData: '' }))}
                          className="text-[11px] font-bold text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      <input
                        className={inputCls}
                        placeholder={`${signerName || 'Seu nome'} / Função`}
                        value={data.solicitanteNome}
                        onChange={e => set('solicitanteNome', e.target.value)}
                      />
                      <button
                        type="button"
                        disabled={!signerName}
                        onClick={() =>
                          setData(d => ({
                            ...d,
                            solicitanteNome: d.solicitanteNome || signerName,
                            solicitanteAssinatura: signerName,
                            solicitanteData: today()
                          }))
                        }
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#1b4324]/40 text-[#1b4324] px-3 py-2 text-xs font-bold hover:bg-emerald-50 cursor-pointer disabled:opacity-40"
                      >
                        <PenLine className="w-4 h-4" /> Assinar como {signerName || '...'}
                      </button>
                    </>
                  )}
                </fieldset>

                {/* Aprovador (somente SGI) */}
                <fieldset disabled={sgiLocked} className="rounded-lg border border-slate-200 p-3 space-y-2.5 min-w-0">
                  <span className="text-[11px] uppercase font-bold text-slate-500 flex items-center gap-1.5">
                    Aprovador da Mudança
                    {sgiLocked && <Lock className="w-3 h-3 text-slate-400" />}
                  </span>
                  {data.aprovadorAssinatura ? (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-serif italic text-xl text-[#1b4324] block truncate">{data.aprovadorAssinatura}</span>
                        <span className="block text-[11px] text-slate-500 truncate">
                          {data.aprovadorNome} • {data.aprovadorData && new Date(data.aprovadorData + 'T00:00').toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      {!sgiLocked && (
                        <button
                          type="button"
                          onClick={() => setData(d => ({ ...d, aprovadorAssinatura: '', aprovadorData: '' }))}
                          className="text-[11px] font-bold text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  ) : sgiLocked ? (
                    <p className="text-xs text-slate-400 italic py-2">Aguardando aprovação da equipe de SGI.</p>
                  ) : (
                    <>
                      <input
                        className={inputCls}
                        placeholder="Nome / Função do aprovador"
                        value={data.aprovadorNome}
                        onChange={e => set('aprovadorNome', e.target.value)}
                      />
                      <button
                        type="button"
                        disabled={!(data.aprovadorNome || currentUserName)}
                        onClick={() =>
                          setData(d => ({
                            ...d,
                            aprovadorNome: d.aprovadorNome || currentUserName || '',
                            aprovadorAssinatura: (d.aprovadorNome || currentUserName || '').split('/')[0].trim(),
                            aprovadorData: today()
                          }))
                        }
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#1b4324]/40 text-[#1b4324] px-3 py-2 text-xs font-bold hover:bg-emerald-50 cursor-pointer disabled:opacity-40"
                      >
                        <PenLine className="w-4 h-4" /> Assinar aprovação
                      </button>
                    </>
                  )}
                </fieldset>
              </div>
            </div>

            {/* Resumo rápido antes do envio */}
            {isNew && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-600 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#1b4324]" /> Resumo da solicitação
                </span>
                <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1 text-xs">
                  <div><dt className="inline text-slate-400">Título: </dt><dd className="inline font-semibold">{data.titulo || '—'}</dd></div>
                  <div><dt className="inline text-slate-400">Setor: </dt><dd className="inline font-semibold">{data.setor || '—'}</dd></div>
                  <div><dt className="inline text-slate-400">Solicitante: </dt><dd className="inline font-semibold">{data.solicitadoPor || '—'}</dd></div>
                  <div><dt className="inline text-slate-400">Origens: </dt><dd className="inline font-semibold">{data.origens.length || '—'}</dd></div>
                  <div><dt className="inline text-slate-400">Ações no cronograma: </dt><dd className="inline font-semibold">{rows.length}</dd></div>
                  <div><dt className="inline text-slate-400">Atualiza SGI: </dt><dd className="inline font-semibold">{data.atualizacaoSgi || '—'}</dd></div>
                </dl>
              </div>
            )}
          </div>
        );
      }

      case 'analise':
        return (
          <fieldset disabled={sgiLocked} className="space-y-5">
            {sgiLocked && <SgiLockNotice />}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Avaliado por">
                <input className={inputCls} value={data.avaliadoPor} onChange={e => set('avaliadoPor', e.target.value)} />
              </Field>
              <Field label="Função">
                <input className={inputCls} value={data.avaliadorFuncao} onChange={e => set('avaliadorFuncao', e.target.value)} />
              </Field>
              <Field label="Data da análise">
                <input type="date" className={inputCls} value={data.dataAnalise} onChange={e => set('dataAnalise', e.target.value)} />
              </Field>
            </div>
            {!sgiLocked && !data.avaliadoPor && currentUserName && (
              <button
                type="button"
                onClick={() => setData(d => ({ ...d, avaliadoPor: currentUserName, dataAnalise: d.dataAnalise || today() }))}
                className="text-xs font-bold text-[#1b4324] hover:underline cursor-pointer -mt-2"
              >
                ⚡ Preencher com meus dados ({currentUserName}, hoje)
              </button>
            )}
            <Field label="Nº de Controle">
              <input className={inputCls} placeholder="Ex: GM 01.2026" value={data.numeroControle} onChange={e => set('numeroControle', e.target.value)} />
            </Field>
            <Field label="Grau de prioridade">
              <Segmented
                options={['Emergencial', 'Alta', 'Média', 'Baixa'] as const}
                value={data.prioridade}
                onChange={v => set('prioridade', v)}
                colors={{
                  Emergencial: 'bg-red-600 border-red-600 text-white shadow-sm',
                  Alta: 'bg-amber-500 border-amber-500 text-white shadow-sm',
                  Média: 'bg-sky-600 border-sky-600 text-white shadow-sm',
                  Baixa: 'bg-slate-500 border-slate-500 text-white shadow-sm'
                }}
              />
            </Field>
            <Field label="Parecer da solicitação">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {(
                  [
                    ['Aprovada', 'Segue para execução', 'border-emerald-500 bg-emerald-50 text-emerald-800'],
                    ['Aprovada parcialmente', 'Enviada para revisão', 'border-amber-500 bg-amber-50 text-amber-800'],
                    ['Rejeitada', 'Não será implantada', 'border-rose-500 bg-rose-50 text-rose-800']
                  ] as const
                ).map(([v, sub, activeCls]) => {
                  const active = data.parecer === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => set('parecer', active ? '' : v)}
                      className={`text-left rounded-xl border-2 px-4 py-3 transition-all cursor-pointer disabled:cursor-not-allowed ${
                        active ? activeCls : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span className="text-sm font-black flex items-center gap-1.5">
                        {active ? <Check className="w-4 h-4" /> : <CircleDot className="w-4 h-4 text-slate-300" />} {v}
                      </span>
                      <span className="text-[11px] opacity-80">{sub}</span>
                    </button>
                  );
                })}
              </div>
            </Field>
            <Field label="Liberação de recursos">
              <Segmented
                options={['Liberados', 'Liberados parcialmente', 'Não liberados', 'Não aplicável'] as const}
                value={data.liberacaoRecursos}
                onChange={v => set('liberacaoRecursos', v)}
              />
              {(data.liberacaoRecursos === 'Liberados parcialmente' || data.liberacaoRecursos === 'Não liberados') && (
                <textarea
                  rows={2}
                  className={`${inputCls} mt-2`}
                  placeholder="Justificativa"
                  value={data.liberacaoJustificativa}
                  onChange={e => set('liberacaoJustificativa', e.target.value)}
                />
              )}
            </Field>
          </fieldset>
        );

      case 'eficacia':
        return (
          <fieldset disabled={sgiLocked} className="space-y-6">
            {sgiLocked && <SgiLockNotice />}
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-600 block">Eficácia da mudança implementada</span>
              <Field label="A mudança atingiu o objetivo proposto?">
                <Segmented
                  options={['Sim', 'Parcialmente', 'Não'] as const}
                  value={data.eficaciaObjetivo}
                  onChange={v => set('eficaciaObjetivo', v)}
                  colors={{ Sim: 'bg-emerald-600 border-emerald-600 text-white', Parcialmente: 'bg-amber-500 border-amber-500 text-white', Não: 'bg-rose-600 border-rose-600 text-white' }}
                />
              </Field>
              <Field label="A mudança foi comunicada?">
                <Segmented
                  options={['Sim, para todos os envolvidos', 'Parcialmente', 'Não'] as const}
                  value={data.eficaciaComunicada}
                  onChange={v => set('eficaciaComunicada', v)}
                  colors={{
                    'Sim, para todos os envolvidos': 'bg-emerald-600 border-emerald-600 text-white',
                    Parcialmente: 'bg-amber-500 border-amber-500 text-white',
                    Não: 'bg-rose-600 border-rose-600 text-white'
                  }}
                />
              </Field>
              <Field label="Foi implantada de acordo com o cronograma aprovado?">
                <Segmented
                  options={['Sim', 'Não'] as const}
                  value={data.eficaciaCronograma}
                  onChange={v => set('eficaciaCronograma', v)}
                  colors={{ Sim: 'bg-emerald-600 border-emerald-600 text-white', Não: 'bg-rose-600 border-rose-600 text-white' }}
                />
              </Field>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Avaliador da eficácia (SGI)">
                  <input className={inputCls} value={data.avaliadorEficacia} onChange={e => set('avaliadorEficacia', e.target.value)} />
                </Field>
                <Field label="Data">
                  <input type="date" className={inputCls} value={data.dataEficacia} onChange={e => set('dataEficacia', e.target.value)} />
                </Field>
              </div>
              {!sgiLocked && !data.avaliadorEficacia && currentUserName && (
                <button
                  type="button"
                  onClick={() => setData(d => ({ ...d, avaliadorEficacia: currentUserName, dataEficacia: d.dataEficacia || today() }))}
                  className="text-xs font-bold text-[#1b4324] hover:underline cursor-pointer"
                >
                  ⚡ Preencher com meus dados ({currentUserName}, hoje)
                </button>
              )}
            </div>
          </fieldset>
        );
    }
  };

  const isLast = stepIdx === steps.length - 1;
  const progressPct = Math.round((requiredOk / requiredCount) * 100);

  return (
    <form onSubmit={handleSubmit} onKeyDown={onKeyDown} id="moc-wizard" className="w-full scroll-mt-6">
      {/* Cabeçalho compacto */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs px-5 py-4 mb-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
            <span className="bg-[#303191]/10 text-[#303191] px-2 py-0.5 rounded">FORM.92</span>
            <span>Versão 07 • 18/12/2025</span>
            <span className="hidden xl:inline">• SGQ (x) SGA (x) SSO (x)</span>
          </div>
          <h2 className="text-lg font-black text-slate-900 mt-1">
            {isEditing ? data.titulo || 'Solicitação de Mudança' : 'Nova Solicitação de Mudança'}
          </h2>
          {isNew && (
            <p className="text-xs text-slate-500 mt-0.5">
              Leva poucos minutos. Seu progresso é salvo automaticamente{draftSavedAt ? ` (rascunho salvo às ${draftSavedAt})` : ''}.
            </p>
          )}
        </div>
        <div className="w-full md:w-56 shrink-0">
          <div className="flex justify-between text-[11px] font-bold text-slate-500 mb-1">
            <span>Campos obrigatórios</span>
            <span className={progressPct === 100 ? 'text-emerald-600' : ''}>
              {requiredOk}/{requiredCount}
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full rounded-full bg-[#1b4324] transition-all duration-500" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {/* Navegação das etapas (horizontal, acima do formulário) */}
        <nav className="bg-white border border-slate-200 rounded-2xl shadow-xs p-1.5">
          <ol className="grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
            {steps.map((s, i) => {
              const Icon = s.icon;
              const active = i === stepIdx;
              const hasErr = showErrors && stepErrors[s.id];
              const done = stepDone[s.id];
              const firstSgi = s.sgi && (i === 0 || !steps[i - 1].sgi);
              return (
                <li key={s.id} className={`min-w-0 ${firstSgi ? 'border-l-2 border-dashed border-slate-200 pl-1' : ''}`}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    title={`${i + 1}. ${s.title} — ${s.subtitle}`}
                    className={`w-full h-full min-w-0 flex items-center justify-center md:justify-start gap-2 rounded-xl px-2 py-2 text-left transition-all cursor-pointer border ${
                      active
                        ? 'bg-[#1b4324] border-[#1b4324] text-white shadow-sm'
                        : hasErr
                        ? 'bg-rose-50 border-rose-200 text-rose-700'
                        : 'bg-white border-transparent text-slate-700 hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        active ? 'bg-white/15' : done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {done && !active ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                    </span>
                    <span className="hidden md:block min-w-0">
                      <span className="flex items-center gap-1 text-[11px] font-black leading-tight">
                        <span className="truncate">
                          {i + 1}. {s.title}
                        </span>
                        {s.sgi && <Lock className={`w-3 h-3 shrink-0 ${active ? 'text-white/70' : 'text-slate-400'}`} />}
                      </span>
                      <span className={`hidden 2xl:block text-[10px] truncate ${active ? 'text-white/70' : 'text-slate-400'}`}>{s.subtitle}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {/* Em telas pequenas mostra o nome da etapa atual abaixo dos ícones */}
          <p className="md:hidden text-center text-[11px] font-black text-[#1b4324] pt-1.5">
            {stepIdx + 1}. {step.title}
          </p>
        </nav>

        {/* Conteúdo da etapa */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="px-6 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Etapa {stepIdx + 1} de {steps.length}
              </span>
              <h3 className="text-base font-black text-slate-900">{step.title}</h3>
            </div>
            {step.sgi && (
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#303191] bg-[#303191]/10 px-2 py-1 rounded">
                <ShieldCheck className="w-3 h-3" /> Exclusivo SGI
              </span>
            )}
          </div>

          <div className="p-6">{renderStep()}</div>

          {/* Rodapé de navegação */}
          <div className="px-6 py-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60 rounded-b-2xl">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goTo(stepIdx - 1)}
                disabled={stepIdx === 0}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Voltar
              </button>
              {isNew && onCancel && (
                <button type="button" onClick={discardDraft} className="text-xs font-bold text-slate-400 hover:text-rose-600 px-2 cursor-pointer">
                  Descartar rascunho
                </button>
              )}
              {isEditing && onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 px-2 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Fechar
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden md:inline text-[10px] text-slate-400 mr-1">Ctrl + Enter para avançar</span>
              {(isLast || step.id === 'cronograma') && <MocPdfButton data={data} />}
              {((isEditing && isSgiAdmin && !isLast) || (isNew && step.id === 'cronograma' && !isLast)) && (
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1b4324] text-[#1b4324] text-xs font-bold hover:bg-emerald-50 cursor-pointer"
                >
                  {isEditing ? <Save className="w-4 h-4" /> : <Send className="w-4 h-4" />} {isEditing ? 'Salvar' : 'Enviar agora'}
                </button>
              )}
              {!isLast ? (
                <button
                  type="button"
                  onClick={() => goTo(stepIdx + 1)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#1b4324] hover:bg-[#15341c] text-white text-xs font-bold cursor-pointer"
                >
                  Próximo <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                !requesterLocked && (
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#1b4324] hover:bg-[#15341c] text-white text-xs font-black uppercase tracking-wider cursor-pointer shadow-sm"
                  >
                    {isEditing ? <Save className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                    {isEditing ? 'Salvar alterações' : 'Enviar solicitação'}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
