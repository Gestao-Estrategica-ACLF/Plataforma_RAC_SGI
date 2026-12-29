import React, { useEffect, useMemo, useState } from 'react';
import {
  Lock,
  Plus,
  Trash2,
  Send,
  Save,
  X,
  Check,
  ChevronRight,
  ClipboardEdit,
  FileText,
  AlertTriangle,
  ShieldCheck,
  PenLine,
  Sparkles,
  CircleDot
} from 'lucide-react';
import { MocFormData, MocCronogramaItem, emptyMocForm } from '../data/mockSgiModules';
import { SECTORS } from '../data/mockData';
import MocPdfButton from './MocPdfButton';
import * as db from '../lib/db';
import { emailDaAcaoOk, emailValido } from '../lib/emailValido';
import { confirmar } from '../lib/dialogo';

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
  /** Formulário aberto a partir de um documento importado: sem rascunho automático e com regras de envio mais leves */
  importado?: boolean;
}


type StepId = 'ident' | 'mudanca' | 'planejamento' | 'analise';

// ---------------- UI helpers ----------------
const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[color:var(--brand-fg)]/15 focus:border-[color:var(--brand-fg)] disabled:bg-slate-50 disabled:text-slate-500 transition-colors';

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
                ? colors?.[o] || 'bg-[color:var(--brand)] border-[color:var(--brand-fg)] text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-600 hover:border-[color:var(--brand-fg)]/40 hover:bg-emerald-50/50'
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

/** Título de cada bloco dentro de uma etapa */
const SectionTitle = ({ children, sgi }: { children: React.ReactNode; sgi?: boolean }) => (
  <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
    {children}
    {sgi && (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold normal-case tracking-normal text-slate-400">
        <Lock className="w-3 h-3" /> preenchido pela equipe de SGI
      </span>
    )}
  </h4>
);

