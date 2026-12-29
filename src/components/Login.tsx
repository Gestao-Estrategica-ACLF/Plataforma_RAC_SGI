import React, { useState } from 'react';
import { SECTORS } from '../data/mockData';
import ForgotPasswordModal from './ForgotPasswordModal';
import LoginShowcase from './LoginShowcase';
import logoSimbolo from '../../img/logo_aclf_simbolo_cor.png';
import {
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  User,
  Mail,
  Building2,
  AlertCircle,
  CheckCircle2,
  UserPlus
} from 'lucide-react';

const VERDE = '#1b4324';
const NOME_FERRAMENTA = 'SGIntegra';

// ---------- Classes visuais (padrão Hub de Ferramentas ACLF) ----------
const labelClass = 'block text-xs font-semibold text-slate-800 mb-1';
const inputClass =
  'w-full pl-10 pr-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1b4324]/60 transition-all';
/** E-mail e senha do login: sem anel de foco, porque usam o contorno animado */
const inputLoginClass = inputClass.replace('focus:ring-2 focus:ring-[#1b4324]/60', 'focus:ring-0');
const primaryBtnClass =
  'w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#1b4324] hover:bg-[#143219] text-white font-bold text-sm rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer';
const iconeCampo = 'w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none';
const linkClass = 'font-semibold text-[#1b4324] hover:underline cursor-pointer';

/** Traço verde que percorre a borda do campo ao receber foco (precisa vir logo depois do input) */
const ContornoFoco: React.FC = () => (
  <svg className="contorno-foco" aria-hidden="true">
    <rect x="0" y="0" width="100%" height="100%" rx="8" ry="8" pathLength={100} />
  </svg>
);

