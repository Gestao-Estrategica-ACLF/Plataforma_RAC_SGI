import React, { useState } from 'react';
import { Download } from 'lucide-react';
import type { MocFormData } from '../data/mockSgiModules';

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
          alert('Não foi possível gerar o PDF. Tente novamente.');
        } finally {
          setBusy(false);
        }
      }}
      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:border-[#1b4324] hover:text-[#1b4324] disabled:opacity-60 disabled:cursor-wait cursor-pointer transition-colors"
    >
      <Download className="w-4 h-4" /> {busy ? 'Gerando PDF...' : 'Baixar PDF'}
    </button>
  );
}
