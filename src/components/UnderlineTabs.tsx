/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';

export interface UnderlineTab<T extends string> {
  id: T;
  label: string;
  icon?: React.ElementType;
}

interface UnderlineTabsProps<T extends string> {
  tabs: readonly UnderlineTab<T>[];
  active: T;
  onChange: (id: T) => void;
  /** Identificador único da barra (cada barra precisa do seu para a animação não "pular" entre barras) */
  layoutId: string;
  idPrefix?: string;
  className?: string;
}

/** Abas com sublinhado verde que desliza suavemente para a aba selecionada. */
export default function UnderlineTabs<T extends string>({
  tabs,
  active,
  onChange,
  layoutId,
  idPrefix,
  className = ''
}: UnderlineTabsProps<T>) {
  return (
    <div className={`flex flex-wrap gap-x-1 border-b border-slate-200 ${className}`} role="tablist">
      {tabs.map(tab => {
        const isActive = active === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            id={idPrefix ? `${idPrefix}${tab.id}` : undefined}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`relative whitespace-nowrap px-4 pt-2 pb-3 flex items-center gap-2 text-sm font-semibold transition-colors cursor-pointer ${
              isActive ? 'text-[color:var(--brand-fg)]' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {Icon && <Icon className="h-4 w-4 shrink-0" />}
            <span>{tab.label}</span>
            {isActive && (
              <motion.span
                layoutId={layoutId}
                className="absolute left-0 right-0 -bottom-px h-[3px] rounded-full bg-[color:var(--brand)]"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
