import React, { useState } from 'react';
import { Download } from 'lucide-react';
import type { MocFormData } from '../data/mockSgiModules';
import { avisar } from '../lib/dialogo';

/** Baixa o FORM.92 preenchido, no formato do documento oficial */
export default function MocPdfButton({ data }: { data: MocFormData }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const { downloadMocPdf } = await import('../lib/mocPdf');
          await downloadMocPdf(data);
        } catch (e) {
          console.error(e);
          avisar('Não foi possível gerar o PDF. Tente novamente.', { tipo: 'erro' });
        } finally {
          setBusy(false);
        }
      }}
      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:border-[color:var(--brand-fg)] hover:text-[color:var(--brand-fg)] disabled:opacity-60 disabled:cursor-wait cursor-pointer transition-colors"
    >
      <Download className="w-4 h-4" /> {busy ? 'Gerando PDF...' : 'Baixar PDF'}
    </button>
  );
}
