import React, { useState } from 'react';
import { CheckCircle, Eye, EyeOff, Info, Lock } from 'lucide-react';
import logoImg from '../../img/logo_aclf_vertical_cor.png';

interface NewPasswordProps {
  onSubmit: (senha: string) => Promise<void>;
  /** Encerra a sessão do link e volta para a tela de login */
  onFinish: () => void;
}

const inputClass =
  'block w-full pl-11 pr-11 py-3 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-base text-slate-800 placeholder-slate-400 font-semibold focus:outline-none focus:ring-2 focus:ring-[color:var(--brand-fg)]/10 focus:border-[color:var(--brand-fg)] transition-all';

/** Tela aberta pelo link do e-mail "Esqueci minha senha" */
export default function NewPassword({ onSubmit, onFinish }: NewPasswordProps) {
  const [senha, setSenha] = useState('');
  const [senha2, setSenha2] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (senha.length < 6) return setError('A senha precisa ter pelo menos 6 caracteres.');
    if (senha !== senha2) return setError('As senhas não conferem.');
    setError(null);
    setSaving(true);
    try {
      await onSubmit(senha);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar a nova senha.');
    } finally {
      setSaving(false);
    }
  };

  const btn =
    'cursor-pointer w-full bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] disabled:opacity-60 disabled:cursor-wait text-white py-3.5 rounded-xl text-sm font-black uppercase tracking-widest transition-all shadow-md shadow-[color:var(--brand)]/20';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans antialiased">
      <div className="w-full max-w-md bg-white border border-slate-100 rounded-2xl shadow-sm p-8 space-y-5">
        <img src={logoImg} alt="Grupo ACLF" className="h-[64px] w-auto mx-auto object-contain" />
        {done ? (
          <>
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm font-semibold flex items-start gap-2.5">
              <CheckCircle className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>Senha alterada. Entre com a nova senha.</span>
            </div>
            <button type="button" onClick={onFinish} className={btn}>Ir para o login</button>
          </>
        ) : (
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">Criar nova senha</h1>
              <p className="text-xs text-slate-500">Ela também vale para as outras ferramentas que usam esta mesma conta.</p>
            </div>
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs font-semibold flex items-start gap-2.5">
                <Info className="h-4.5 w-4.5 text-red-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div className="relative">
              <Lock className="h-4.5 w-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input type={show ? 'text' : 'password'} value={senha} onChange={e => setSenha(e.target.value)} placeholder="Nova senha" aria-label="Nova senha" autoComplete="new-password" className={inputClass} />
              <button type="button" onClick={() => setShow(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer" aria-label="Mostrar senha">
                {show ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
            </div>
            <div className="relative">
              <Lock className="h-4.5 w-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input type={show ? 'text' : 'password'} value={senha2} onChange={e => setSenha2(e.target.value)} placeholder="Repita a nova senha" aria-label="Repita a nova senha" autoComplete="new-password" className={inputClass} />
            </div>
            <button type="submit" disabled={saving} className={btn}>{saving ? 'Salvando...' : 'Salvar nova senha'}</button>
            <button type="button" onClick={onFinish} className="w-full text-sm font-bold text-slate-500 hover:text-slate-700 cursor-pointer">Cancelar</button>
          </form>
        )}
      </div>
    </div>
  );
}