const AVISO_ESTILO = {
  erro: { caixa: 'bg-rose-50 border-rose-200 text-rose-700', Icone: AlertCircle },
  aviso: { caixa: 'bg-amber-50 border-amber-200 text-amber-800', Icone: AlertCircle },
  sucesso: { caixa: 'bg-emerald-50 border-emerald-200 text-emerald-800', Icone: CheckCircle2 }
};
const Aviso: React.FC<{ tipo: keyof typeof AVISO_ESTILO; children: React.ReactNode }> = ({ tipo, children }) => {
  const { caixa, Icone } = AVISO_ESTILO[tipo];
  return (
    <div className={`flex items-start gap-2 p-3 rounded-lg border text-xs font-medium leading-relaxed ${caixa}`}>
      <Icone className="w-4 h-4 shrink-0 mt-px" />
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
};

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

  const [forgotOpen, setForgotOpen] = useState(false);

  const ano = new Date().getFullYear();

  return (
    <div
      id="login-root-container"
      className="relative overflow-hidden min-h-[100dvh] flex items-center justify-center p-3 sm:p-6 lg:p-4 font-sans antialiased"
      style={{ background: `linear-gradient(135deg, #0b1f10 0%, #12301a 35%, ${VERDE} 70%, #24502e 100%)` }}
    >
      {forgotOpen && (
        <ForgotPasswordModal initialEmail={username} onClose={() => setForgotOpen(false)} onSend={onForgotPassword} />
      )}

      {/* Fundo decorativo, parado */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-[0.10]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
            maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 80%)',
            WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 80%)'
          }}
        />
        <div className="absolute -top-40 -left-32 w-[36rem] h-[36rem] rounded-full bg-[#87AA43]/20 blur-3xl" />
        <div className="absolute -bottom-48 -right-40 w-[40rem] h-[40rem] rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="absolute top-1/3 right-1/4 w-72 h-72 rounded-full bg-[#a7c4ad]/10 blur-3xl" />
        <img src={logoSimbolo} alt="" className="absolute -left-24 -bottom-24 w-[28rem] h-[28rem] object-contain opacity-[0.04] hidden lg:block brightness-0 invert" />
      </div>

      {/* Cartão */}
      <div className="relative z-10 w-full max-w-md lg:max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200 p-2 lg:p-3 flex flex-col lg:flex-row transition-colors">
        {/* Coluna do formulário */}
        <div className="flex-1 flex flex-col px-4 sm:px-8 lg:px-12 pt-5 pb-3 lg:pt-7 lg:pb-4">
          <div className="flex-1 flex flex-col justify-center w-full max-w-sm mx-auto">
            <div className="flex lg:hidden items-center gap-2 mb-5">
              <img src={logoSimbolo} alt="" className="w-8 h-8 object-contain" />
              <span className="text-sm font-bold text-slate-900">Grupo ACLF</span>
            </div>

            {mode === 'signup' ? (
              <>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Crie sua conta no <span className="font-extrabold text-[#1b4324] whitespace-nowrap">{NOME_FERRAMENTA}</span>
                </h1>
                <p className="mt-2 mb-5 text-sm text-slate-500 leading-relaxed">Use seu e-mail corporativo @aclf.com.br.</p>
              </>
            ) : (
              <>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Bem-vindo ao <span className="font-extrabold text-[#1b4324] whitespace-nowrap">{NOME_FERRAMENTA}</span>!
                </h1>
                <p className="mt-2 mb-5 text-sm text-slate-500 leading-relaxed">
                  Entre com seu e-mail corporativo para acessar RACs, mudanças e planos de ação.
                </p>
              </>
            )}

            {/* Avisos */}
            <div className="space-y-2 mb-4 empty:hidden">
              {mode === 'login' && suSuccess && <Aviso tipo="sucesso">{suSuccess}</Aviso>}
              {mode === 'login' && shownError && (
                <Aviso tipo="erro">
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
                      className="mt-2 block px-3 py-1.5 border border-[#1b4324]/30 text-[#1b4324] bg-white rounded-lg text-xs font-bold hover:bg-[#1b4324]/5 cursor-pointer disabled:opacity-50"
                    >
                      {resending ? 'Reenviando...' : 'Reenviar e-mail de confirmação'}
                    </button>
                  )}
                </Aviso>
              )}
              {mode === 'signup' && suError && <Aviso tipo="erro">{suError}</Aviso>}
            </div>

            {mode === 'signup' ? (
              <form className="space-y-3" onSubmit={handleSignUp}>
                <div>
                  <label className={labelClass} htmlFor="su-nome">Nome completo</label>
                  <div className="relative">
                    <User className={iconeCampo} />
                    <input id="su-nome" type="text" value={suNome} onChange={e => setSuNome(e.target.value)} placeholder="Seu nome" autoComplete="name" className={inputClass} />
                  </div>
                </div>

                <div>
                  <label className={labelClass} htmlFor="su-email">E-mail corporativo</label>
                  <div className="relative">
                    <Mail className={iconeCampo} />
                    <input id="su-email" type="email" value={suEmail} onChange={e => setSuEmail(e.target.value)} placeholder="nome@aclf.com.br" autoComplete="email" className={inputClass} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass} htmlFor="su-senha">Senha</label>
                    <div className="relative">
                      <Lock className={iconeCampo} />
                      <input id="su-senha" type={suShowPw ? 'text' : 'password'} value={suSenha} onChange={e => setSuSenha(e.target.value)} placeholder="Mín. 6 dígitos" autoComplete="new-password" className={`${inputClass} pr-9`} />
                      <button type="button" onClick={() => setSuShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer" aria-label={suShowPw ? 'Ocultar senha' : 'Mostrar senha'}>
                        {suShowPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="su-senha2">Confirmar senha</label>
                    <div className="relative">
                      <Lock className={iconeCampo} />
                      <input id="su-senha2" type={suShowPw ? 'text' : 'password'} value={suSenha2} onChange={e => setSuSenha2(e.target.value)} placeholder="Repita a senha" autoComplete="new-password" className={inputClass} />
                    </div>
                  </div>
                </div>

                <div>
                  <label className={labelClass} htmlFor="su-setor">Setor</label>
                  <div className="relative">
                    <Building2 className={iconeCampo} />
                    <select id="su-setor" value={suSetor} onChange={e => setSuSetor(e.target.value)} className={`${inputClass} cursor-pointer`}>
                      <option value="">Selecione seu setor...</option>
                      {SECTORS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {suSetor.toUpperCase() === 'SGI' && (
                  <Aviso tipo="aviso">
                    Contas do setor SGI têm acesso de administrador e precisam ser aprovadas por alguém da equipe de SGI antes do primeiro acesso.
                  </Aviso>
                )}

                <button type="submit" disabled={suSubmitting} className={`${primaryBtnClass} mt-1`}>
                  {suSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Criando conta...
                    </>
                  ) : (
                    <>
                      Criar conta <UserPlus className="w-4 h-4" />
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-slate-500">
                  Já tem conta?{' '}
                  <button type="button" onClick={() => switchMode('login')} className="font-bold text-[#1b4324] hover:underline cursor-pointer">
                    Entrar
                  </button>
                </p>
              </form>
            ) : (
              <form className="space-y-4" onSubmit={handleLoginSubmit}>
                <div>
                  <label className={labelClass} htmlFor="login-email">E-mail corporativo</label>
                  <div className="relative">
                    <Mail className={iconeCampo} />
                    <input
                      id="login-email"
                      type="text"
                      value={username}
                      onChange={e => setUsername(e.target.value)}
                      placeholder="nome@aclf.com.br"
                      autoComplete="username"
                      className={inputLoginClass}
                    />
                    <ContornoFoco />
                  </div>
                </div>

                <div>
                  <label className={labelClass} htmlFor="login-senha">Senha</label>
                  <div className="relative">
                    <Lock className={iconeCampo} />
                    <input
                      id="login-senha"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Sua senha"
                      autoComplete="current-password"
                      className={`${inputLoginClass} pr-9`}
                    />
                    <ContornoFoco />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                    <input type="checkbox" checked={rememberMe} onChange={() => setRememberMe(!rememberMe)} className="w-3.5 h-3.5 accent-[#1b4324] cursor-pointer" />
                    Lembrar-me
                  </label>
                  <a href="#forgot" onClick={e => { e.preventDefault(); setForgotOpen(true); }} className={linkClass}>
                    Esqueci minha senha
                  </a>
                </div>

                <button type="submit" disabled={submitting} className={primaryBtnClass}>
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Entrando...
                    </>
                  ) : (
                    <>
                      Entrar <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-slate-500">
                  Ainda não tem conta?{' '}
                  <button type="button" onClick={() => { switchMode('signup'); setSuSuccess(null); }} className="font-bold text-[#1b4324] hover:underline cursor-pointer">
                    Criar conta
                  </button>
                </p>
              </form>
            )}
          </div>

          <p className="mt-5 text-center text-[11px] font-medium tracking-wider uppercase text-slate-400">
            © {ano} ACLF · Todos os direitos reservados
          </p>
        </div>

        <LoginShowcase />
      </div>
    </div>
  );
}
