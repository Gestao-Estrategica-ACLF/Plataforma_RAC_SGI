import React, { useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, ArrowRight, CheckCircle2, FileUp, Loader2, RefreshCw, UploadCloud, X } from 'lucide-react';
import type { RAC } from '../types';
import type { MocFormData } from '../data/mockSgiModules';
import type { ResultadoImportacao } from '../lib/importacao/comum';

type Tipo = 'rac' | 'moc';

export interface ImportacaoRac {
  dados: Partial<RAC>;
  pendentes: string[];
}
export interface ImportacaoMoc {
  dados: Partial<MocFormData>;
  pendentes: string[];
}

interface Props {
  onClose: () => void;
  /** Só aparece a opção de RAC para quem pode criar RAC */
  podeImportarRac: boolean;
  onImportarRac: (r: ImportacaoRac) => void;
  onImportarMoc: (r: ImportacaoMoc) => void;
}

const TIPOS: Record<Tipo, { titulo: string; formulario: string; formatos: string; accept: string; icon: React.ElementType }> = {
  rac: { titulo: 'RAC', formulario: 'FORM.07 - Registro de Análise de Causa', formatos: 'Planilha do Excel (.xlsx)', accept: '.xlsx', icon: AlertTriangle },
  moc: { titulo: 'Gestão de Mudança', formulario: 'FORM.92 - Gestão de Mudanças', formatos: 'PDF ou Word (.docx)', accept: '.pdf,.docx', icon: RefreshCw }
};

/**
 * Importa uma RAC ou Gestão de Mudança feita fora da aplicação.
 * O arquivo é lido no navegador e o formulário digital abre preenchido para revisão (nada é salvo direto).
 */
