import React, { useState } from 'react';
import { Obra, Perfil, Usuario } from '../types';
import { SECTORS } from '../data/mockData';
import { 
  Building, 
  Users, 
  ShieldAlert, 
  Plus, 
  Trash2, 
  Edit2, 
  Save, 
  X, 
  Check, 
  Sliders, 
  ShieldCheck,
  AlertTriangle,
  Mail,
  ArrowLeft
} from 'lucide-react';
import EmailConfigTab from './EmailConfigTab';
import UnderlineTabs from './UnderlineTabs';
import PageHeader from './PageHeader';

interface MaintenanceProps {
  obras: Obra[];
  usuarios: Usuario[];
  perfis: Perfil[];
  setObras: (obras: Obra[]) => void;
  setUsuarios: (usuarios: Usuario[]) => void;
  setPerfis: (perfis: Perfil[]) => void;
  currentUser: Usuario;
  onClose: () => void;
}

export default function Maintenance({
  obras,
  usuarios,
  perfis,
  setObras,
  setUsuarios,
  setPerfis,
  currentUser,
  onClose
}: MaintenanceProps) {
  const [activeTab, setActiveTab] = useState<'obras' | 'usuarios' | 'perfis' | 'email'>('obras');

  // Fields for adding new items
  const [newObra, setNewObra] = useState({ name: '', code: '', location: '' });
  const [editingObraId, setEditingObraId] = useState<string | null>(null);
  const [editingObraData, setEditingObraData] = useState({ name: '', code: '', location: '' });

  const [newUsuario, setNewUsuario] = useState({ name: '', username: '', email: '', password: '', status: 'Active', perfilId: '', obraId: '', setor: '' });
  const [editingUsuarioId, setEditingUsuarioId] = useState<string | null>(null);
  const [editingUsuarioData, setEditingUsuarioData] = useState({ name: '', username: '', email: '', password: '', perfilId: '', obraId: '', setor: '' });

  const [newPerfil, setNewPerfil] = useState({
    name: '',
    canViewAllObras: false,
    canCreateRac: false,
    canEditRac: false,
    canDeleteRac: false,
    canVerifyEfficacy: false,
    canAccessMaintenance: false,
    isSgiAdmin: false
  });
  const [editingPerfilId, setEditingPerfilId] = useState<string | null>(null);
  const [editingPerfilData, setEditingPerfilData] = useState<Partial<Perfil>>({});

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // ---------- Solicitações de acesso SGI (autocadastro com setor SGI) ----------
  const myPerfil = perfis.find(p => p.id === currentUser.perfilId);
  const isSgiAdmin = myPerfil?.isSgiAdmin ?? currentUser.perfilId === 'perfil-sgi';
  const pendentes = usuarios.filter(u => u.status === 'pendente');

  const aprovarAcesso = (u: Usuario) => {
    if (!confirm(`Aprovar ${u.name} (${u.email}) como Administrador SGI?`)) return;
    setUsuarios(usuarios.map(x => (x.id === u.id ? { ...x, status: 'ativo', perfilId: 'perfil-sgi', obraId: 'all' } : x)));
    showFeedback(`${u.name} aprovado como Administrador SGI.`);
  };

  const recusarAcesso = (u: Usuario) => {
    if (!confirm(`Recusar o pedido de acesso de ${u.name} (${u.email})?`)) return;
    setUsuarios(usuarios.map(x => (x.id === u.id ? { ...x, status: 'recusado' } : x)));
    showFeedback(`Pedido de ${u.name} recusado.`);
  };

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  // --- Obras Handlers ---
  const handleAddObra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newObra.name || !newObra.code) {
      showFeedback('Por favor, defina o nome e código da obra.', 'error');
      return;
    }
    const id = `obra-${Date.now()}`;
    const entry: Obra = {
      id,
      name: newObra.name,
      code: newObra.code.toUpperCase(),
      location: newObra.location
    };
    setObras([...obras, entry]);
    setNewObra({ name: '', code: '', location: '' });
    showFeedback('Obra cadastrada com sucesso!');
  };

  const handleStartEditObra = (ob: Obra) => {
    setEditingObraId(ob.id);
    setEditingObraData({ name: ob.name, code: ob.code, location: ob.location || '' });
  };

  const handleSaveObra = (id: string) => {
    if (!editingObraData.name || !editingObraData.code) {
      showFeedback('Nome e código são obrigatórios.', 'error');
      return;
    }
    setObras(obras.map(o => o.id === id ? { ...o, ...editingObraData } : o));
    setEditingObraId(null);
    showFeedback('Obra atualizada.');
  };

  const handleDeleteObra = (id: string) => {
    if (obras.length <= 1) {
      showFeedback('O sistema precisa de no mínimo 1 obra configurada.', 'error');
      return;
    }
    const linkedUsers = usuarios.filter(u => u.obraId === id);
    if (linkedUsers.length > 0) {
      showFeedback(`Não é possível excluir esta obra, pois existem ${linkedUsers.length} usuários vinculados a ela.`, 'error');
      return;
    }
    if (confirm('Tem certeza que deseja excluir esta Obra/Filial?')) {
      setObras(obras.filter(o => o.id !== id));
      showFeedback('Obra excluída.');
    }
  };

  // --- Users Handlers ---
  const handleAddUsuario = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = newUsuario.email.trim().toLowerCase();
    if (!newUsuario.name || !normalizedEmail || !newUsuario.perfilId || !newUsuario.obraId) {
      showFeedback('Faltam dados obrigatórios para criar o usuário.', 'error');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalizedEmail)) {
      showFeedback('Informe um e-mail válido.', 'error');
      return;
    }

    // E-mail é o login: não pode repetir
    if (usuarios.some(u => (u.email || '').toLowerCase() === normalizedEmail)) {
      showFeedback('Este e-mail já está cadastrado no sistema.', 'error');
      return;
    }

    const id = `usr-${Date.now()}`;
    const user: Usuario = {
      id,
      name: newUsuario.name,
      username: normalizedEmail.split('@')[0],
      email: normalizedEmail,
      perfilId: newUsuario.perfilId,
      obraId: newUsuario.obraId,
      setor: newUsuario.setor || undefined
    };

    setUsuarios([...usuarios, user]);
    setNewUsuario({ name: '', username: '', email: '', password: '', status: 'Active', perfilId: '', obraId: '', setor: '' });
    showFeedback('Usuário cadastrado com sucesso!');
  };

  const handleStartEditUsuario = (u: Usuario) => {
    setEditingUsuarioId(u.id);
    setEditingUsuarioData({
      name: u.name,
      username: u.username,
      email: u.email || `${u.username}@aclf.com.br`,
      password: '',
      perfilId: u.perfilId,
      obraId: u.obraId,
      setor: u.setor || ''
    });
  };

  const handleSaveUsuario = (id: string) => {
    const normalizedEmail = (editingUsuarioData.email || '').trim().toLowerCase();
    if (!editingUsuarioData.name || !normalizedEmail || !editingUsuarioData.perfilId || !editingUsuarioData.obraId) {
      showFeedback('Preencha os campos obrigatórios do usuário.', 'error');
      return;
    }
    // E-mail é o login: não pode repetir
    if (usuarios.some(u => u.id !== id && (u.email || '').toLowerCase() === normalizedEmail)) {
      showFeedback('Este e-mail já está em uso por outro usuário.', 'error');
      return;
    }

    setUsuarios(usuarios.map(u => u.id === id ? { 
      ...u, 
      ...editingUsuarioData,
      setor: editingUsuarioData.setor || undefined,
      email: normalizedEmail
    } : u));
    setEditingUsuarioId(null);
    showFeedback('Informações do usuário atualizadas com sucesso.');
  };

  const handleDeleteUsuario = (id: string) => {
    if (id === currentUser.id) {
      showFeedback('Erro: Você não pode excluir a sua própria conta ativa em uso!', 'error');
      return;
    }
    if (confirm('Deseja realmente remover este usuário do sistema?')) {
      setUsuarios(usuarios.filter(u => u.id !== id));
      showFeedback('Usuário removido.');
    }
  };

  // --- Profiles Handlers ---
  const handleAddPerfil = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPerfil.name) {
      showFeedback('Nome do perfil é obrigatório.', 'error');
      return;
    }
    const id = `perfil-${Date.now()}`;
    const entry: Perfil = {
      id,
      name: newPerfil.name,
      canViewAllObras: newPerfil.canViewAllObras,
      canCreateRac: newPerfil.canCreateRac,
      canEditRac: newPerfil.canEditRac,
      canDeleteRac: newPerfil.canDeleteRac,
      canVerifyEfficacy: newPerfil.canVerifyEfficacy,
      canAccessMaintenance: newPerfil.canAccessMaintenance,
      isSgiAdmin: newPerfil.isSgiAdmin
    };
    setPerfis([...perfis, entry]);
    setNewPerfil({
      name: '',
      canViewAllObras: false,
      canCreateRac: false,
      canEditRac: false,
      canDeleteRac: false,
      canVerifyEfficacy: false,
      canAccessMaintenance: false,
      isSgiAdmin: false
    });
    showFeedback('Perfil cadastrado com sucesso!');
  };

  const handleStartEditPerfil = (p: Perfil) => {
    setEditingPerfilId(p.id);
    setEditingPerfilData(p);
  };

  const handleSavePerfil = (id: string) => {
    if (!editingPerfilData.name) {
      showFeedback('Nome do perfil é obrigatório.', 'error');
      return;
    }
    setPerfis(perfis.map(p => p.id === id ? { ...p, ...editingPerfilData } as Perfil : p));
    setEditingPerfilId(null);
    showFeedback('Perfil e permissões salvas.');
  };

  const handleDeletePerfil = (id: string) => {
    const linkedUsers = usuarios.filter(u => u.perfilId === id);
    if (linkedUsers.length > 0) {
      showFeedback(`Não é possível excluir o perfil. Existem ${linkedUsers.length} usuários fazendo uso dele.`, 'error');
      return;
    }
    if (confirm('Isso excluirá permanentemente o perfil. Deseja prosseguir?')) {
      setPerfis(perfis.filter(p => p.id !== id));
      showFeedback('Perfil excluído.');
    }
  };

  return (
    <div id="maintenance-panel" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* Header and Back Button */}
      <PageHeader icon={Sliders} title="Manutenção" onBack={onClose} />

      {feedback && (
        <div className={`px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2 animate-fadeIn ${
          feedback.type === 'error' ? 'bg-rose-50 ring-1 ring-rose-200 text-rose-800' : 'bg-emerald-50 ring-1 ring-emerald-200 text-emerald-800'
        }`}>
          {feedback.type === 'error' ? <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" /> : <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Solicitações de acesso como SGI (somente quem é do SGI vê e aprova) */}
      {isSgiAdmin && pendentes.length > 0 && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-5 space-y-3" id="sgi-access-requests">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <ShieldAlert className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h2 className="text-[15px] font-bold text-slate-900 leading-tight">
                Solicitações de acesso SGI
                <span className="ml-2 rounded-full bg-amber-500 text-white text-[11px] font-bold px-2 py-0.5 align-middle">{pendentes.length}</span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">Pessoas que criaram conta informando o setor SGI e aguardam aprovação como administrador.</p>
            </div>
          </div>
          <div className="divide-y divide-amber-100 bg-white rounded-xl border border-amber-100">
            {pendentes.map(u => (
              <div key={u.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{u.name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {u.email} • Setor: <strong className="text-slate-700">{u.setor || 'SGI'}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => recusarAcesso(u)}
                    className="px-3 py-1.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl cursor-pointer transition-colors"
                  >
                    Recusar
                  </button>
                  <button
                    type="button"
                    onClick={() => aprovarAcesso(u)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-semibold text-white bg-[#1b4324] hover:bg-[#245a30] rounded-xl shadow-sm cursor-pointer transition-colors"
                  >
                    <Check className="h-4 w-4" />
                    Aprovar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Primary Tab Bar — sublinhado verde que desliza entre as abas */}
      <UnderlineTabs
        layoutId="maintenance-tab-underline"
        idPrefix="btn-tab-"
        active={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'obras', label: 'Obras (Filiais)', icon: Building },
          { id: 'usuarios', label: 'Usuários', icon: Users },
          { id: 'perfis', label: 'Perfis & Acessos', icon: ShieldAlert },
          { id: 'email', label: 'Configuração de e-mail', icon: Mail }
        ]}
      />

      {/* TAB 1: OBRAS */}
      {activeTab === 'obras' && (
        <div id="tab-content-obras" className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form Create Obra */}
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-4 h-fit">
            <h2 className="text-[15px] font-bold text-slate-900 border-b border-slate-100 pb-3">Cadastrar Nova Obra (Filial)</h2>
            <form onSubmit={handleAddObra} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1.5">Nome Fantasia da Obra</label>
                <input
                  type="text"
                  value={newObra.name}
                  onChange={(e) => setNewObra({ ...newObra, name: e.target.value })}
                  placeholder="Ex: Belém Boulevard"
                  className="w-full text-sm border border-slate-200 px-3 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1b4324]/20 focus:border-[#1b4324]/50 focus:bg-white bg-slate-50 transition-all font-medium"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1.5">Código de Cadastro</label>
                  <input
                    type="text"
                    value={newObra.code}
                    onChange={(e) => setNewObra({ ...newObra, code: e.target.value })}
                    placeholder="Ex: OBR-BB"
                    className="w-full text-sm border border-slate-200 px-3 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1b4324]/20 focus:border-[#1b4324]/50 focus:bg-white bg-slate-50 transition-all font-bold uppercase font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1.5">Cidade / Regional</label>
                  <input
                    type="text"
                    value={newObra.location}
                    onChange={(e) => setNewObra({ ...newObra, location: e.target.value })}
                    placeholder="Ex: Belém - PA"
                    className="w-full text-sm border border-slate-200 px-3 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1b4324]/20 focus:border-[#1b4324]/50 focus:bg-white bg-slate-50 transition-all font-medium"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="cursor-pointer bg-[#1b4324] hover:bg-[#245a30] text-white w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 shadow-sm hover:shadow transition-all"
              >
                <Plus className="h-4 w-4" />
                <span>Adicionar Obra</span>
              </button>
            </form>
          </div>

          {/* Obras Directory */}
          <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-6 space-y-4">
            <h2 className="text-[15px] font-bold text-slate-900">Diretório de Obras e Filiais Cadastradas</h2>
            <div className="border border-slate-200/80 rounded-xl divide-y divide-slate-100 overflow-hidden">
              {obras.map((ob) => {
                const isEditing = editingObraId === ob.id;
                return (
                  <div key={ob.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-slate-50/50">
                    {isEditing ? (
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={editingObraData.name}
                          onChange={(e) => setEditingObraData({ ...editingObraData, name: e.target.value })}
                          className="text-xs border border-slate-300 p-1.5 rounded font-bold"
                          placeholder="Nome da Obra"
                        />
                        <input
                          type="text"
                          value={editingObraData.code}
                          onChange={(e) => setEditingObraData({ ...editingObraData, code: e.target.value })}
                          className="text-xs border border-slate-300 p-1.5 rounded font-mono font-bold uppercase"
                          placeholder="Código"
                        />
                        <input
                          type="text"
                          value={editingObraData.location}
                          onChange={(e) => setEditingObraData({ ...editingObraData, location: e.target.value })}
                          className="text-xs border border-slate-300 p-1.5 rounded"
                          placeholder="Cidade/Estado"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 bg-slate-100 border border-slate-200 text-slate-800 rounded leading-none">
                            {ob.code}
                          </span>
                          <h4 className="text-sm font-bold text-slate-900">{ob.name}</h4>
                        </div>
                        <p className="text-xs text-slate-500 font-medium">Localização: {ob.location || 'Não especificada'}</p>
                      </div>
                    )}

                    <div className="flex items-center space-x-1.5 self-end sm:self-auto">
                      {isEditing ? (
                        <>
                          <button
                            onClick={() => handleSaveObra(ob.id)}
                            className="bg-emerald-600 text-white p-2 rounded hover:bg-emerald-700 transition"
                            title="Salvar Alterações"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setEditingObraId(null)}
                            className="bg-slate-200 text-slate-700 p-2 rounded hover:bg-slate-300 transition"
                            title="Cancelar"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => handleStartEditObra(ob)}
                            className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded transition"
                            title="Editar Obra"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteObra(ob.id)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                            title="Excluir Obra"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USUARIOS */}
      {activeTab === 'usuarios' && (
        <div id="tab-content-usuarios" className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fadeIn">
          {/* Form Create User */}
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-4 h-fit">
            <h2 className="text-[15px] font-bold text-slate-900 border-b border-slate-100 pb-3">Cadastrar Colaborador</h2>
            <form onSubmit={handleAddUsuario} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1.5">Nome Completo</label>
                <input
                  type="text"
                  value={newUsuario.name}
                  onChange={(e) => setNewUsuario({ ...newUsuario, name: e.target.value })}
                  placeholder="Nome do colaborador"
                  className="w-full text-sm border border-slate-200 px-3 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1b4324]/20 focus:border-[#1b4324]/50 focus:bg-white bg-slate-50 transition-all font-medium"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1.5">E-mail (login)</label>
                <div className="relative">
                  <input
                    type="email"
                    value={newUsuario.email}
                    onChange={(e) => setNewUsuario({ ...newUsuario, email: e.target.value })}
                    placeholder="Ex: nome@aclf.com.br"
                    className="w-full text-sm border border-slate-200 px-3 py-2.5 pl-9 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1b4324]/20 focus:border-[#1b4324]/50 focus:bg-white bg-slate-50 transition-all font-medium"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                  A pessoa entra com este e-mail e a senha da conta dela no Supabase (a mesma dos outros sistemas do setor).
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1.5">Setor</label>
                <select
                  value={newUsuario.setor}
                  onChange={(e) => setNewUsuario({ ...newUsuario, setor: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2.5 rounded focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white font-medium"
                >
                  <option value="">Selecione o Setor...</option>
                  {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1.5">Perfil de Permissões</label>
                <select
                  value={newUsuario.perfilId}
                  onChange={(e) => setNewUsuario({ ...newUsuario, perfilId: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2.5 rounded focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white font-medium"
                >
                  <option value="">Selecione o Perfil...</option>
                  {perfis.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1.5">Obra / Filial de Lotação</label>
                <select
                  value={newUsuario.obraId}
                  onChange={(e) => setNewUsuario({ ...newUsuario, obraId: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2.5 rounded focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white font-medium"
                >
                  <option value="">Selecione a Lotação...</option>
                  <option value="all">SGI (Ver todas as Obras)</option>
                  {obras.map(o => <option key={o.id} value={o.id}>{o.name} ({o.code})</option>)}
                </select>
                <p className="text-[10px] text-slate-400 mt-1 italic leading-tight">Nota: Usuários com Perfil SGI devem ser lotados em "Ver todas as Obras" para gerenciar o portfólio completo.</p>
              </div>

              <button
                type="submit"
                className="cursor-pointer bg-[#1b4324] hover:bg-[#245a30] text-white w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 shadow-sm hover:shadow transition-all pt-3"
              >
                <Plus className="h-4 w-4" />
                <span>Cadastrar Usuário</span>
              </button>
            </form>
          </div>

          {/* Users List Directory */}
          <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-6 space-y-4">
            <h2 className="text-[15px] font-bold text-slate-900">Listagem Geral de Colaboradores Vinculados</h2>
            <div className="border border-slate-200/80 rounded-xl divide-y divide-slate-100 overflow-hidden">
              {usuarios.map((usr) => {
                const isEditing = editingUsuarioId === usr.id;
                const profileObj = perfis.find(p => p.id === usr.perfilId);
                const obraObj = obras.find(o => o.id === usr.obraId);
                const userEmail = usr.email || `${usr.username}@aclf.com.br`;
                
                return (
                  <div key={usr.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors hover:bg-slate-50/50">
                    {isEditing ? (
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 pb-2 md:pb-0">
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-slate-400 font-mono">NOME COMPLETO</label>
                          <input
                            type="text"
                            value={editingUsuarioData.name}
                            onChange={(e) => setEditingUsuarioData({ ...editingUsuarioData, name: e.target.value })}
                            className="w-full text-xs border border-slate-300 p-1.5 rounded font-bold"
                          />
                        </div>
                        <div className="space-y-1 md:col-span-2">
                          <label className="text-[9px] font-bold text-slate-400 font-mono">E-MAIL (LOGIN E DISPARO DE RAC)</label>
                          <div className="relative">
                            <input
                              type="email"
                              value={editingUsuarioData.email}
                              onChange={(e) => setEditingUsuarioData({ ...editingUsuarioData, email: e.target.value })}
                              className="w-full text-xs border border-slate-300 p-1.5 pl-7 rounded font-medium text-slate-800"
                              placeholder="email.corporativo@aclf.com.br"
                            />
                            <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-slate-400 font-mono">SETOR</label>
                          <select
                            value={editingUsuarioData.setor}
                            onChange={(e) => setEditingUsuarioData({ ...editingUsuarioData, setor: e.target.value })}
                            className="w-full text-xs border border-slate-300 p-1.5 rounded"
                          >
                            <option value="">Não informado</option>
                            {editingUsuarioData.setor && !SECTORS.includes(editingUsuarioData.setor) && (
                              <option value={editingUsuarioData.setor}>{editingUsuarioData.setor}</option>
                            )}
                            {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-slate-400 font-mono">PERFIL DE PERMISSÃO</label>
                          <select
                            value={editingUsuarioData.perfilId}
                            onChange={(e) => setEditingUsuarioData({ ...editingUsuarioData, perfilId: e.target.value })}
                            className="w-full text-xs border border-slate-300 p-1.5 rounded"
                          >
                            {perfis.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-slate-400 font-mono">VINCULAR À OBRA</label>
                          <select
                            value={editingUsuarioData.obraId}
                            onChange={(e) => setEditingUsuarioData({ ...editingUsuarioData, obraId: e.target.value })}
                            className="w-full text-xs border border-slate-300 p-1.5 rounded"
                          >
                            <option value="all">SGI (Ver todas as Obras)</option>
                            {obras.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                          </select>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                          <h4 className="text-sm font-bold text-slate-900 leading-tight">{usr.name}</h4>
                          <span className="font-mono text-[9px] px-1.5 py-0.5 bg-slate-100 border border-slate-200 text-slate-500 rounded font-bold">
                            @{usr.username}
                          </span>
                          {usr.setor && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">{usr.setor}</span>
                          )}
                          {usr.status === 'pendente' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 ring-1 ring-amber-200 font-semibold">Aguardando aprovação</span>
                          )}
                          {usr.status === 'recusado' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 ring-1 ring-rose-200 font-semibold">Acesso recusado</span>
                          )}
                        </div>
                        
                        {/* Corporate Email Badge */}
                        <div className="flex items-center space-x-1.5 text-xs">
                          <div className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[#1b4324] font-medium text-[11px]">
                            <Mail className="h-3 w-3 text-[#1b4324]" />
                            <span className="font-mono">{userEmail}</span>
                          </div>
                          <span className="text-[10px] text-slate-400 hidden sm:inline">• E-mail corporativo para alertas</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium pt-0.5">
                          {profileObj ? (
                            <span className="bg-[#1b4324] text-white font-bold rounded px-1.5 py-0.5 text-[10px] leading-none uppercase tracking-wider">
                              {profileObj.name}
                            </span>
                          ) : (
                            <span className="bg-rose-50 text-rose-700 rounded px-1.5 py-0.5 text-[10px]">Sem Perfil</span>
                          )}
                          <span className="text-slate-400">•</span>
                          <span className="text-slate-600 flex items-center space-x-1">
                            <Building className="h-3 w-3 inline text-slate-400" />
                            <span>Vínculo: <strong>{usr.obraId === 'all' ? 'Ver Todas (SGI / Corporativo)' : (obraObj?.name || 'Obra Removida')}</strong></span>
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center space-x-1.5 self-end md:self-auto border-t md:border-t-0 pt-2.5 md:pt-0">
                      {isEditing ? (
                        <>
                          <button
                            onClick={() => handleSaveUsuario(usr.id)}
                            className="bg-emerald-600 text-white p-2 rounded hover:bg-emerald-700 transition"
                            title="Salvar Usuário"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setEditingUsuarioId(null)}
                            className="bg-slate-200 text-slate-700 p-2 rounded hover:bg-slate-300 transition"
                            title="Descartar"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => handleStartEditUsuario(usr)}
                            className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded transition"
                            title="Editar Dados e Perfil"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteUsuario(usr.id)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                            title="Excluir Usuário"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PERFIS E PERMISSOES GRANULARES */}
      {activeTab === 'perfis' && (
        <div id="tab-content-perfis" className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fadeIn">
          {/* Create Profile Form */}
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-4 h-fit">
            <h2 className="text-[15px] font-bold text-slate-900 border-b border-slate-100 pb-3">Novo Perfil de Permissões</h2>
            <form onSubmit={handleAddPerfil} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-500 font-mono tracking-wider block mb-1.5">Nome do Perfil Técnico</label>
                <input
                  type="text"
                  value={newPerfil.name}
                  onChange={(e) => setNewPerfil({ ...newPerfil, name: e.target.value })}
                  placeholder="Ex: Auditor Líder"
                  className="w-full text-sm border border-slate-200 px-3 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1b4324]/20 focus:border-[#1b4324]/50 focus:bg-white bg-slate-50 transition-all font-medium"
                />
              </div>

              <div className="space-y-2 border border-slate-200 rounded p-3 bg-slate-50">
                <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider mb-1">Permissões de Escopo</span>
                
                <label className="flex items-center space-x-2 cursor-pointer py-1 select-none">
                  <input
                    type="checkbox"
                    checked={newPerfil.canViewAllObras}
                    onChange={(e) => setNewPerfil({ ...newPerfil, canViewAllObras: e.target.checked })}
                    className="accent-slate-900"
                  />
                  <span className="text-xs font-semibold text-slate-700">Ver todas as obras (Escopo SGI)</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer py-1 select-none">
                  <input
                    type="checkbox"
                    checked={newPerfil.canCreateRac}
                    onChange={(e) => setNewPerfil({ ...newPerfil, canCreateRac: e.target.checked })}
                    className="accent-slate-900"
                  />
                  <span className="text-xs font-semibold text-slate-700">Criar novos RACs</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer py-1 select-none">
                  <input
                    type="checkbox"
                    checked={newPerfil.canEditRac}
                    onChange={(e) => setNewPerfil({ ...newPerfil, canEditRac: e.target.checked })}
                    className="accent-slate-900"
                  />
                  <span className="text-xs font-semibold text-slate-700">Editar registros (Plano de Ação)</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer py-1 select-none">
                  <input
                    type="checkbox"
                    checked={newPerfil.canDeleteRac}
                    onChange={(e) => setNewPerfil({ ...newPerfil, canDeleteRac: e.target.checked })}
                    className="accent-slate-900"
                  />
                  <span className="text-xs font-semibold text-slate-700">Excluir registros</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer py-1 select-none">
                  <input
                    type="checkbox"
                    checked={newPerfil.canVerifyEfficacy}
                    onChange={(e) => setNewPerfil({ ...newPerfil, canVerifyEfficacy: e.target.checked })}
                    className="accent-slate-900"
                  />
                  <span className="text-xs font-semibold text-slate-700">Chancelar eficácia (Área SGI)</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer py-1 select-none">
                  <input
                    type="checkbox"
                    checked={newPerfil.canAccessMaintenance}
                    onChange={(e) => setNewPerfil({ ...newPerfil, canAccessMaintenance: e.target.checked })}
                    className="accent-[#1b4324]"
                  />
                  <span className="text-xs font-semibold text-slate-700">Acessar Manutenção do Sistema</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer py-1 select-none">
                  <input
                    type="checkbox"
                    checked={!!newPerfil.isSgiAdmin}
                    onChange={(e) => setNewPerfil({ ...newPerfil, isSgiAdmin: e.target.checked })}
                    className="accent-[#1b4324]"
                  />
                  <span className="text-xs font-semibold text-slate-700">Visão Administrador SGI (vê todas as abas da Gestão de Mudança)</span>
                </label>
              </div>

              <button
                type="submit"
                className="cursor-pointer bg-[#1b4324] hover:bg-[#245a30] text-white w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 shadow-sm hover:shadow transition-all"
              >
                <Plus className="h-4 w-4" />
                <span>Criar Perfil</span>
              </button>
            </form>
          </div>

          {/* Granular Permission matrix for Profiles */}
          <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-6 space-y-4">
            <h2 className="text-[15px] font-bold text-slate-900">Perfis com Configurações Granulares Ativas</h2>
            <div className="border border-slate-200/80 rounded-xl divide-y divide-slate-100 overflow-hidden">
              {perfis.map((pf) => {
                const isEditing = editingPerfilId === pf.id;
                
                return (
                  <div key={pf.id} className="p-4 space-y-3 transition-colors hover:bg-slate-50/30">
                    <div className="flex items-center justify-between">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editingPerfilData.name || ''}
                          onChange={(e) => setEditingPerfilData({ ...editingPerfilData, name: e.target.value })}
                          className="text-xs border border-slate-300 p-1.5 rounded font-bold"
                        />
                      ) : (
                        <h4 className="text-[15px] font-bold text-slate-900 tracking-tight">{pf.name}</h4>
                      )}

                      <div className="flex items-center space-x-1.5">
                        {isEditing ? (
                          <>
                            <button
                              onClick={() => handleSavePerfil(pf.id)}
                              className="bg-emerald-600 text-white p-1.5 rounded hover:bg-emerald-700 transition text-[11px]"
                              title="Salvar Permissões"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingPerfilId(null)}
                              className="bg-slate-200 text-slate-700 p-1.5 rounded hover:bg-slate-300 transition text-[11px]"
                              title="Cancelar"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleStartEditPerfil(pf)}
                              className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded transition"
                              title="Modificar Permissoes"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeletePerfil(pf.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                              title="Excluir Perfil"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Permissions Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-slate-50 border border-slate-100 p-3 rounded">
                      {isEditing ? (
                        <>
                          <label className="flex items-center space-x-1.5 cursor-pointer py-0.5 select-none text-[11px]">
                            <input
                              type="checkbox"
                              checked={!!editingPerfilData.canViewAllObras}
                              onChange={(e) => setEditingPerfilData({ ...editingPerfilData, canViewAllObras: e.target.checked })}
                              className="accent-slate-900"
                            />
                            <span className="text-slate-700 font-medium">Ver tudo (SGI)</span>
                          </label>

                          <label className="flex items-center space-x-1.5 cursor-pointer py-0.5 select-none text-[11px]">
                            <input
                              type="checkbox"
                              checked={!!editingPerfilData.canCreateRac}
                              onChange={(e) => setEditingPerfilData({ ...editingPerfilData, canCreateRac: e.target.checked })}
                              className="accent-slate-900"
                            />
                            <span className="text-slate-700 font-medium">Criar RACs</span>
                          </label>

                          <label className="flex items-center space-x-1.5 cursor-pointer py-0.5 select-none text-[11px]">
                            <input
                              type="checkbox"
                              checked={!!editingPerfilData.canEditRac}
                              onChange={(e) => setEditingPerfilData({ ...editingPerfilData, canEditRac: e.target.checked })}
                              className="accent-slate-900"
                            />
                            <span className="text-slate-700 font-medium">Editar RACs</span>
                          </label>

                          <label className="flex items-center space-x-1.5 cursor-pointer py-0.5 select-none text-[11px]">
                            <input
                              type="checkbox"
                              checked={!!editingPerfilData.canDeleteRac}
                              onChange={(e) => setEditingPerfilData({ ...editingPerfilData, canDeleteRac: e.target.checked })}
                              className="accent-slate-900"
                            />
                            <span className="text-slate-700 font-medium">Excluir RACs</span>
                          </label>

                          <label className="flex items-center space-x-1.5 cursor-pointer py-0.5 select-none text-[11px]">
                            <input
                              type="checkbox"
                              checked={!!editingPerfilData.canVerifyEfficacy}
                              onChange={(e) => setEditingPerfilData({ ...editingPerfilData, canVerifyEfficacy: e.target.checked })}
                              className="accent-slate-900"
                            />
                            <span className="text-slate-700 font-medium">Verificar Eficácia</span>
                          </label>

                          <label className="flex items-center space-x-1.5 cursor-pointer py-0.5 select-none text-[11px]">
                            <input
                              type="checkbox"
                              checked={!!editingPerfilData.canAccessMaintenance}
                              onChange={(e) => setEditingPerfilData({ ...editingPerfilData, canAccessMaintenance: e.target.checked })}
                              className="accent-slate-900"
                            />
                            <span className="text-slate-700 font-medium">Manutenção</span>
                          </label>
                          <label className="flex items-center space-x-1.5 cursor-pointer py-0.5 select-none text-[11px]">
                            <input
                              type="checkbox"
                              checked={editingPerfilData.isSgiAdmin ?? editingPerfilData.id === 'perfil-sgi'}
                              onChange={(e) => setEditingPerfilData({ ...editingPerfilData, isSgiAdmin: e.target.checked })}
                              className="accent-slate-900"
                            />
                            <span className="text-slate-700 font-medium">Administrador SGI</span>
                          </label>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center space-x-1 text-[11px] font-medium text-slate-600">
                            <span className={`w-2 h-2 rounded-full inline-block ${pf.canViewAllObras ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                            <span>Ver Todas Obras: <strong>{pf.canViewAllObras ? 'Sim' : 'Não'}</strong></span>
                          </div>
                          <div className="flex items-center space-x-1 text-[11px] font-medium text-slate-600">
                            <span className={`w-2 h-2 rounded-full inline-block ${pf.canCreateRac ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                            <span>Criar RACs: <strong>{pf.canCreateRac ? 'Sim' : 'Não'}</strong></span>
                          </div>
                          <div className="flex items-center space-x-1 text-[11px] font-medium text-slate-600">
                            <span className={`w-2 h-2 rounded-full inline-block ${pf.canEditRac ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                            <span>Editar RACs: <strong>{pf.canEditRac ? 'Sim' : 'Não'}</strong></span>
                          </div>
                          <div className="flex items-center space-x-1 text-[11px] font-medium text-slate-600">
                            <span className={`w-2 h-2 rounded-full inline-block ${pf.canDeleteRac ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                            <span>Excluir RACs: <strong>{pf.canDeleteRac ? 'Sim' : 'Não'}</strong></span>
                          </div>
                          <div className="flex items-center space-x-1 text-[11px] font-medium text-slate-600">
                            <span className={`w-2 h-2 rounded-full inline-block ${pf.canVerifyEfficacy ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                            <span>Aprovar Eficácia: <strong>{pf.canVerifyEfficacy ? 'Sim' : 'Não'}</strong></span>
                          </div>
                          <div className="flex items-center space-x-1 text-[11px] font-medium text-slate-600">
                            <span className={`w-2 h-2 rounded-full inline-block ${pf.canAccessMaintenance ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                            <span>Manutenção: <strong>{pf.canAccessMaintenance ? 'Sim' : 'Não'}</strong></span>
                          </div>
                          <div className="flex items-center space-x-1 text-[11px] font-medium text-slate-600">
                            <span className={`w-2 h-2 rounded-full inline-block ${(pf.isSgiAdmin ?? pf.id === 'perfil-sgi') ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                            <span>Visão: <strong>{(pf.isSgiAdmin ?? pf.id === 'perfil-sgi') ? 'Administrador SGI' : 'Usuário Comum'}</strong></span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CONFIGURAÇÃO DE E-MAIL */}
      {activeTab === 'email' && (
        <EmailConfigTab onShowFeedback={showFeedback} />
      )}
    </div>
  );
}