export default function MocForm({ initialData, isSgiAdmin, isEditing, currentUserName, onSubmit, onCancel, importado = false }: MocFormProps) {
  const isNew = !isEditing;
  const sgiLocked = !isSgiAdmin;
  const requesterLocked = isEditing && !isSgiAdmin;

  const [data, setData] = useState<MocFormData>(() => {
    const base = { ...emptyMocForm(), ...(initialData || {}) };
    if (isNew && !importado) {
      try {
        const draft = localStorage.getItem(DRAFT_KEY);
        // O nº do rascunho pode ter ficado velho: é calculado de novo ao abrir
        // A data de abertura é sempre a de hoje (o rascunho pode ser de outro dia)
        if (draft) return { ...base, ...JSON.parse(draft), numeroControle: '', dataSolicitacao: today() };
      } catch {
        /* ignore */
      }
      if (!base.solicitadoPor && currentUserName) base.solicitadoPor = currentUserName;
    }
    return base;
  });
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [newAction, setNewAction] = useState<MocCronogramaItem>({ acao: '', responsavel: '', email: '', prazo: '', status: 'Não iniciado' });

  // Rascunho automático (somente nova solicitação)
  useEffect(() => {
    if (!isNew || importado) return;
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
  }, [data, isNew, importado]);

  // Nº de controle automático (nova solicitação, exceto importada): sequência única da empresa no ano
  const numeroAutomatico = isNew && !importado;
  const numeroSugerido = React.useRef<string | null>(null);
  const anoSolicitacao = db.anoDe(data.dataSolicitacao);
  useEffect(() => {
    if (!numeroAutomatico) return;
    let ativo = true;
    db.proximoNumeroControle('mudanca', { ano: anoSolicitacao }).then(numero => {
      if (!ativo || !numero) return;
      setData(d => (!d.numeroControle || d.numeroControle === numeroSugerido.current ? { ...d, numeroControle: numero } : d));
      numeroSugerido.current = numero;
    });
    return () => { ativo = false; };
  }, [numeroAutomatico, anoSolicitacao]);

  const set = <K extends keyof MocFormData>(key: K, value: MocFormData[K]) => setData(d => ({ ...d, [key]: value }));
  const toggleOrigem = (o: string) =>
    setData(d => ({ ...d, origens: d.origens.includes(o) ? d.origens.filter(x => x !== o) : [...d.origens, o] }));

  // ---------------- Etapas ----------------
  const steps = useMemo(() => {
    const list: { id: StepId; title: string; subtitle: string; icon: React.ElementType; sgi?: boolean }[] = [
      { id: 'ident', title: 'Identificação', subtitle: 'Quem solicita e quando', icon: ClipboardEdit },
      { id: 'mudanca', title: 'A Mudança', subtitle: 'O quê, por quê e origem', icon: FileText },
      { id: 'planejamento', title: 'Impactos, Recursos e Cronograma', subtitle: 'Riscos, SGI, viabilidade, custos e ações', icon: AlertTriangle },
      { id: 'analise', title: 'Análise', subtitle: 'Assinaturas, aprovação, análise SGI e eficácia', icon: ShieldCheck }
    ];
    return list;
  }, []);

  // O SGI abre direto na Análise ao revisar uma solicitação
  const [stepIdx, setStepIdx] = useState(() => (isEditing && isSgiAdmin ? 3 : 0));
  const step = steps[Math.min(stepIdx, steps.length - 1)];

  // Todos os campos do solicitante são obrigatórios.
  // (Quem só visualiza uma solicitação já enviada não pode editar, então não é bloqueado.)
  const enforce = !requesterLocked;
  const filled = (v: string) => !!v && !!v.trim();
  // Toda ação em aberto precisa do e-mail do responsável (é para ele que vão os lembretes)
  const acaoSemEmail = data.cronograma.some(c => (c.acao || c.responsavel || c.prazo) && !emailDaAcaoOk(c.email, c.status));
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
    cronograma: enforce && (!data.cronograma.some(c => filled(c.acao)) || acaoSemEmail),
    // O aprovador recebe o aviso por e-mail: precisa ser um e-mail da ACLF
    // (documento importado: o e-mail é opcional, pois ninguém é avisado)
    aprovadorEmail: enforce && (!importado || filled(data.aprovadorEmail)) && !/^[^@\s]+@aclf\.com\.br$/i.test((data.aprovadorEmail || '').trim()),
    // Em uma nova solicitação, a assinatura precisa ser do usuário logado
    // (evita um rascunho assinado por outra pessoa no mesmo computador)
    // (documento importado: vale a assinatura que veio no documento, se houver)
    assinatura:
      enforce &&
      !importado &&
      (!filled(data.solicitanteAssinatura) || (isNew && !!currentUserName && data.solicitanteAssinatura !== currentUserName))
  };
  const stepErrors: Record<StepId, boolean> = {
    ident: errors.titulo || errors.solicitadoPor || errors.setor || errors.dataSolicitacao,
    mudanca: errors.mudancaSolicitada || errors.situacaoAtual || errors.origens,
    planejamento: errors.riscosImpactos || errors.atualizacaoSgi || errors.viabilidadeTecnica || errors.recursos || errors.cronograma,
    analise: errors.assinatura || errors.aprovadorEmail
  };
  const stepDone: Record<StepId, boolean> = {
    ident: !stepErrors.ident,
    mudanca: !stepErrors.mudanca,
    planejamento: !stepErrors.planejamento,
    // Para o SGI, a Análise só está completa com parecer e prioridade
    analise: !stepErrors.analise && (!isSgiAdmin || !!(data.parecer && data.prioridade))
  };
  const requiredCount = Object.keys(errors).length;
  const requiredOk = Object.values(errors).filter(e => !e).length;

  const goTo = (i: number) => {
    setStepIdx(Math.max(0, Math.min(steps.length - 1, i)));
    document.getElementById('moc-wizard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const firstErr = steps.findIndex(s => stepErrors[s.id]);
    if (firstErr >= 0) {
      setShowErrors(true);
      goTo(firstErr);
      return;
    }
    // Confere o nº na hora de enviar: outra mudança pode ter sido registrada enquanto o formulário estava aberto
    let numeroControle = data.numeroControle;
    if (numeroAutomatico && (!numeroControle.trim() || numeroControle === numeroSugerido.current)) {
      numeroControle = (await db.proximoNumeroControle('mudanca', { ano: anoSolicitacao })) || numeroControle;
    }
    const cronograma = data.cronograma
      .filter(c => c.acao || c.responsavel || c.prazo)
      .map(c => ({ ...c, email: (c.email || '').trim().toLowerCase() }));
    if (isNew) {
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore */
      }
    }
    onSubmit({ ...data, numeroControle, cronograma });
  };

  const discardDraft = async () => {
    if (!(await confirmar('O rascunho será apagado e o formulário ficará em branco.', { titulo: 'Descartar rascunho?', botao: 'Descartar', perigo: true }))) return;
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

  const newActionEmailOk = emailValido(newAction.email);
  const newActionOk = !!(newAction.acao.trim() && newAction.responsavel.trim() && newAction.prazo) && newActionEmailOk;
  const addAction = () => {
    if (!newActionOk) return;
    setData(d => ({ ...d, cronograma: [...d.cronograma.filter(c => c.acao || c.responsavel || c.prazo), { ...newAction, email: newAction.email?.trim().toLowerCase() || '' }] }));
    setNewAction({ acao: '', responsavel: '', email: '', prazo: '', status: 'Não iniciado' });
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
            {numeroAutomatico && (
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <span className="font-semibold">Nº de Controle:</span>
                <span className="font-mono font-bold text-[color:var(--brand-fg)] bg-[color:var(--brand)]/[0.07] px-2 py-0.5 rounded-md">
                  {data.numeroControle || 'calculando...'}
                </span>
                <span className="text-xs text-slate-400">gerado automaticamente</span>
              </div>
            )}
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
                {/* A data de abertura não pode ser alterada. Exceção: documento antigo importado, que traz a data original. */}
                <input
                  type="date"
                  className={`${inputCls} disabled:bg-slate-100/80 disabled:text-slate-500 disabled:cursor-not-allowed`}
                  value={data.dataSolicitacao}
                  onChange={e => set('dataSolicitacao', e.target.value)}
                  disabled={!importado}
                  title={importado ? undefined : 'A data da solicitação é registrada automaticamente e não pode ser alterada'}
                />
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
                        ? 'bg-[color:var(--brand)] border-[color:var(--brand-fg)] text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-[color:var(--brand-fg)]/40'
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
                          ? 'bg-[color:var(--brand)] border-[color:var(--brand-fg)] text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-[color:var(--brand-fg)]/40'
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



      case 'planejamento': {
        const rows = data.cronograma.filter(c => c.acao || c.responsavel || c.prazo);
        return (
          <div className="space-y-8">
            <section className="space-y-5">
              <SectionTitle>Impactos e recursos</SectionTitle>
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
            </section>

            <section className="space-y-3 pt-6 border-t border-slate-100">
            <fieldset disabled={requesterLocked} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
                  Cronograma da mudança <span className="text-rose-500">*</span>
                </h4>
                {err('cronograma') && <span className="text-[10px] font-bold text-rose-600">{acaoSemEmail ? 'Informe o e-mail do responsável em todas as ações' : 'Adicione pelo menos uma ação'}</span>}
              </div>
              {!requesterLocked && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2 rounded-xl bg-emerald-50/50 border border-emerald-100 p-3">
                  <label className="block space-y-1 md:col-span-12">
                    <span className="block text-xs font-bold text-slate-600">Ação a ser realizada <span className="text-rose-500">*</span></span>
                    <input
                      id="moc-new-action"
                      className={inputCls}
                      placeholder="Ex: Treinar a equipe no novo procedimento"
                      value={newAction.acao}
                      onChange={e => setNewAction({ ...newAction, acao: e.target.value })}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !e.ctrlKey) {
                          e.preventDefault();
                          addAction();
                        }
                      }}
                    />
                  </label>
                  <label className="block space-y-1 md:col-span-4">
                    <span className="block text-xs font-bold text-slate-600">Responsável <span className="text-rose-500">*</span></span>
                    <input
                      className={inputCls}
                      placeholder="Nome de quem vai executar"
                      value={newAction.responsavel}
                      onChange={e => setNewAction({ ...newAction, responsavel: e.target.value })}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !e.ctrlKey) {
                          e.preventDefault();
                          addAction();
                        }
                      }}
                    />
                  </label>
                  <label className="block space-y-1 md:col-span-4">
                    <span className="block text-xs font-bold text-slate-600">E-mail do responsável <span className="text-rose-500">*</span></span>
                    <input
                      type="email"
                      className={`${inputCls} ${newActionEmailOk || !newAction.email?.trim() ? '' : 'border-rose-400'}`}
                      placeholder="nome@aclf.com.br"
                      value={newAction.email || ''}
                      onChange={e => setNewAction({ ...newAction, email: e.target.value })}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !e.ctrlKey) {
                          e.preventDefault();
                          addAction();
                        }
                      }}
                    />
                  </label>
                  <label className="block space-y-1 md:col-span-3">
                    <span className="block text-xs font-bold text-slate-600">Prazo para concluir <span className="text-rose-500">*</span></span>
                    <input
                      type="date"
                      className={inputCls}
                      value={newAction.prazo}
                      onChange={e => setNewAction({ ...newAction, prazo: e.target.value })}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={addAction}
                    disabled={!newActionOk}
                    className="md:col-span-1 self-end rounded-lg bg-[color:var(--brand)] text-white flex items-center justify-center py-2.5 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    title={newActionOk ? 'Adicionar ação' : newActionEmailOk || !newAction.email?.trim() ? 'Preencha ação, responsável, e-mail e prazo' : 'Confira o e-mail do responsável'}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              )}
              {rows.length === 0 ? (
                <p className={`text-xs italic px-1 ${err('cronograma') ? 'text-rose-600' : 'text-slate-400'}`}>
                  Nenhuma ação adicionada ainda. Preencha ação, responsável, e-mail e prazo e clique em +.
                </p>
              ) : (
                <ul className="space-y-2">
                  {data.cronograma.map((c, idx) =>
                    !(c.acao || c.responsavel || c.prazo) ? null : (
                      <li key={idx} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2">
                        <span className="w-6 h-6 rounded-full bg-emerald-100 text-[color:var(--brand-fg)] text-[11px] font-black flex items-center justify-center shrink-0">
                          {rows.indexOf(c) + 1}
                        </span>
                        <span className="flex-1 min-w-0 basis-full sm:basis-auto text-sm font-semibold text-slate-800 break-words">{c.acao}</span>
                        <span className="text-xs text-slate-500">👤 {c.responsavel || '—'}</span>
                        {requesterLocked ? (
                          c.email && <span className="text-xs text-slate-500">✉️ {c.email}</span>
                        ) : (
                          <input
                            type="email"
                            aria-label={`E-mail do responsável pela ação: ${c.acao}`}
                            placeholder="E-mail do responsável *"
                            value={c.email || ''}
                            onChange={e =>
                              setData(d => ({ ...d, cronograma: d.cronograma.map((x, i) => (i === idx ? { ...x, email: e.target.value } : x)) }))
                            }
                            className={`w-52 text-xs rounded-md border px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-[color:var(--brand-fg)]/15 ${
                              emailDaAcaoOk(c.email, c.status) ? 'border-slate-200 text-slate-600' : 'border-rose-400 text-rose-600'
                            }`}
                          />
                        )}
                        <span className="text-xs text-slate-500">
                          📅 Prazo: {c.prazo ? new Date(c.prazo + 'T00:00').toLocaleDateString('pt-BR') : '—'}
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

            </section>
          </div>
        );
      }

      case 'analise': {
        const rows = data.cronograma.filter(c => c.acao || c.responsavel || c.prazo);
        return (
          <div className="space-y-8">
            {/* Assinaturas */}
            <section className="space-y-3">
              <SectionTitle>Assinaturas</SectionTitle>
            {/* Validação final: solicitante + aprovador lado a lado */}
            <div>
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
                        <span className="font-serif italic text-xl text-[color:var(--brand-fg)] block truncate">{data.solicitanteAssinatura}</span>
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
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[color:var(--brand-fg)]/40 text-[color:var(--brand-fg)] px-3 py-2 text-xs font-bold hover:bg-emerald-50 cursor-pointer disabled:opacity-40"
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
                        <span className="font-serif italic text-xl text-[color:var(--brand-fg)] block truncate">{data.aprovadorAssinatura}</span>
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
                    <p className="text-xs text-slate-400 italic py-2">Aguardando a decisão do aprovador.</p>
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
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[color:var(--brand-fg)]/40 text-[color:var(--brand-fg)] px-3 py-2 text-xs font-bold hover:bg-emerald-50 cursor-pointer disabled:opacity-40"
                      >
                        <PenLine className="w-4 h-4" /> Assinar aprovação
                      </button>
                    </>
                  )}
                </fieldset>
              </div>
            </div>

              <fieldset disabled={requesterLocked} className="pt-1">
                <Field
                  label="E-mail do aprovador"
                  required
                  error={err('aprovadorEmail')}
                  hint={
                    err('aprovadorEmail')
                      ? 'Informe um e-mail da ACLF (terminado em @aclf.com.br).'
                      : 'Quem vai aprovar a mudança. Essa pessoa recebe um e-mail assim que a solicitação for enviada.'
                  }
                >
                  <input
                    type="email"
                    className={`${inputCls} md:max-w-md`}
                    placeholder="nome@aclf.com.br"
                    value={data.aprovadorEmail || ''}
                    onChange={e => set('aprovadorEmail', e.target.value)}
                    autoComplete="off"
                  />
                </Field>
              </fieldset>
            </section>

            {/* Aprovação do aprovador e liberação de recursos */}
            <section className="space-y-5 pt-6 border-t border-slate-100">
              <SectionTitle sgi={sgiLocked}>Aprovação e liberação</SectionTitle>
              <fieldset disabled={sgiLocked} className="space-y-5">
              <Field label="Parecer da solicitação" hint="Com o parecer Aprovada e a assinatura do aprovador, a mudança vai automaticamente para Em Execução.">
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
            </section>

            {/* Análise SGI */}
            <section className="space-y-5 pt-6 border-t border-slate-100">
              <SectionTitle sgi={sgiLocked}>Análise SGI</SectionTitle>
              <fieldset disabled={sgiLocked} className="space-y-5">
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
                  className="text-xs font-bold text-[color:var(--brand-fg)] hover:underline cursor-pointer -mt-2"
                >
                  ⚡ Preencher com meus dados ({currentUserName}, hoje)
                </button>
              )}
              <Field label="Nº de Controle">
                <input className={inputCls} placeholder="Ex: GM_01_2026" value={data.numeroControle} onChange={e => set('numeroControle', e.target.value)} />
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
              </fieldset>
            </section>

            {/* Eficácia */}
            <section className="space-y-5 pt-6 border-t border-slate-100">
              <SectionTitle sgi={sgiLocked}>Eficácia da mudança implementada</SectionTitle>
              <fieldset disabled={sgiLocked} className="space-y-4">
              <div className="space-y-4">
                <p className="text-[11px] text-slate-400 leading-snug">Ao responder as três perguntas e salvar, a mudança vai automaticamente para Concluídas.</p>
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
                    className="text-xs font-bold text-[color:var(--brand-fg)] hover:underline cursor-pointer"
                  >
                    ⚡ Preencher com meus dados ({currentUserName}, hoje)
                  </button>
                )}
              </div>
              </fieldset>
            </section>

            {/* Resumo rápido antes do envio */}
            {isNew && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-600 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[color:var(--brand-fg)]" /> Resumo da solicitação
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
            <div className="h-full rounded-full bg-[color:var(--brand)] transition-all duration-500" style={{ width: `${progressPct}%` }} />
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
                        ? 'bg-[color:var(--brand)] border-[color:var(--brand-fg)] text-white shadow-sm'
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
          <p className="md:hidden text-center text-[11px] font-black text-[color:var(--brand-fg)] pt-1.5">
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
              {isLast && <MocPdfButton data={data} />}
              {isEditing && isSgiAdmin && !isLast && (
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[color:var(--brand-fg)] text-[color:var(--brand-fg)] text-xs font-bold hover:bg-emerald-50 cursor-pointer"
                >
                  {isEditing ? <Save className="w-4 h-4" /> : <Send className="w-4 h-4" />} {isEditing ? 'Salvar' : 'Enviar agora'}
                </button>
              )}
              {/* As keys distintas impedem o React de reaproveitar o botão "Próximo" como
                  botão de envio: sem elas, ao avançar para a última etapa o mesmo elemento
                  virava type="submit" durante o clique e o formulário era enviado. */}
              {!isLast ? (
                <button
                  key="moc-next"
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    goTo(stepIdx + 1);
                  }}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] text-white text-xs font-bold cursor-pointer"
                >
                  Próximo <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                !requesterLocked && (
                  <button
                    key="moc-submit"
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] text-white text-xs font-black uppercase tracking-wider cursor-pointer shadow-sm"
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
