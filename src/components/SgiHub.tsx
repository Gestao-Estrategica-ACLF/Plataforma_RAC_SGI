import React, { useState, useEffect } from 'react';
import { 
  FileUp,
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
  SquarePen,
  ListChecks,
  Trash2,
} from 'lucide-react';
import { Usuario, Perfil, RAC } from '../types';
import { SECTORS } from '../data/mockData';
import { avisar, avisarErro, confirmar } from '../lib/dialogo';
import { INITIAL_SGI_RECORDS, SgiRecord, MocFormData, acoesConcluidas, aprovacaoPendente, emptyMocForm, etapaAposAlteracao, getPipeline, isDoneStatus, normalizeSgiRecords } from '../data/mockSgiModules';
import UnderlineTabs from './UnderlineTabs';
import PageHeader, { BackButton } from './PageHeader';
import * as db from '../lib/db';
import MocForm from './MocForm';
import MocPdfButton from './MocPdfButton';
import MocDocument from './MocDocument';
import QuickShortcuts, { Shortcut } from './QuickShortcuts';
import ImportarDocumentoModal, { ImportacaoMoc, ImportacaoRac } from './ImportarDocumentoModal';
import logoImg from '../../img/logo_aclf_horizontal_cor.png';

interface SgiHubProps {
  /** Saudação exibida no título da tela inicial */
  greeting: string;
  currentUser: Usuario;
  userProfile: Perfil | undefined;
  racList?: RAC[];
  onSelectTab: (tab: 'portal' | 'dashboard' | 'list' | 'maintenance' | 'settings' | 'planos') => void;
  /** Abre uma RAC em branco (só aparece para quem pode criar) */
  onNewRac?: () => void;
  navRequest?: { target: 'hub' | 'mudanca'; nonce: number } | null;
  onNavConsumed?: () => void;
  onViewChange?: (view: 'hub' | 'mudanca') => void;
  /** Abre o formulário da RAC preenchido com um documento importado */
  onImportarRac?: (r: ImportacaoRac) => void;
}

