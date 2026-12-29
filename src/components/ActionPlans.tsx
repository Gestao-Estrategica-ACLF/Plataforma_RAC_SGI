import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BellRing, ChevronRight, ListChecks, RefreshCw, Search } from 'lucide-react';
import PageHeader from './PageHeader';
import UnderlineTabs from './UnderlineTabs';
import { ActionPlanItem, Perfil, RAC, Usuario } from '../types';
import { SgiRecord, acaoConcluida, etapaAposAlteracao, normalizeSgiRecords } from '../data/mockSgiModules';
import * as db from '../lib/db';
import { avisar, avisarErro, confirmar } from '../lib/dialogo';

const STATUS_RAC: ActionPlanItem['status'][] = ['Pendente', 'Em Andamento', 'Concluída', 'Cancelada'];
const STATUS_MUDANCA = ['Não iniciado', 'Em andamento', 'Concluído', 'Atrasado'];

type Origem = 'rac' | 'mudanca';
type Aba = 'todos' | Origem;

interface PlanoItem {
  key: string;
  origem: Origem;
  acao: string;
  responsavel: string;
  /** E-mail do responsável, quando informado */
  email?: string;
  setor: string;
  prazo: string; // AAAA-MM-DD
  status: string;
  concluido: boolean;
  /** Ex.: "RAC FIN_01_2026" ou "GM_01_2026" */
  referencia: string;
  /** Problema da RAC ou título da mudança */
  titulo: string;
  onOpen?: () => void;
  opcoesStatus: string[];
  mudarStatus: (status: string) => Promise<void>;
}

interface ActionPlansProps {
  currentUser: Usuario;
  userProfile: Perfil | undefined;
  /** RACs que o usuário pode ver */
  racList: RAC[];
  onSelectRac: (id: string) => void;
  /** Grava o novo status de uma ação da RAC */
  onRacAcaoStatus: (racId: string, acaoId: string, status: ActionPlanItem['status']) => Promise<void>;
  onBack: () => void;                  
}

const norm = (s: string | undefined) => (s || '').trim().toLocaleLowerCase('pt-BR');
const hoje = () => new Date().toISOString().split('T')[0];
const fmtData = (d: string) => (d ? new Date(d + 'T00:00').toLocaleDateString('pt-BR') : '—');

const statusCls = (item: PlanoItem) => {
  if (/cancelad/i.test(item.status)) return 'bg-slate-100 text-slate-500 ring-slate-200';
  if (item.concluido) return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  if (/atrasad/i.test(item.status)) return 'bg-rose-50 text-rose-700 ring-rose-200';
  if (/andamento/i.test(item.status)) return 'bg-sky-50 text-sky-700 ring-sky-200';
  return 'bg-slate-100 text-slate-600 ring-slate-200';
};

