/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface PageHeaderProps {
  /** Ícone exibido no quadrado verde à esquerda */
  icon: React.ElementType;
  /** Cor do ícone (classe Tailwind). Padrão: verde ACLF */
  iconClassName?: string;
  title: string;
  /** Texto pequeno acima do título (ex: "SGIntegra") */
  caption?: string;
  /** Selo opcional ao lado do texto pequeno */
  badge?: React.ReactNode;
  /** Botões / filtros exibidos à direita */
  actions?: React.ReactNode;
  /** Quando informado, mostra o botão verde "Voltar" à direita */
  onBack?: () => void;
  id?: string;
}

/** Botão padrão de voltar: verde com seta branca */
export const BackButton = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className="inline-flex items-center gap-1.5 bg-[color:var(--brand)] hover:bg-[color:var(--brand-light)] text-white text-sm font-semibold pl-2.5 pr-3.5 py-1.5 rounded-xl shadow-sm hover:shadow cursor-pointer transition-all group"
  >
    <ArrowLeft className="h-4 w-4 text-white group-hover:-translate-x-0.5 transition-transform" />
    Voltar
  </button>
);

/** Cabeçalho padrão das páginas (mesmo formato do título da Gestão de Mudança) */
export default function PageHeader({
  icon: Icon,
  iconClassName = 'text-[color:var(--brand-fg)]',
  title,
  caption = 'SGIntegra',
  badge,
  actions,
  onBack,
  id
}: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3" id={id}>
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-11 h-11 flex items-center justify-center bg-[color:var(--brand)]/[0.07] rounded-xl shrink-0">
          <Icon className={`h-5 w-5 ${iconClassName}`} />
        </div>
        <div className="min-w-0">
          {(caption || badge) && (
            <div className="flex items-center gap-2">
              {caption && <span className="text-xs font-semibold text-slate-400">{caption}</span>}
              {badge}
            </div>
          )}
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight leading-tight">{title}</h1>
        </div>
      </div>

      {(actions || onBack) && (
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          {onBack && <BackButton onClick={onBack} />}
        </div>
      )}
    </div>
  );
}
