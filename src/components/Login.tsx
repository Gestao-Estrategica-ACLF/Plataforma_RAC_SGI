import React, { useState, useEffect } from 'react';
import { SECTORS } from '../data/mockData';
import logoImg from '../../img/logo_aclf_vertical_cor.png';
import logoContorno from '../../img/logo_aclf_simbolo_contorno.png';
import { 
  Lock, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Globe, 
  Building, 
  Terminal, 
  ArrowRight,
  Sparkles,
  Info,
  CheckCircle,
  FileText,
  Shield,
  Layers,
  LineChart,
  User,
  KeyRound,
  Fingerprint,
  Send,
  LockKeyhole,
  AlertTriangle,
  RefreshCw,
  GitBranch,
  BarChart3,
  Mail
} from 'lucide-react';

// Slides do carrossel com as funcionalidades da ferramenta
const FEATURE_SLIDES = [
  {
    icon: ShieldCheck,
    tag: 'Gestor RAC - SGI',
    title: 'Sempre Conectado',
    text: 'Acompanhe o status dos Registros de Análises de Causa (RAC), as ações e o desempenho das equipes da ACLF Empreendimentos. Garanta conformidade total com a Gestão da Qualidade.',
    bullets: ['Acesso por obra e perfil', 'Dados centralizados no SGI', 'Rastreabilidade completa']
  },
  {
    icon: AlertTriangle,
    tag: 'Não Conformidades',
    title: 'Relatório de Ação Corretiva',
    text: 'Abra RACs com origem, classificação e descrição do problema. Registre a análise de causa, o plano de ação com responsáveis e prazos, e a verificação de eficácia.',
    bullets: ['Análise de causa raiz', 'Plano de ação com prazos', 'Verificação de eficácia']
  },
  {
    icon: RefreshCw,
    tag: 'Mudanças',
    title: 'Gestão de Mudanças',
    text: 'Solicite alterações físicas, operacionais ou regulatórias pelo formulário. A equipe SGI acompanha cada mudança em um kanban, da abertura até a verificação de eficácia.',
    bullets: ['Abertas → Aguardando Aprovação', 'Em Execução → Concluídas', 'Aguardando Eficácia']
  },
  {
    icon: GitBranch,
    tag: 'Processos',
    title: 'Mapeamento de Processo',
    text: 'Modele o fluxo dos processos e gerencie riscos, oportunidades, indicadores de desempenho (KPIs) e ações de melhoria de cada área.',
    bullets: ['Fluxo de processo', 'Riscos e oportunidades', 'KPIs e ações de melhoria']
  },
  {
    icon: BarChart3,
    tag: 'Indicadores',
    title: 'Dashboards e Relatórios',
    text: 'Visualize indicadores por estágio, criticidade e período (mês e ano). Gere o relatório consolidado do SGI em PDF por obra ou geral.',
    bullets: ['Filtro por mês e ano', 'Resolutividade e criticidade', 'Relatório consolidado em PDF']
  },
  {
    icon: Mail,
    tag: 'Comunicação',
    title: 'Notificações e Acessos',
    text: 'Envie notificações automáticas por e-mail aos responsáveis e administre obras, usuários e perfis de permissão na área de Manutenção.',
    bullets: ['Alertas por e-mail', 'Perfis Administrador e Comum', 'Gestão de obras e usuários']
  }
];

interface LoginProps {
  /** Faz o login no Supabase Auth e carrega a sessão; lança erro com mensagem amigável */
  onLogin: (email: string, password: string) => Promise<void>;
  onForgotPassword: (email: string) => Promise<void>;
  /** Mensagem vinda do App (ex: e-mail não liberado no sistema) */
  externalError?: string | null;
  /** Cria a conta no Supabase; lança erro (ex: e-mail já existente) */
  onSignUp: (dados: { nome: string; email: string; senha: string; setor: string }) => Promise<{ precisaConfirmarEmail: boolean }>;
  onResendConfirmation: (email: string) => Promise<void>;
}