export default function SgiHub({ 
  greeting,
  currentUser, 
  userProfile,
  racList,
  onSelectTab,
  onNewRac,
  navRequest,
  onNavConsumed,
  onViewChange,
  onImportarRac
}: SgiHubProps) {
  // Current screen states
  // 'hub': selection screen
  // 'module': Active 3-area layout inside a module
  const [currentScreen, setCurrentScreen] = useState<'hub' | 'module'>('hub');
  
  // Consolidated SGI Report and PDF States
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportSetor, setReportSetor] = useState<string>('all');
  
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
    } else {
      setActiveModule(null);
      setCurrentScreen('hub');
    }
    onNavConsumed?.();
    window.scrollTo({ top: 0 });
  }, [navRequest?.nonce]);

  // Informa à barra lateral qual tela do SGIntegra está aberta (para destacar o item)
  useEffect(() => {
    const view = activeModule === 'mudanca' ? 'mudanca' : 'hub';
    onViewChange?.(view);
  }, [currentScreen, activeModule]);

  // Registros do SGI (Gestão de Mudança) — gravados no Supabase (schema plataforma_rac_sgi)
  const [sgiRecords, setSgiRecords] = useState<SgiRecord[]>([]);
  const sgiRecordsRef = React.useRef<SgiRecord[]>([]);

  const loadSgiRecords = async () => {
    try {
      const list = normalizeSgiRecords(await db.fetchSgiRecords());
      sgiRecordsRef.current = list;
      setSgiRecords(list);
    } catch (e) {
      console.error(e);
      avisarErro(e, 'Erro ao carregar os registros do SGI.');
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
    return db.syncSgiRecords(prev, newList).then(
      () => true,
      e => {
        console.error(e);
        avisarErro(e, 'Erro ao salvar no banco de dados.');
        loadSgiRecords();
        return false;
      }
    );
  };

  // Altera um registro sobre a versão atual do banco (outras pessoas mexem na mesma mudança: aprovador, responsáveis, SGI)
  const alterarRegistro = async (id: string, alterar: (atual: SgiRecord) => SgiRecord): Promise<SgiRecord | null> => {
    try {
      const novo = await db.alterarRegistroSgi(id, alterar);
      const list = sgiRecordsRef.current.map(r => (r.id === id ? novo : r));
      sgiRecordsRef.current = list;
      setSgiRecords(list);
      return novo;
    } catch (e) {
      console.error(e);
      avisarErro(e, 'Erro ao salvar no banco de dados.');
      loadSgiRecords();
      return null;
    }
  };

  // Registros do módulo ativo (não são mais separados por obra: qualquer setor pode abrir)
  const filteredRecords = sgiRecords.filter(rec => rec.module === activeModule);

  // Visões de acesso: Administrador (usuário SGI) x Usuário comum (demais áreas)
  // Perfis antigos salvos sem o flag caem no perfil SGI padrão.
  const isSgiAdmin = userProfile?.isSgiAdmin ?? userProfile?.id === 'perfil-sgi';
  // Na Gestão de Mudança, o usuário comum só acessa a aba Formulários
  const restrictToForm = activeModule === 'mudanca' && !isSgiAdmin;
  const currentSubTab = restrictToForm ? 'form' : activeSubTab;

  // ---------- Gestão de Mudança: formulário FORM.92 ----------
  const [editingMocId, setEditingMocId] = useState<string | null>(null);
  // Ao abrir uma mudança existente mostra o documento FORM.92; o formulário digital só abre ao clicar em Editar
  const [mocEditMode, setMocEditMode] = useState(false);
  const [mocFormKey, setMocFormKey] = useState(0); // força remontar o formulário (limpar)
  // Importar documento (RAC ou Gestão de Mudança feita fora da aplicação)
  const [importarAberto, setImportarAberto] = useState(false);
  const [mocImportado, setMocImportado] = useState<ImportacaoMoc | null>(null);
  useEffect(() => { if (currentScreen === 'hub') setMocImportado(null); }, [currentScreen]);
  const [lastSentMoc, setLastSentMoc] = useState<MocFormData | null>(null); // oferece o PDF logo após o envio
  useEffect(() => { setEditingMocId(null); setMocEditMode(false); setLastSentMoc(null); }, [activeModule]);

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

  const handleMocSubmit = async (data: MocFormData) => {
    if (editingMoc) {
      let etapaAnterior = '';
      const novo = await alterarRegistro(editingMoc.id, r => {
        etapaAnterior = r.status;
        return {
          ...r,
          title: data.titulo,
          description: data.mudancaSolicitada,
          responsible: data.solicitadoPor,
          date: data.dataSolicitacao,
          impactArea: data.setor,
          priority: data.prioridade ? prioridadeToPriority(data.prioridade) : r.priority,
          moc: data,
          status: etapaAposAlteracao(r.status, r.moc, data)
        };
      });
      if (!novo) return; // o erro já foi mostrado; o formulário continua aberto
      setNotification(
        novo.status !== etapaAnterior
          ? `Formulário atualizado. A mudança foi para ${novo.status}.`
          : 'Formulário de Gestão de Mudança atualizado com sucesso!'
      );
      setTimeout(() => setNotification(null), 4000);
      // Depois de salvar, volta para o documento da mesma mudança
      setMocEditMode(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const importado = !!mocImportado;
    // Documento importado: entra na etapa em que ele já estava
    const etapaImportada = data.eficaciaObjetivo || data.parecer === 'Rejeitada'
      ? 'Concluídas'
      : data.parecer === 'Aprovada' || data.parecer === 'Aprovada parcialmente'
      ? acoesConcluidas(data) ? 'Aguardando Eficácia' : 'Em Execução'
      : getPipeline('mudanca')[0];
    const newRecord: SgiRecord = {
      id: `mudanca-${Date.now()}`,
      module: 'mudanca',
      title: data.titulo,
      description: data.mudancaSolicitada,
      status: importado ? etapaImportada : etapaAposAlteracao('Aguardando Aprovação', undefined, data),
      responsible: data.solicitadoPor,
      date: data.dataSolicitacao,
      priority: prioridadeToPriority(data.prioridade),
      impactArea: data.setor,
      moc: data,
      ...(importado ? { importado: true } : {})
    };
    if (importado) {
      // Documento antigo: grava sem avisar ninguém por e-mail
      saveRecords([newRecord, ...sgiRecords]);
      setMocImportado(null);
      setMocFormKey(k => k + 1);
      setNotification(`Gestão de Mudança importada: ${data.titulo}`);
      setTimeout(() => setNotification(null), 5000);
      if (isSgiAdmin) setActiveSubTab('movements');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    // Depois de gravada, avisa o SGI e o aprovador por e-mail
    saveRecords([newRecord, ...sgiRecords]).then(ok => ok && db.notificarPorEmail('moc_enviada', newRecord.id));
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
  // Indicadores: o administrador SGI vê todos os setores; os demais, só o próprio
  const setorDoUsuario = (currentUser.setor || '').trim().toLocaleLowerCase('pt-BR');
  const doMeuSetor = (setor?: string) => !!setorDoUsuario && (setor || '').trim().toLocaleLowerCase('pt-BR') === setorDoUsuario;
  const dashboardRecords = filteredRecords.filter(r => {
    if (!isSgiAdmin && !doMeuSetor(r.moc?.setor || r.impactArea)) return false;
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

  // Grava um novo registro do módulo ativo
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.description || !formData.responsible) {
      avisar('Preencha todos os campos obrigatórios: título, descrição e responsável.', { tipo: 'atencao', titulo: 'Faltam dados' });
      return;
    }

    const newRecord: SgiRecord = {
      id: `${activeModule}-${Date.now()}`,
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
    setNotification('Registro salvo com sucesso!');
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

  // Kanban: arrastar um card para outra coluna muda a etapa
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const moveRecordTo = (id: string, status: string) => {
    const rec = sgiRecords.find(r => r.id === id);
    // Só move para uma etapa válida e diferente da atual
    if (!rec || rec.status === status || !getPipeline(rec.module).includes(status as never)) return;
    // Mostra na hora na nova coluna e grava só a etapa
    const mover = (r: SgiRecord) => ({ ...r, status: status as typeof r.status });
    sgiRecordsRef.current = sgiRecordsRef.current.map(r => (r.id === id ? mover(r) : r));
    setSgiRecords(sgiRecordsRef.current);
    alterarRegistro(id, mover);
  };

  // Exclui um registro de vez (na Gestão de Mudança, só o administrador SGI; o banco também exige)
  const deleteRecord = async (id: string) => {
    const rec = sgiRecords.find(r => r.id === id);
    if (!rec) return;
    if (rec.module === 'mudanca' && !isSgiAdmin) {
      avisar('Só o administrador SGI pode excluir uma Gestão de Mudança.', { tipo: 'atencao', titulo: 'Acesso negado' });
      return;
    }
    const ehMudanca = rec.module === 'mudanca';
    const nome = ehMudanca
      ? [rec.moc?.numeroControle, `"${rec.moc?.titulo || rec.title}"`].filter(Boolean).join(' ')
      : `"${rec.title}"`;
    const ok = await confirmar(
      `${ehMudanca ? 'A Gestão de Mudança' : 'O registro'} ${nome} será excluíd${ehMudanca ? 'a' : 'o'}. Esta ação não pode ser desfeita.`,
      { titulo: ehMudanca ? 'Excluir Gestão de Mudança?' : 'Excluir registro?', perigo: true }
    );
    if (!ok) return;
    if (editingMocId === id) {
      setEditingMocId(null);
      setMocEditMode(false);
    }
    saveRecords(sgiRecords.filter(r => r.id !== id)).then(ok => {
      if (!ok) return;
      setNotification(rec.module === 'mudanca' ? 'Gestão de Mudança excluída.' : 'Registro excluído.');
      setTimeout(() => setNotification(null), 4000);
    });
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
    rac: 'text-[color:var(--brand-fg)]',
    mudanca: 'text-[color:var(--brand-fg)]',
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

  // ---------- Decisão do aprovador indicado no formulário ----------
  const meuEmail = (currentUser.email || '').trim().toLowerCase();
  const souAprovador = (r: SgiRecord) => !!meuEmail && (r.moc?.aprovadorEmail || '').trim().toLowerCase() === meuEmail;
  const aguardaMinhaAprovacao = (r: SgiRecord) => souAprovador(r) && !isDoneStatus(r.status) && aprovacaoPendente(r.moc!);
  const [decidindo, setDecidindo] = useState(false);

  const decidirMudanca = async (rec: SgiRecord, parecer: 'Aprovada' | 'Aprovada parcialmente' | 'Rejeitada') => {
    const textos = {
      'Aprovada': { titulo: 'Aprovar esta mudança?', msg: 'Sua assinatura será registrada e a mudança seguirá para execução.', botao: 'Aprovar' },
      'Aprovada parcialmente': { titulo: 'Aprovar parcialmente?', msg: 'A mudança volta para revisão e continua aguardando a sua aprovação final.', botao: 'Aprovar parcialmente' },
      'Rejeitada': { titulo: 'Rejeitar esta mudança?', msg: 'Sua assinatura será registrada e a mudança será encerrada sem ser implantada.', botao: 'Rejeitar' }
    }[parecer];
    if (!(await confirmar(textos.msg, { titulo: textos.titulo, botao: textos.botao, perigo: parecer === 'Rejeitada' }))) return;
    setDecidindo(true);
    const novo = await alterarRegistro(rec.id, atual => {
      if (!atual.moc || !souAprovador(atual)) throw new Error('Você não é mais o aprovador indicado desta mudança.');
      if (!aprovacaoPendente(atual.moc)) throw new Error('Esta mudança já teve a decisão registrada.');
      const moc: MocFormData = {
        ...atual.moc,
        parecer,
        aprovadorNome: atual.moc.aprovadorNome || currentUser.name,
        aprovadorAssinatura: currentUser.name,
        aprovadorData: new Date().toISOString().split('T')[0]
      };
      return { ...atual, moc, status: etapaAposAlteracao(atual.status, atual.moc, moc) };
    });
    setDecidindo(false);
    if (!novo) return;
    setNotification(`Parecer registrado: ${parecer}. Etapa atual: ${novo.status}.`);
    setTimeout(() => setNotification(null), 5000);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Documento FORM.92 (só leitura) da mudança aberta
  const renderMocDocumento = (onBack: () => void) => {
    if (!editingMoc) return null;
    return (
    <div className="space-y-4" id="moc-document-view">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="text-xs font-semibold text-slate-400">FORM.92 • Gestão de Mudanças</span>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight leading-tight truncate">
            {editingMoc.moc?.titulo || editingMoc.title}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isSgiAdmin && (
            <button
              type="button"
              onClick={async () => {
                // Traz a versão mais recente antes de editar (o status das ações pode ter mudado)
                await loadSgiRecords();
                setMocEditMode(true);
              }}
              className="inline-flex items-center gap-2 bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <SquarePen className="h-4 w-4" /> Editar formulário digital
            </button>
          )}
          {mocInitialData(editingMoc) && <MocPdfButton data={mocInitialData(editingMoc)!} />}
          {isSgiAdmin && (
            <button
              type="button"
              onClick={() => deleteRecord(editingMoc.id)}
              className="inline-flex items-center gap-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 px-4 py-2 rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer"
              title="Excluir esta Gestão de Mudança"
            >
              <Trash2 className="h-4 w-4" /> Excluir
            </button>
          )}
          <BackButton onClick={onBack} />
        </div>
      </div>
      {aguardaMinhaAprovacao(editingMoc) && (
        <div className="bg-amber-50 ring-1 ring-amber-200 rounded-xl px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3" id="moc-aprovacao">
          <div>
            <p className="text-sm font-bold text-amber-900">Você é o aprovador desta mudança</p>
            <p className="text-xs text-amber-900">Leia o documento abaixo e registre a sua decisão.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={decidindo}
              onClick={() => decidirMudanca(editingMoc, 'Aprovada')}
              className="inline-flex items-center gap-1.5 bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] text-white px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" /> Aprovar
            </button>
            <button
              type="button"
              disabled={decidindo}
              onClick={() => decidirMudanca(editingMoc, 'Aprovada parcialmente')}
              className="bg-white text-amber-800 border border-amber-300 hover:bg-amber-100 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              Aprovar parcialmente
            </button>
            <button
              type="button"
              disabled={decidindo}
              onClick={() => decidirMudanca(editingMoc, 'Rejeitada')}
              className="bg-white text-rose-700 border border-rose-200 hover:bg-rose-50 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              Rejeitar
            </button>
          </div>
        </div>
      )}
      {mocInitialData(editingMoc) && <MocDocument data={mocInitialData(editingMoc)!} />}
    </div>
    );
  };

  // ---------- Usuário comum: mudanças abertas pelo próprio setor ----------
  const [mocAbaComum, setMocAbaComum] = useState<'form' | 'setor' | 'aprovar'>('form');
  const meuSetor = (currentUser.setor || '').trim().toLocaleLowerCase('pt-BR');
  const mudancasDoSetor = sgiRecords
    .filter(r => r.module === 'mudanca' && r.moc)
    .filter(r => !!meuSetor && (r.moc!.setor || '').trim().toLocaleLowerCase('pt-BR') === meuSetor)
    .sort((a, b) => (b.moc!.dataSolicitacao || b.date || '').localeCompare(a.moc!.dataSolicitacao || a.date || ''));

  // Mudanças (de qualquer setor) em que a pessoa é a aprovadora: pendentes primeiro
  const mudancasParaAprovar = sgiRecords
    .filter(r => r.module === 'mudanca' && r.moc && souAprovador(r))
    .sort((a, b) => Number(aguardaMinhaAprovacao(b)) - Number(aguardaMinhaAprovacao(a)) || (b.date || '').localeCompare(a.date || ''));
  const pendentesDeMim = mudancasParaAprovar.filter(aguardaMinhaAprovacao).length;
  const listaComum = mocAbaComum === 'aprovar' ? mudancasParaAprovar : mudancasDoSetor;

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
    { id: 'importar', label: 'Importar documento', description: 'RAC ou Gestão de Mudança feita fora', icon: FileUp, iconClassName: 'bg-emerald-50 text-[color:var(--brand-fg)]', onClick: () => setImportarAberto(true) },
    { id: 'ver-racs', label: 'Ver registros RAC', description: 'Consultar e acompanhar as RACs', icon: FileText, iconClassName: 'bg-amber-50 text-amber-700', onClick: () => onSelectTab('list') },
    { id: 'planos', label: 'Planos de Ação', description: 'Ações do seu setor (RAC e Mudança)', icon: ListChecks, iconClassName: 'bg-emerald-50 text-[color:var(--brand-fg)]', onClick: () => onSelectTab('planos') },
    { id: 'dashboard', label: 'Dashboard SGI', description: 'Indicadores e gráficos das RACs', icon: BarChart3, iconClassName: 'bg-emerald-50 text-[color:var(--brand-fg)]', onClick: () => onSelectTab('dashboard') },
    { id: 'pdf', label: 'PDF Consolidado', description: 'Gerar o relatório geral do SGI', icon: Printer, iconClassName: 'bg-slate-100 text-slate-700', onClick: () => setIsReportOpen(true) },
    { id: 'conta', label: 'Minha conta', description: 'Nome, foto e senha', icon: UserCog, iconClassName: 'bg-slate-100 text-slate-700', onClick: () => onSelectTab('settings') },
    ...(userProfile?.canAccessMaintenance
      ? [{ id: 'manutencao', label: 'Manutenção', description: 'Usuários e perfis', icon: Sliders, iconClassName: 'bg-slate-100 text-slate-700', onClick: () => onSelectTab('maintenance') }]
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
            caption="Grupo ACLF • SGIntegra"
            title={greeting}
            actions={
            <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setImportarAberto(true)}
              className="bg-white hover:bg-[color:var(--brand)]/[0.04] text-slate-800 shrink-0 shadow-[0_1px_2px_rgba(15,23,42,0.04)] border border-slate-200 hover:border-[color:var(--brand-fg)]/40 text-sm font-semibold px-3.5 py-2 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
              title="Importar uma RAC ou Gestão de Mudança feita fora da aplicação"
              id="btn-importar-documento"
            >
              <FileUp className="h-4 w-4 text-[color:var(--brand-fg)]" />
              <span>Importar documento</span>
            </button>
            <button
              onClick={() => setIsReportOpen(true)}
              className="bg-white hover:bg-[color:var(--brand)]/[0.04] text-slate-800 shrink-0 shadow-[0_1px_2px_rgba(15,23,42,0.04)] border border-slate-200 hover:border-[color:var(--brand-fg)]/40 text-sm font-semibold px-3.5 py-2 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
              title="Gerar Relatório Consolidado SGI (PDF)"
              id="btn-trigger-consolidated-report"
            >
              <Printer className="h-4 w-4 text-[color:var(--brand-fg)]" />
              <span>Gerar PDF Consolidado</span>
            </button>
            </div>
            }
          />

          {importarAberto && (
            <ImportarDocumentoModal
              podeImportarRac={!!onImportarRac && (userProfile?.canCreateRac ?? false)}
              onClose={() => setImportarAberto(false)}
              onImportarRac={r => { setImportarAberto(false); onImportarRac?.(r); }}
              onImportarMoc={r => {
                setImportarAberto(false);
                setEditingMocId(null);
                setMocEditMode(false);
                setMocAbaComum('form');
                setMocImportado(r);
                setMocFormKey(k => k + 1);
                openModule('mudanca', 'form');
              }}
            />
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            {/* Card 1: DASHBOARD (KPIs / Analytical) */}
            <div 
              className="bg-white border-2 border-[color:var(--brand-fg)]/10 hover:border-[color:var(--brand-fg)] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-1 transition-all duration-300 ease-out overflow-hidden flex flex-col group cursor-pointer relative"
              onClick={() => onSelectTab('dashboard')}
              id="card-dashboard"
            >
              <div className="absolute top-4 right-4 bg-[color:var(--brand)]/[0.07] text-[color:var(--brand-fg)] text-[11px] font-semibold px-2 py-0.5 rounded-full">
                Indicadores
              </div>
              <div className="p-6 flex-grow space-y-4">
                <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center text-[color:var(--brand-fg)] group-hover:scale-105 transition-transform">
                  <BarChart3 className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-[17px] font-bold text-slate-900 group-hover:text-[color:var(--brand-fg)] tracking-tight transition-colors">
                    Dashboard SGI
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Painel inteligente de KPIs com gráficos digitais de resolução de desvios, metas, eficácia operacional e análises de conformidade.
                  </p>
                </div>
              </div>
              <div className="bg-[color:var(--brand)]/5 px-6 py-3.5 border-t border-slate-100 flex justify-between items-center text-sm font-semibold text-[color:var(--brand-fg)] group-hover:bg-[color:var(--brand)] group-hover:text-white transition-all">
                <span>Visualizar Dashboard</span>
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Card 2: Registros (RAC) */}
            <div 
              className="bg-white border-2 border-[color:var(--brand-fg)]/10 hover:border-[color:var(--brand-fg)] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-1 transition-all duration-300 ease-out overflow-hidden flex flex-col group cursor-pointer relative"
              onClick={() => onSelectTab('list')}
              id="card-registros"
            >
              <div className="p-6 flex-grow space-y-4">
                <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center text-[color:var(--brand-fg)] group-hover:scale-105 transition-transform">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-[17px] font-bold text-slate-900 group-hover:text-[color:var(--brand-fg)] tracking-tight transition-colors">
                    Registros (RAC)
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Abertura e arquivo digitalizado de Relatórios de Ação Corretiva. Análise de Causa Raiz pelo modelo 5 Porquês e Planos de Ação S.M.A.R.T.
                  </p>
                </div>
              </div>
              <div className="bg-[color:var(--brand)]/5 px-6 py-3.5 border-t border-slate-100 flex justify-between items-center text-sm font-semibold text-[color:var(--brand-fg)] group-hover:bg-[color:var(--brand)] group-hover:text-white transition-all">
                <span>Acessar Arquivos RAC</span>
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Card 3: Gestão de Mudança (MOC) */}
            <div 
              className="bg-white border-2 border-[color:var(--brand-fg)]/10 hover:border-[color:var(--brand-fg)] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-1 transition-all duration-300 ease-out overflow-hidden flex flex-col group cursor-pointer"
              onClick={() => {
                setActiveModule('mudanca');
                setActiveSubTab('form');
                setCurrentScreen('module');
              }}
              id="card-moc"
            >
              <div className="p-6 flex-grow space-y-4">
                <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center text-[color:var(--brand-fg)] group-hover:scale-105 transition-transform">
                  <RefreshCw className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-[17px] font-bold text-slate-900 group-hover:text-[color:var(--brand-fg)] tracking-tight transition-colors">
                    Gestão de Mudanças
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Protocolo padronizado para alteração física, operacional ou regulatória. Cadastro de impactos técnicos, comitê de aprovação e esteiras de acompanhamento.
                  </p>
                </div>
              </div>
              <div className="bg-[color:var(--brand)]/5 px-6 py-3.5 border-t border-slate-100 flex justify-between items-center text-sm font-semibold text-[color:var(--brand-fg)] group-hover:bg-[color:var(--brand)] group-hover:text-white transition-all">
                <span>Acessar Gestão de Mudanças</span>
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Card 4: Planos de Ação */}
            <div 
              className="bg-white border-2 border-[color:var(--brand-fg)]/10 hover:border-[color:var(--brand-fg)] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-1 transition-all duration-300 ease-out overflow-hidden flex flex-col group cursor-pointer"
              onClick={() => onSelectTab('planos')}
              id="card-planos"
            >
              <div className="p-6 flex-grow space-y-4">
                <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center text-[color:var(--brand-fg)] group-hover:scale-105 transition-transform">
                  <ListChecks className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-[17px] font-bold text-slate-900 group-hover:text-[color:var(--brand-fg)] tracking-tight transition-colors">
                    Planos de Ação
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Acompanhamento das ações do seu setor vindas das RACs e das Gestões de Mudança, com responsável, prazo e status de cada uma.
                  </p>
                </div>
              </div>
              <div className="bg-[color:var(--brand)]/5 px-6 py-3.5 border-t border-slate-100 flex justify-between items-center text-sm font-semibold text-[color:var(--brand-fg)] group-hover:bg-[color:var(--brand)] group-hover:text-white transition-all">
                <span>Acessar Planos de Ação</span>
                <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

          </div>

          <div className="pt-2">
            <QuickShortcuts shortcuts={shortcuts} storageKey={`sgi_atalhos_v2_${currentUser.id}`} />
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
              setCurrentScreen('hub');
              setActiveModule(null);
            }}
            actions={
              <>
              {activeModule === 'rac' && (
                <button
                  onClick={() => onSelectTab('dashboard')}
                  className="bg-[color:var(--brand)] hover:bg-[color:var(--brand-light)] text-white font-semibold text-sm px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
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
            /* Usuário comum na Gestão de Mudança: nova solicitação e as mudanças do seu setor */
            <UnderlineTabs
              layoutId="moc-comum-underline"
              idPrefix="moc-comum-"
              active={mocAbaComum}
              onChange={aba => {
                setMocAbaComum(aba);
                setEditingMocId(null);
                setMocEditMode(false);
              }}
              tabs={[
                { id: 'form', label: 'Nova solicitação', icon: ClipboardList },
                { id: 'setor', label: `Mudanças do setor (${mudancasDoSetor.length})`, icon: Building },
                ...(mudancasParaAprovar.length ? [{ id: 'aprovar' as const, label: `Para aprovar (${pendentesDeMim})`, icon: CheckCircle2 }] : [])
              ]}
            />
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
          {/* ------------------- USUÁRIO COMUM: MUDANÇAS DO SETOR ------------------- */}
          {restrictToForm && mocAbaComum !== 'form' && (
            <div className="animate-fade-in" id="view-section-moc-setor">
              {editingMoc ? (
                renderMocDocumento(() => setEditingMocId(null))
              ) : mocAbaComum === 'setor' && !meuSetor ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Seu usuário ainda não tem setor cadastrado.</p>
                  <p className="text-xs text-slate-500">Peça à equipe de SGI para informar o seu setor em Manutenção.</p>
                </div>
              ) : mocAbaComum === 'setor' && mudancasDoSetor.length === 0 ? (
                <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center">
                  <p className="text-sm font-semibold text-slate-700">Nenhuma Gestão de Mudança aberta pelo setor {currentUser.setor}.</p>
                  <p className="text-xs text-slate-500 mt-1">As solicitações enviadas por pessoas do seu setor aparecem aqui.</p>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <div className="hidden md:grid grid-cols-[minmax(0,1fr)_150px_110px_150px_24px] gap-4 px-5 py-2.5 bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    <span>Mudança</span>
                    <span>Solicitante</span>
                    <span>Data</span>
                    <span>Situação</span>
                    <span />
                  </div>
                  <ul className="divide-y divide-slate-100">
                    {listaComum.map(r => {
                      const m = r.moc!;
                      const concluida = isDoneStatus(r.status);
                      return (
                        <li key={r.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMocId(r.id);
                              setMocEditMode(false);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="w-full text-left grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_150px_110px_150px_24px] gap-x-4 gap-y-1.5 px-5 py-4 items-center hover:bg-slate-50 cursor-pointer group"
                            title="Ver o documento FORM.92"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 group-hover:text-[color:var(--brand-fg)] truncate">{m.titulo || r.title}</p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {m.numeroControle ? <span className="font-mono font-bold text-[color:var(--brand-fg)]">{m.numeroControle}</span> : 'Sem nº de controle'}
                              </p>
                            </div>
                            <span className="text-sm text-slate-700 truncate">{m.solicitadoPor || r.responsible}</span>
                            <span className="text-sm text-slate-700">
                              {(m.dataSolicitacao || r.date) ? new Date((m.dataSolicitacao || r.date) + 'T00:00').toLocaleDateString('pt-BR') : '—'}
                            </span>
                            <span>
                              <span
                                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full ring-1 whitespace-nowrap ${
                                  concluida ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-sky-50 text-sky-700 ring-sky-200'
                                }`}
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                {r.status}
                              </span>
                            </span>
                            <ChevronRight className="hidden md:block h-4 w-4 text-slate-300 group-hover:text-[color:var(--brand-fg)]" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}

          {currentSubTab === 'form' && activeModule === 'mudanca' && !(restrictToForm && mocAbaComum !== 'form') && (
            <div className="animate-fade-in" id="view-section-form-moc">
              {editingMoc && !mocEditMode ? (
                renderMocDocumento(() => {
                  setEditingMocId(null);
                  setActiveSubTab('movements');
                })
              ) : (
              <>
              {editingMoc && (
                <div className="mb-4 bg-sky-50 ring-1 ring-sky-200 text-sky-900 rounded-xl px-4 py-2.5 text-sm">
                  Editando a mudança <strong>{editingMoc.moc?.titulo || editingMoc.title}</strong>
                </div>
              )}
              {!editingMoc && lastSentMoc && (
                <div className="mb-4 bg-emerald-50 ring-1 ring-emerald-200 text-emerald-900 rounded-xl px-4 py-2.5 text-sm flex flex-wrap items-center justify-between gap-3">
                  <span>Solicitação enviada: <strong>{lastSentMoc.titulo}</strong></span>
                  <MocPdfButton data={lastSentMoc} />
                </div>
              )}
              {!editingMoc && mocImportado && (
                <div className="mb-4 bg-amber-50 ring-1 ring-amber-200 text-amber-900 rounded-xl px-4 py-3 text-sm space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong>Documento importado: confira os campos antes de enviar.</strong>
                    <button
                      type="button"
                      onClick={() => { setMocImportado(null); setMocFormKey(k => k + 1); }}
                      className="text-xs font-semibold underline hover:no-underline cursor-pointer"
                    >
                      Cancelar importação
                    </button>
                  </div>
                  {mocImportado.pendentes.length > 0 && (
                    <p className="text-xs">Não foi possível ler: {mocImportado.pendentes.join(' • ')}.</p>
                  )}
                  <p className="text-xs">Ao enviar, a mudança é registrada sem aviso por e-mail.</p>
                </div>
              )}
              <React.Fragment key={editingMoc ? editingMoc.id : `${mocImportado ? 'importado' : 'novo'}-${mocFormKey}`}>
              <MocForm
                initialData={!editingMoc && mocImportado ? { ...emptyMocForm(), ...mocImportado.dados } : mocInitialData(editingMoc)}
                importado={!editingMoc && !!mocImportado}
                isSgiAdmin={isSgiAdmin}
                isEditing={!!editingMoc}
                currentUserName={currentUser.name}
                onSubmit={handleMocSubmit}
                onCancel={() => {
                  if (editingMoc) {
                    // Sair da edição volta para o documento
                    setMocEditMode(false);
                  } else {
                    setMocImportado(null);
                    setMocFormKey(k => k + 1);
                  }
                }}
              />
              </React.Fragment>
              </>
              )}
            </div>
          )}

          {/* ------------------- AREA 1: FORMULÁRIOS DE INPUT ------------------- */}
          {currentSubTab === 'form' && activeModule !== 'mudanca' && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-6 animate-fade-in" id="view-section-form">
              <div className="text-left border-b border-slate-150 pb-3">
                <h3 className="text-[15px] font-bold text-slate-900">Novo registro</h3>
              </div>

              <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-5">

                {/* Responsible */}
                <div className="md:col-span-12 flex flex-col">
                  <label className="text-xs font-semibold text-slate-600 mb-1.5">Responsável pela Requisição *</label>
                  <input
                    type="text"
                    required
                    value={formData.responsible}
                    onChange={(e) => setFormData({...formData, responsible: e.target.value})}
                    placeholder="Ex: Engenheiro Residente / Supervisor SGI"
                    className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[color:var(--brand-fg)]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:outline-none transition-all"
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
                    className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[color:var(--brand-fg)]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:outline-none transition-all"
                  />
                </div>

                {/* Severity/Priority level */}
                <div className="md:col-span-4 flex flex-col">
                  <label className="text-xs font-semibold text-slate-600 mb-1.5">Impacto / Criticidade</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({...formData, priority: e.target.value as any})}
                    className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[color:var(--brand-fg)]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:outline-none transition-all"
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
                    className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[color:var(--brand-fg)]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:outline-none transition-all"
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
                        className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[color:var(--brand-fg)]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:outline-none transition-all"
                      />
                    </div>
                    <div className="md:col-span-3 flex flex-col">
                      <label className="text-xs font-semibold text-slate-600 mb-1.5">Valor Atualizado (Realizado)</label>
                      <input
                        type="text"
                        value={formData.currentValue}
                        onChange={(e) => setFormData({...formData, currentValue: e.target.value})}
                        placeholder="Ex: 4.8%"
                        className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[color:var(--brand-fg)]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:outline-none transition-all"
                      />
                    </div>
                  </>
                ) : (
                  <div className="md:col-span-6 flex flex-col">
                    <label className="text-xs font-semibold text-slate-600 mb-1.5">Data Prevista da Implantação</label>
                    <input
                      type="date"
                      defaultValue={new Date().toISOString().split('T')[0]}
                      className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[color:var(--brand-fg)]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:outline-none transition-all"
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
                    className="border border-slate-200 bg-slate-50 focus:bg-white focus:border-[color:var(--brand-fg)]/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:outline-none transition-all font-sans leading-relaxed"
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
                    className="px-4 py-2 text-sm font-semibold text-white bg-[color:var(--brand)] hover:bg-[color:var(--brand-light)] rounded-xl shadow-sm hover:shadow cursor-pointer transition-all flex items-center gap-1.5"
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
                  <div className="h-12 w-12 bg-[color:var(--brand)]/[0.07] text-[color:var(--brand-fg)]/60 rounded-2xl flex items-center justify-center mx-auto">
                    <Sliders className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">Sem registros</h4>
                    <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                      Ainda não há registros neste módulo. Use a aba "Formulários" para cadastrar um novo item.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveSubTab('form')}
                    className="bg-[color:var(--brand)] hover:bg-[color:var(--brand-light)] text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm cursor-pointer transition-all"
                  >
                    + Criar novo registro
                  </button>
                </div>
              ) : (
                /* Uma coluna por etapa da esteira (4 na Gestão de Mudança, 5 nos demais módulos) */
                <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 list-none ${pipeline.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3 xl:grid-cols-5'}`} id="kanban-scroller">
                  
                  {pipeline.map((columnStatus, colIndex) => {
                    const columnItems = filteredRecords.filter(item => item.status === columnStatus);
                    
                    // Column header aesthetic backgrounds
                    const getColHeaderStyle = (idx: number) => [
                      'bg-slate-400',
                      'bg-amber-400',
                      'bg-sky-500',
                      'bg-violet-500',
                      'bg-emerald-600'
                    ][idx + 5 - pipeline.length] || 'bg-slate-400';
                    const isDropTarget = !!draggingId && dragOverCol === columnStatus;

                    return (
                      <div
                        key={columnStatus}
                        onDragOver={e => {
                          if (!draggingId) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverCol !== columnStatus) setDragOverCol(columnStatus);
                        }}
                        onDragLeave={e => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOverCol(c => (c === columnStatus ? null : c));
                        }}
                        onDrop={e => {
                          e.preventDefault();
                          const id = e.dataTransfer.getData('text/plain') || draggingId;
                          if (id) moveRecordTo(id, columnStatus);
                          setDraggingId(null);
                          setDragOverCol(null);
                        }}
                        className={`border p-2.5 rounded-2xl min-h-[380px] flex flex-col space-y-3 min-w-0 transition-colors ${
                          isDropTarget ? 'bg-[color:var(--brand)]/[0.06] border-[color:var(--brand-fg)]/40 border-dashed' : 'bg-slate-100/70 border-slate-200/60'
                        }`}
                        id={`kanban-col-${colIndex}`}
                      >
                        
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
                            <div
                              key={item.id}
                              draggable
                              onDragStart={e => {
                                e.dataTransfer.setData('text/plain', item.id);
                                e.dataTransfer.effectAllowed = 'move';
                                setDraggingId(item.id);
                              }}
                              onDragEnd={() => {
                                setDraggingId(null);
                                setDragOverCol(null);
                              }}
                              title="Arraste para outra coluna para mudar a etapa"
                              className={`bg-white border border-slate-200/80 p-3 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3 hover:shadow-md hover:border-[color:var(--brand-fg)]/30 transition-all duration-200 ease-out relative cursor-grab active:cursor-grabbing select-none ${
                                draggingId === item.id ? 'opacity-40 rotate-1' : ''
                              }`}
                            >
                              
                              {/* Header info / Priority Indicator */}
                              <div className="flex justify-between items-center text-[10px] font-semibold">
                                {item.module === 'mudanca' ? (
                                  item.moc?.numeroControle ? (
                                    <span className="font-mono font-bold text-[color:var(--brand-fg)] bg-[color:var(--brand)]/[0.07] px-1.5 py-0.5 rounded-md">{item.moc.numeroControle}</span>
                                  ) : (
                                    <span className="text-slate-400 font-medium" title="O SGI informa o nº de controle na Análise">Sem nº de controle</span>
                                  )
                                ) : (
                                  <span />
                                )}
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
                                <span className="w-6 h-6 rounded-full bg-[color:var(--brand)]/10 text-[color:var(--brand-fg)] text-[9px] font-black flex items-center justify-center shrink-0">
                                  {(item.responsible || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('')}
                                </span>
                                <span className="truncate font-medium text-slate-600">{item.responsible}</span>
                                <span className="ml-auto shrink-0 tabular-nums">{item.date}</span>
                              </div>

                              {/* Status shifting Buttons for pipeline simulation */}
                              <div className="flex flex-wrap items-center justify-between border-t border-slate-100 pt-2 gap-1">
                                {(item.module !== 'mudanca' || isSgiAdmin) ? (
                                  <button
                                    onClick={() => deleteRecord(item.id)}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-rose-600 hover:bg-rose-50 px-1.5 py-0.5 rounded-md cursor-pointer transition-colors"
                                    title={item.module === 'mudanca' ? 'Excluir Gestão de Mudança' : 'Excluir registro'}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    Excluir
                                  </button>
                                ) : <span />}

                                {item.module === 'mudanca' && (
                                  <button
                                    onClick={() => { setEditingMocId(item.id); setMocEditMode(false); setActiveSubTab('form'); }}
                                    className="text-[11px] font-semibold text-[color:var(--brand-fg)] hover:bg-[color:var(--brand)]/[0.07] px-1.5 py-0.5 rounded-md cursor-pointer transition-colors"
                                    title="Abrir formulário FORM.92"
                                  >
                                    Abrir
                                  </button>
                                )}
                                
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
                    className="border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium bg-slate-50 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[color:var(--brand-fg)]/20"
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
                    className="border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium bg-slate-50 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[color:var(--brand-fg)]/20"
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

              {/* Indicadores do módulo */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="dashboard-metrics">
                
                {/* Total logged items */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-[color:var(--brand-fg)]/30 hover:-translate-y-0.5 transition-all duration-300 ease-out flex items-center gap-4">
                  <div className="w-11 h-11 flex items-center justify-center bg-[color:var(--brand)]/[0.07] text-[color:var(--brand-fg)] rounded-xl shrink-0">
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
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-[color:var(--brand-fg)]/30 hover:-translate-y-0.5 transition-all duration-300 ease-out flex items-center gap-4">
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
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-[color:var(--brand-fg)]/30 hover:-translate-y-0.5 transition-all duration-300 ease-out flex items-center gap-4">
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
                        ['bg-slate-400', 'bg-amber-400', 'bg-sky-400', 'bg-purple-400', 'bg-emerald-500'][colIdx + 5 - pipeline.length] || 'bg-slate-400';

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
        // Escopo do relatório: o administrador SGI escolhe (todos ou um setor); os demais só o próprio setor
        const setorRelatorio = isSgiAdmin ? reportSetor : (currentUser.setor || '').trim();
        const noEscopo = (setor?: string) =>
          setorRelatorio === 'all' ||
          (!!setorRelatorio && (setor || '').trim().toLocaleLowerCase('pt-BR') === setorRelatorio.toLocaleLowerCase('pt-BR'));
        const reportRacs = (racList || []).filter(r => noEscopo(r.sector));
        const reportMocs = sgiRecords.filter(r => r.module === 'mudanca' && noEscopo(r.moc?.setor || r.impactArea));
          
        const totalRacs = reportRacs.length;
        const eficazRacs = reportRacs.filter(r => r.efficacyStatus === 'Eficaz').length;
        const ineficazRacs = reportRacs.filter(r => r.efficacyStatus === 'Ineficaz').length;
        const avaliacaoRacs = reportRacs.filter(r => r.efficacyStatus === 'Em Avaliação').length;
        
        const completedRacsCount = eficazRacs + ineficazRacs;
        const efficacyRate = completedRacsCount > 0 
          ? Math.round((eficazRacs / completedRacsCount) * 100) 
          : 0;

        const reportEscopo = setorRelatorio === 'all' ? 'TODOS OS SETORES (CONSOLIDADO GERAL)' : (setorRelatorio || 'SETOR NÃO INFORMADO');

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
                  <FileText className="h-5 w-5 text-[color:var(--brand-fg)]" />
                  <div>
                    <span className="text-xs uppercase tracking-widest font-mono font-bold text-slate-400 block animate-pulse">Gerador de Dossiê PDF</span>
                    <h3 className="text-sm font-black text-[color:var(--brand-fg)] uppercase">Relatório de Auditoria Consolidado (SGI)</h3>
                  </div>
                </div>

                {/* Dynamic Switcher in the Head */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center space-x-2 bg-white px-2.5 py-1.5 border border-slate-250 rounded-lg shadow-xs">
                    <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-tight">Escopo do PDF:</span>
                    {isSgiAdmin ? (
                    <select
                      value={reportSetor}
                      onChange={(e) => setReportSetor(e.target.value)}
                      className="text-xs font-bold text-slate-700 bg-transparent border-none focus:outline-none focus:ring-0 cursor-pointer pr-6 uppercase"
                    >
                      <option value="all">TODOS OS SETORES (GERAL)</option>
                      {SECTORS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    ) : (
                      <span className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1" title="Só o administrador SGI gera o relatório de todos os setores">
                        <Lock className="h-3 w-3 text-slate-400" />
                        {setorRelatorio || 'Setor não informado'}
                      </span>
                    )}
                  </div>

                  {/* Print action button */}
                  <button
                    onClick={() => window.print()}
                    className="bg-[color:var(--brand)] hover:bg-[color:var(--brand-light)] text-white px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5 cursor-pointer shadow-xs transition-all"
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
                  <div className="flex justify-between items-start border-b-2 border-[color:var(--brand-fg)] pb-6">
                    <div className="flex items-center space-x-6">
                      <div className="p-1 bg-white rounded-xl shadow-2xs border border-slate-100">
                        <img src={logoImg} alt="Grupo ACLF" className="h-20 w-auto object-contain" referrerPolicy="no-referrer" />
                      </div>
                      <div className="border-l border-slate-200 pl-5 text-left self-center">
                        <h2 className="text-lg font-black text-[color:var(--brand-fg)] uppercase tracking-wider">GRUPO ACLF</h2>
                        <span className="text-[11px] text-slate-400 font-bold tracking-widest font-mono uppercase block mt-1.5">Controladoria e Garantia da Qualidade</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="bg-[color:var(--brand)]/5 text-[color:var(--brand-fg)] text-[9.5px] uppercase tracking-widest font-mono font-bold px-3 py-1 rounded-full border border-[color:var(--brand-fg)]/20 inline-block font-sans">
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
                    <p className="text-xs text-[color:var(--brand-fg)] font-bold uppercase tracking-widest">
                      Escopo Analisado: <strong className="text-slate-900 border-b-2 border-[color:var(--brand-fg)] pb-0.5">{reportEscopo}</strong>
                    </p>
                    <p className="text-[10.5px] text-slate-400 max-w-xl mx-auto leading-relaxed pt-2">
                      Este compêndio oficial reúne e sintetiza todo o histórico de desvios da qualidade e de engenharia organizados nas frentes de Relatório de Ação Corretiva (RAC) e Gestão de Mudança Operacional.
                    </p>
                  </div>

                  {/* Info Block Metadata Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-5 text-xs text-left">
                    <div className="space-y-0.5">
                      <span className="text-slate-400 font-bold text-[9px] uppercase font-mono">Emissor Responsável</span>
                      <p className="font-extrabold text-[color:var(--brand-fg)] uppercase">{currentUser.name}</p>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-slate-400 font-bold text-[9px] uppercase font-mono">Status do Perfil</span>
                      <p className="font-extrabold text-slate-700 uppercase">{userProfile?.name || 'Início SGI'}</p>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-slate-400 font-bold text-[9px] uppercase font-mono">Tipo de Cópia</span>
                      <p className="font-extrabold text-[color:var(--brand-fg)] uppercase flex items-center space-x-1">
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
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* RAC summary box */}
                      <div className="bg-[color:var(--brand)]/5 border border-[color:var(--brand-fg)]/20 rounded-xl p-4 space-y-4">
                        <div className="flex justify-between items-center pb-2 border-b border-emerald-950/10">
                          <span className="text-[10px] font-black uppercase text-[color:var(--brand-fg)] font-sans">Módulo RAC</span>
                          <span className="bg-[color:var(--brand)] text-white px-2 py-0.5 rounded text-[8.5px] font-mono font-bold">QUALIDADE</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-center">
                          <div className="bg-white p-2 rounded-lg border border-slate-100">
                            <span className="text-xs text-slate-400 font-bold block leading-none">Cadastros</span>
                            <span className="text-lg font-black text-[color:var(--brand-fg)] mt-1 block">{totalRacs}</span>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-slate-100">
                            <span className="text-xs text-slate-400 font-bold block leading-none">Eficazes</span>
                            <span className="text-lg font-black text-[color:var(--brand-fg)] mt-1 block">{eficazRacs}</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center text-xs font-semibold px-1">
                          <span className="text-slate-400">Taxa de Eficácia:</span>
                          <strong className="text-[color:var(--brand-fg)]">{efficacyRate}%</strong>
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
                          return (
                            <div key={rac.id} className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden no-break">
                              {/* Sub Header */}
                              <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex flex-wrap justify-between items-center gap-2 text-[10.5px]">
                                <span className="font-extrabold text-[color:var(--brand-fg)] uppercase">
                                  {rac.controlCode || 'Sem código'}
                                </span>
                                <div className="flex items-center space-x-2">
                                  <span className="text-slate-400 font-bold">Setor: <strong className="text-slate-700 uppercase">{rac.sector}</strong></span>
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
                                    <span className="text-[color:var(--brand-fg)] text-[9.5px] font-black uppercase block font-mono mb-2">Metodologia dos 5 Porquês (Análise de Causa Raiz)</span>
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
                                        <span className="text-[color:var(--brand-fg)] uppercase">Causa Fundamental Definida: </span>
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
                                  <td className="px-4 py-3 font-mono text-[color:var(--brand-fg)] font-bold uppercase">{moc.id}</td>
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
