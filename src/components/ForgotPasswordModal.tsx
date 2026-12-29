import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle, Info, KeyRound, Mail, X } from 'lucide-react';

interface ForgotPasswordModalProps {
  initialEmail: string;
  onClose: () => void;
  /** Verifica o e-mail e envia o link; lança erro com mensagem amigável */
  onSend: (email: string) => Promise<void>;
}

/** Janela "Esqueci minha senha": pede o e-mail e confirma o envio na própria tela */
export default function ForgotPasswordModal({ initialEmail, onClose, onSend }: ForgotPasswordModalProps) {
  const [email, setEmail] = useState(initialEmail.includes('@') ? initialEmail.trim() : '');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
      setError('Digite um e-mail válido.');
      return;
    }
    setError(null);
    setSending(true);
    try {
      await onSend(value);
      setSentTo(value);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar o e-mail.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="forgot-title">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          aria-label="Fechar"
        >
          <X className="h-5 w-5" />
        </button>

        {sentTo ? (
          <div className="text-center space-y-4 pt-2">
            <span className="mx-auto w-14 h-14 rounded-full bg-emerald-50 ring-8 ring-emerald-50/50 flex items-center justify-center">
              <CheckCircle className="h-7 w-7 text-emerald-600" />
            </span>
            <div className="space-y-1.5">
              <h2 id="forgot-title" className="text-lg font-extrabold text-slate-900">E-mail enviado!</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Enviamos um link para <strong className="text-slate-900 break-all">{sentTo}</strong>. Abra o e-mail e clique em <strong>Criar nova senha</strong>.
              </p>
              <p className="text-xs text-slate-400">Não chegou? Confira o Lixo Eletrônico. O link vale por 1 hora.</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] text-white py-3 rounded-xl text-sm font-black uppercase tracking-widest cursor-pointer transition-colors"
            >
              Voltar ao login
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5" noValidate>
            <div className="flex items-start gap-3 pr-8">
              <span className="w-10 h-10 rounded-xl bg-[color:var(--brand)]/[0.07] text-[color:var(--brand-fg)] flex items-center justify-center shrink-0">
                <KeyRound className="h-5 w-5" />
              </span>
              <div>
                <h2 id="forgot-title" className="text-lg font-extrabold text-slate-900 leading-tight">Esqueci minha senha</h2>
                <p className="text-sm text-slate-500 mt-0.5">Digite o e-mail da sua conta e enviaremos um link para criar uma nova senha.</p>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs font-semibold flex items-start gap-2.5">
                <Info className="h-4 w-4 text-red-600 shrink-0 mt-px" />
                <span>{error}</span>
              </div>
            )}

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-700 block uppercase tracking-wider">E-mail</span>
              <span className="relative block">
                <Mail className="h-4.5 w-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={inputRef}
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="nome@aclf.com.br"
                  autoComplete="email"
                  className="block w-full pl-11 pr-4 py-3 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-base text-slate-800 placeholder-slate-400 font-semibold focus:outline-none focus:ring-2 focus:ring-[color:var(--brand-fg)]/10 focus:border-[color:var(--brand-fg)] transition-all"
                />
              </span>
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={sending}
                className="flex-[2] bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] disabled:opacity-60 disabled:cursor-wait text-white py-3 rounded-xl text-sm font-black uppercase tracking-widest cursor-pointer transition-colors"
              >
                {sending ? 'Enviando...' : 'Enviar link'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
