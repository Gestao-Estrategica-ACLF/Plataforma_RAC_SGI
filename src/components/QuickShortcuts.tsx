import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';

export interface Shortcut {
  id: string;
  label: string;
  description: string;
  icon: React.ElementType;
  /** Classes do quadrado do ícone (fundo + cor) */
  iconClassName: string;
  onClick: () => void;
}

interface QuickShortcutsProps {
  /** Atalhos que este usuário pode usar (já filtrados pelas permissões) */
  shortcuts: Shortcut[];
  /** Chave do localStorage (por usuário) */
  storageKey: string;
}

const SLOTS = 4;
type Slots = (string | null)[];

const emptySlots = (): Slots => Array(SLOTS).fill(null);

function readSaved(key: string): Slots {
  try {
    const list = JSON.parse(localStorage.getItem(key) || 'null');
    if (!Array.isArray(list)) return emptySlots();
    return Array.from({ length: SLOTS }, (_, i) => (typeof list[i] === 'string' ? list[i] : null));
  } catch {
    return emptySlots();
  }
}

export default function QuickShortcuts({ shortcuts, storageKey }: QuickShortcutsProps) {
  const [slots, setSlots] = useState<Slots>(() => readSaved(storageKey));
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);

  // Troca de usuário na mesma aba: recarrega a escolha dele
  useEffect(() => {
    setSlots(readSaved(storageKey));
    setPickingSlot(null);
  }, [storageKey]);

  // Fecha a escolha com Esc
  useEffect(() => {
    if (pickingSlot === null) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPickingSlot(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pickingSlot]);

  const save = (next: Slots) => {
    setSlots(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* sem localStorage: vale só nesta sessão */
    }
  };

  const setSlot = (index: number, id: string | null) => save(slots.map((s, i) => (i === index ? id : s)));

  const find = (id: string | null) => (id ? shortcuts.find(s => s.id === id) : undefined);
  // Atalhos ainda não usados em outro espaço
  const options = shortcuts.filter(s => !slots.includes(s.id));

  return (
    <section className="space-y-4" id="hub-quick-shortcuts" aria-labelledby="quick-shortcuts-title">
      <h2 id="quick-shortcuts-title" className="text-base font-bold text-slate-900 tracking-tight">
        Atalhos rápidos
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {slots.map((id, i) => {
          // Atalho que o perfil não permite mais (ou que deixou de existir) vira espaço vazio
          const s = find(id);
          if (!s) {
            return (
              <button
                key={`vazio-${i}`}
                type="button"
                onClick={() => setPickingSlot(i)}
                className="h-[76px] rounded-xl border-2 border-dashed border-slate-300 text-slate-400 hover:border-[color:var(--brand-fg)]/50 hover:text-[color:var(--brand-fg)] hover:bg-[color:var(--brand)]/[0.03] flex items-center justify-center gap-2 text-sm font-semibold transition-colors cursor-pointer"
                aria-label={`Adicionar atalho no espaço ${i + 1}`}
              >
                <Plus className="h-5 w-5" />
                <span>Adicionar atalho</span>
              </button>
            );
          }
          const Icon = s.icon;
          return (
            <div key={s.id} className="relative group">
              <button
                type="button"
                onClick={s.onClick}
                title={s.description}
                className="w-full h-[76px] text-left bg-white rounded-xl border border-slate-200 hover:border-[color:var(--brand-fg)]/50 hover:shadow-sm hover:-translate-y-0.5 p-3.5 pr-9 flex items-center gap-3 transition-all duration-200 cursor-pointer"
              >
                <span className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${s.iconClassName}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-900 group-hover:text-[color:var(--brand-fg)] leading-tight">{s.label}</span>
                  <span className="block text-[11px] text-slate-500 leading-snug mt-0.5 truncate">{s.description}</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSlot(i, null)}
                className="absolute top-1.5 right-1.5 h-6 w-6 rounded-md flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                aria-label={`Remover atalho ${s.label}`}
                title="Remover atalho"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* ---------- Escolha do atalho ---------- */}
      {pickingSlot !== null && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setPickingSlot(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pick-shortcut-title"
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 id="pick-shortcut-title" className="text-base font-bold text-slate-900">Adicionar atalho</h3>
                <p className="text-xs text-slate-500">Escolha o que vai aparecer neste espaço da tela inicial.</p>
              </div>
              <button
                type="button"
                onClick={() => setPickingSlot(null)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3 overflow-y-auto">
              {options.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">Todos os atalhos disponíveis já estão na tela.</p>
              ) : (
                <ul className="space-y-1">
                  {options.map(s => {
                    const Icon = s.icon;
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          autoFocus={s === options[0]}
                          onClick={() => {
                            setSlot(pickingSlot, s.id);
                            setPickingSlot(null);
                          }}
                          className="w-full text-left flex items-center gap-3 p-2.5 rounded-xl hover:bg-[color:var(--brand)]/[0.05] focus:bg-[color:var(--brand)]/[0.05] focus:outline-none cursor-pointer group"
                        >
                          <span className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${s.iconClassName}`}>
                            <Icon className="h-[18px] w-[18px]" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-slate-900 group-hover:text-[color:var(--brand-fg)]">{s.label}</span>
                            <span className="block text-xs text-slate-500">{s.description}</span>
                          </span>
                          <Plus className="h-4 w-4 text-slate-300 group-hover:text-[color:var(--brand-fg)]" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