export default function Login({ onLogin, onForgotPassword, externalError, onSignUp, onResendConfirmation }: LoginProps) {
  const [resending, setResending] = useState(false);
  // ---------- Criar conta ----------
  // O link .../#criar-conta abre direto o cadastro
  const [mode, setMode] = useState<'login' | 'signup'>(() => (window.location.hash === '#criar-conta' ? 'signup' : 'login'));
  const [suNome, setSuNome] = useState('');
  const [suEmail, setSuEmail] = useState('');
  const [suSenha, setSuSenha] = useState('');
  const [suSenha2, setSuSenha2] = useState('');
  const [suSetor, setSuSetor] = useState('');
  const [suShowPw, setSuShowPw] = useState(false);
  const [suError, setSuError] = useState<string | null>(null);
  const [suSuccess, setSuSuccess] = useState<string | null>(null);
  const [suSubmitting, setSuSubmitting] = useState(false);

  const switchMode = (m: 'login' | 'signup') => {
    setMode(m);
    setSuError(null);
    setErrorMessage(null);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuError(null);
    const email = suEmail.trim().toLowerCase();
    if (!suNome.trim() || !email || !suSenha || !suSetor) {
      setSuError('Preencha nome, e-mail, senha e setor.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setSuError('Informe um e-mail válido.');
      return;
    }
    if (!email.endsWith('@aclf.com.br')) {
      setSuError('O cadastro é permitido apenas para e-mails corporativos @aclf.com.br.');
      return;
    }
    if (suSenha.length < 6) {
      setSuError('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (suSenha !== suSenha2) {
      setSuError('As senhas não conferem.');
      return;
    }
    setSuSubmitting(true);
    try {
      const { precisaConfirmarEmail } = await onSignUp({ nome: suNome, email, senha: suSenha, setor: suSetor });
      const isSgi = suSetor.toUpperCase() === 'SGI';
      setSuSuccess(
        (precisaConfirmarEmail ? `Conta criada! Enviamos um link de confirmação para ${email}. Confirme o e-mail antes de entrar. ` : 'Conta criada! ') +
          (isSgi
            ? 'Como você selecionou o setor SGI (administrador), seu acesso ficará pendente até alguém da equipe de SGI aprovar.'
            : 'Depois disso, é só entrar com seu e-mail e senha.')
      );
      setUsername(email);
      setPassword('');
      setSuNome('');
      setSuSenha('');
      setSuSenha2('');
      setSuSetor('');
      setMode('login');
    } catch (err) {
      setSuError(err instanceof Error ? err.message : 'Não foi possível criar a conta.');
    } finally {
      setSuSubmitting(false);
    }
  };
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(true);

  // Carrossel de funcionalidades
  const [slideIndex, setSlideIndex] = useState(0);
  const goToSlide = (idx: number) => setSlideIndex((idx + FEATURE_SLIDES.length) % FEATURE_SLIDES.length);

  // Troca automática a cada 5s (reinicia a contagem quando o usuário navega manualmente)
  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex(prev => (prev + 1) % FEATURE_SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slideIndex]);

  const [submitting, setSubmitting] = useState(false);
  const shownError = errorMessage || externalError || null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setErrorMessage('Por favor, digite seu e-mail e senha.');
      return;
    }
    if (!username.includes('@')) {
      setErrorMessage('Digite seu e-mail completo (ex: nome@aclf.com.br).');
      return;
    }
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await onLogin(username, password);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async () => {
    if (!username.includes('@')) {
      setErrorMessage('Digite seu e-mail no campo acima e clique novamente em "Esqueci minha senha".');
      return;
    }
    try {
      await onForgotPassword(username);
      setErrorMessage(null);
      alert(`Enviamos um link de redefinição de senha para ${username}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Não foi possível enviar o e-mail.');
    }
  };

  return (
    <div id="login-root-container" className="min-h-screen md:h-screen md:overflow-hidden bg-slate-50 flex flex-col md:flex-row leading-normal font-sans antialiased overflow-x-hidden">
      
      {/* Dynamic SVG color matrix filter to eliminate white background from JPEG logos on dark screens */}
      <svg width="0" height="0" style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden="true">
        <defs>
          <filter id="transparent-logo">
            <feColorMatrix type="matrix" values="
              1 0 0 0 0
              0 1 0 0 0
              0 0 1 0 0
              -3 -3 -3 8 0
            "/>
          </filter>
        </defs>
      </svg>
      
      {/* LEFT SIDE PANEL: CLEAN CORPORATE LOGIN FORM (WHITE BACKGROUND LIKE THE SCREENSHOT) */}
      <div className="w-full md:w-[45%] lg:w-[42%] bg-white px-6 py-6 md:px-10 lg:px-14 flex flex-col justify-center md:h-screen md:overflow-y-auto shrink-0 relative">
        {/* Top Logo / Branding Area */}
        <div className="space-y-6 w-full max-w-md mx-auto">
          <div className="flex flex-col items-center text-center">
            {/* Logo Marca Identical to the PDF Attachment */}
            <div className="flex items-center justify-center select-none font-sans w-fit mx-auto px-5 py-3 bg-slate-50/50 rounded-2xl border border-slate-100/80 transition-all duration-200 shadow-xs">
              <img src={logoImg} alt="Grupo ACLF" className={`${mode === 'signup' ? 'h-[48px]' : 'h-[64px] lg:h-[72px]'} w-auto object-contain shrink-0 max-w-full transition-all duration-300`} />
            </div>
            {/* Caption Text */}
            <p className="text-[10px] font-black tracking-[0.2em] text-[#406c3a] uppercase font-mono mt-3">
              DEPARTAMENTO DE SGI <span className="mx-1.5">•</span> CONTROLE DE QUALIDADE
            </p>
          </div>

          {/* Form wrapper */}
          <div className="space-y-4">
            
            {mode === 'login' && suSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-start gap-2.5">
                <CheckCircle className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{suSuccess}</span>
              </div>
            )}

            {mode === 'login' && shownError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs font-semibold flex items-center space-x-2.5">
                <Info className="h-4.5 w-4.5 text-red-600 shrink-0" />
                <span className="flex-1">
                  {shownError}
                  {/não confirmado/i.test(shownError) && (
                    <button
                      type="button"
                      disabled={resending}
                      onClick={async () => {
                        setResending(true);
                        try {
                          await onResendConfirmation(username);
                          setErrorMessage(null);
                          setSuSuccess(`Reenviamos o link de confirmação para ${username.trim().toLowerCase()}. Confira também o Lixo Eletrônico.`);
                        } catch (err) {
                          setErrorMessage(err instanceof Error ? err.message : 'Não foi possível reenviar.');
                        } finally {
                          setResending(false);
                        }
                      }}
                      className="block mt-1.5 font-extrabold text-red-800 underline hover:no-underline cursor-pointer disabled:opacity-50"
                    >
                      {resending ? 'Reenviando...' : 'Reenviar e-mail de confirmação'}
                    </button>
                  )}
                </span>
              </div>
            )}

            {mode === 'signup' ? (
              <form className="space-y-3" onSubmit={handleSignUp}>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">Criar conta</h2>
                  <p className="text-xs text-slate-500">Use seu e-mail corporativo @aclf.com.br.</p>
                </div>

                {suError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs font-semibold flex items-start gap-2.5">
                    <Info className="h-4.5 w-4.5 text-red-600 shrink-0 mt-0.5" />
                    <span>{suError}</span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block uppercase tracking-wider">Nome completo</label>
                  <div className="relative">
                    <User className="h-4.5 w-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={suNome}
                      onChange={e => setSuNome(e.target.value)}
                      placeholder="Seu nome"
                      autoComplete="name"
                      className="block w-full pl-11 pr-4 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-base text-slate-800 placeholder-slate-400 font-semibold focus:outline-none focus:ring-2 focus:ring-[#1b4324]/10 focus:border-[#1b4324] transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block uppercase tracking-wider">E-mail</label>
                  <div className="relative">
                    <Mail className="h-4.5 w-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      value={suEmail}
                      onChange={e => setSuEmail(e.target.value)}
                      placeholder="nome@aclf.com.br"
                      autoComplete="email"
                      className="block w-full pl-11 pr-4 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-base text-slate-800 placeholder-slate-400 font-semibold focus:outline-none focus:ring-2 focus:ring-[#1b4324]/10 focus:border-[#1b4324] transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block uppercase tracking-wider">Senha</label>
                    <div className="relative">
                      <Lock className="h-4.5 w-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={suShowPw ? 'text' : 'password'}
                        value={suSenha}
                        onChange={e => setSuSenha(e.target.value)}
                        placeholder="Mín. 6 dígitos"
                        autoComplete="new-password"
                        className="block w-full pl-11 pr-10 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-base text-slate-800 placeholder-slate-400 font-semibold focus:outline-none focus:ring-2 focus:ring-[#1b4324]/10 focus:border-[#1b4324] transition-all"
                      />
                      <button type="button" onClick={() => setSuShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer" aria-label="Mostrar senha">
                        {suShowPw ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block uppercase tracking-wider">Confirmar senha</label>
                    <input
                      type={suShowPw ? 'text' : 'password'}
                      value={suSenha2}
                      onChange={e => setSuSenha2(e.target.value)}
                      placeholder="Repita a senha"
                      autoComplete="new-password"
                      className="block w-full px-4 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-base text-slate-800 placeholder-slate-400 font-semibold focus:outline-none focus:ring-2 focus:ring-[#1b4324]/10 focus:border-[#1b4324] transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block uppercase tracking-wider">Setor</label>
                  <select
                    value={suSetor}
                    onChange={e => setSuSetor(e.target.value)}
                    className="block w-full px-4 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-base text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-[#1b4324]/10 focus:border-[#1b4324] transition-all cursor-pointer"
                  >
                    <option value="">Selecione seu setor...</option>
                    {SECTORS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  {suSetor.toUpperCase() === 'SGI' && (
                    <p className="text-xs text-amber-700 bg-amber-50 ring-1 ring-amber-200 rounded-lg px-3 py-2 mt-1.5">
                      Contas do setor SGI têm acesso de administrador e precisam ser aprovadas por alguém da equipe de SGI antes do primeiro acesso.
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={suSubmitting}
                  className="cursor-pointer w-full bg-[#1b4324] hover:bg-[#15341c] disabled:opacity-60 disabled:cursor-wait text-white py-3.5 rounded-xl text-sm font-black uppercase tracking-widest transition-all shadow-md shadow-[#1b4324]/20 flex items-center justify-center gap-2.5 mt-1"
                >
                  <User className="w-5 h-5 text-white/90" />
                  <span>{suSubmitting ? 'CRIANDO CONTA...' : 'CRIAR CONTA'}</span>
                </button>

                <p className="text-center text-sm text-slate-500">
                  Já tem conta?{' '}
                  <button type="button" onClick={() => switchMode('login')} className="font-extrabold text-[#1b4324] hover:underline cursor-pointer">
                    Entrar
                  </button>
                </p>
              </form>
            ) : (
            <form className="space-y-4" onSubmit={handleLoginSubmit}>
              {/* Field 1: E-mail Corporativo */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block uppercase tracking-wider">
                  E-mail corporativo
                </label>
                <div className="relative rounded-xl shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <span className="text-lg font-bold">@</span>
                  </div>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="nome@aclf.com.br"
                    className="block w-full pl-11 pr-4 py-3 bg-slate-50 hover:bg-slate-50/50 focus:bg-white border border-slate-200 rounded-xl text-base text-slate-850 placeholder-slate-400 font-bold focus:outline-none focus:ring-2 focus:ring-[#1b4324]/10 focus:border-[#1b4324] transition-all"
                  />
                </div>
              </div>

              {/* Field 2: Senha de Acesso */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block uppercase tracking-wider">
                  Senha de Acesso
                </label>
                <div className="relative rounded-xl shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <Lock className="h-4.5 w-4.5" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Sua senha corporativa"
                    className="block w-full pl-11 pr-11 py-3 bg-slate-50 hover:bg-slate-50/50 focus:bg-white border border-slate-200 rounded-xl text-base text-slate-850 placeholder-slate-400 font-bold focus:outline-none focus:ring-2 focus:ring-[#1b4324]/10 focus:border-[#1b4324] transition-all"
                  />
                  {/* Eye Toggle Icon exactly matching screenshot */}
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <Eye className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Remind options */}
              <div className="flex items-center justify-between text-sm pt-1">
                <label className="flex items-center space-x-2 font-bold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={() => setRememberMe(!rememberMe)}
                    className="h-5 w-5 text-[#1b4324] focus:ring-[#1b4324] border-slate-300 rounded-md"
                  />
                  <span>Lembrar-me</span>
                </label>
                <a href="#forgot" onClick={(e) => { e.preventDefault(); handleForgot(); }} className="font-extrabold text-[#1b4324] hover:underline">
                  Esqueci minha senha
                </a>
              </div>

              {/* Green ENTRAR button resembling the original corporate software trigger */}
              <button
                type="submit"
                disabled={submitting}
                className="cursor-pointer w-full bg-[#1b4324] hover:bg-[#15341c] disabled:opacity-60 disabled:cursor-wait text-white py-3.5 rounded-xl text-sm font-black uppercase tracking-widest transition-all duration-150 shadow-md shadow-[#1b4324]/20 flex items-center justify-center space-x-2.5 mt-2"
              >
                <ShieldCheck className="w-5 h-5 text-white/90" />
                <span>{submitting ? 'ENTRANDO...' : 'ENTRAR'}</span>
              </button>

              <p className="text-center text-sm text-slate-500">
                Ainda não tem conta?{' '}
                <button type="button" onClick={() => { switchMode('signup'); setSuSuccess(null); }} className="font-extrabold text-[#1b4324] hover:underline cursor-pointer">
                  Criar conta
                </button>
              </p>
            </form>
            )}

          </div>
        </div>

        {/* Footer Area */}
        <div className="text-center pt-4 border-t border-slate-100 mt-6 w-full max-w-md mx-auto">
          <p className="text-xs text-slate-450 font-bold tracking-tight">
            © 2026 Grupo ACLF <span className="mx-1">•</span> Departamento de SGI. Todos os direitos reservados.
          </p>
        </div>

      </div>

      {/* RIGHT SIDE PANEL: LUXURED MODERN BUILDING FACADE WITH LIGHT GRACEFUL GRADIENT */}
      <div 
        className="flex-1 bg-emerald-50/50 p-8 md:p-10 lg:p-12 flex flex-col justify-between relative bg-cover bg-center min-h-[400px] md:h-screen border-l border-slate-100 overflow-hidden"
        style={{ 
          backgroundImage: `linear-gradient(to bottom right, rgba(240, 253, 244, 0.95), rgba(220, 252, 231, 0.90), rgba(241, 245, 249, 0.95)), url('https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80')` 
        }}
      >
        
        {/* Marca d'água: símbolo ACLF em contorno */}
        <img
          src={logoContorno}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute right-6 bottom-24 h-[70%] max-h-[620px] w-auto object-contain opacity-25"
        />

        {/* Upper Brand Badge and System state */}
        <div className="relative z-10 flex justify-end">
          {/* SGI Online / Connected Green Light indicator */}
          <div className="inline-flex items-center space-x-2 bg-emerald-100/80 border border-emerald-200/60 px-3.5 py-1.5 rounded-full text-[10px] font-bold text-[#1b4324] uppercase tracking-widest shadow-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>SGI CONECTADO</span>
          </div>
        </div>

        {/* Center core: carrossel de funcionalidades */}
        <div
          className="relative z-10 max-w-2xl my-auto space-y-5"
          id="login-feature-carousel"
        >
          {/* Slides empilhados (grid) para manter altura estável durante a transição */}
          <div className="grid">
            {FEATURE_SLIDES.map((slide, idx) => {
              const Icon = slide.icon;
              const active = idx === slideIndex;
              return (
                <div
                  key={slide.title}
                  aria-hidden={!active}
                  className={`col-start-1 row-start-1 space-y-5 transition-[opacity,transform] duration-[1200ms] ease-in-out ${
                    active ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
                  }`}
                >
                  <div className="inline-flex items-center space-x-2 bg-white/70 border border-emerald-200 px-3 py-1.5 rounded-full text-[10px] font-black text-[#1b4324] uppercase tracking-widest shadow-xs">
                    <Icon className="w-3.5 h-3.5" />
                    <span>{slide.tag}</span>
                  </div>
                  <h1 className="text-[#1b4324] text-3xl lg:text-4xl xl:text-5xl font-black tracking-tight leading-none uppercase">
                    {slide.title}
                  </h1>
                  <p className="text-slate-700 text-sm md:text-base max-w-xl leading-relaxed font-semibold">
                    {slide.text}
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {slide.bullets.map(b => (
                      <li key={b} className="flex items-center space-x-1.5 bg-white/60 border border-emerald-100 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700">
                        <CheckCircle className="w-3.5 h-3.5 text-[#1b4324] shrink-0" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          {/* Indicadores clicáveis */}
          <div className="flex items-center pt-1">
            <div className="flex items-center space-x-2.5">
              {FEATURE_SLIDES.map((slide, idx) => (
                <button
                  key={slide.title}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  aria-label={`Ir para ${slide.title}`}
                  className={`h-2.5 rounded-full transition-all duration-700 ease-in-out cursor-pointer ${
                    idx === slideIndex ? 'w-8 bg-[#1b4324]' : 'w-2.5 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Analyst connected widget styled identically to the inline network cables team */}
          <div className="flex items-center space-x-3 bg-white/60 border border-emerald-100 p-3 rounded-2xl w-fit backdrop-blur-xs shadow-xs">
            <div className="flex -space-x-2">
              <div className="w-7 h-7 rounded-full bg-indigo-650 border-2 border-white text-[10px] font-black text-white flex items-center justify-center shadow-md">JS</div>
              <div className="w-7 h-7 rounded-full bg-amber-600 border-2 border-white text-[10px] font-black text-white flex items-center justify-center shadow-md">JK</div>
              <div className="w-7 h-7 rounded-full bg-emerald-650 border-2 border-white text-[10px] font-black text-white flex items-center justify-center shadow-md font-mono">KM</div>
              <div className="w-7 h-7 rounded-full bg-slate-800 border-2 border-white text-[10px] font-black text-white flex items-center justify-center shadow-md">LA</div>
            </div>
            <p className="text-xs text-slate-700 font-bold tracking-wide">
              Equipe SGI ativa e monitorando conformidades hoje
            </p>
          </div>
        </div>

        {/* Bottom Horizontal Pillars from SGI precisely replacing original network infrastructure tabs */}
        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-emerald-200/50 mt-5">
          
          <div className="flex items-center space-x-2 text-slate-700 group">
            <LineChart className="w-4 h-4 text-[#1b4324] shrink-0" />
            <div>
              <p className="text-xs font-black text-slate-900 uppercase tracking-wider leading-none">Gestão</p>
              <p className="text-[9px] text-slate-500 mt-0.5 font-semibold">Indicadores de Qualidade</p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-slate-700 group">
            <Shield className="w-4 h-4 text-[#1b4324] shrink-0" />
            <div>
              <p className="text-xs font-black text-slate-900 uppercase tracking-wider leading-none">Segurança</p>
              <p className="text-[9px] text-slate-500 mt-0.5 font-semibold">Conformidade de campo</p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-slate-700 group">
            <CheckCircle className="w-4 h-4 text-[#1b4324] shrink-0" />
            <div>
              <p className="text-xs font-black text-slate-900 uppercase tracking-wider leading-none">Qualidade</p>
              <p className="text-[9px] text-slate-500 mt-0.5 font-semibold">Auditorias Integradas SGI</p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-slate-700 group">
            <FileText className="w-4 h-4 text-[#1b4324] shrink-0" />
            <div>
              <p className="text-xs font-black text-slate-900 uppercase tracking-wider leading-none">Obras</p>
              <p className="text-[9px] text-slate-500 mt-0.5 font-semibold">SGI nas filiais e canteiros</p>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