export default function ActionPlans({ currentUser, userProfile, racList, onSelectRac, onRacAcaoStatus, onBack }: ActionPlansProps) {
  const [aba, setAba] = useState<Aba>('todos');
  const [busca, setBusca] = useState('');
  const [mocs, setMocs] = useState<SgiRecord[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  // Administrador SGI escolhe o setor; os demais veem só o próprio
  const isSgiAdmin = userProfile?.isSgiAdmin ?? userProfile?.id === 'perfil-sgi';
  const meuSetor = currentUser.setor || '';
  const [setorFiltro, setSetorFiltro] = useState<string>(meuSetor || 'todos');

  useEffect(() => {
    let ativo = true;
    db.fetchSgiRecords()
      .then(list => ativo && setMocs(normalizeSgiRecords(list).filter(r => r.module === 'mudanca' && r.moc)))
      .catch(() => ativo && setErro('Não foi possível carregar os planos da Gestão de Mudança.'))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, []);

  // Quem pode alterar o status: SGI e perfis com edição (o perfil só de leitura apenas consulta)
  const podeAlterar = isSgiAdmin || (userProfile?.canEditRac ?? false);
  const [salvando, setSalvando] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');

  const mudarStatusMudanca = async (reg: SgiRecord, indice: number, acao: string, status: string) => {
    let etapaAnterior = '';
    const novo = await db.alterarRegistroSgi(reg.id, atual => {
      if (!atual.moc) throw new Error('Esta mudança não tem cronograma.');
      // O cronograma pode ter sido editado enquanto a tela estava aberta
      const i = atual.moc.cronograma[indice]?.acao === acao ? indice : atual.moc.cronograma.findIndex(c => c.acao === acao);
      if (i < 0) throw new Error('Esta ação foi alterada ou removida da mudança. Atualize a página.');
      etapaAnterior = atual.status;
      const moc = { ...atual.moc, cronograma: atual.moc.cronograma.map((c, k) => (k === i ? { ...c, status } : c)) };
      return { ...atual, moc, status: etapaAposAlteracao(atual.status, atual.moc, moc) };
    });
    setMocs(list => list.map(r => (r.id === novo.id ? novo : r)));
    if (novo.status !== etapaAnterior) setAviso(`A mudança "${novo.moc?.titulo || novo.title}" foi para ${novo.status}.`);
  };

  const alterarStatus = async (item: PlanoItem, status: string) => {
    setSalvando(item.key);
    setAviso('');
    try {
      await item.mudarStatus(status);
    } catch (e) {
      console.error(e);
      avisarErro(e, 'Não foi possível alterar o status da ação.');
    } finally {
      setSalvando(null);
    }
  };

  // Lembrete por e-mail aos responsáveis (todos os setores, RAC e Gestão de Mudança)
  const [lembrando, setLembrando] = useState(false);
  const enviarLembrete = async () => {
    setLembrando(true);
    try {
      const { pessoas, semEmail } = await db.consultarLembretes();
      const avisoSemEmail = semEmail
        ? `\n\n${semEmail === 1 ? '1 ação pendente está sem e-mail válido do responsável e fica' : `${semEmail} ações pendentes estão sem e-mail válido do responsável e ficam`} sem lembrete.`
        : '';
      if (!pessoas.length) {
        await avisar(`Nenhum lembrete para enviar.${avisoSemEmail}`, { titulo: 'Enviar lembrete' });
        return;
      }
      const lista = pessoas.slice(0, 8).map(p => `• ${p.email} (${p.total})`).join('\n');
      const resto = pessoas.length > 8 ? `\n... e mais ${pessoas.length - 8}` : '';
      const ok = await confirmar(
        `Cada responsável recebe um e-mail com as próprias ações pendentes, de todos os setores:\n\n${lista}${resto}${avisoSemEmail}`,
        { titulo: `Enviar lembrete para ${pessoas.length} ${pessoas.length === 1 ? 'pessoa' : 'pessoas'}?`, botao: 'Enviar lembrete', tipo: 'info' }
      );
      if (!ok) return;
      const r = await db.enviarLembretes();
      await avisar(
        `${r.enviados === 1 ? '1 lembrete enviado' : `${r.enviados} lembretes enviados`}.${r.falhas.length ? `\n\nNão foi possível enviar para:\n${r.falhas.join('\n')}` : ''}`,
        { tipo: r.falhas.length ? 'atencao' : 'sucesso', titulo: r.falhas.length ? 'Alguns lembretes não saíram' : 'Lembretes enviados' }
      );
    } catch (e) {
      avisarErro(e, 'Não foi possível enviar os lembretes.');
    } finally {
      setLembrando(false);
    }
  };

  // Junta as ações das RACs (Plano de Ação) e das mudanças (Cronograma)
  const todos = useMemo<PlanoItem[]>(() => {
    const itens: PlanoItem[] = [];

    racList.forEach(rac =>
      rac.actionPlan.forEach(a => {
        if (!a.action?.trim()) return;
        itens.push({
          key: `rac-${rac.id}-${a.id}`,
          origem: 'rac',
          acao: a.action,
          responsavel: a.responsible,
          email: a.responsibleEmail,
          setor: rac.sector,
          prazo: a.deadline,
          status: a.status,
          concluido: a.status === 'Concluída' || a.status === 'Cancelada',
          referencia: `RAC ${rac.controlCode}`,
          titulo: rac.problemDescription,
          onOpen: () => onSelectRac(rac.id),
          opcoesStatus: STATUS_RAC,
          mudarStatus: s => onRacAcaoStatus(rac.id, a.id, s as ActionPlanItem['status'])
        });
      })
    );

    mocs
      .forEach(r =>
        r.moc!.cronograma.forEach((c, i) => {
          if (!c.acao?.trim()) return;
          itens.push({
            key: `moc-${r.id}-${i}`,
            origem: 'mudanca',
            acao: c.acao,
            responsavel: c.responsavel,
            email: c.email,
            setor: r.moc!.setor,
            prazo: c.prazo,
            status: c.status || 'Não iniciado',
            concluido: acaoConcluida(c.status),
            referencia: r.moc!.numeroControle ? (/^GM/i.test(r.moc!.numeroControle.trim()) ? r.moc!.numeroControle.trim() : `GM_${r.moc!.numeroControle.trim()}`) : 'Gestão de Mudança',
            titulo: r.moc!.titulo || r.title,
            opcoesStatus: STATUS_MUDANCA,
            mudarStatus: s => mudarStatusMudanca(r, i, c.acao, s)
          });
        })
      );

    // Abertos primeiro, pelo prazo mais próximo; concluídos no fim
    return itens.sort((a, b) => {
      if (a.concluido !== b.concluido) return a.concluido ? 1 : -1;
      return (a.prazo || '9999').localeCompare(b.prazo || '9999');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [racList, mocs]);

  const setoresDisponiveis = useMemo(
    () => Array.from(new Set<string>(todos.map(i => i.setor).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [todos]
  );

  // Além do setor, cada pessoa vê as ações em que é a responsável (pelo e-mail)
  const souResponsavel = (i: PlanoItem) => !!i.email && norm(i.email) === norm(currentUser.email);
  const doSetor = todos.filter(i => {
    if (isSgiAdmin) return setorFiltro === 'todos' || norm(i.setor) === norm(setorFiltro);
    return souResponsavel(i) || (!!meuSetor && norm(i.setor) === norm(meuSetor));
  });
  const termo = norm(busca);
  const buscados = termo
    ? doSetor.filter(i => [i.acao, i.responsavel, i.email, i.referencia, i.titulo].some(v => norm(v).includes(termo)))
    : doSetor;
  const visiveis = aba === 'todos' ? buscados : buscados.filter(i => i.origem === aba);

  const conta = (o?: Origem) => (o ? buscados.filter(i => i.origem === o).length : buscados.length);
  const abas = [
    { id: 'todos' as const, label: `Todos os Planos de Ação (${conta()})`, icon: ListChecks },
    { id: 'rac' as const, label: `RAC (${conta('rac')})`, icon: AlertTriangle },
    { id: 'mudanca' as const, label: `Gestão de Mudança (${conta('mudanca')})`, icon: RefreshCw }
  ];

  const hojeStr = hoje();
  const semSetor = !isSgiAdmin && !meuSetor && doSetor.length === 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6" id="action-plans">
      <PageHeader
        icon={ListChecks}
        title="Planos de Ação"
        caption={isSgiAdmin ? 'SGIntegra' : meuSetor ? `Setor ${meuSetor}` : 'SGIntegra'}
        onBack={onBack}
        actions={
          isSgiAdmin ? (
            <button
              type="button"
              onClick={enviarLembrete}
              disabled={lembrando}
              title="Enviar e-mail aos responsáveis por ações pendentes, de todos os setores"
              className="inline-flex items-center gap-1.5 bg-white hover:bg-[color:var(--brand)]/[0.04] text-slate-800 border border-slate-200 hover:border-[color:var(--brand-fg)]/40 text-sm font-semibold px-3.5 py-1.5 rounded-xl cursor-pointer transition-all disabled:opacity-50 disabled:cursor-wait"
            >
              <BellRing className="h-4 w-4 text-[color:var(--brand-fg)]" />
              {lembrando ? 'Aguarde...' : 'Enviar lembrete'}
            </button>
          ) : undefined
        }
      />

      {semSetor ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-800">Seu usuário ainda não tem setor cadastrado.</p>
          <p className="text-xs text-slate-500">Os planos de ação são mostrados pelo setor. Peça à equipe de SGI para informar o seu setor em Manutenção.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={busca}
                onChange={e => setBusca(e.target.value)}
                placeholder="Buscar por ação, responsável ou registro..."
                className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--brand-fg)]/20 focus:border-[color:var(--brand-fg)]/40"
              />
            </div>
            {isSgiAdmin && (
              <select
                value={setorFiltro}
                onChange={e => setSetorFiltro(e.target.value)}
                className="md:w-64 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-[color:var(--brand-fg)]/20"
                aria-label="Filtrar por setor"
              >
                <option value="todos">Todos os setores</option>
                {Array.from(new Set([meuSetor, ...setoresDisponiveis].filter(Boolean))).map(s => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            )}
          </div>

          <UnderlineTabs tabs={abas} active={aba} onChange={setAba} layoutId="action-plans-tabs" idPrefix="tab-planos-" />

          {erro && <p className="text-xs font-semibold text-rose-600">{erro}</p>}

          {aviso && (
            <p role="status" className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-2.5 text-sm font-medium">
              {aviso}
            </p>
          )}

          {carregando && todos.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">Carregando planos de ação...</p>
          ) : visiveis.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">Nenhum plano de ação encontrado.</p>
              <p className="text-xs text-slate-500 mt-1">
                {busca ? 'Tente outra busca.' : 'Quando uma RAC ou Gestão de Mudança tiver ações para este setor, elas aparecem aqui.'}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              {/* Cabeçalho das colunas (telas largas) */}
              <div className="hidden lg:grid grid-cols-[minmax(0,1fr)_170px_170px_110px_130px] gap-4 px-5 py-2.5 bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                <span>Plano de ação</span>
                <span>Responsável</span>
                <span>Setor</span>
                <span>Prazo</span>
                <span>Status</span>
              </div>
              <ul className="divide-y divide-slate-100">
                {visiveis.map(item => {
                  const atrasado = !item.concluido && !!item.prazo && item.prazo < hojeStr;
                  // Prazo vencido sem conclusão: aviso abaixo do status
                  const avisoAtraso = atrasado && !/atrasad/i.test(item.status);
                  return (
                    <li key={item.key}>
                      <div
                        onClick={item.onOpen}
                        className={`w-full text-left grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_170px_170px_110px_130px] gap-x-4 gap-y-2 px-5 py-4 items-center ${
                          item.onOpen ? 'hover:bg-slate-50 cursor-pointer group' : ''
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <p className={`text-sm font-semibold leading-snug ${item.concluido ? 'text-slate-500' : 'text-slate-900'}`}>
                            {item.onOpen ? (
                              <button
                                type="button"
                                title="Abrir a RAC"
                                className="text-left cursor-pointer"
                                onClick={e => {
                                  e.stopPropagation();
                                  item.onOpen?.();
                                }}
                              >
                                {item.acao}
                              </button>
                            ) : (
                              item.acao
                            )}
                          </p>
                          <p className="flex items-center gap-2 text-[11px] text-slate-500 min-w-0">
                            <span
                              className={`shrink-0 inline-flex items-center gap-1 font-bold px-1.5 py-0.5 rounded-md ${
                                item.origem === 'rac' ? 'bg-amber-50 text-amber-700' : 'bg-cyan-50 text-cyan-700'
                              }`}
                            >
                              {item.origem === 'rac' ? <AlertTriangle className="h-3 w-3" /> : <RefreshCw className="h-3 w-3" />}
                              {item.referencia}
                            </span>
                            <span className="truncate">
                              {item.titulo}
                            </span>
                            {item.onOpen && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-[color:var(--brand-fg)] lg:hidden" />}
                          </p>
                        </div>
                        <Info label="Responsável" value={item.responsavel || '—'} detalhe={item.email} />
                        <Info label="Setor" value={item.setor || '—'} />
                        <Info label="Prazo" value={fmtData(item.prazo)} className={atrasado ? 'text-rose-600 font-semibold' : ''} />
                        <div className="flex items-center gap-2 lg:block" onClick={e => podeAlterar && e.stopPropagation()}>
                          <span className="lg:hidden text-[11px] font-semibold text-slate-400 w-24 shrink-0">Status</span>
                          {podeAlterar ? (
                            <select
                              value={item.status}
                              disabled={salvando !== null}
                              onChange={e => alterarStatus(item, e.target.value)}
                              aria-label={`Status da ação: ${item.acao}`}
                              title="Alterar o status da ação"
                              className={`text-[11px] font-semibold px-2 py-1 rounded-full ring-1 cursor-pointer focus:outline-none focus:ring-2 disabled:cursor-wait ${salvando === item.key ? 'opacity-50' : ''} ${statusCls(item)}`}
                            >
                              {(item.opcoesStatus.includes(item.status) ? item.opcoesStatus : [item.status, ...item.opcoesStatus]).map(s => (
                                <option key={s} value={s} className="bg-white text-slate-800">
                                  {s}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full ring-1 whitespace-nowrap ${statusCls(item)}`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                              {item.status}
                            </span>
                          )}
                          {avisoAtraso && <span className="lg:block lg:mt-1 text-[11px] font-bold text-rose-600">Atrasado</span>}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Valor de uma coluna; no celular mostra o nome da coluna ao lado */
const Info = ({ label, value, detalhe, className = '' }: { label: string; value: string; detalhe?: string; className?: string }) => (
  <div className="flex items-center gap-2 lg:block min-w-0">
    <span className="lg:hidden text-[11px] font-semibold text-slate-400 w-24 shrink-0">{label}</span>
    <div className="min-w-0">
      <span className={`text-sm text-slate-700 truncate block ${className}`} title={value}>
        {value}
      </span>
      {detalhe && (
        <span className="text-[11px] text-slate-400 truncate block" title={detalhe}>
          {detalhe}
        </span>
      )}
    </div>
  </div>
);
