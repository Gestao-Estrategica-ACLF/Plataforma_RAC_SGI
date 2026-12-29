import { useEffect, useState } from 'react';

export type Tema = 'claro' | 'escuro';
const CHAVE = 'sgi_tema';

/**
 * Preferência de tema (claro/escuro) salva no navegador.
 * O modo escuro só é aplicado com alguém logado; login e telas de senha ficam sempre claros.
 */
export function useTema(ativo: boolean) {
  const [tema, setTema] = useState<Tema>(() => {
    try {
      return localStorage.getItem(CHAVE) === 'escuro' ? 'escuro' : 'claro';
    } catch {
      return 'claro';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, tema);
    } catch {
      /* navegador sem armazenamento: só não lembra a escolha */
    }
  }, [tema]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', ativo && tema === 'escuro');
  }, [ativo, tema]);

  const alternarTema = () => setTema(t => (t === 'escuro' ? 'claro' : 'escuro'));
  return { tema, alternarTema };
}
