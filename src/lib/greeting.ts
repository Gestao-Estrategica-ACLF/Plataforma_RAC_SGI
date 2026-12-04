const frasesDoHorario = (hora: number) => {
  if (hora >= 5 && hora < 12) return ['Bom dia', 'Um bom começo de dia', 'Tenha um ótimo dia'];
  if (hora >= 12 && hora < 18) return ['Boa tarde', 'Tenha uma ótima tarde', 'Uma boa tarde de trabalho'];
  return ['Boa noite', 'Tenha uma ótima noite'];
};

const FRASES = ['Boas-vindas', 'Olá', 'Que bom ter você aqui', 'Que bom ver você', 'Bom trabalho', 'Vamos juntos', 'Tudo pronto para começar'];
// evita repetir a mesma frase em seguida
const CHAVE = 'sgi_ultima_saudacao';

/** Sorteia uma saudação com o primeiro nome do usuário. Ex: "Bom dia, Arthur!" */
export function sortearSaudacao(nomeCompleto: string): string {
  const nome = nomeCompleto.replace(/\(.*?\)/g, '').trim().split(/\s+/)[0] || '';
  let ultima: string | null = null;
  try {
    ultima = localStorage.getItem(CHAVE);
  } catch {
    /* ignore */
  }
  const opcoes = [...frasesDoHorario(new Date().getHours()), ...FRASES].filter(f => f !== ultima);
  const frase = opcoes[Math.floor(Math.random() * opcoes.length)];
  try {
    localStorage.setItem(CHAVE, frase);
  } catch {
    /* ignore */
  }
  return nome ? `${frase}, ${nome}!` : `${frase}!`;
}
