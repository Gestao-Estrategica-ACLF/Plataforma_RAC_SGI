/**
 * Importação da Gestão de Mudança (FORM.92) a partir de PDF ou Word (.docx).
 *
 * 1. PDF gerado pela aplicação: traz uma cópia exata dos dados embutida no arquivo (ver mocPdf.ts).
 * 2. Outros PDFs e Word: o texto é organizado em linhas e lido pelos rótulos do FORM.92.
 *    Caixas de seleção só são reconhecidas quando a marca é texto (☒, ✓ ou "X");
 *    as desenhadas não aparecem no texto e ficam para o usuário marcar na revisão.
 */
import { unzipSync, strFromU8 } from 'fflate';
import { emptyMocForm, MocCronogramaItem, MocFormData } from '../../data/mockSgiModules';
import { SECTORS } from '../../data/mockData';
import { ORIGENS } from '../../components/MocForm';
import { acharNaLista, decodeXml, MARCADOR_DADOS_PDF, normalizar, paraDataIso, ResultadoImportacao } from './comum';


/** Pedaço de texto de uma linha, com a posição horizontal (para separar colunas) */
interface Item {
  texto: string;
  x: number;
  /** A marca de seleção que aparece antes do texto (☒, ✓, X) */
  marcado?: boolean;
}
type Linha = Item[];

const textoLinha = (l: Linha) => l.map(i => i.texto).join(' ').replace(/\s+/g, ' ').trim();
const MARCA = /^[☒☑✓✔✗✘xX■]$/;
const CAIXA_VAZIA = /^[☐□▢]$/;

// Cabeçalho e rodapé repetidos em todas as folhas do FORM.92
const LINHA_DE_PAGINA = [
  'sistema de gestao da qualidade',
  'gestao de mudancas',
  'identificacao: form',
  'versao:',
  'data: 18/',
  'folha no',
  'sistema de gestao da qualidade (x)',
  'aclf',
  'empreendimentos'
];

// Instruções em itálico do formulário (não são respostas)
const INSTRUCOES = [
  '(descreva a solicitacao de forma completa e detalhada, inclusive ressaltando o ganho esperado pos-implantacao da mudanca)',
  '(descreva a situacao atual do que sera mudado e/ou nao existe na empresa)',
  '(avalie os impactos, sejam negativos ou positivos, que essa mudanca trara. inclusive para as partes interessadas. monitorar estes impactos no mapeamento de processo correspondente)',
  'descreva as condicoes tecnicas (conhecimento e/ou treinamentos) necessarias para implantacao da mudanca, e analise se e necessario prover novas capacitacoes.',
  'descreva todos os custos necessarios para a implantacao da mudanca. exemplo: compra de equipamentos, contratacao de mao-de-obra, treinamentos, aquisicao de software etc.',
  '(pode selecionar mais de uma opcao)'
];
const ehInstrucao = (t: string) => {
  const n = normalizar(t);
  return n.length > 6 && INSTRUCOES.some(i => i.includes(n));
};
const ehLinhaDePagina = (t: string) => {
  const n = normalizar(t);
  if (!/[a-z0-9]/.test(n)) return true; // só pontuação
  return LINHA_DE_PAGINA.some(p => n === p || (n.startsWith(p) && p.length > 5)) || /^folha n/.test(n);
};

// ---------------- Leitura do arquivo em linhas ----------------

async function linhasDoPdf(bytes: Uint8Array): Promise<Linha[]> {
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdfjs.getDocument({ data: bytes }).promise;
  const linhas: Linha[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const conteudo = await page.getTextContent();
    const porY: { y: number; itens: Item[] }[] = [];
    for (const it of conteudo.items as { str: string; transform: number[] }[]) {
      if (!it.str || !it.str.trim()) continue;
      const x = it.transform[4];
      const y = it.transform[5];
      let grupo = porY.find(g => Math.abs(g.y - y) < 3);
      if (!grupo) porY.push((grupo = { y, itens: [] }));
      grupo.itens.push({ texto: it.str.trim(), x });
    }
    porY.sort((a, b) => b.y - a.y);
    for (const g of porY) {
      g.itens.sort((a, b) => a.x - b.x);
      linhas.push(marcarCaixas(g.itens));
    }
  }
  return linhas;
}

