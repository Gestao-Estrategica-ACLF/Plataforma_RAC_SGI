import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Unlock, 
  ArrowLeft, 
  Layers, 
  FileText, 
  TrendingUp, 
  AlertTriangle, 
  GitBranch, 
  ShieldAlert, 
  BarChart3, 
  CheckSquare, 
  Plus, 
  ChevronRight, 
  Compass, 
  Layout, 
  Sliders, 
  RefreshCw, 
  Building,
  Info,
  Printer,
  X,
  Calendar,
  CheckCircle2,
  Target,
  ClipboardList,
  Columns3,
  LayoutGrid,
  UserCog,
  FilePlus2,
} from 'lucide-react';
import { Usuario, Obra, Perfil, RAC } from '../types';
import { INITIAL_SGI_RECORDS, SgiRecord, MocFormData, emptyMocForm, getPipeline, isDoneStatus, normalizeSgiRecords } from '../data/mockSgiModules';
import UnderlineTabs from './UnderlineTabs';
import PageHeader from './PageHeader';
import * as db from '../lib/db';
import MocForm from './MocForm';
import MocPdfButton from './MocPdfButton';
import QuickShortcuts, { Shortcut } from './QuickShortcuts';
import logoImg from '../../img/logo_aclf_horizontal_cor.png';

interface SgiHubProps {
  /** Saudação exibida no título da tela inicial */
  greeting: string;
  currentUser: Usuario;
  userProfile: Perfil | undefined;
  obras: Obra[];
  racList?: RAC[];
  onSelectTab: (tab: 'portal' | 'dashboard' | 'list' | 'maintenance' | 'settings') => void;
  /** Abre uma RAC em branco (só aparece para quem pode criar) */
  onNewRac?: () => void;
  navRequest?: { target: 'hub' | 'mudanca' | 'mapeamento'; nonce: number } | null;
  onNavConsumed?: () => void;
  onViewChange?: (view: 'hub' | 'mudanca' | 'mapeamento') => void;
}

