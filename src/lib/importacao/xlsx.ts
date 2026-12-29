/**
 * Leitor mínimo de planilhas .xlsx (sem bibliotecas de Excel): abre o zip e lê o XML das células.
 */
import { unzipSync, strFromU8 } from 'fflate';
import { decodeXml } from './comum';

export interface Planilha {
  nome: string;
  /** Valor exibido de cada célula com conteúdo, pela referência (ex.: "C10") */
  celulas: Map<string, string>;
}

export interface Pasta {
  planilhas: Planilha[];
  /** Conteúdo bruto dos arquivos internos (para ler controles de formulário, por exemplo) */
  arquivos: Record<string, Uint8Array>;
}

const textoDe = (xml: string) =>
  Array.from(xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g))
    .map(m => decodeXml(m[1]))
    .join('');

export function lerXlsx(conteudo: ArrayBuffer | Uint8Array): Pasta {
  const arquivos = unzipSync(conteudo instanceof Uint8Array ? conteudo : new Uint8Array(conteudo));
  const ler = (nome: string) => (arquivos[nome] ? strFromU8(arquivos[nome]) : '');
  if (!arquivos['xl/workbook.xml']) throw new Error('O arquivo não parece ser uma planilha do Excel (.xlsx).');

  const compartilhados = Array.from(ler('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)).map(m => textoDe(m[1]));

  // Nome de cada aba → arquivo da planilha
  const rels = new Map<string, string>();
  for (const m of ler('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b([^>]*)\/?>/g)) {
    const id = m[1].match(/\bId="([^"]+)"/)?.[1];
    const alvo = m[1].match(/\bTarget="([^"]+)"/)?.[1];
    if (id && alvo) rels.set(id, alvo.replace(/^\/?(xl\/)?/, 'xl/'));
  }

  const planilhas: Planilha[] = [];
  for (const m of ler('xl/workbook.xml').matchAll(/<sheet\b([^>]*)\/?>/g)) {
    const nome = decodeXml(m[1].match(/\bname="([^"]*)"/)?.[1] || '');
    const rid = m[1].match(/\br:id="([^"]+)"/)?.[1] || '';
    const caminho = rels.get(rid);
    if (!caminho) continue;
    const celulas = new Map<string, string>();
    for (const c of ler(caminho).matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = c[1].match(/\br="([A-Z]+\d+)"/)?.[1];
      const tipo = c[1].match(/\bt="([^"]+)"/)?.[1];
      const corpo = c[2] || '';
      if (!ref) continue;
      let valor = '';
      if (tipo === 'inlineStr') valor = textoDe(corpo);
      else {
        const v = corpo.match(/<v>([\s\S]*?)<\/v>/)?.[1];
        if (v == null) continue;
        valor = tipo === 's' ? compartilhados[Number(v)] ?? '' : decodeXml(v);
      }
      if (valor.trim()) celulas.set(ref, valor);
    }
    planilhas.push({ nome, celulas });
  }
  return { planilhas, arquivos };
}

/** "C10" → { col: 3, row: 10 } */
export function partesRef(ref: string) {
  const m = ref.match(/^([A-Z]+)(\d+)$/)!;
  const col = m[1].split('').reduce((acc, ch) => acc * 26 + ch.charCodeAt(0) - 64, 0);
  return { col, row: Number(m[2]) };
}

/** { col: 3, row: 10 } → "C10" */
export function montarRef(col: number, row: number) {
  let s = '';
  for (let c = col; c > 0; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + ((c - 1) % 26)) + s;
  return `${s}${row}`;
}