/** Junta a marca de seleção (☒, X…) ao texto que vem logo depois dela */
function marcarCaixas(itens: Item[]): Linha {
  const out: Item[] = [];
  let pendente: boolean | undefined;
  for (const it of itens) {
    const t = it.texto;
    if (MARCA.test(t)) { pendente = true; continue; }
    if (CAIXA_VAZIA.test(t)) { pendente = false; continue; }
    const m = t.match(/^([☒☑✓✔☐□])\s*(.+)$/);
    if (m) {
      out.push({ texto: m[2], x: it.x, marcado: !/[☐□]/.test(m[1]) });
      pendente = undefined;
      continue;
    }
    out.push(pendente !== undefined ? { ...it, marcado: pendente } : it);
    pendente = undefined;
  }
  return out;
}

function linhasDoDocx(bytes: Uint8Array): Linha[] {
  const arquivos = unzipSync(bytes);
  const xml = arquivos['word/document.xml'] ? strFromU8(arquivos['word/document.xml']) : '';
  if (!xml) throw new Error('O arquivo não parece ser um documento do Word (.docx).');

  /** Texto de um parágrafo; caixas de seleção do Word viram ☒/☐ */
  const textoParagrafo = (p: string) => {
    let s = '';
    for (const m of p.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:sym\b[^>]*w:char="([0-9A-Fa-f]+)"|<w14:checked\b[^>]*w14:val="(\w+)"|<w:tab\/>|<w:br\/>/g)) {
      if (m[1] !== undefined) s += decodeXml(m[1]);
      else if (m[2]) s += ['F078', 'F0FD', 'F0FE', 'F0FB', '2612'].includes(m[2].toUpperCase()) ? '☒ ' : '☐ ';
      else if (m[3] !== undefined) s += m[3] === '1' || m[3] === 'true' ? '☒ ' : '☐ ';
      else s += ' ';
    }
    // O Word às vezes repete o caractere da caixa no texto além do controle: deixa uma marca só
    return s.replace(/([☒☐])\s*[☒☐]/g, '$1').trim();
  };
  const paragrafos = (trecho: string) =>
    Array.from(trecho.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)).map(m => textoParagrafo(m[0])).filter(Boolean);

  const linhas: Linha[] = [];
  const corpo = xml.slice(xml.indexOf('<w:body'));
  // Percorre parágrafos soltos e tabelas na ordem do documento
  for (const bloco of corpo.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>/g)) {
    const b = bloco[0];
    if (b.startsWith('<w:tbl>')) {
      for (const tr of b.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g)) {
        const celulas = Array.from(tr[0].matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g)).map(tc => paragrafos(tc[0]));
        // Célula com vários parágrafos: cada parágrafo vira uma linha própria
        const max = Math.max(1, ...celulas.map(c => c.length));
        for (let i = 0; i < max; i++) {
          const itens = celulas.map((c, ci) => ({ texto: c[i] || '', x: ci * 100 })).filter(it => it.texto);
          if (itens.length) linhas.push(marcarCaixas(itens.flatMap(it => separarMarca(it))));
        }
      }
    } else {
      const t = textoParagrafo(b);
      if (t) linhas.push(marcarCaixas(separarMarca({ texto: t, x: 0 })));
    }
  }
  return linhas;
}

/** "☒ Alta" → [☒][Alta] para o marcador ser reconhecido */
const separarMarca = (it: Item): Item[] => {
  const m = it.texto.match(/^([☒☐])\s*(.*)$/);
  return m ? [{ texto: m[1], x: it.x - 1 }, { texto: m[2], x: it.x }] : [it];
};

// ---------------- Dados exatos dos PDFs gerados pela aplicação ----------------

function dadosEmbutidosNoPdf(bytes: Uint8Array): MocFormData | null {
  const bruto = strFromU8(bytes, true);
  const i = bruto.indexOf(MARCADOR_DADOS_PDF);
  if (i < 0) return null;
  const base64 = bruto.slice(i + MARCADOR_DADOS_PDF.length).match(/^[A-Za-z0-9+/=]+/)?.[0];
  if (!base64) return null;
  try {
    const json = new TextDecoder().decode(Uint8Array.from(atob(base64), c => c.charCodeAt(0)));
    return { ...emptyMocForm(), ...JSON.parse(json) };
  } catch {
    return null;
  }
}

