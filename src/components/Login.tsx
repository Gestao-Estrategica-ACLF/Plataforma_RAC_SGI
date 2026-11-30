import React, { useState, useEffect } from 'react';
import { Usuario, Obra, Perfil } from '../types';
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
    tag: 'MOC',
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
  usuarios: Usuario[];
  obras: Obra[];
  perfis: Perfil[];
  onLoginSuccess: (user: Usuario) => void;
}

export default function Login({ usuarios, obras, perfis, onLoginSuccess }: LoginProps) {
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

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setErrorMessage('Por favor, digite as credenciais de acesso.');
      return;
    }

    // Support both direct username ("sgi") and email format ("sgi@aclf.com.br")
    const cleanUsername = username.toLowerCase().trim().split('@')[0];

    const matchedUser = usuarios.find(
      u => u.username.toLowerCase() === cleanUsername && u.password === password
    );

    if (matchedUser) {
      setErrorMessage(null);
      onLoginSuccess(matchedUser);
    } else {
      setErrorMessage('Acesso negado. Usuário ou senha incorreta.');
    }
  };

  const handleQuickLogin = (usr: Usuario) => {
    onLoginSuccess(usr);
  };

  return (
    <div id="login-root-container" className="min-h-screen bg-slate-50 flex flex-col md:flex-row leading-normal font-sans antialiased overflow-x-hidden">
      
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
      <div className="w-full md:w-[45%] lg:w-[42%] bg-white p-8 md:p-12 lg:p-16 flex flex-col justify-between shrink-0 relative">
        {/* Top Logo / Branding Area */}
        <div className="space-y-12">
          <div className="flex flex-col items-center text-center">
            {/* Logo Marca Identical to the PDF Attachment */}
            <div className="flex items-center justify-center select-none font-sans w-full max-w-xs mx-auto p-4 bg-slate-50/50 rounded-2xl border border-slate-100/80 mb-2 transition-all duration-200 shadow-xs">
              <img src={logoImg} alt="Grupo ACLF" className="h-[85px] md:h-[95px] lg:h-[105px] w-auto object-contain shrink-0 max-w-full" />
            </div>
            {/* Caption Text */}
            <p className="text-[11px] font-black tracking-[0.2em] text-[#406c3a] uppercase font-mono mt-4">
              DEPARTAMENTO DE SGI <span className="mx-1.5">•</span> CONTROLE DE QUALIDADE
            </p>
          </div>

          {/* Form wrapper */}
          <div className="space-y-8">
            
            {errorMessage && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl text-sm font-semibold flex items-center space-x-2.5 animate-pulse">
                <Info className="h-4.5 w-4.5 text-red-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form className="space-y-6" onSubmit={handleLoginSubmit}>
              {/* Field 1: E-mail Corporativo */}
              <div className="space-y-2.5">
                <label className="text-sm font-bold text-slate-700 block uppercase tracking-wider">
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
                    className="block w-full pl-11 pr-4 py-3.5 bg-slate-50 hover:bg-slate-50/50 focus:bg-white border border-slate-200 rounded-xl text-base text-slate-850 placeholder-slate-400 font-bold focus:outline-none focus:ring-2 focus:ring-[#1b4324]/10 focus:border-[#1b4324] transition-all"
                  />
                </div>
              </div>

              {/* Field 2: Senha de Acesso */}
              <div className="space-y-2.5">
                <label className="text-sm font-bold text-slate-700 block uppercase tracking-wider">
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
                    className="block w-full pl-11 pr-11 py-3.5 bg-slate-50 hover:bg-slate-50/50 focus:bg-white border border-slate-200 rounded-xl text-base text-slate-850 placeholder-slate-400 font-bold focus:outline-none focus:ring-2 focus:ring-[#1b4324]/10 focus:border-[#1b4324] transition-all"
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
              <div className="flex items-center justify-between text-sm pt-2">
                <label className="flex items-center space-x-2 font-bold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={() => setRememberMe(!rememberMe)}
                    className="h-5 w-5 text-[#1b4324] focus:ring-[#1b4324] border-slate-300 rounded-md"
                  />
                  <span>Lembrar-me</span>
                </label>
                <a href="#forgot" onClick={(e) => { e.preventDefault(); alert('Por favor, solicite a alteração da sua senha diretamente ao departamento de SGI.'); }} className="font-extrabold text-[#1b4324] hover:underline">
                  Esqueci minha senha
                </a>
              </div>

              {/* Green ENTRAR button resembling the original corporate software trigger */}
              <button
                type="submit"
                className="cursor-pointer w-full bg-[#1b4324] hover:bg-[#15341c] text-white py-4 rounded-xl text-sm font-black uppercase tracking-widest transition-all duration-150 shadow-md shadow-[#1b4324]/20 flex items-center justify-center space-x-2.5 mt-8"
              >
                <ShieldCheck className="w-5 h-5 text-white/90" />
                <span>ENTRAR</span>
              </button>
            </form>

            {/* "OU" Divider */}
            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-4 text-slate-400 text-xs tracking-widest font-black uppercase font-mono">OU</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            {/* Quick Login Profiles designed cleanly as Telegram / Passkey style replacement */}
            <div className="space-y-4">
              <p className="text-sm text-slate-600 font-extrabold tracking-tight text-center">
                Acesso Rápido de Homologação (SGI ACLF):
              </p>
              
              <div className="grid grid-cols-1 gap-3.5">
                {/* Admin login */}
                <button
                  type="button"
                  onClick={() => handleQuickLogin(usuarios[0])}
                  className="cursor-pointer text-left border border-slate-200 hover:border-[#1b4324] hover:bg-[#1b4324]/5 focus:bg-slate-50 transition-all p-3.5 rounded-xl flex items-center justify-between group"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-11 h-11 rounded-lg bg-emerald-50 text-[#1b4324] border border-emerald-100 flex items-center justify-center font-bold text-base shrink-0 group-hover:bg-emerald-100 transition-colors">
                      <Fingerprint className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-slate-900 leading-tight">Entrar com SGI Geral</h4>
                      <p className="text-sm text-slate-500 mt-0.5 font-medium">Jéssica SGI • Todas as Obras (Total SGI)</p>
                    </div>
                  </div>
                  <ArrowRight className="w-5.5 h-5.5 text-slate-400 group-hover:translate-x-1.5 transition-transform" />
                </button>

                {/* Belém Coordinator login */}
                <button
                  type="button"
                  onClick={() => handleQuickLogin(usuarios[1])}
                  className="cursor-pointer text-left border border-slate-200 hover:border-[#1b4324] hover:bg-[#1b4324]/5 focus:bg-slate-50 transition-all p-3.5 rounded-xl flex items-center justify-between group"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-11 h-11 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center font-bold text-base shrink-0 group-hover:bg-slate-200 transition-colors font-mono">
                      <Building className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-slate-900 leading-tight">Coordenador de Obra</h4>
                      <p className="text-sm text-slate-500 mt-0.5 font-medium">Jackson • Belém Boulevard</p>
                    </div>
                  </div>
                  <ArrowRight className="w-5.5 h-5.5 text-slate-400 group-hover:translate-x-1.5 transition-transform" />
                </button>

                {/* Boa Vista Quality login */}
                <button
                  type="button"
                  onClick={() => handleQuickLogin(usuarios[2])}
                  className="cursor-pointer text-left border border-slate-200 hover:border-[#1b4324] hover:bg-[#1b4324]/5 focus:bg-slate-50 transition-all p-3.5 rounded-xl flex items-center justify-between group"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-11 h-11 rounded-lg bg-emerald-50 text-[#1b4324] border border-emerald-100 flex items-center justify-center font-bold text-base shrink-0 group-hover:bg-emerald-100 transition-colors">
                      <Sparkles className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-slate-900 leading-tight">Analista de Qualidade</h4>
                      <p className="text-sm text-slate-500 mt-0.5 font-medium">Kamilla • Boa Vista Boulevard</p>
                    </div>
                  </div>
                  <ArrowRight className="w-5.5 h-5.5 text-slate-400 group-hover:translate-x-1.5 transition-transform" />
                </button>
              </div>
            </div>

          </div>
        </div>

        {/* Footer Area */}
        <div className="text-center pt-8 border-t border-slate-100 mt-10">
          <p className="text-xs text-slate-450 font-bold tracking-tight">
            © 2026 Grupo ACLF <span className="mx-1">•</span> Departamento de SGI. Todos os direitos reservados.
          </p>
        </div>

      </div>

      {/* RIGHT SIDE PANEL: LUXURED MODERN BUILDING FACADE WITH LIGHT GRACEFUL GRADIENT */}
      <div 
        className="flex-1 bg-emerald-50/50 p-8 md:p-14 lg:p-18 flex flex-col justify-between relative bg-cover bg-center min-h-[400px] md:min-h-screen border-l border-slate-100"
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
          className="relative z-10 max-w-2xl my-auto space-y-6"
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
                  <h1 className="text-[#1b4324] text-4xl md:text-5xl font-black tracking-tight leading-none uppercase">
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
        <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-6 pt-8 border-t border-emerald-200/50 mt-8">
          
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
