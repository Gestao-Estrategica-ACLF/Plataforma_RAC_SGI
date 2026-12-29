/**
 * Funções compartilhadas pela importação de documentos (RAC e Gestão de Mudança).
 * Tudo roda no navegador: o arquivo não é enviado para nenhum servidor.
 */

/** Minúsculas, sem acentos e com espaços simples (para comparar rótulos) */
export const normalizar = (s: string) =>
  (s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[º°ª]/g, 'o')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/** Decodifica as entidades de texto de um XML do Office */
export const decodeXml = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&');

/** Marcador da cópia dos dados do FORM.92 gravada nos PDFs gerados pela aplicação (usada na importação) */
export const MARCADOR_DADOS_PDF = 'GESTORRAC-FORM92:';

/** Texto → base64 (UTF-8), para gravar os dados dentro do PDF */
export function paraBase64(texto: string): string {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Converte uma data do documento para o formato do formulário (AAAA-MM-DD).
 * Aceita dd/mm/aaaa, dd/mm/aa, dd-mm-aaaa, AAAA-MM-DD e número de série do Excel.
 * Devolve '' quando não reconhece.
 */
export function paraDataIso(valor: string | undefined | null): string {
  const v = (valor || '').trim();
  if (!v) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  const br = v.match(/(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{2,4})/);
  if (br) {
    const [, d, m, a] = br;
    const ano = a.length === 2 ? `20${a}` : a;
    const dia = Number(d);
    const mes = Number(m);
    if (dia >= 1 && dia <= 31 && mes >= 1 && mes <= 12) return `${ano}-${pad(mes)}-${pad(dia)}`;
  }
  // Número de série do Excel (dias desde 30/12/1899)
  if (/^\d+(\.\d+)?$/.test(v)) {
    const serie = Number(v);
    if (serie > 20000 && serie < 80000) {
      const data = new Date(Date.UTC(1899, 11, 30) + Math.floor(serie) * 86400000);
      return `${data.getUTCFullYear()}-${pad(data.getUTCMonth() + 1)}-${pad(data.getUTCDate())}`;
    }
  }
  return '';
}

/** Procura o valor de uma lista equivalente ao texto do documento (ignora acentos, maiúsculas e ":" final) */
export function acharNaLista(texto: string, lista: readonly string[]): string {
  const alvo = normalizar(texto).replace(/[:;.]+$/, '');
  if (!alvo || alvo === 'selecione') return '';
  return lista.find(op => normalizar(op).replace(/[:;.]+$/, '') === alvo) || '';
}

/** "Sim" / "Não" do documento → booleano (undefined quando não respondido) */
export function simNao(texto: string): boolean | undefined {
  const t = normalizar(texto);
  if (t.startsWith('sim')) return true;
  if (t.startsWith('nao')) return false;
  return undefined;
}

/** Resultado de uma importação: os dados lidos e o que precisa de atenção na revisão */
export interface ResultadoImportacao<T> {
  dados: T;
  /** Campos preenchidos a partir do documento */
  lidos: string[];
  /** Campos que não foram encontrados ou não puderam ser lidos */
  pendentes: string[];
  /** Observações gerais (ex.: dados exatos de um PDF gerado pela aplicação) */
  avisos: string[];
}