export default function SgiHub({ 
  greeting,
  currentUser, 
  userProfile, 
  obras, 
  racList,
  onSelectTab,
  onNewRac,
  navRequest,
  onNavConsumed,
  onViewChange
}: SgiHubProps) {
  // Current screen states
  // 'hub': selection screen
  // 'mapeamento_menu': Process Mapping aggregator choices
  // 'module': Active 3-area layout inside a module
  const [currentScreen, setCurrentScreen] = useState<'hub' | 'mapeamento_menu' | 'module'>('hub');
  
  // Consolidated SGI Report and PDF States
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportObraId, setReportObraId] = useState<string>(() => {
    return currentUser.obraId === 'all' ? 'all' : currentUser.obraId;
  });
  
  // Active selected module context
  const [activeModule, setActiveModule] = useState<'rac' | 'mudanca' | 'processo_fluxo' | 'processo_riscos' | 'processo_oportunidades' | 'processo_indicadores' | 'processo_acoes' | null>(null);

  // Active Area within the Base Module View ('form' | 'movements' | 'dashboard')
  const [activeSubTab, setActiveSubTab] = useState<'form' | 'movements' | 'dashboard'>('form');

  // Pedidos de navegação vindos da barra lateral
  useEffect(() => {
    if (!navRequest) return;
    if (navRequest.target === 'mudanca') {
      setActiveModule('mudanca');
      setActiveSubTab('form');
      setCurrentScreen('module');
    } else if (navRequest.target === 'mapeamento') {
      setActiveModule(null);
      setCurrentScreen('mapeamento_menu');
    } else {
      setActiveModule(null);
      setCurrentScreen('hub');
    }
    onNavConsumed?.();
    window.scrollTo({ top: 0 });
  }, [navRequest?.nonce]);

  // Informa à barra lateral qual tela do Portal está aberta (para destacar o item)
  useEffect(() => {
    const view =
      activeModule === 'mudanca'
        ? 'mudanca'
        : currentScreen === 'mapeamento_menu' || (activeModule && activeModule.startsWith('processo_'))
        ? 'mapeamento'
        : 'hub';
    onViewChange?.(view);
  }, [currentScreen, activeModule]);

  // Multi-tenant Active Work state
  // Regular users are LOCKED to their `currentUser.obraId`. Admins (canViewAllObras) can switch.
  const [activeObraId, setActiveObraId] = useState<string>(() => {
    if (currentUser.obraId === 'all') {
      return obras[0]?.id || 'obra-bb';
    }
    return currentUser.obraId;
  });

  // Registros do SGI (Gestão de Mudança / Mapeamento) — gravados no Supabase (schema plataforma_rac_sgi)
  const [sgiRecords, setSgiRecords] = useState<SgiRecord[]>([]);
  const sgiRecordsRef = React.useRef<SgiRecord[]>([]);

  const loadSgiRecords = async () => {
    try {
      const list = normalizeSgiRecords(await db.fetchSgiRecords());
      sgiRecordsRef.current = list;
      setSgiRecords(list);
    } catch (e) {
      console.error(e);
      alert(e instanceof Error ? e.message : 'Erro ao carregar os registros do SGI.');
    }
  };

  useEffect(() => {
    loadSgiRecords();
  }, []);

  // State for active input forms
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    responsible: '',
    priority: 'Média' as 'Baixa' | 'Média' | 'Alta' | 'Crítica',
    impactArea: '',
    targetValue: '',
    currentValue: ''
  });

  const [notification, setNotification] = useState<string | null>(null);

  // Atualiza a tela na hora e grava as alterações no banco
  const saveRecords = (newList: SgiRecord[]) => {
    const prev = sgiRecordsRef.current;
    sgiRecordsRef.current = newList;
    setSgiRecords(newList);
    db.syncSgiRecords(prev, newList).catch(e => {
      console.error(e);
      alert(e instanceof Error ? e.message : 'Erro ao salvar no banco de dados.');
      loadSgiRecords();
    });
  };

  // Restrict data selection strictly based on activeObraId!
  // Mandatory Multi-tenant compliance rule: Filtered records ONLY.
  const filteredRecords = sgiRecords.filter(rec => 
    rec.module === activeModule && rec.obraId === activeObraId
  );

  // Visões de acesso: Administrador (usuário SGI) x Usuário comum (demais áreas)
  // Perfis antigos salvos sem o flag caem no perfil SGI padrão.
  const isSgiAdmin = userProfile?.isSgiAdmin ?? userProfile?.id === 'perfil-sgi';
  // Na Gestão de Mudança, o usuário comum só acessa a aba Formulários
  const restrictToForm = activeModule === 'mudanca' && !isSgiAdmin;
  const currentSubTab = restrictToForm ? 'form' : activeSubTab;

  // ---------- Gestão de Mudança: formulário FORM.92 ----------
  const [editingMocId, setEditingMocId] = useState<string | null>(null);
  const [mocFormKey, setMocFormKey] = useState(0); // força remontar o formulário (limpar)
  const [lastSentMoc, setLastSentMoc] = useState<MocFormData | null>(null); // oferece o PDF logo após o envio
  useEffect(() => { setEditingMocId(null); setLastSentMoc(null); }, [activeModule, activeObraId]);

  const editingMoc = editingMocId ? sgiRecords.find(r => r.id === editingMocId) : undefined;
  const mocInitialData = (rec?: SgiRecord): MocFormData | undefined => {
    if (!rec) return undefined;
    if (rec.moc) return rec.moc;
    // Registros antigos (sem FORM.92): aproveita os dados básicos
    return {
      ...emptyMocForm(),
      titulo: rec.title,
      solicitadoPor: rec.responsible,
      setor: rec.impactArea || '',
      dataSolicitacao: rec.date,
      mudancaSolicitada: rec.description
    };
  };

  const prioridadeToPriority = (p: MocFormData['prioridade']): SgiRecord['priority'] =>
    p === 'Emergencial' ? 'Crítica' : p === 'Alta' ? 'Alta' : p === 'Baixa' ? 'Baixa' : 'Média';

  const handleMocSubmit = (data: MocFormData) => {
    if (editingMoc) {
      const updated = sgiRecords.map(r =>
        r.id === editingMoc.id && r.obraId === activeObraId
          ? {
              ...r,
              title: data.titulo,
              description: data.mudancaSolicitada,
              responsible: data.solicitadoPor,
              date: data.dataSolicitacao,
              impactArea: data.setor,
              priority: data.prioridade ? prioridadeToPriority(data.prioridade) : r.priority,
              moc: data
            }
          : r
      );
      saveRecords(updated);
      setNotification('Formulário de Gestão de Mudança atualizado com sucesso!');
      setTimeout(() => setNotification(null), 4000);
      setEditingMocId(null);
      setActiveSubTab('movements');
      return;
    }

    const newRecord: SgiRecord = {
      id: `mudanca-${Date.now()}`,
      obraId: activeObraId,
      module: 'mudanca',
      title: data.titulo,
      description: data.mudancaSolicitada,
      status: getPipeline('mudanca')[0],
      responsible: data.solicitadoPor,
      date: data.dataSolicitacao,
      priority: prioridadeToPriority(data.prioridade),
      impactArea: data.setor,
      moc: data
    };
    saveRecords([newRecord, ...sgiRecords]);
    setMocFormKey(k => k + 1);
    if (!isSgiAdmin) setLastSentMoc(data);
    if (isSgiAdmin) {
      setNotification('Solicitação de mudança registrada com sucesso!');
      setActiveSubTab('movements');
    } else {
      setNotification('Solicitação de mudança enviada com sucesso! A equipe SGI fará a análise e o acompanhamento.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setTimeout(() => setNotification(null), 5000);
  };

  // Esteira (colunas do kanban) do módulo ativo
  const pipeline = getPipeline(activeModule);

  // Filtro de período (mês/ano) da aba de Indicadores
  const [dashMonth, setDashMonth] = useState<string>('all'); // '01'..'12' | 'all'
  const [dashYear, setDashYear] = useState<string>('all');   // 'YYYY' | 'all'
  const availableYears: string[] = Array.from<string>(
    new Set(filteredRecords.map(r => (r.date || '').slice(0, 4)).filter(y => /^\d{4}$/.test(y)))
  ).sort((a, b) => b.localeCompare(a));
  const dashboardRecords = filteredRecords.filter(r => {
    const [y, m] = (r.date || '').split('-');
    if (dashYear !== 'all' && y !== dashYear) return false;
    if (dashMonth !== 'all' && m !== dashMonth) return false;
    return true;
  });
  const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const periodLabel = dashMonth === 'all' && dashYear === 'all'
    ? 'Todo o período'
    : `${dashMonth !== 'all' ? MONTHS[parseInt(dashMonth, 10) - 1] : 'Todos os meses'} / ${dashYear !== 'all' ? dashYear : 'Todos os anos'}`;

  // Reset form inputs
  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      responsible: '',
      priority: 'Média',
      impactArea: '',
      targetValue: '',
      currentValue: ''
    });
  };

  // Form submission: Adds a real entry for the active Obra tenant
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.description || !formData.responsible) {
      alert("Por favor, preencha todos os campos obrigatórios (Título, Descrição e Responsável).");
      return;
    }

    const newRecord: SgiRecord = {
      id: `${activeModule}-${Date.now()}`,
      obraId: activeObraId, // Strictly binds the record to the current active tenant!
      module: activeModule!,
      title: formData.title,
      description: formData.description,
      status: getPipeline(activeModule)[0],
      responsible: formData.responsible,
      date: new Date().toISOString().split('T')[0],
      priority: formData.priority,
      impactArea: formData.impactArea || 'Geral SGI',
      targetValue: formData.targetValue || undefined,
      currentValue: formData.currentValue || undefined
    };

    const updated = [newRecord, ...sgiRecords];
    saveRecords(updated);
    resetForm();

    // Trigger feedback notification
    setNotification("Registro salvo e codificado com sucesso no banco de dados da obra local!");
    setTimeout(() => setNotification(null), 4000);

    // Switch view automatically to the Movements board so they see their card added inside the pipeline
    // (usuário comum na Gestão de Mudança permanece em Formulários)
    if (!(activeModule === 'mudanca' && !isSgiAdmin)) {
      setActiveSubTab('movements');
    } else {
      setNotification("Solicitação de mudança enviada com sucesso! A equipe SGI fará a análise e o acompanhamento.");
      setTimeout(() => setNotification(null), 4000);
    }
  };

  // Interactive Kanban movement: Transition a card's status within the pipeline
  const shiftRecordStatus = (id: string, direction: 'forward' | 'backward') => {
    const updated = sgiRecords.map(rec => {
      if (rec.id !== id) return rec;
      
      // Confirm multi-tenant safeguard before allowing alterations
      if (rec.obraId !== activeObraId) return rec;

      const statuses = getPipeline(rec.module);
      const currentIndex = statuses.indexOf(rec.status);
      let nextIndex = currentIndex;

      if (direction === 'forward' && currentIndex < statuses.length - 1) {
        nextIndex = currentIndex + 1;
      } else if (direction === 'backward' && currentIndex > 0) {
        nextIndex = currentIndex - 1;
      }

      return {
        ...rec,
        status: statuses[nextIndex]
      };
    });

    saveRecords(updated);
  };

  // Remove a record
  const deleteRecord = (id: string) => {
    if (confirm("Deseja realmente arquivar este registro do SGI?")) {
      const updated = sgiRecords.filter(rec => rec.id !== id);
      saveRecords(updated);
    }
  };

  // Metadata translation lists
  const getModuleTitle = () => {
    switch (activeModule) {
      case 'rac': return 'Relatório de Ação Corretiva (RAC)';
      case 'mudanca': return 'Gestão de Mudança';
      case 'processo_fluxo': return 'Fluxo de Processo';
      case 'processo_riscos': return 'Gestão de Riscos (SGR)';
      case 'processo_oportunidades': return 'Gestão de Oportunidades';
      case 'processo_indicadores': return 'Indicadores de Processo (KPIs)';
      case 'processo_acoes': return 'Ações de Melhoria';
      default: return '';
    }
  };

  const MODULE_ICON: Record<string, React.ElementType> = {
    rac: AlertTriangle,
    mudanca: RefreshCw,
    processo_fluxo: GitBranch,
    processo_riscos: ShieldAlert,
    processo_oportunidades: Compass,
    processo_indicadores: BarChart3,
    processo_acoes: CheckSquare
  };
  const MODULE_ICON_COLOR: Record<string, string> = {
    rac: 'text-amber-500',
    mudanca: 'text-cyan-600',
    processo_fluxo: 'text-indigo-500',
    processo_riscos: 'text-rose-500',
    processo_oportunidades: 'text-teal-500',
    processo_indicadores: 'text-emerald-500',
    processo_acoes: 'text-purple-500'
  };

  const getModuleIcon = (mod: string) => {
    switch (mod) {
      case 'rac': return <AlertTriangle className="h-5 w-5 text-amber-500" />;
      case 'mudanca': return <RefreshCw className="h-5 w-5 text-cyan-600" />;
      case 'processo_fluxo': return <GitBranch className="h-5 w-5 text-indigo-500" />;
      case 'processo_riscos': return <ShieldAlert className="h-5 w-5 text-rose-500" />;
      case 'processo_oportunidades': return <Compass className="h-5 w-5 text-teal-500" />;
      case 'processo_indicadores': return <BarChart3 className="h-5 w-5 text-emerald-500" />;
      case 'processo_acoes': return <CheckSquare className="h-5 w-5 text-purple-500" />;
      default: return <Layers className="h-5 w-5 text-slate-500" />;
    }
  };

  const currentObraObject = obras.find(o => o.id === activeObraId);
  const isObraLocked = currentUser.obraId !== 'all';

  // ---------- Atalhos rápidos da tela inicial ----------
  const openModule = (mod: NonNullable<typeof activeModule>, sub: 'form' | 'movements' | 'dashboard') => {
    setActiveModule(mod);
    setActiveSubTab(sub);
    setCurrentScreen('module');
    window.scrollTo({ top: 0 });
  };
  const shortcuts: Shortcut[] = [
    ...(onNewRac && (userProfile?.canCreateRac ?? false)
      ? [{ id: 'nova-rac', label: 'Abrir nova RAC', description: 'Registrar uma nova Ação Corretiva', icon: FilePlus2, iconClassName: 'bg-amber-50 text-amber-600', onClick: onNewRac }]
      : []),
    {
      id: 'nova-mudanca', label: 'Nova Gestão de Mudança', description: 'Preencher o formulário FORM.92', icon: RefreshCw, iconClassName: 'bg-cyan-50 text-cyan-600',
      onClick: () => { setEditingMocId(null); setMocFormKey(k => k + 1); openModule('mudanca', 'form'); },
    },
    { id: 'ver-racs', label: 'Ver registros RAC', description: 'Consultar e acompanhar as RACs', icon: FileText, iconClassName: 'bg-amber-50 text-amber-700', onClick: () => onSelectTab('list') },
    { id: 'dashboard', label: 'Dashboard SGI', description: 'Indicadores e gráficos das RACs', icon: BarChart3, iconClassName: 'bg-emerald-50 text-[#1b4324]', onClick: () => onSelectTab('dashboard') },
    { id: 'riscos', label: 'Gestão de Riscos', description: 'Registrar e classificar riscos (SGR)', icon: ShieldAlert, iconClassName: 'bg-rose-50 text-rose-600', onClick: () => openModule('processo_riscos', 'form') },
    { id: 'oportunidades', label: 'Oportunidades', description: 'Ideias e melhorias de escopo', icon: Compass, iconClassName: 'bg-teal-50 text-teal-600', onClick: () => openModule('processo_oportunidades', 'movements') },
    { id: 'acoes', label: 'Ações de Melhoria', description: 'Acompanhar as ações em andamento', icon: CheckSquare, iconClassName: 'bg-purple-50 text-purple-600', onClick: () => openModule('processo_acoes', 'movements') },
    { id: 'fluxo', label: 'Fluxo de Processos', description: 'Passagens entre os setores', icon: GitBranch, iconClassName: 'bg-indigo-50 text-indigo-600', onClick: () => openModule('processo_fluxo', 'movements') },
    { id: 'pdf', label: 'PDF Consolidado', description: 'Gerar o relatório geral do SGI', icon: Printer, iconClassName: 'bg-slate-100 text-slate-700', onClick: () => setIsReportOpen(true) },
    { id: 'conta', label: 'Minha conta', description: 'Nome, foto e senha', icon: UserCog, iconClassName: 'bg-slate-100 text-slate-700', onClick: () => onSelectTab('settings') },
    ...(userProfile?.canAccessMaintenance
      ? [{ id: 'manutencao', label: 'Manutenção', description: 'Usuários, obras e perfis', icon: Sliders, iconClassName: 'bg-slate-100 text-slate-700', onClick: () => onSelectTab('maintenance') }]
      : []),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8" id="sgi-hub-container">
      
      {notification && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-4 rounded-lg text-xs font-medium flex items-center space-x-2 animate-fade-in" id="hub-toast">
          <ShieldCheck className="h-4 w-4.5 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      {/* ------------------- CARD SELECTION HUB ------------------- */}
      {currentScreen === 'hub' && (
        <div className="space-y-6" id="hub-main-screen">
          <PageHeader
            icon={LayoutGrid}
            caption="Grupo ACLF • Portal SGI"
            title={greeting}
            actions={
            <button
              onClick={() => setIsReportOpen(true)}
              className="bg-white hover:bg-[#1b4324]/[0.04] text-slate-800 shrink-0 shadow-[0_1px_2px_rgba(15,23,42,0.04)] border border-slate-200 hover:border-[#1b4324]/40 text-sm font-semibold px-3.5 py-2 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
              title="Gerar Relatório Consolidado SGI (PDF)"
              id="btn-trigger-consolidated-report"
            >
              <Printer className="h-4 w-4 text-[#1b4324]" />
              <span>Gerar PDF Consolidado</span>
            </button>
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Card 1: DASHBOARD (KPIs / Analytical) */}
            <div 
              className="bg-white border-2 border-[#1b4324]/10 hover:border-[#1b4324] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-1 transition-all duration-300 ease-out overflow-hidden flex flex-col group cursor-pointer relative"
              onClick={() => onSelectTab('dashboard')}
              id="card-dashboard"
            >
              <div className="absolute top-4 right-4 bg-[#1b4324]/[0.07] text-[#1b4324] text-[11px] font-semibold px-2 py-0.5 rounded-full">
                Indicadores
              </div>
              <div className="p-6 flex-grow space-y-4">
                <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center text-[#1b4324] group-hover:scale-105 transition-transform">
                  <BarChart3 className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-[17px] font-bold text-slate-900 group-hover:text-[#1b4324] tracking-tight transition-colors">
                    Dashboard SGI
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Painel inteligente de KPIs com gráficos digitais de resolução de desvios, metas, eficácia operacional e análises de conformidade da obra.
                  </p>
                </div>
              </div>
              <div className="bg-[#1b4324]/5 px-6 py-3.5 border-t border-slate-100 flex justify-between items-center text-sm font-semibold text-[#1b4324] group-hover:bg-[#1b4324] group-hover:text-white transition-all">
                <span>Visualizar Dashboard</span>
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Card 2: Registros (RAC) */}
            <div 
              className="bg-white border-2 border-[#1b4324]/10 hover:border-[#1b4324] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-1 transition-all duration-300 ease-out overflow-hidden flex flex-col group cursor-pointer relative"
              onClick={() => onSelectTab('list')}
              id="card-registros"
            >
              <div className="p-6 flex-grow space-y-4">
                <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center text-[#1b4324] group-hover:scale-105 transition-transform">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-[17px] font-bold text-slate-900 group-hover:text-[#1b4324] tracking-tight transition-colors">
                    Registros (RAC)
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Abertura e arquivo digitalizado de Relatórios de Ação Corretiva. Análise de Causa Raiz pelo modelo 5 Porquês e Planos de Ação S.M.A.R.T.
                  </p>
                </div>
              </div>
              <div className="bg-[#1b4324]/5 px-6 py-3.5 border-t border-slate-100 flex justify-between items-center text-sm font-semibold text-[#1b4324] group-hover:bg-[#1b4324] group-hover:text-white transition-all">
                <span>Acessar Arquivos RAC</span>
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Card 3: Gestão de Mudança (MOC) */}
            <div 
              className="bg-white border-2 border-[#1b4324]/10 hover:border-[#1b4324] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-1 transition-all duration-300 ease-out overflow-hidden flex flex-col group cursor-pointer"
              onClick={() => {
                setActiveModule('mudanca');
                setActiveSubTab('form');
                setCurrentScreen('module');
              }}
              id="card-moc"
            >
              <div className="p-6 flex-grow space-y-4">
                <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center text-[#1b4324] group-hover:scale-105 transition-transform">
                  <RefreshCw className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-[17px] font-bold text-slate-900 group-hover:text-[#1b4324] tracking-tight transition-colors">
                    Gestão de Mudanças
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Protocolo padronizado para alteração física, operacional ou regulatória. Cadastro de impactos técnicos, comitê de aprovação e esteiras de acompanhamento.
                  </p>
                </div>
              </div>
              <div className="bg-[#1b4324]/5 px-6 py-3.5 border-t border-slate-100 flex justify-between items-center text-sm font-semibold text-[#1b4324] group-hover:bg-[#1b4324] group-hover:text-white transition-all">
                <span>Acessar Gestão de Mudanças</span>
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Card 4: Mapeamento de Processo */}
            <div 
              className="bg-white border-2 border-[#1b4324]/10 hover:border-[#1b4324] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-1 transition-all duration-300 ease-out overflow-hidden flex flex-col group cursor-pointer relative"
              onClick={() => {
                setCurrentScreen('mapeamento_menu');
              }}
              id="card-mapeamento"
            >
              <div className="p-6 flex-grow space-y-4">
                <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center text-[#1b4324] group-hover:scale-105 transition-transform">
                  <Layers className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-[17px] font-bold text-slate-900 group-hover:text-[#1b4324] tracking-tight transition-colors">
                    Mapeamento de Processo
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Painel inteligente agrupador de engenharia de processos: fluxogramas operacionais, riscos de obra (SGR), matrizes de oportunidades e metas.
                  </p>
                </div>
              </div>
              <div className="bg-[#1b4324]/5 px-6 py-3.5 border-t border-slate-100 flex justify-between items-center text-sm font-semibold text-[#1b4324] group-hover:bg-[#1b4324] group-hover:text-white transition-all">
                <span>Explorar Mapeamentos</span>
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <QuickShortcuts shortcuts={shortcuts} storageKey={`sgi_atalhos_v2_${currentUser.id}`} />
          </div>
        </div>
      )}

      {/* ------------------- PROCESS MAPPING ACCUMULATOR SUBMENU ------------------- */}
      {currentScreen === 'mapeamento_menu' && (
        <div className="space-y-6" id="mapeamento-aggregator-deck">
          <PageHeader
            icon={Layers}
            title="Mapeamento de Processo"
            onBack={() => setCurrentScreen('hub')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* 1. Fluxo */}
            <div 
              className="bg-white border-2 border-[#1b4324]/10 hover:border-[#1b4324] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-1 cursor-pointer transition-all duration-300 ease-out flex items-start space-x-4 group"
              onClick={() => {
                setActiveModule('processo_fluxo');
                setActiveSubTab('movements');
                setCurrentScreen('module');
              }}
            >
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl shrink-0">
                <GitBranch className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-[15px] font-bold text-slate-900 group-hover:text-[#1b4324] transition-colors">Fluxo de Processos</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Modelagem e cronologia de passagens operacionais e interfaces entre setores de engenharia.</p>
              </div>
            </div>

            {/* 2. Gestão de Riscos */}
            <div 
              className="bg-white border-2 border-[#1b4324]/10 hover:border-[#1b4324] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-1 cursor-pointer transition-all duration-300 ease-out flex items-start space-x-4 group"
              onClick={() => {
                setActiveModule('processo_riscos');
                setActiveSubTab('form');
                setCurrentScreen('module');
              }}
            >
              <div className="p-3 bg-rose-50 text-rose-600 rounded-xl shrink-0">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-[15px] font-bold text-slate-900 group-hover:text-[#1b4324] transition-colors">Gestão de Riscos (SGR)</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Classificação e matriz de prevenção de falhas de obra (Probabilidade x Severidade).</p>
              </div>
            </div>

            {/* 3. Gestão de Oportunidades */}
            <div 
              className="bg-white border-2 border-[#1b4324]/10 hover:border-[#1b4324] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-1 cursor-pointer transition-all duration-300 ease-out flex items-start space-x-4 group"
              onClick={() => {
                setActiveModule('processo_oportunidades');
                setActiveSubTab('movements');
                setCurrentScreen('module');
              }}
            >
              <div className="p-3 bg-teal-50 text-teal-600 rounded-xl shrink-0">
                <Compass className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-[15px] font-bold text-slate-900 group-hover:text-[#1b4324] transition-colors">Gestão de Oportunidades</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Ideias, melhorias de escopo, sustentabilidade e parcerias para rentabilidade de canteiros.</p>
              </div>
            </div>

            {/* 4. Indicadores */}
            <div 
              className="bg-white border-2 border-[#1b4324]/10 hover:border-[#1b4324] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-1 cursor-pointer transition-all duration-300 ease-out flex items-start space-x-4 group"
              onClick={() => {
                setActiveModule('processo_indicadores');
                setActiveSubTab('dashboard');
                setCurrentScreen('module');
              }}
            >
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-[15px] font-bold text-slate-900 group-hover:text-[#1b4324] transition-colors">Indicadores (KPIs)</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Acompanhamento estatístico, limites técnicos, fck de concreto e metas de perda física.</p>
              </div>
            </div>

            {/* 5. Ações */}
            <div 
              className="bg-white border-2 border-[#1b4324]/10 hover:border-[#1b4324] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-1 cursor-pointer transition-all duration-300 ease-out flex items-start space-x-4 group"
              onClick={() => {
                setActiveModule('processo_acoes');
                setActiveSubTab('movements');
                setCurrentScreen('module');
              }}
            >
              <div className="p-3 bg-purple-50 text-purple-600 rounded-xl shrink-0">
                <CheckSquare className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-[15px] font-bold text-slate-900 group-hover:text-[#1b4324] transition-colors">Ações de Melhoria</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Estudos de caso, implantação de sinalização visual e dispositivos de segurança industrial.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------- BASE MODULE VIEW: 3-AREA TEMPLATE ------------------- */}
      {currentScreen === 'module' && activeModule && (
        <div className="space-y-6" id="sgi-base-module-view">
          
          {/* Header Bar */}
          <PageHeader
            icon={MODULE_ICON[activeModule] || Layers}
            iconClassName={MODULE_ICON_COLOR[activeModule] || 'text-slate-500'}
            title={getModuleTitle()}
            badge={activeModule === 'rac' ? (
              <span className="bg-amber-50 text-amber-700 ring-1 ring-amber-200 text-[10px] font-semibold rounded-full px-1.5 py-px">Integrado</span>
            ) : undefined}
            onBack={() => {
              if (activeModule === 'rac' || activeModule === 'mudanca') {
                setCurrentScreen('hub');
              } else {
                setCurrentScreen('mapeamento_menu');
              }
              setActiveModule(null);
            }}
            actions={
              <>
              {/* Seletor de obra (apenas perfis com acesso a todas as obras) */}
              {!isObraLocked && (
                <label className="flex items-center gap-1.5 bg-white border border-slate-200 hover:border-[#1b4324]/40 rounded-xl pl-3 pr-1 py-1 text-sm shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors" title="Obra cujos registros estão sendo exibidos">
                  <Building className="h-3.5 w-3.5 text-[#1b4324] shrink-0" />
                  <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">Obra</span>
                  <select
                    value={activeObraId}
                    onChange={(e) => setActiveObraId(e.target.value)}
                    className="bg-transparent font-semibold text-slate-800 py-1 pr-1 cursor-pointer focus:outline-none"
                  >
                    {obras.map(o => (
                      <option key={o.id} value={o.id}>{o.name}</option>
                    ))}
                  </select>
                </label>
              )}
              {activeModule === 'rac' && (
                <button
                  onClick={() => onSelectTab('dashboard')}
                  className="bg-[#1b4324] hover:bg-[#245a30] text-white font-semibold text-sm px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
                  title="Abrir o Dashboard analítico do SGI"
                >
                  <BarChart3 className="h-4 w-4" />
                  <span>Ver Dashboard SGI</span>
                </button>
              )}
              </>
            }
          />

          {/* SGI SUB-TAB NAVIGATION ARCHITECTURE (THE THREE CONCEPTS) */}
          {restrictToForm ? (
            /* Usuário comum na Gestão de Mudança: sem abas, apenas o título do formulário */
            <h2 className="text-lg font-bold text-slate-900 tracking-tight" id="subtab-title-form-only">
              Formulário de Gestão de Mudança
            </h2>
          ) : (
          <UnderlineTabs
            layoutId="sgi-subtab-underline"
            idPrefix="subtab-"
            active={currentSubTab}
            onChange={setActiveSubTab}
            tabs={[
              { id: 'form', label: 'Formulários', icon: ClipboardList },
              { id: 'movements', label: 'Movimentações', icon: Columns3 },
              { id: 'dashboard', label: 'Indicadores', icon: BarChart3 }
            ]}
          />
          )}

          {/* ------------------- AREA 1 (MOC): FORMULÁRIO FORM.92 ------------------- */}
          {currentSubTab === 'form' && activeModule === 'mudanca' && (
            <div className="animate-fade-in" id="view-section-form-moc">
              {editingMoc && (
                <div className="mb-4 bg-sky-50 ring-1 ring-sky-200 text-sky-900 rounded-xl px-4 py-2.5 text-sm">
                  Editando a mudança <strong>#{editingMoc.id}</strong> — {editingMoc.title}
                </div>
              )}
              {!editingMoc && lastSentMoc && (
                <div className="mb-4 bg-emerald-50 ring-1 ring-emerald-200 text-emerald-900 rounded-xl px-4 py-2.5 text-sm flex flex-wrap items-center justify-between gap-3">
                  <span>Solicitação enviada: <strong>{lastSentMoc.titulo}</strong></span>
                  <MocPdfButton data={lastSentMoc} />
                </div>
              )}
              <React.Fragment key={editingMoc ? editingMoc.id : `novo-${mocFormKey}`}>
              <MocForm
                initialData={mocInitialData(editingMoc)}
                isSgiAdmin={isSgiAdmin}
                isEditing={!!editingMoc}
                currentUserName={currentUser.name}
                onSubmit={handleMocSubmit}
                onCancel={() => {
                  if (editingMoc) {
                    setEditingMocId(null);
                    setActiveSubTab('movements');
                  } else {
                    setMocFormKey(k => k + 1);
                  }
                }}
              />
              </React.Fragment>
            </div>
          )}

          {/* ------------------- AREA 1: FORMULÁRIOS DE INPUT ------------------- */}
          {currentSubTab === 'form' && activeModule !== 'mudanca' && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-6 animate-fade-in" id="view-section-form">
              <div className="text-left border-b border-slate-150 pb-3 flex justify-between items-start">
                <div>
                  <h3 className="text-[15px] font-bold text-slate-900">Novo registro</h3>
                  <p className="text-slate-500 text-xs mt-0.5">O registro é salvo automaticamente na obra selecionada.</p>
                </div>
                <span className="bg-[#1b4324]/5 text-[#1b4324] text-[10px] font-black uppercase px-2.5 py-1 rounded border border-[#1b4324]/20">
                  Tenant: {activeObraId}
                </span>
              </div>

              <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-5">
                
                {/* Fixed read-only field identifying active tenant - Multi-tenant security illustration */}
                <div className="md:col-span-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Canteiro de Obras (Bloqueado)</span>
                  <div className="flex items-center space-x-1.5 font-bold text-slate-800 text-xs">
                    <Lock className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{currentObraObject?.name}</span>
                  </div>
                  <span className="text-[9px] text-[#1b4324] font-medium block mt-1">Multi-tenant: locked via token</span>
                </div>

                {/* Responsible */}
                <div className="md:col-span-8 flex flex-col">
                  <label className="text-xs font-semibold text-slate-600 mb-1.5">Responsável pela Requisição *</label>
                  <input
                    type="text"
                    required
                    value={formData.responsible}
                    onChange={(e) => setFormData({...formData, responsible: e.target.value})}
                    placeholder="Ex: Engenheiro Residente / Supervisor SGI"
                    className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1b4324]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#1b4324]/20 focus:outline-none transition-all"
                  />
                </div>

                {/* Title */}
                <div className="md:col-span-8 flex flex-col">
                  <label className="text-xs font-semibold text-slate-600 mb-1.5">Título da Ocorrência/Mudança *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    placeholder="Escreva um título breve descritivo"
                    className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1b4324]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#1b4324]/20 focus:outline-none transition-all"
                  />
                </div>

                {/* Severity/Priority level */}
                <div className="md:col-span-4 flex flex-col">
                  <label className="text-xs font-semibold text-slate-600 mb-1.5">Impacto / Criticidade</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({...formData, priority: e.target.value as any})}
                    className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1b4324]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#1b4324]/20 focus:outline-none transition-all"
                  >
                    <option value="Baixa">Baixo impacto</option>
                    <option value="Média">Médio impacto</option>
                    <option value="Alta">Alto impacto</option>
                    <option value="Crítica">Item Técnico Crítico</option>
                  </select>
                </div>

                {/* Section of work */}
                <div className="md:col-span-6 flex flex-col">
                  <label className="text-xs font-semibold text-slate-600 mb-1.5">Área de Impacto / Setor</label>
                  <input
                    type="text"
                    value={formData.impactArea}
                    onChange={(e) => setFormData({...formData, impactArea: e.target.value})}
                    placeholder="Ex: Armação / Laboratório / Central de Gesso"
                    className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1b4324]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#1b4324]/20 focus:outline-none transition-all"
                  />
                </div>

                {/* Numerical bounds for indicators, otherwise generic string for opportunities and others */}
                {activeModule === 'processo_indicadores' ? (
                  <>
                    <div className="md:col-span-3 flex flex-col">
                      <label className="text-xs font-semibold text-slate-600 mb-1.5">Meta Tolerável (Target)</label>
                      <input
                        type="text"
                        value={formData.targetValue}
                        onChange={(e) => setFormData({...formData, targetValue: e.target.value})}
                        placeholder="Ex: ≤ 5.0%"
                        className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1b4324]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#1b4324]/20 focus:outline-none transition-all"
                      />
                    </div>
                    <div className="md:col-span-3 flex flex-col">
                      <label className="text-xs font-semibold text-slate-600 mb-1.5">Valor Atualizado (Realizado)</label>
                      <input
                        type="text"
                        value={formData.currentValue}
                        onChange={(e) => setFormData({...formData, currentValue: e.target.value})}
                        placeholder="Ex: 4.8%"
                        className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1b4324]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#1b4324]/20 focus:outline-none transition-all"
                      />
                    </div>
                  </>
                ) : (
                  <div className="md:col-span-6 flex flex-col">
                    <label className="text-xs font-semibold text-slate-600 mb-1.5">Data Prevista da Implantação</label>
                    <input
                      type="date"
                      defaultValue={new Date().toISOString().split('T')[0]}
                      className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1b4324]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#1b4324]/20 focus:outline-none transition-all"
                    />
                  </div>
                )}

                {/* Description */}
                <div className="md:col-span-12 flex flex-col">
                  <label className="text-xs font-semibold text-slate-600 mb-1.5">Descrição Detalhada do Registro *</label>
                  <textarea
                    rows={4}
                    required
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Especifique com clareza o escopo, as justificativas técnicas e os riscos de integridade avaliados."
                    className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1b4324]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#1b4324]/20 focus:outline-none transition-all font-sans leading-relaxed"
                  ></textarea>
                </div>

                {/* Action Controls */}
                <div className="md:col-span-12 flex justify-end space-x-2 border-t border-slate-100 pt-4 mt-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-xl cursor-pointer transition-all"
                  >
                    Recomeçar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#1b4324] hover:bg-[#245a30] rounded-xl shadow-sm hover:shadow cursor-pointer transition-all flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    <span>Cadastrar Registro de {getModuleTitle()}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ------------------- AREA 2: MOVIMENTAÇÕES (KANBAN BOARD PIPELINE) ------------------- */}
          {currentSubTab === 'movements' && (
            <div className="space-y-6 animate-fade-in" id="view-section-movements">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                <div className="text-left">
                  <h3 className="text-[15px] font-bold text-slate-900">Movimentações</h3>
                  <p className="text-slate-500 text-xs mt-0.5">Acompanhe e avance cada registro pelas etapas.</p>
                </div>
                <span className="rounded-full bg-slate-100 text-slate-600 text-xs font-semibold px-2.5 py-1 tabular-nums">
                  {filteredRecords.length} registro{filteredRecords.length === 1 ? '' : 's'}
                </span>
              </div>

              {filteredRecords.length === 0 ? (
                <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center max-w-lg mx-auto space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <div className="h-12 w-12 bg-[#1b4324]/[0.07] text-[#1b4324]/60 rounded-2xl flex items-center justify-center mx-auto">
                    <Sliders className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">Sem registros nesta Obra</h4>
                    <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                      Não existem registros deste módulo inseridos na conta desta obra: <strong>{currentObraObject?.name}</strong>. Mude a obra ativa acima (se possuir permissão) ou utilize a aba "Formulários" para cadastrar um novo item!
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveSubTab('form')}
                    className="bg-[#1b4324] hover:bg-[#245a30] text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm cursor-pointer transition-all"
                  >
                    + Criar novo registro
                  </button>
                </div>
              ) : (
                /* Kanban pipeline mapping: Abertura -> Planejamento -> Avaliação -> Execução -> Concluído */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 pb-4 list-none" id="kanban-scroller">
                  
                  {pipeline.map((columnStatus, colIndex) => {
                    const columnItems = filteredRecords.filter(item => item.status === columnStatus);
                    
                    // Column header aesthetic backgrounds
                    const getColHeaderStyle = (idx: number) => [
                      'bg-slate-400',
                      'bg-amber-400',
                      'bg-sky-500',
                      'bg-violet-500',
                      'bg-emerald-600'
                    ][idx] || 'bg-slate-400';
                    const isFirstCol = colIndex === 0;
                    const isLastCol = colIndex === pipeline.length - 1;

                    return (
                      <div key={columnStatus} className="bg-slate-100/70 border border-slate-200/60 p-2.5 rounded-2xl min-h-[380px] flex flex-col space-y-3 min-w-0" id={`kanban-col-${colIndex}`}>
                        
                        {/* Title of Column */}
                        <div className="px-1.5 pt-1 font-semibold text-[13px] text-slate-800 flex justify-between items-center gap-2">
                          <span className="flex items-center gap-2 min-w-0">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${getColHeaderStyle(colIndex)}`} />
                            <span className="truncate">{columnStatus}</span>
                          </span>
                          <span className="bg-white text-slate-600 text-[11px] font-bold px-2 py-0.5 rounded-full inline-block text-center tabular-nums ring-1 ring-slate-200">
                            {columnItems.length}
                          </span>
                        </div>

                        {/* Column bodies containing the record cards */}
                        <div className="space-y-3 flex-grow overflow-y-auto max-h-[500px]">
                          {columnItems.map(item => (
                            <div key={item.id} className="bg-white border border-slate-200/80 p-3 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3 hover:shadow-md hover:border-[#1b4324]/30 hover:-translate-y-0.5 transition-all duration-300 ease-out relative">
                              
                              {/* Header info / Priority Indicator */}
                              <div className="flex justify-between items-center text-[10px] font-semibold">
                                <span className="font-mono font-bold text-[#1b4324] bg-[#1b4324]/[0.07] px-1.5 py-0.5 rounded-md">#{item.id}</span>
                                {item.priority && (
                                  <span className={`px-1.5 py-0.5 rounded-full ${
                                    item.priority === 'Crítica' ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' :
                                    item.priority === 'Alta' ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' :
                                    item.priority === 'Baixa' ? 'bg-slate-100 text-slate-600' : 'bg-sky-50 text-sky-700 ring-1 ring-sky-200'
                                  }`}>
                                    {item.priority}
                                  </span>
                                )}
                              </div>

                              {/* Title / Desc */}
                              <div>
                                <h4 className="text-[13px] font-semibold text-slate-900 leading-snug line-clamp-2">{item.title}</h4>
                                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">{item.description}</p>
                              </div>

                              {/* Target / Current Values display for Indicators */}
                              {item.targetValue && (
                                <div className="bg-slate-50 p-2 rounded-lg text-[11px] grid grid-cols-2 gap-1 tabular-nums">
                                  <div>
                                    <span className="text-slate-400 uppercase block text-[8px]">Meta</span>
                                    <span className="font-bold text-slate-700">{item.targetValue}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-400 uppercase block text-[8px]">Realizado</span>
                                    <span className={`font-bold ${isDoneStatus(item.status) ? 'text-emerald-600' : 'text-slate-700'}`}>
                                      {item.currentValue || '---'}
                                    </span>
                                  </div>
                                </div>
                              )}

                              {/* Responsible & Date footer */}
                              <div className="text-[11px] flex items-center gap-2 text-slate-500 min-w-0">
                                <span className="w-6 h-6 rounded-full bg-[#1b4324]/10 text-[#1b4324] text-[9px] font-black flex items-center justify-center shrink-0">
                                  {(item.responsible || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('')}
                                </span>
                                <span className="truncate font-medium text-slate-600">{item.responsible}</span>
                                <span className="ml-auto shrink-0 tabular-nums">{item.date}</span>
                              </div>

                              {/* INTACT SECURITY KEY WARNING */}
                              <span className="hidden">Obra Owner ID: {item.obraId}</span>

                              {/* Status shifting Buttons for pipeline simulation */}
                              <div className="flex flex-wrap items-center justify-between border-t border-slate-100 pt-2 gap-1">
                                <button 
                                  onClick={() => deleteRecord(item.id)}
                                  className="text-[11px] font-medium text-slate-400 hover:text-rose-600 hover:bg-rose-50 px-1.5 py-0.5 rounded-md cursor-pointer transition-colors"
                                  title="Arquivar registro"
                                >
                                  Arquivar
                                </button>

                                {item.module === 'mudanca' && (
                                  <button
                                    onClick={() => { setEditingMocId(item.id); setActiveSubTab('form'); }}
                                    className="text-[11px] font-semibold text-[#1b4324] hover:bg-[#1b4324]/[0.07] px-1.5 py-0.5 rounded-md cursor-pointer transition-colors"
                                    title="Abrir formulário FORM.92"
                                  >
                                    Abrir
                                  </button>
                                )}
                                
                                <div className="flex space-x-1">
                                  <button
                                    onClick={() => shiftRecordStatus(item.id, 'backward')}
                                    disabled={isFirstCol}
                                    className={`w-6 h-6 flex items-center justify-center border rounded-md text-[10px] select-none transition-colors ${
                                      isFirstCol
                                        ? 'border-slate-100 text-slate-300 bg-slate-50 cursor-not-allowed' 
                                        : 'border-slate-200 text-slate-500 hover:bg-[#1b4324] hover:text-white hover:border-[#1b4324] cursor-pointer'
                                    }`}
                                    title="Mover estágio anterior"
                                  >
                                    ◀
                                  </button>
                                  <button
                                    onClick={() => shiftRecordStatus(item.id, 'forward')}
                                    disabled={isLastCol}
                                    className={`w-6 h-6 flex items-center justify-center border rounded-md text-[10px] select-none transition-colors ${
                                      isLastCol
                                        ? 'border-slate-100 text-slate-300 bg-slate-50 cursor-not-allowed' 
                                        : 'border-slate-200 text-slate-500 hover:bg-[#1b4324] hover:text-white hover:border-[#1b4324] cursor-pointer'
                                    }`}
                                    title="Mapear para próximo estágio"
                                  >
                                    ▶
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ------------------- AREA 3: DASHBOARDS (INDICADORES ANALÍTICOS) ------------------- */}
          {currentSubTab === 'dashboard' && (
            <div className="space-y-6 animate-fade-in" id="view-section-dashboard">
              
              {/* Informative top warning highlighting multi-tenant segregation */}
              <div className="bg-slate-50 border border-slate-200/80 text-slate-700 rounded-2xl px-4 py-3 text-xs font-semibold flex items-start gap-2.5" id="dashboard-metric-seal">
                <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-normal text-slate-500 text-xs">Indicadores calculados apenas com os registros da obra <strong className="text-slate-700">{currentObraObject?.name || activeObraId}</strong>.</p>
                </div>
              </div>

              {/* Filtro de período (mês / ano) */}
              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-end gap-3" id="dashboard-period-filter">
                <div className="flex-grow">
                  <h4 className="text-[15px] font-bold text-slate-900">Período</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Filtra os registros pela data de cadastro: <strong>{periodLabel}</strong></p>
                </div>
                <div className="flex flex-col">
                  <label className="text-xs font-semibold text-slate-500 mb-1">Mês</label>
                  <select
                    value={dashMonth}
                    onChange={e => setDashMonth(e.target.value)}
                    className="border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium bg-slate-50 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1b4324]/20"
                  >
                    <option value="all">Todos</option>
                    {MONTHS.map((m, i) => (
                      <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col">
                  <label className="text-xs font-semibold text-slate-500 mb-1">Ano</label>
                  <select
                    value={dashYear}
                    onChange={e => setDashYear(e.target.value)}
                    className="border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium bg-slate-50 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1b4324]/20"
                  >
                    <option value="all">Todos</option>
                    {availableYears.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
                {(dashMonth !== 'all' || dashYear !== 'all') && (
                  <button
                    onClick={() => { setDashMonth('all'); setDashYear('all'); }}
                    className="text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl px-3 py-2 cursor-pointer transition-colors"
                  >
                    Limpar
                  </button>
                )}
              </div>

              {/* KPI Keycards - Recalculated dynamically for this obra constraint */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="dashboard-metrics">
                
                {/* Total logged items */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-[#1b4324]/30 hover:-translate-y-0.5 transition-all duration-300 ease-out flex items-center gap-4">
                  <div className="w-11 h-11 flex items-center justify-center bg-[#1b4324]/[0.07] text-[#1b4324] rounded-xl shrink-0">
                    <Layers className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 font-semibold block">Total registrados</span>
                    <span className="text-[28px] font-extrabold text-slate-900 leading-tight tracking-tight tabular-nums block">
                      {dashboardRecords.length}
                    </span>
                    <span className="text-[11px] text-slate-500 block">{periodLabel}</span>
                  </div>
                </div>

                {/* Status resolved/Concluídos */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-[#1b4324]/30 hover:-translate-y-0.5 transition-all duration-300 ease-out flex items-center gap-4">
                  <div className="w-11 h-11 flex items-center justify-center bg-emerald-50 text-emerald-700 rounded-xl shrink-0">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 font-semibold block">Itens concluídos</span>
                    <span className="text-[28px] font-extrabold text-slate-900 leading-tight tracking-tight tabular-nums block">
                      {dashboardRecords.filter(r => isDoneStatus(r.status)).length}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      {dashboardRecords.length > 0 
                        ? `${Math.round((dashboardRecords.filter(r => isDoneStatus(r.status)).length / dashboardRecords.length) * 100)}% de resolutividade` 
                        : "Nenhum item cadastrado"}
                    </span>
                  </div>
                </div>

                {/* Highly critical items count */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-[#1b4324]/30 hover:-translate-y-0.5 transition-all duration-300 ease-out flex items-center gap-4">
                  <div className="w-11 h-11 flex items-center justify-center bg-rose-50 text-rose-600 rounded-xl shrink-0">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 font-semibold block">Criticidade crítica / alta</span>
                    <span className="text-[28px] font-extrabold text-slate-900 leading-tight tracking-tight tabular-nums block">
                      {dashboardRecords.filter(r => r.priority === 'Crítica' || r.priority === 'Alta').length}
                    </span>
                    <span className="text-[11px] text-slate-500 block">Demandam atenção do gestor</span>
                  </div>
                </div>

              </div>

              {/* Dynamic analytics layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="charts-deck">
                
                {/* Chart 1: Volumetria por Status */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
                  <div>
                    <h4 className="text-[15px] font-bold text-slate-900">Proporção por Estágio na Esteira</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Progresso físico de tarefas cadastradas</p>
                  </div>

                  <div className="h-[220px] flex flex-col justify-center space-y-3 pt-2">
                    {pipeline.map((col, colIdx) => {
                      const count = dashboardRecords.filter(r => r.status === col).length;
                      const pct = dashboardRecords.length > 0 ? (count / dashboardRecords.length) * 100 : 0;
                      
                      const getThemeColor = (_item: string) =>
                        ['bg-slate-400', 'bg-amber-400', 'bg-sky-400', 'bg-purple-400', 'bg-emerald-500'][colIdx] || 'bg-slate-400';

                      return (
                        <div key={col} className="space-y-1">
                          <div className="flex justify-between items-center text-[10.5px] font-semibold text-slate-600">
                            <span className="flex items-center space-x-1.5">
                              <span className={`w-2.5 h-2.5 rounded-full inline-block ${getThemeColor(col)}`}></span>
                              <span>{col}</span>
                            </span>
                            <span>{count} itens ({Math.round(pct)}%)</span>
                          </div>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div 
                              style={{ width: `${pct}%` }} 
                              className={`h-full rounded-full transition-all duration-500 ${getThemeColor(col)}`}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Chart 2: Distruição de criticidades de Risco / Impacto */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
                  <div>
                    <h4 className="text-[15px] font-bold text-slate-900">Severidade e Priorização</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Distribuição por nível de risco das requisições</p>
                  </div>

                  {dashboardRecords.length === 0 ? (
                    <div className="h-[225px] flex items-center justify-center text-center text-xs text-slate-400">
                      Nenhum item disponível para mapear risco.
                    </div>
                  ) : (
                    <div className="h-[220px] flex items-center justify-around flex-col sm:flex-row pt-2 gap-4">
                      {/* Interactive Visual Pie Gauge */}
                      <div className="relative h-28 w-28 flex items-center justify-center">
                        <svg className="absolute inset-0 rotate-[-95deg] w-full h-full" viewBox="0 0 36 36">
                          <path
                            className="text-slate-100"
                            stroke="currentColor"
                            strokeWidth="3.5"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                          {(() => {
                            const criticalCount = dashboardRecords.filter(r => r.priority === 'Crítica' || r.priority === 'Alta').length;
                            const pct = dashboardRecords.length > 0 ? (criticalCount / dashboardRecords.length) * 100 : 0;
                            return (
                              <path
                                className="text-rose-500"
                                stroke="currentColor"
                                strokeWidth="3.5"
                                strokeDasharray={`${pct}, 100`}
                                strokeLinecap="round"
                                fill="none"
                                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                              />
                            );
                          })()}
                        </svg>
                        <div className="text-center">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Críticos</span>
                          <span className="text-xl font-black text-rose-600 block leading-none">
                            {dashboardRecords.filter(r => r.priority === 'Crítica' || r.priority === 'Alta').length}
                          </span>
                        </div>
                      </div>

                      {/* Legends */}
                      <div className="space-y-2.5 text-xs">
                        <div className="flex items-center space-x-2 font-medium">
                          <span className="w-3 h-3 bg-rose-500 rounded-sm"></span>
                          <span>Crítico/Alto: <strong>{dashboardRecords.filter(r => r.priority === 'Crítica' || r.priority === 'Alta').length}</strong> itens</span>
                        </div>
                        <div className="flex items-center space-x-2 font-medium">
                          <span className="w-3 h-3 bg-blue-500 rounded-sm"></span>
                          <span>Médio: <strong>{dashboardRecords.filter(r => r.priority === 'Média').length}</strong> itens</span>
                        </div>
                        <div className="flex items-center space-x-2 font-medium">
                          <span className="w-3 h-3 bg-slate-300 rounded-sm"></span>
                          <span>Baixo: <strong>{dashboardRecords.filter(r => r.priority === 'Baixa').length}</strong> itens</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}
        </div>
      )}

      {/* ------------------- INTERACTIVE CONSOLIDATED PDF REPORT MODAL ------------------- */}
      {isReportOpen && (() => {
        const rawRacs = racList || [];
        const reportRacs = reportObraId === 'all' 
          ? rawRacs 
          : rawRacs.filter(r => r.obraId === reportObraId);
          
        const reportMocs = reportObraId === 'all'
          ? sgiRecords.filter(r => r.module === 'mudanca')
          : sgiRecords.filter(r => r.module === 'mudanca' && r.obraId === reportObraId);
          
        const reportRisks = reportObraId === 'all'
          ? sgiRecords.filter(r => r.module === 'processo_riscos')
          : sgiRecords.filter(r => r.module === 'processo_riscos' && r.obraId === reportObraId);
          
        const reportOpps = reportObraId === 'all'
          ? sgiRecords.filter(r => r.module === 'processo_oportunidades')
          : sgiRecords.filter(r => r.module === 'processo_oportunidades' && r.obraId === reportObraId);
          
        const reportKpis = reportObraId === 'all'
          ? sgiRecords.filter(r => r.module === 'processo_indicadores')
          : sgiRecords.filter(r => r.module === 'processo_indicadores' && r.obraId === reportObraId);
          
        const reportActions = reportObraId === 'all'
          ? sgiRecords.filter(r => r.module === 'processo_acoes')
          : sgiRecords.filter(r => r.module === 'processo_acoes' && r.obraId === reportObraId);

        const totalRacs = reportRacs.length;
        const eficazRacs = reportRacs.filter(r => r.efficacyStatus === 'Eficaz').length;
        const ineficazRacs = reportRacs.filter(r => r.efficacyStatus === 'Ineficaz').length;
        const avaliacaoRacs = reportRacs.filter(r => r.efficacyStatus === 'Em Avaliação').length;
        
        const completedRacsCount = eficazRacs + ineficazRacs;
        const efficacyRate = completedRacsCount > 0 
          ? Math.round((eficazRacs / completedRacsCount) * 100) 
          : 0;

        const reportObraName = reportObraId === 'all' 
          ? 'TODAS AS OBRAS (CONSOLIDADO GERAL)' 
          : (obras.find(o => o.id === reportObraId)?.name || 'Obra Selecionada');

        return (
          <div 
            id="report-modal-backdrop" 
            className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto print:p-0 print:bg-white print:absolute"
          >
            {/* Custom style injection for print override layout */}
            <style dangerouslySetInnerHTML={{ __html: `
              @media print {
                body {
                  background-color: white !important;
                  color: black !important;
                }
                #sgi-header, #tenant-security-deck, #hub-toast, #welcome-alert, .print\\:hidden, #nav-portal, #header-logout-btn, button {
                  display: none !important;
                }
                #report-modal-backdrop {
                  position: absolute !important;
                  left: 0 !important;
                  top: 0 !important;
                  width: 100% !important;
                  height: auto !important;
                  background: white !important;
                  padding: 0 !important;
                  margin: 0 !important;
                  z-index: 99999 !important;
                  overflow: visible !important;
                }
                #report-modal-card {
                  max-width: 100% !important;
                  width: 100% !important;
                  height: auto !important;
                  border: none !important;
                  box-shadow: none !important;
                  border-radius: 0 !important;
                  overflow: visible !important;
                }
                #sgi-pdf-report-content {
                  background: white !important;
                  color: black !important;
                  padding: 0 !important;
                  margin: 0 !important;
                  overflow: visible !important;
                }
                .page-break {
                  page-break-before: always;
                }
                .no-break {
                  page-break-inside: avoid;
                }
              }
            `}} />

            {/* Modal Container Card */}
            <div 
              id="report-modal-card" 
              className="bg-white rounded-2xl border border-slate-200 w-full max-w-5xl shadow-2xl flex flex-col h-[90vh] print:h-auto print:max-w-full print:border-none print:shadow-none print:rounded-none shrink-0"
            >
              {/* Modal Control Header (hidden on print) */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 shrink-0 print:hidden gap-3 rounded-t-2xl">
                <div className="flex items-center space-x-2">
                  <FileText className="h-5 w-5 text-[#1b4324]" />
                  <div>
                    <span className="text-xs uppercase tracking-widest font-mono font-bold text-slate-400 block animate-pulse">Gerador de Dossiê PDF</span>
                    <h3 className="text-sm font-black text-[#1b4324] uppercase">Relatório de Auditoria Consolidado (SGI)</h3>
                  </div>
                </div>

                {/* Dynamic Switcher in the Head */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center space-x-2 bg-white px-2.5 py-1.5 border border-slate-250 rounded-lg shadow-xs">
                    <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-tight">Escopo do PDF:</span>
                    <select
                      value={reportObraId}
                      onChange={(e) => setReportObraId(e.target.value)}
                      disabled={isObraLocked}
                      className="text-xs font-bold text-slate-700 bg-transparent border-none focus:outline-none focus:ring-0 cursor-pointer pr-6 uppercase"
                    >
                      {!isObraLocked && (
                        <option value="all">TODAS AS OBRAS (GERAL)</option>
                      )}
                      {obras.map(o => (
                        <option key={o.id} value={o.id}>{o.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Print action button */}
                  <button
                    onClick={() => window.print()}
                    className="bg-[#1b4324] hover:bg-[#245a30] text-white px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5 cursor-pointer shadow-xs transition-all"
                  >
                    <Printer className="h-4 w-4 text-emerald-300" />
                    <span>Imprimir / Salvar PDF</span>
                  </button>

                  {/* Cancel/Close trigger */}
                  <button
                    onClick={() => setIsReportOpen(false)}
                    className="p-2 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-lg border border-slate-200 bg-white cursor-pointer transition-all"
                    title="Fechar Visualização"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>

              {/* Scrollable Document Area (print context wraps auto-expand) */}
              <div className="flex-grow overflow-y-auto px-10 py-12 bg-white font-sans text-slate-800 print:overflow-visible print:px-0 print:py-0 print:bg-white border-b border-slate-100">
                <div id="sgi-pdf-report-content" className="space-y-10 max-w-4xl mx-auto">
                  
                   {/* PDF Header Block with Logo */}
                  <div className="flex justify-between items-start border-b-2 border-[#1b4324] pb-6">
                    <div className="flex items-center space-x-6">
                      <div className="p-1 bg-white rounded-xl shadow-2xs border border-slate-100">
                        <img src={logoImg} alt="Grupo ACLF" className="h-20 w-auto object-contain" referrerPolicy="no-referrer" />
                      </div>
                      <div className="border-l border-slate-200 pl-5 text-left self-center">
                        <h2 className="text-lg font-black text-[#1b4324] uppercase tracking-wider">GRUPO ACLF</h2>
                        <span className="text-[11px] text-slate-400 font-bold tracking-widest font-mono uppercase block mt-1.5">Controladoria e Garantia da Qualidade</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="bg-[#1b4324]/5 text-[#1b4324] text-[9.5px] uppercase tracking-widest font-mono font-bold px-3 py-1 rounded-full border border-[#1b4324]/20 inline-block font-sans">
                        SGI-REP-CONSOLIDADO-V1
                      </span>
                      <p className="text-[10px] text-slate-400 font-mono mt-2 font-medium">Gerado em: {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}</p>
                    </div>
                  </div>

                  {/* Document Title Banner */}
                  <div className="text-center space-y-2 py-2">
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">
                      RELATÓRIO CONSOLIDADO DE GESTÃO DA QUALIDADE SGI
                    </h1>
                    <p className="text-xs text-[#1b4324] font-bold uppercase tracking-widest">
                      Escopo Analisado: <strong className="text-slate-900 border-b-2 border-[#1b4324] pb-0.5">{reportObraName}</strong>
                    </p>
                    <p className="text-[10.5px] text-slate-400 max-w-xl mx-auto leading-relaxed pt-2">
                      Este compêndio oficial reúne e sintetiza todo o histórico de desvios da qualidade e de engenharia organizados nas frentes de Relatório de Ação Corretiva (RAC), Gestão de Mudança Operacional e Mapeamentos Técnicos e Gestores.
                    </p>
                  </div>

                  {/* Info Block Metadata Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-5 text-xs text-left">
                    <div className="space-y-0.5">
                      <span className="text-slate-400 font-bold text-[9px] uppercase font-mono">Emissor Responsável</span>
                      <p className="font-extrabold text-[#1b4324] uppercase">{currentUser.name}</p>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-slate-400 font-bold text-[9px] uppercase font-mono">Status do Perfil</span>
                      <p className="font-extrabold text-slate-700 uppercase">{userProfile?.name || 'Início SGI'}</p>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-slate-400 font-bold text-[9px] uppercase font-mono">Tipo de Cópia</span>
                      <p className="font-extrabold text-[#1b4324] uppercase flex items-center space-x-1">
                        <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full inline-block animate-pulse"></span>
                        <span>CÓPIA CONTROLADA</span>
                      </p>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-slate-400 font-bold text-[9px] uppercase font-mono">Autenticação</span>
                      <p className="font-extrabold text-slate-500 font-mono text-[10px]">AUTH#{(parseInt(currentUser.id) || 1240) * 11}SGI</p>
                    </div>
                  </div>

                  {/* SECTION 1: EXECUTIVE SUMMARY */}
                  <div className="space-y-4 text-left no-break">
                    <div className="border-b-2 border-slate-200 pb-2 flex items-center space-x-2">
                      <span className="text-xs uppercase font-black tracking-wider text-slate-800 font-sans">01. Resumo Executivo Consolidado</span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* RAC summary box */}
                      <div className="bg-[#1b4324]/5 border border-[#1b4324]/20 rounded-xl p-4 space-y-4">
                        <div className="flex justify-between items-center pb-2 border-b border-emerald-950/10">
                          <span className="text-[10px] font-black uppercase text-[#1b4324] font-sans">Módulo RAC</span>
                          <span className="bg-[#1b4324] text-white px-2 py-0.5 rounded text-[8.5px] font-mono font-bold">QUALIDADE</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-center">
                          <div className="bg-white p-2 rounded-lg border border-slate-100">
                            <span className="text-xs text-slate-400 font-bold block leading-none">Cadastros</span>
                            <span className="text-lg font-black text-[#1b4324] mt-1 block">{totalRacs}</span>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-slate-100">
                            <span className="text-xs text-slate-400 font-bold block leading-none">Eficazes</span>
                            <span className="text-lg font-black text-[#1b4324] mt-1 block">{eficazRacs}</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center text-xs font-semibold px-1">
                          <span className="text-slate-400">Taxa de Eficácia:</span>
                          <strong className="text-[#1b4324]">{efficacyRate}%</strong>
                        </div>
                      </div>

                      {/* MOC summary box */}
                      <div className="bg-cyan-50/50 border border-cyan-200 rounded-xl p-4 space-y-4">
                        <div className="flex justify-between items-center pb-2 border-b border-cyan-800/10">
                          <span className="text-[10px] font-black uppercase text-cyan-800 font-sans">Gestão de Mudança</span>
                          <span className="bg-cyan-600 text-white px-2 py-0.5 rounded text-[8.5px] font-mono font-bold">MUDANÇAS</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-center">
                          <div className="bg-white p-2 rounded-lg border border-slate-100">
                            <span className="text-xs text-slate-400 font-bold block leading-none">Registros</span>
                            <span className="text-lg font-black text-cyan-900 mt-1 block">{reportMocs.length}</span>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-slate-100">
                            <span className="text-xs text-slate-400 font-bold block leading-none">Concluídos</span>
                            <span className="text-lg font-black text-cyan-900 mt-1 block">
                              {reportMocs.filter(m => isDoneStatus(m.status)).length}
                            </span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center text-xs font-semibold px-1">
                          <span className="text-slate-400">Em andamento:</span>
                          <strong className="text-cyan-800">
                            {reportMocs.filter(m => !isDoneStatus(m.status)).length}
                          </strong>
                        </div>
                      </div>

                      {/* Mappings summary box */}
                      <div className="bg-emerald-50/20 border border-slate-200 rounded-xl p-4 space-y-4">
                        <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                          <span className="text-[10px] font-black uppercase text-slate-700 font-sans">Mapeamento de Processos</span>
                          <span className="bg-slate-500 text-white px-2 py-0.5 rounded text-[8.5px] font-mono font-bold">ENGENHARIA</span>
                        </div>
                        <div className="grid grid-cols-4 gap-1 text-center">
                          <div className="bg-white p-1 rounded-sm border border-slate-100">
                            <span className="text-[8px] text-slate-400 font-bold block truncate" title="Riscos">Riscos</span>
                            <span className="text-xs font-bold text-slate-800 mt-0.5 block">{reportRisks.length}</span>
                          </div>
                          <div className="bg-white p-1 rounded-sm border border-slate-100">
                            <span className="text-[8px] text-slate-400 font-bold block truncate" title="Oportunidades">Oport</span>
                            <span className="text-xs font-bold text-slate-800 mt-0.5 block">{reportOpps.length}</span>
                          </div>
                          <div className="bg-white p-1 rounded-sm border border-slate-100">
                            <span className="text-[8px] text-slate-400 font-bold block truncate" title="Indicadores">KPIs</span>
                            <span className="text-xs font-bold text-slate-800 mt-0.5 block">{reportKpis.length}</span>
                          </div>
                          <div className="bg-white p-1 rounded-sm border border-slate-100">
                            <span className="text-[8px] text-slate-400 font-bold block truncate" title="Ações">Ações</span>
                            <span className="text-xs font-bold text-slate-800 mt-0.5 block">{reportActions.length}</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center text-xs font-semibold px-1 pt-1">
                          <span className="text-slate-400">Total Engenharia:</span>
                          <strong className="text-slate-700">
                            {reportRisks.length + reportOpps.length + reportKpis.length + reportActions.length} itens
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 2: RAC DETAIL LIST */}
                  <div className="space-y-4 text-left page-break">
                    <div className="border-b-2 border-slate-200 pb-2 flex justify-between items-center">
                      <span className="text-xs uppercase font-black tracking-wider text-slate-800 font-sans">02. Relatórios de Ação Corretiva (RAC)</span>
                      <span className="text-[10px] text-slate-400 font-bold">{reportRacs.length} Registros</span>
                    </div>

                    {reportRacs.length === 0 ? (
                      <div className="p-6 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                        Nenhum Relatório de Ação Corretiva cadastrado para este escopo.
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {reportRacs.map((rac) => {
                          const itemObraName = obras.find(o => o.id === rac.obraId)?.name || rac.obraName || 'Geral';
                          return (
                            <div key={rac.id} className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden no-break">
                              {/* Sub Header */}
                              <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex flex-wrap justify-between items-center gap-2 text-[10.5px]">
                                <span className="font-extrabold text-[#1b4324] uppercase">
                                  {rac.id.toUpperCase()} • {rac.controlCode || '001/2026'}
                                </span>
                                <div className="flex items-center space-x-2">
                                  <span className="text-slate-400 font-bold">Obra: <strong className="text-slate-700 uppercase">{itemObraName}</strong></span>
                                  <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                                    rac.efficacyStatus === 'Eficaz' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                                    rac.efficacyStatus === 'Ineficaz' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                                    'bg-amber-50 text-amber-700 border border-amber-200'
                                  }`}>
                                    {rac.efficacyStatus}
                                  </span>
                                </div>
                              </div>
                              
                              {/* Body Content */}
                              <div className="p-4 space-y-3.5 text-xs text-left">
                                <div>
                                  <span className="text-slate-400 text-[9px] font-black uppercase block tracking-wider font-mono">Descrição Detalhada do Desvio (Problema)</span>
                                  <p className="text-slate-700 font-semibold mt-1 leading-relaxed whitespace-pre-wrap">{rac.problemDescription}</p>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/60 p-2.5 rounded-lg border border-slate-100 text-[10.5px]">
                                  <div>
                                    <span className="text-slate-400 block font-medium">Setor/Processo</span>
                                    <strong className="text-slate-750 uppercase">{rac.sector}</strong>
                                  </div>
                                  <div>
                                    <span className="text-slate-400 block font-medium">Localização</span>
                                    <strong className="text-slate-750 uppercase">{rac.location}</strong>
                                  </div>
                                  <div>
                                    <span className="text-slate-400 block font-medium">Abertura por</span>
                                    <strong className="text-slate-750 uppercase">{rac.openedBy}</strong>
                                  </div>
                                  <div>
                                    <span className="text-slate-400 block font-medium">Data do Registro</span>
                                    <strong className="text-slate-750 font-mono">{rac.createdAt || '17/06/2026'}</strong>
                                  </div>
                                </div>

                                {/* 5 Whys causes */}
                                {rac.causesAnalysis && rac.causesAnalysis.length > 0 && (
                                  <div className="border border-slate-200/60 rounded-lg p-3 bg-amber-50/10">
                                    <span className="text-[#1b4324] text-[9.5px] font-black uppercase block font-mono mb-2">Metodologia dos 5 Porquês (Análise de Causa Raiz)</span>
                                    <div className="space-y-1.5 pl-2 border-l-2 border-amber-300">
                                      {rac.causesAnalysis[0]?.whys?.map((why, wIdx) => {
                                        if (!why) return null;
                                        return (
                                          <div key={wIdx} className="text-[10.5px] flex items-start space-x-1">
                                            <span className="text-amber-600 font-bold tracking-tight font-mono whitespace-nowrap">{wIdx + 1}º Por quê?</span>
                                            <span className="text-slate-600 italic">"{why}"</span>
                                          </div>
                                        );
                                      })}
                                      <div className="text-[10.5px] border-t border-dashed border-slate-200 pt-1.5 mt-2 font-bold">
                                        <span className="text-[#1b4324] uppercase">Causa Fundamental Definida: </span>
                                        <span className="text-slate-800 uppercase font-sans font-black">{rac.causesAnalysis[0]?.cause}</span>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* Action Plan */}
                                <div>
                                  <span className="text-slate-400 text-[9px] font-black uppercase block tracking-wider font-mono mb-2">Plano de Ação S.M.A.R.T Associado</span>
                                  {rac.actionPlan && rac.actionPlan.length > 0 ? (
                                    <div className="overflow-x-auto border border-slate-150 rounded-lg">
                                      <table className="min-w-full divide-y divide-slate-150 text-left">
                                        <thead className="bg-slate-50 text-[9px] uppercase font-black text-slate-500 tracking-wider">
                                          <tr>
                                            <th className="px-3 py-1.5">Tarefa Recomendada</th>
                                            <th className="px-3 py-1.5">Responsável</th>
                                            <th className="px-3 py-1.5">Prazo de Resolução</th>
                                            <th className="px-3 py-1.5 text-right">Status</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-150 bg-white text-[10.5px] font-medium text-slate-700">
                                          {rac.actionPlan.map((action, aIdx) => (
                                            <tr key={action.id || aIdx} className="hover:bg-slate-50/50">
                                              <td className="px-3 py-1.5 font-bold text-slate-900">{action.action}</td>
                                              <td className="px-3 py-1.5">{action.responsible}</td>
                                              <td className="px-3 py-1.5 font-mono text-slate-500">{action.deadline}</td>
                                              <td className="px-3 py-1.5 text-right">
                                                <span className={`inline-block px-2 py-0.5 rounded-full text-[8.5px] font-bold ${
                                                  action.status === 'Concluída' ? 'bg-emerald-50 text-emerald-700' :
                                                  action.status === 'Em Andamento' ? 'bg-cyan-50 text-cyan-700 animate-pulse' :
                                                  'bg-slate-100 text-slate-500'
                                                }`}>
                                                  {action.status}
                                                </span>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  ) : (
                                    <p className="text-[10px] text-slate-400 italic">Sem plano de ação estrutural amarrado a este registro.</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* SECTION 3: MOC GESTÃO DE MUDANÇAS */}
                  <div className="space-y-4 text-left page-break">
                    <div className="border-b-2 border-slate-200 pb-2 flex justify-between items-center">
                      <span className="text-xs uppercase font-black tracking-wider text-slate-800 font-sans">03. Gestão de Mudanças Operacionais</span>
                      <span className="text-[10px] text-slate-400 font-bold">{reportMocs.length} Registros</span>
                    </div>

                    {reportMocs.length === 0 ? (
                      <div className="p-6 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                        Nenhuma Mudança Operacional homologada para este escopo.
                      </div>
                    ) : (
                      <div className="overflow-x-auto border border-slate-200 rounded-xl">
                        <table className="min-w-full divide-y divide-slate-200 text-left text-xs bg-white">
                          <thead className="bg-slate-50 text-slate-500 font-black uppercase text-[9px] tracking-wider">
                            <tr>
                              <th className="px-4 py-2.5">Código</th>
                              <th className="px-4 py-2.5">Objeto / Título da Mudança Humilde</th>
                              <th className="px-4 py-2.5">Impacto Principal</th>
                              <th className="px-4 py-2.5">Responsável</th>
                              <th className="px-4 py-2.5">Criticidade</th>
                              <th className="px-4 py-2.5 text-right">Fase Atual</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 font-medium text-slate-700">
                            {reportMocs.map(moc => {
                              const isCritical = moc.priority === 'Crítica' || moc.priority === 'Alta';
                              return (
                                <tr key={moc.id} className="hover:bg-slate-50/50 no-break">
                                  <td className="px-4 py-3 font-mono text-[#1b4324] font-bold uppercase">{moc.id}</td>
                                  <td className="px-4 py-3">
                                    <p className="font-extrabold text-slate-900 leading-tight uppercase text-[11px]">{moc.title}</p>
                                    <p className="text-[10px] text-slate-500 mt-1 italic font-sans leading-relaxed">"{moc.description}"</p>
                                  </td>
                                  <td className="px-4 py-3 text-[10.5px] uppercase">{moc.impactArea || 'Geral'}</td>
                                  <td className="px-4 py-3 text-[10.5px] font-semibold">{moc.responsible}</td>
                                  <td className="px-4 py-3">
                                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                                      isCritical ? 'bg-rose-50 text-rose-600 border border-rose-200' :
                                      moc.priority === 'Média' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500'
                                    }`}>
                                      {moc.priority || 'Média'}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <span className={`px-2.5 py-0.5 rounded text-[9px] font-extrabold uppercase inline-block ${
                                      isDoneStatus(moc.status) ? 'bg-emerald-50 text-emerald-700 border border-emerald-150' :
                                      moc.status === 'Em Execução' ? 'bg-cyan-50 text-cyan-700 animate-pulse' :
                                      'bg-amber-50 text-amber-600'
                                    }`}>
                                      {moc.status}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* SECTION 4: PROCESS MAPPING */}
                  <div className="space-y-6 text-left page-break">
                    <div className="border-b-2 border-slate-200 pb-2 flex justify-between items-center">
                      <span className="text-xs uppercase font-black tracking-wider text-slate-800 font-sans">04. Engenharia e Mapeamento de Processos</span>
                      <span className="text-[10px] text-slate-400 font-bold">Monitoramento e Gestão</span>
                    </div>

                    {/* 4.1 SGR */}
                    <div className="space-y-3 no-break text-left">
                      <h4 className="text-[11px] font-extrabold text-[#1b4324] uppercase tracking-wide flex items-center space-x-1">
                        <span className="w-1.5 h-1.5 bg-rose-500 rounded-full inline-block"></span>
                        <span>4.1 Matriz de Riscos de Obra & Mitigantes (SGR)</span>
                      </h4>

                      {reportRisks.length === 0 ? (
                        <p className="text-[10px] text-slate-400 italic bg-slate-50 p-3 rounded-lg text-center">Nenhum risco operacional ativado neste escopo.</p>
                      ) : (
                        <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                          <table className="min-w-full divide-y divide-slate-200 text-left bg-white">
                            <thead className="bg-[#1b4324]/5 text-slate-600 font-extrabold text-[9px] uppercase">
                              <tr>
                                <th className="px-3 py-2">Risco Identificado</th>
                                <th className="px-3 py-2">Detalhamento e Impacto da Ameaça</th>
                                <th className="px-3 py-2">Critério Severidade</th>
                                <th className="px-3 py-2 text-right">Responsável</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 font-medium text-slate-700">
                              {reportRisks.map(r => (
                                <tr key={r.id}>
                                  <td className="px-3 py-2 font-black uppercase text-[#1b4324]">{r.title}</td>
                                  <td className="px-3 py-2 text-slate-500 font-medium leading-relaxed">{r.description}</td>
                                  <td className="px-3 py-2">
                                    <span className="px-2 py-0.5 text-[8px] rounded font-black uppercase bg-rose-50 text-rose-600 border border-rose-100 font-mono">
                                      {r.priority || 'Crítica'}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2 text-right text-slate-600 font-semibold">{r.responsible}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* 4.2 PERFORMANCE KPIS */}
                    <div className="space-y-3 no-break text-left">
                      <h4 className="text-[11px] font-extrabold text-[#1b4324] uppercase tracking-wide flex items-center space-x-1">
                        <span className="w-1.5 h-1.5 bg-emerald-550 rounded-full inline-block"></span>
                        <span>4.2 Painel de Metas & Indicadores de Desempenho (KPIs)</span>
                      </h4>

                      {reportKpis.length === 0 ? (
                        <p className="text-[10px] text-slate-400 italic bg-slate-50 p-3 rounded-lg text-center">Nenhum indicador parametrizado neste escopo.</p>
                      ) : (
                        <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                          <table className="min-w-full divide-y divide-slate-200 text-left bg-white">
                            <thead className="bg-[#1b4324]/5 text-slate-600 font-extrabold text-[9px] uppercase">
                              <tr>
                                <th className="px-3 py-2">Medida do Indicador</th>
                                <th className="px-3 py-2">Objetivo e Monitoramento Semanal</th>
                                <th className="px-3 py-2">Meta Desenho</th>
                                <th className="px-3 py-2">Resultado Real</th>
                                <th className="px-3 py-2 text-right">Eficácia</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 font-medium text-slate-700">
                              {reportKpis.map(k => (
                                <tr key={k.id}>
                                  <td className="px-3 py-2 font-black uppercase text-slate-800">{k.title}</td>
                                  <td className="px-3 py-2 text-slate-500 font-medium leading-relaxed">{k.description}</td>
                                  <td className="px-3 py-2 font-mono text-slate-900 font-bold">{k.targetValue}</td>
                                  <td className="px-3 py-2 font-mono text-[#1b4324] font-black">{k.currentValue}</td>
                                  <td className="px-3 py-2 text-right">
                                    <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase bg-emerald-50 text-emerald-800 border border-emerald-150">
                                      CONFORME
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* 4.3 OPPORTUNITIES AND PURPLE cronograma */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Opportunities list */}
                      <div className="space-y-3 no-break text-left">
                        <h4 className="text-[11px] font-extrabold text-teal-800 uppercase tracking-wide flex items-center space-x-1">
                          <span className="w-1.5 h-1.5 bg-teal-500 rounded-full inline-block"></span>
                          <span>4.3 Matriz de Oportunidades & Sustentabilidade</span>
                        </h4>
                        {reportOpps.length === 0 ? (
                          <p className="text-[10px] text-slate-400 italic bg-slate-50 p-4 rounded-lg text-center">Nenhuma oportunidade registrada.</p>
                        ) : (
                          <div className="border border-slate-200 rounded-xl p-4 space-y-4 bg-white text-xs">
                            {reportOpps.map(o => (
                              <div key={o.id} className="border-b border-slate-100 last:border-none pb-3 last:pb-0 space-y-1.5">
                                <span className="font-extrabold text-slate-900 uppercase block tracking-tight">{o.title}</span>
                                <p className="text-slate-500 text-[10.5px] leading-relaxed italic">"{o.description}"</p>
                                <div className="flex justify-between items-center pt-1 text-[9.5px]">
                                  <span className="text-slate-400">Responsável: <strong className="text-slate-655 font-semibold text-slate-700">{o.responsible}</strong></span>
                                  <span className="text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full font-bold uppercase text-[8.5px] border border-teal-150">{o.status}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Improvement schedule */}
                      <div className="space-y-3 no-break text-left">
                        <h4 className="text-[11px] font-extrabold text-purple-800 uppercase tracking-wide flex items-center space-x-1">
                          <span className="w-1.5 h-1.5 bg-purple-500 rounded-full inline-block"></span>
                          <span>4.4 Cronograma de Ações de Melhoria Contínua</span>
                        </h4>
                        {reportActions.length === 0 ? (
                          <p className="text-[10px] text-slate-400 italic bg-slate-50 p-4 rounded-lg text-center">Nenhuma ação de melhoria contínua agendada.</p>
                        ) : (
                          <div className="border border-slate-200 rounded-xl p-4 space-y-4 bg-white text-xs">
                            {reportActions.map(a => (
                              <div key={a.id} className="border-b border-slate-100 last:border-none pb-3 last:pb-0 space-y-1.5">
                                <span className="font-extrabold text-slate-900 uppercase block tracking-tight">{a.title}</span>
                                <p className="text-slate-500 text-[10.5px] leading-relaxed italic">"{a.description || 'Instalação de alarmes e sensores limitadores na obra.'}"</p>
                                <div className="flex justify-between items-center pt-1 text-[9.5px]">
                                  <span className="text-slate-400">Responsável: <strong className="text-slate-655 font-semibold text-slate-700">{a.responsible || 'SGI Corporativo'}</strong></span>
                                  <span className="text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full font-bold uppercase text-[8.5px] border border-purple-150">{a.status}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Signatures Footer */}
                  <div className="grid grid-cols-2 gap-8 pt-16 text-center text-xs page-break no-break">
                    <div className="space-y-1.5 flex flex-col items-center">
                      <div className="border-t border-slate-300 w-48 mx-auto pt-1.5"></div>
                      <p className="font-black text-slate-800 uppercase">{currentUser.name}</p>
                      <span className="text-[8px] text-slate-400 font-mono tracking-widest uppercase block">AUDITOR / COORDENADOR EMISSOR</span>
                    </div>
                    <div className="space-y-1.5 flex flex-col items-center">
                      <div className="border-t border-slate-300 w-48 mx-auto pt-1.5"></div>
                      <p className="font-black text-slate-800 uppercase">SÉRGIO NASCIMENTO</p>
                      <span className="text-[8px] text-slate-400 font-mono tracking-widest uppercase block">SGI CORPORATIVO • GRUPO ACLF</span>
                    </div>
                  </div>

                  {/* Micro Document Copy control tags */}
                  <div className="text-center pt-10 text-[9px] text-slate-350 font-mono uppercase tracking-widest leading-relaxed">
                    SGI • Grupo ACLF Empreendimentos • Documento Gerado em {new Date().toLocaleDateString('pt-BR')} • Cópia Impressa Não Controlada
                  </div>

                </div>
              </div>

              {/* Modal Control Footer (hidden on print) */}
              <div className="flex justify-end px-6 py-3 border-t border-slate-200 bg-slate-50 shrink-0 print:hidden rounded-b-2xl">
                <button
                  onClick={() => setIsReportOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 bg-white border border-slate-200 rounded-lg shadow-xs cursor-pointer hover:bg-slate-50 transition-all uppercase"
                >
                  Fechar Visualização
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