// ---------------- Leitura pelos rótulos ----------------

function extrair(linhasBrutas: Linha[]): ResultadoImportacao<Partial<MocFormData>> {
  const linhas = linhasBrutas.filter(l => {
    const t = textoLinha(l);
    return t && !ehLinhaDePagina(t);
  });
  const textos = linhas.map(textoLinha);
  const norm = textos.map(normalizar);
  const lidos: string[] = [];
  const pendentes: string[] = [];
  const marcar = (rotulo: string, ok: boolean) => (ok ? lidos : pendentes).push(rotulo);
  const d: Partial<MocFormData> = {};

  const achar = (inicio: string, depois = -1) => norm.findIndex((t, i) => i > depois && t.startsWith(normalizar(inicio)));
  /** Texto que vem depois do rótulo na mesma linha */
  const naLinha = (rotulo: string, depois = -1) => {
    const i = achar(rotulo, depois);
    if (i < 0) return '';
    const t = textos[i];
    const pos = normalizar(t).indexOf(normalizar(rotulo));
    return t.slice(pos + rotulo.length).replace(/^[\s:.;]+/, '').trim();
  };
  /** Bloco de texto entre um rótulo e o próximo, sem as instruções do formulário */
  const bloco = (inicio: string, fins: string[]) => {
    const i = achar(inicio);
    if (i < 0) return '';
    let fim = textos.length;
    for (const f of fins) {
      const j = achar(f, i);
      if (j > i && j < fim) fim = j;
    }
    // Resposta escrita na mesma linha do rótulo (comum no Word)
    const resto = naLinha(inicio, i - 1);
    return [resto, ...textos.slice(i + 1, fim)]
      .filter(t => t && !ehInstrucao(t))
      .join('\n')
      .trim();
  };

  // ---------- Cabeçalho ----------
  d.titulo = naLinha('Mudança - Título:');
  marcar('Título', !!d.titulo);
  d.solicitadoPor = naLinha('Solicitado por:');
  marcar('Solicitado por', !!d.solicitadoPor);
  const setor = naLinha('Setor do solicitante:');
  d.setor = acharNaLista(setor, SECTORS);
  marcar(setor && !d.setor ? `Setor ("${setor}" não existe na aplicação)` : 'Setor', !!d.setor);
  d.dataSolicitacao = paraDataIso(naLinha('Data da solicitação:'));
  marcar('Data da solicitação', !!d.dataSolicitacao);
  d.numeroControle = naLinha('Nº de Controle').replace(/^\(Preenchido por SGI\):?\s*/i, '');
  marcar('Nº de controle', !!d.numeroControle);

  // ---------- 1.1 Descrição ----------
  d.mudancaSolicitada = bloco('Mudança Solicitada e sua justificativa', ['Situação Atual']);
  marcar('Mudança solicitada e justificativa', !!d.mudancaSolicitada);
  d.situacaoAtual = bloco('Situação Atual', ['B) Origem da Necessidade', '1.2.']);
  marcar('Situação atual', !!d.situacaoAtual);

  // ---------- B) Origens (caixas de seleção) ----------
  const iniB = achar('B) Origem da Necessidade');
  const fimB = achar('1.2.', iniB);
  const itensB = linhas.slice(Math.max(0, iniB), fimB > 0 ? fimB : undefined).flat();
  const temMarcas = itensB.some(it => it.marcado !== undefined);
  const origens = ORIGENS.map(([, completo]) => completo).filter(op => {
    const inicioOp = normalizar(op).slice(0, 24);
    return itensB.some(it => it.marcado && normalizar(it.texto).startsWith(inicioOp));
  });
  d.origens = origens;
  const outra = textos.slice(Math.max(0, iniB), fimB > 0 ? fimB : undefined).join(' ').match(/Outra:\s*(.*)$/i)?.[1]?.trim() || '';
  d.origemOutra = outra;
  if (outra && !origens.includes('Outra')) d.origens = [...origens, 'Outra'];
  if (temMarcas) marcar('Origem da necessidade', d.origens.length > 0);
  else marcar('Origem da necessidade (caixas de seleção não legíveis)', false);

  // ---------- 1.2 / 1.3 ----------
  d.riscosImpactos = bloco('C) Avaliação de Riscos e Impactos', ['D) Indicar se a mudança']);
  marcar('Avaliação de riscos e impactos', !!d.riscosImpactos);

  const especifique = naLinha('Especifique:');
  d.documentosEspecificar = especifique;
  const linhaDoc = linhas[achar('Documentos')]?.[0];
  const linhaNa = linhas[achar('Não se aplica', achar('D) Indicar se a mudança'))]?.[0];
  d.atualizacaoSgi = especifique || linhaDoc?.marcado ? 'Documentos' : linhaNa?.marcado ? 'Não se aplica' : '';
  marcar('Atualização do SGI', !!d.atualizacaoSgi);

  d.viabilidadeTecnica = bloco('E) Viabilidade Técnica', ['F) Recursos']);
  marcar('Viabilidade técnica', !!d.viabilidadeTecnica);
  d.recursos = bloco('F) Recursos', ['2. Cronograma']);
  marcar('Recursos', !!d.recursos);

  // ---------- 2. Cronograma ----------
  const iCab = norm.findIndex(t => t.includes('acao') && t.includes('responsavel') && t.includes('prazo') && t.includes('status'));
  const iFim = achar('3. Análise da Solicitação', iCab);
  const cronograma: MocCronogramaItem[] = [];
  if (iCab >= 0) {
    const cab = linhas[iCab];
    const xs = ['acao', 'responsavel', 'prazo', 'status'].map(k => cab.find(it => normalizar(it.texto).startsWith(k))?.x ?? 0);
    // Início de cada coluna: metade do caminho entre os títulos (os títulos ficam centralizados)
    const limites = xs.map((x, i) => (i === 0 ? -Infinity : (xs[i - 1] + x) / 2));
    for (const linha of linhas.slice(iCab + 1, iFim > 0 ? iFim : undefined)) {
      const cols = ['', '', '', ''];
      for (const it of linha) {
        let c = 0;
        limites.forEach((lim, i) => { if (it.x >= lim) c = i; });
        cols[c] = `${cols[c]} ${it.texto}`.trim();
      }
      if (cols.some(Boolean)) cronograma.push({ acao: cols[0], responsavel: cols[1], prazo: paraDataIso(cols[2]) || cols[2], status: cols[3] });
    }
  }
  if (cronograma.length) d.cronograma = cronograma;
  marcar('Cronograma', cronograma.length > 0);

  // ---------- 3. Análise ----------
  d.avaliadoPor = naLinha('Avaliado por:');
  d.avaliadorFuncao = naLinha('Função:', achar('Avaliado por:'));
  d.dataAnalise = paraDataIso(naLinha('Data da Análise:'));
  if (d.avaliadoPor) marcar('Avaliado por', true);

  const opcaoMarcada = <T extends string>(opcoes: T[], inicio: string, fim: string): T | '' => {
    const a = achar(inicio);
    const b = achar(fim, a);
    const itens = linhas.slice(Math.max(0, a), b > 0 ? b : undefined).flat();
    return opcoes.find(op => itens.some(it => it.marcado && normalizar(it.texto).startsWith(normalizar(op)))) || '';
  };
  d.prioridade = opcaoMarcada(['Emergencial', 'Alta', 'Média', 'Baixa'], '3.2.', '3.3.');
  d.parecer = opcaoMarcada(['Aprovada parcialmente', 'Aprovada', 'Rejeitada'], '3.3.', '4. Validação');
  // Justificativa: escrita na mesma linha de "Liberados parcialmente" ou "Não liberados"
  const iLib = achar('3.3.');
  const iVal = achar('4. Validação', iLib);
  const justificativa =
    textos
      .slice(Math.max(0, iLib), iVal > 0 ? iVal : undefined)
      .map(t => t.match(/Justificativa:\s*(.*)$/i)?.[1]?.trim() || '')
      .find(Boolean) || '';
  d.liberacaoJustificativa = justificativa;
  d.liberacaoRecursos = opcaoMarcada(['Liberados parcialmente', 'Não liberados', 'Não aplicável', 'Liberados'], '3.3.', '4. Validação');
  marcar('Grau de prioridade', !!d.prioridade);
  marcar('Parecer', !!d.parecer);
  marcar('Liberação de recursos', !!d.liberacaoRecursos);

  // ---------- 4. Validação final ----------
  const validacao = (titulo: string) => {
    const ini = achar('4. Validação');
    const i = norm.findIndex((t, k) => k > ini && t.includes(normalizar(titulo)));
    if (i < 0) return { nome: '', assinatura: '', data: '' };
    const linha = linhas[i];
    const t = linha.findIndex(it => normalizar(it.texto).includes(normalizar(titulo)));
    const antes = linha.slice(0, Math.max(0, t)).map(it => it.texto).join(' ').trim();
    const depois = linha.slice(t + 1).map(it => it.texto).join(' ').trim();
    const dataTxt = depois.match(/\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*\d{2,4}/)?.[0] || '';
    return {
      nome: antes,
      assinatura: depois.replace(dataTxt, '').replace(/\/\s*\/?/g, '').trim(),
      data: paraDataIso(dataTxt)
    };
  };
  const sol = validacao('Solicitante da Mudança');
  d.solicitanteNome = sol.nome;
  d.solicitanteAssinatura = sol.assinatura;
  d.solicitanteData = sol.data;
  const apr = validacao('Aprovador da Mudança');
  d.aprovadorNome = apr.nome;
  d.aprovadorAssinatura = apr.assinatura;
  d.aprovadorData = apr.data;
  marcar('Validação final', !!(sol.nome || sol.assinatura || apr.nome || apr.assinatura));

  // ---------- 5. Eficácia ----------
  d.eficaciaObjetivo = opcaoMarcada(['Parcialmente', 'Sim', 'Não'], '5.1', '5.2');
  d.eficaciaComunicada = opcaoMarcada(['Sim, para todos os envolvidos', 'Parcialmente', 'Não'], '5.2', '5.3');
  d.eficaciaCronograma = opcaoMarcada(['Sim', 'Não'], '5.3', 'Avaliador da Eficácia');
  const iAval = achar('Avaliador da Eficácia');
  if (iAval > 0) {
    // Nome e data ficam escritos logo acima das linhas de assinatura
    const acima = linhas[iAval - 1] || [];
    const txt = textoLinha(acima);
    if (!/^(sim|nao|parcialmente)/.test(normalizar(txt))) {
      const dataTxt = txt.match(/\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*\d{2,4}/)?.[0] || '';
      d.dataEficacia = paraDataIso(dataTxt);
      d.avaliadorEficacia = txt.replace(dataTxt, '').trim();
    }
  }
  // Eficácia só é cobrada se o documento já chegou nessa etapa (tem avaliador)
  if (d.avaliadorEficacia || d.eficaciaObjetivo) marcar('Eficácia (5.1 a 5.3)', !!(d.eficaciaObjetivo && d.eficaciaComunicada && d.eficaciaCronograma));

  return { dados: d, lidos, pendentes, avisos: [] };
}

export async function importarMoc(arquivo: File): Promise<ResultadoImportacao<Partial<MocFormData>>> {
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  const nome = arquivo.name.toLowerCase();
  const ehPdf = nome.endsWith('.pdf') || strFromU8(bytes.slice(0, 5), true) === '%PDF-';

  if (ehPdf) {
    const exatos = dadosEmbutidosNoPdf(bytes);
    if (exatos) {
      return {
        dados: exatos,
        lidos: ['Todos os campos'],
        pendentes: [],
        avisos: ['PDF gerado pela aplicação: os dados foram recuperados exatamente como estavam.']
      };
    }
    const r = extrair(await linhasDoPdf(bytes));
    if (!r.lidos.length) throw new Error('Não conseguimos ler texto neste PDF. Se for um documento escaneado (foto), preencha o formulário manualmente.');
    return r;
  }
  if (nome.endsWith('.docx')) return extrair(linhasDoDocx(bytes));
  throw new Error('Formato não suportado. Envie o FORM.92 em PDF ou Word (.docx).');
}