export default function ImportarDocumentoModal({ onClose, podeImportarRac, onImportarRac, onImportarMoc }: Props) {
  const [tipo, setTipo] = useState<Tipo | null>(podeImportarRac ? null : 'moc');
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const [resultado, setResultado] = useState<{ nome: string; r: ResultadoImportacao<Partial<RAC> | Partial<MocFormData>> } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const ler = async (arquivo: File | undefined) => {
    if (!arquivo || !tipo) return;
    const extensao = arquivo.name.toLowerCase().split('.').pop() || '';
    if (!TIPOS[tipo].accept.split(',').includes(`.${extensao}`)) {
      setErro(`Este arquivo não é aceito para ${TIPOS[tipo].titulo}. Envie: ${TIPOS[tipo].formatos}.`);
      return;
    }
    setErro(null);
    setResultado(null);
    setLendo(true);
    try {
      const r =
        tipo === 'rac'
          ? (await import('../lib/importacao/rac')).importarRacXlsx(await arquivo.arrayBuffer())
          : await (await import('../lib/importacao/moc')).importarMoc(arquivo);
      setResultado({ nome: arquivo.name, r });
    } catch (e) {
      console.error(e);
      setErro(e instanceof Error ? e.message : 'Não foi possível ler o arquivo.');
    } finally {
      setLendo(false);
    }
  };

  const confirmar = () => {
    if (!resultado || !tipo) return;
    const { dados, pendentes } = resultado.r;
    if (tipo === 'rac') onImportarRac({ dados: dados as Partial<RAC>, pendentes });
    else onImportarMoc({ dados: dados as Partial<MocFormData>, pendentes });
  };

  const info = tipo ? TIPOS[tipo] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="importar-titulo">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-slate-100">
          <div>
            <h2 id="importar-titulo" className="text-lg font-bold text-slate-900">Importar documento</h2>
            <p className="text-xs text-slate-500 mt-0.5">Traga para a aplicação uma RAC ou Gestão de Mudança feita fora dela.</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer" aria-label="Fechar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 overflow-y-auto space-y-4">
          {/* 1. Tipo de documento */}
          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">1. Qual documento você vai importar?</p>
            <div className="grid grid-cols-2 gap-3">
              {(Object.keys(TIPOS) as Tipo[])
                .filter(t => t === 'moc' || podeImportarRac)
                .map(t => {
                  const { titulo, formatos, icon: Icon } = TIPOS[t];
                  const ativo = tipo === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => { setTipo(t); setResultado(null); setErro(null); }}
                      className={`text-left rounded-xl border-2 p-3.5 transition-all cursor-pointer ${
                        ativo ? 'border-[color:var(--brand-fg)] bg-[color:var(--brand)]/[0.05]' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span className={`h-9 w-9 rounded-lg flex items-center justify-center mb-2 ${ativo ? 'bg-[color:var(--brand)] text-white' : 'bg-emerald-50 text-[color:var(--brand-fg)]'}`}>
                        <Icon className="w-4.5 h-4.5" />
                      </span>
                      <span className="block text-sm font-bold text-slate-900">{titulo}</span>
                      <span className="block text-[11px] text-slate-500">{formatos}</span>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* 2. Arquivo */}
          {info && (
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">2. Envie o arquivo do {info.formulario}</p>
              <label
                onDragOver={e => { e.preventDefault(); setArrastando(true); }}
                onDragLeave={() => setArrastando(false)}
                onDrop={e => { e.preventDefault(); setArrastando(false); ler(e.dataTransfer.files[0]); }}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-7 text-center cursor-pointer transition-colors ${
                  arrastando ? 'border-[color:var(--brand-fg)] bg-[color:var(--brand)]/[0.05]' : 'border-slate-300 hover:border-[color:var(--brand-fg)]/50 hover:bg-slate-50'
                }`}
              >
                {lendo ? (
                  <Loader2 className="w-7 h-7 text-[color:var(--brand-fg)] animate-spin" />
                ) : (
                  <UploadCloud className="w-7 h-7 text-[color:var(--brand-fg)]" />
                )}
                <span className="text-sm font-semibold text-slate-800">{lendo ? 'Lendo o documento...' : 'Arraste o arquivo aqui ou clique para escolher'}</span>
                <span className="text-[11px] text-slate-500">{info.formatos}. O arquivo é lido no seu computador e não é guardado.</span>
                <input
                  ref={inputRef}
                  type="file"
                  accept={info.accept}
                  className="sr-only"
                  onChange={e => { ler(e.target.files?.[0]); e.target.value = ''; }}
                />
              </label>
            </div>
          )}

          {erro && (
            <div className="flex items-start gap-2 p-3 rounded-lg border bg-rose-50 border-rose-200 text-rose-700 text-xs font-medium leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
              <span>{erro}</span>
            </div>
          )}

          {/* 3. Resumo da leitura */}
          {resultado && (
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 text-xs font-semibold text-slate-700">
                <FileUp className="w-4 h-4 text-[color:var(--brand-fg)]" />
                <span className="truncate">{resultado.nome}</span>
              </div>
              <div className="p-4 space-y-3 text-xs">
                {resultado.r.avisos.map(a => (
                  <p key={a} className="text-slate-600 leading-relaxed">{a}</p>
                ))}
                {resultado.r.lidos.length > 0 && (
                  <div>
                    <p className="font-semibold text-emerald-700 mb-1.5">Lidos do documento ({resultado.r.lidos.length})</p>
                    <ul className="flex flex-wrap gap-1.5">
                      {resultado.r.lidos.map(c => (
                        <li key={c} className="inline-flex items-center gap-1 rounded-md bg-emerald-50 text-emerald-800 px-2 py-0.5">
                          <CheckCircle2 className="w-3 h-3" /> {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {resultado.r.pendentes.length > 0 && (
                  <div>
                    <p className="font-semibold text-amber-700 mb-1.5">Para conferir ou preencher na revisão ({resultado.r.pendentes.length})</p>
                    <ul className="flex flex-wrap gap-1.5">
                      {resultado.r.pendentes.map(c => (
                        <li key={c} className="inline-flex items-center gap-1 rounded-md bg-amber-50 text-amber-800 px-2 py-0.5">
                          <AlertCircle className="w-3 h-3" /> {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500 leading-snug">Nada é salvo agora: você confere o formulário antes de gravar.</p>
          <button
            type="button"
            disabled={!resultado}
            onClick={confirmar}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[color:var(--brand)] hover:bg-[color:var(--brand-hover)] text-white text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            Revisar formulário <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
