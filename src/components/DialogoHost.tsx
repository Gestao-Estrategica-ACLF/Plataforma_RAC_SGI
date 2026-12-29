import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle, Info, XCircle } from 'lucide-react';
import { assinarDialogos, Dialogo, TipoAviso } from '../lib/dialogo';

const ICONE: Record<TipoAviso, { Icone: React.ElementType; cor: string }> = {
  info: { Icone: Info, cor: 'bg-sky-50 text-sky-600 ring-sky-50/60' },
  sucesso: { Icone: CheckCircle, cor: 'bg-emerald-50 text-emerald-600 ring-emerald-50/60' },
  erro: { Icone: XCircle, cor: 'bg-rose-50 text-rose-600 ring-rose-50/60' },
  atencao: { Icone: AlertTriangle, cor: 'bg-amber-50 text-amber-600 ring-amber-50/60' }
};

/**
 * Janela de avisos e confirmações da plataforma (ver lib/dialogo.ts).
 * Fica montada uma vez na raiz e mostra o primeiro aviso da fila.
 */
export default function DialogoHost() {
  const [fila, setFila] = useState<Dialogo[]>([]);
  useEffect(() => assinarDialogos(setFila), []);

  const atual = fila[0];
  const botaoPrincipal = useRef<HTMLButtonElement>(null);

  // Foco no botão principal; Esc cancela (ou fecha o aviso); Enter confirma
  useEffect(() => {
    if (!atual) return;
    const anterior = document.activeElement as HTMLElement | null;
    botaoPrincipal.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        atual.responder(atual.modo === 'aviso');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      anterior?.focus?.();
    };
  }, [atual?.id]);

  if (!atual) return null;
  const { Icone, cor } = ICONE[atual.tipo];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 print:hidden"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={`dialogo-titulo-${atual.id}`}
      aria-describedby={`dialogo-texto-${atual.id}`}
    >
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={() => atual.modo === 'aviso' && atual.responder(true)}
      />
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-5 animate-subir">
        <div className="flex items-start gap-4">
          <span className={`w-11 h-11 rounded-full ring-8 flex items-center justify-center shrink-0 ${cor}`}>
            <Icone className="h-5 w-5" />
          </span>
          <div className="min-w-0 pt-0.5 space-y-1.5">
            <h2 id={`dialogo-titulo-${atual.id}`} className="text-base font-extrabold text-slate-900 leading-tight">
              {atual.titulo}
            </h2>
            <p id={`dialogo-texto-${atual.id}`} className="text-sm text-slate-600 leading-relaxed whitespace-pre-line break-words">
              {atual.mensagem}
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          {atual.modo === 'confirmacao' && (
            <button
              type="button"
              onClick={() => atual.responder(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 cursor-pointer transition-colors"
            >
              {atual.cancelar}
            </button>
          )}
          <button
            ref={botaoPrincipal}
            type="button"
            onClick={() => atual.responder(true)}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer transition-colors focus:outline-none focus:ring-4 ${
              atual.perigo
                ? 'bg-rose-600 hover:bg-rose-700 focus:ring-rose-200'
                : 'bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] focus:ring-[color:var(--brand-fg)]/20'
            }`}
          >
            {atual.botao}
          </button>
        </div>
      </div>
    </div>
  );
}
