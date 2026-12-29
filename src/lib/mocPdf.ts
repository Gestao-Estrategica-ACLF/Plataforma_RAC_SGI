/**
 * Gera o PDF do FORM.92 (Gestão de Mudanças) no formato do documento oficial.
 * Carregado sob demanda (import dinâmico), pois a biblioteca de PDF é pesada.
 */
import { jsPDF } from 'jspdf';
import autoTable, { type CellInput, type RowInput, type UserOptions } from 'jspdf-autotable';
import type { MocFormData } from '../data/mockSgiModules';
import { ORIGENS } from '../components/MocForm';
import { MARCADOR_DADOS_PDF, paraBase64 } from './importacao/comum';
import logoUrl from '../../img/logo_aclf_horizontal_cor.png';

const LEFT = 15;
const WIDTH = 180;
const TOP = 46; // início do conteúdo, abaixo do cabeçalho
const BOTTOM = 14;
const GREY: [number, number, number] = [231, 230, 230];
const LINE: [number, number, number] = [110, 110, 110];

/** A fonte padrão do PDF só aceita caracteres do alfabeto latino */
const clean = (v?: string) =>
  (v || '')
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '    ')
    .replace(/[\u2028\u2029]/g, '\n')
    .replace(/[\u00a0\u2009\u202f]/g, ' ')
    .replace(/[\u200b-\u200d\ufeff\ufe0f]/g, '')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u2192/g, '->')
    .replace(/[\u2713\u2714]/g, 'x')
    .replace(/\u2212/g, '-')
    .replace(/[^\n\x20-\x7e\u00a1-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac]/gu, '?')
    .trim();

const date = (v?: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : clean(v);
};

async function loadLogo(): Promise<HTMLCanvasElement | null> {
  try {
    const img = new Image();
    img.src = logoUrl;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 700;
    c.height = Math.round((700 * img.naturalHeight) / img.naturalWidth);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } catch {
    return null; // sem logo, o documento ainda é gerado
  }
}

function drawHeader(doc: jsPDF, logo: HTMLCanvasElement | null, page: number, total: number) {
  const y = 12;
  const c1 = LEFT + 46;
  const c2 = LEFT + WIDTH - 40;
  const right = LEFT + WIDTH;
  doc.setDrawColor(...LINE).setLineWidth(0.2);
  doc.rect(LEFT - 0.8, y - 0.8, WIDTH + 1.6, 30.6); // moldura dupla
  doc.rect(LEFT, y, WIDTH, 29);
  doc.line(c1, y, c1, y + 23);
  doc.line(c2, y, c2, y + 23);
  doc.line(c1, y + 11.5, c2, y + 11.5);
  doc.line(LEFT, y + 23, right, y + 23);
  [5.75, 11.5, 17.25].forEach(d => doc.line(c2, y + d, right, y + d));
  if (logo) doc.addImage(logo, 'PNG', LEFT + 2.5, y + 4.6, 41, (41 * logo.height) / logo.width, 'logo', 'FAST');

  const mid = (c1 + c2) / 2;
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(70);
  doc.text('SISTEMA DE GESTÃO DA QUALIDADE', mid, y + 7, { align: 'center' });
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(84, 111, 160);
  doc.text('GESTÃO DE MUDANÇAS', mid, y + 18.5, { align: 'center' });

  doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(60);
  const mid2 = (c2 + right) / 2;
  ['IDENTIFICAÇÃO: FORM.92', 'VERSÃO: 07', 'DATA: 18/12/2025', `FOLHA Nº: ${page} DE ${total}`].forEach((t, i) =>
    doc.text(t, mid2, y + 3.9 + i * 5.75, { align: 'center' })
  );
  doc.setFont('times', 'normal').setFontSize(8.5);
  doc.text(
    'Sistema de Gestão da Qualidade (x)      Sistema de Gestão Ambiental (x)      Sistema de Gestão de Segurança e Saúde Ocupacional (x)',
    LEFT + WIDTH / 2, y + 27, { align: 'center' }
  );
  doc.setTextColor(0);
}

export async function createMocPdf(data: MocFormData): Promise<jsPDF> {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const logo = await loadLogo();
  let y = TOP;

  const table = (body: RowInput[], opts: UserOptions = {}) => {
    const { styles, ...rest } = opts;
    autoTable(doc, {
      body,
      startY: y,
      theme: 'grid',
      margin: { left: LEFT, right: LEFT, top: TOP, bottom: BOTTOM },
      tableWidth: WIDTH,
      styles: { font: 'helvetica', fontSize: 8.5, textColor: 0, lineColor: LINE, lineWidth: 0.15, cellPadding: { vertical: 1.1, horizontal: 1.8 }, valign: 'middle', ...styles },
      ...rest
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  };
  const pageNow = () => doc.getCurrentPageInfo().pageNumber;
  const newPage = () => { doc.addPage(); y = TOP; };
  /** Garante espaço para um bloco, evitando título sozinho no fim da página */
  const need = (h: number) => { if (y + h > 297 - BOTTOM) newPage(); };
  /** No documento oficial cada parte começa em uma folha própria */
  const startsOnPage = (n: number) => { if (pageNow() < n) newPage(); };

  const H = { top: 0.15, bottom: 0.15, left: 0, right: 0 };
  const bar = (text: string, size = 8.5) =>
    table([[{ content: text, styles: { fontStyle: 'bold', fillColor: GREY, fontSize: size, lineWidth: H, cellPadding: { vertical: 1.4, horizontal: 1.8 } } }]]);

  /** Título + orientação do documento oficial + texto preenchido */
  const block = (title: string, hint: string, value: string, minHeight: number) => {
    need(26);
    const none = { top: 0, bottom: 0, left: 0, right: 0 };
    table([[{ content: title, styles: { fontStyle: 'bold', lineWidth: { ...none, top: 0.15 }, cellPadding: { top: 1.1, bottom: 0.2, left: 1.8, right: 1.8 } } }]]);
    table([[{ content: hint, styles: { fontStyle: 'italic', fontSize: 8, lineWidth: { ...none, bottom: 0.15 }, cellPadding: { top: 0.2, bottom: 1.1, left: 1.8, right: 1.8 } } }]]);
    table([[{ content: clean(value), styles: { minCellHeight: minHeight, valign: 'top', lineWidth: 0, cellPadding: { vertical: 1.6, horizontal: 1.8 } } }]]);
  };

  // Caixas de marcar: a célula guarda 'x' ou '' e o quadrado é desenhado por cima
  const box = (on: boolean, extra: Record<string, unknown> = {}): CellInput =>
    ({ content: '', styles: { cellWidth: 8 }, marcado: on, ...extra }) as unknown as CellInput;
  const drawBoxes: UserOptions['didDrawCell'] = d => {
    const raw = d.cell.raw as { marcado?: boolean } | null;
    if (!raw || typeof raw !== 'object' || raw.marcado === undefined) return;
    const s = 2.8;
    const x = d.cell.x + (d.cell.width - s) / 2;
    const cy = d.cell.y + (d.cell.height - s) / 2;
    doc.setDrawColor(0).setLineWidth(0.2).rect(x, cy, s, s);
    if (raw.marcado) {
      doc.setLineWidth(0.45);
      doc.line(x + 0.5, cy + 0.5, x + s - 0.5, cy + s - 0.5);
      doc.line(x + s - 0.5, cy + 0.5, x + 0.5, cy + s - 0.5);
    }
  };
  const checks = (rows: RowInput[], cols: UserOptions['columnStyles'] = { 0: { cellWidth: 8 } }) =>
    table(rows, { columnStyles: cols, didDrawCell: drawBoxes, rowPageBreak: 'avoid', styles: { minCellHeight: 5.6 } });

  // ---------------- Folha 1 ----------------
  const label = (t: string): CellInput => ({ content: t, styles: { fontStyle: 'bold' } });
  table(
    [
      [label('Mudança - Título:'), clean(data.titulo)],
      [label('Solicitado por:'), clean(data.solicitadoPor)],
      [label('Setor do solicitante:'), clean(data.setor)],
      [label('Data da solicitação:'), date(data.dataSolicitacao)],
      [label('Nº de Controle (Preenchido por SGI):'), clean(data.numeroControle)]
    ],
    { columnStyles: { 0: { cellWidth: 60 } }, styles: { minCellHeight: 6.2 } }
  );
  y += 4;
  bar('1.   Planejamento da Mudança', 9.5);
  bar('1.1. Informações básicas sobre o propósito da mudança e suas consequências.');
  table([[{ content: 'A)   Descrição da Solicitação da Mudança.', styles: { fontStyle: 'bold', lineWidth: H } }]]);
  block(
    'Mudança Solicitada e sua justificativa:',
    '(Descreva a solicitação de forma completa e detalhada, inclusive ressaltando o ganho esperado pós-implantação da mudança)',
    data.mudancaSolicitada, 22
  );
  block('Situação Atual:', '(Descreva a situação atual do que será mudado e/ou não existe na empresa)', data.situacaoAtual, 22);

  const origemText = (full: string) =>
    full === 'Outra' ? `Outra: ${data.origens.includes('Outra') ? clean(data.origemOutra) : ''}` : `${clean(full)};`;
  const origemRows: RowInput[] = [];
  for (let i = 0; i < ORIGENS.length; i += 2) {
    origemRows.push(
      ORIGENS.slice(i, i + 2).flatMap(([, full]) => [box(data.origens.includes(full)), origemText(full)])
    );
  }
  need(60);
  table([[{ content: 'B)   Origem da Necessidade da Mudança.', styles: { fontStyle: 'bold', lineWidth: { ...H, bottom: 0 }, cellPadding: { top: 1.1, bottom: 0.2, left: 1.8, right: 1.8 } } }]]);
  table([[{ content: '(Pode selecionar mais de uma opção)', styles: { fontStyle: 'italic', fontSize: 8, lineWidth: { ...H, top: 0 }, cellPadding: { top: 0.2, bottom: 1.1, left: 1.8, right: 1.8 } } }]]);
  checks(origemRows, { 0: { cellWidth: 8 }, 1: { cellWidth: 82 }, 2: { cellWidth: 8 }, 3: { cellWidth: 82 } });
  need(32);
  bar('1.2. Integridade do Sistema de Gestão Integrado.');
  block(
    'C)   Avaliação de Riscos e Impactos.',
    '(Avalie os impactos, sejam negativos ou positivos, que essa mudança trará. Inclusive para as partes interessadas. Monitorar estes impactos no mapeamento de processo correspondente)',
    data.riscosImpactos, 18
  );

  // ---------------- Folha 2 ----------------
  startsOnPage(2);
  need(24);
  table([[{ content: 'D)   Indicar se a mudança requer atualização do SGI:', styles: { fontStyle: 'bold', lineWidth: H } }]]);
  checks([
    [box(data.atualizacaoSgi === 'Documentos'), `Documentos.\nEspecifique: ${data.atualizacaoSgi === 'Documentos' ? clean(data.documentosEspecificar) : ''}`],
    [box(data.atualizacaoSgi === 'Não se aplica'), 'Não se aplica']
  ]);
  y += 4;
  need(34);
  bar('1.3. Disponibilidade de recursos');
  block(
    'E)   Viabilidade Técnica',
    'Descreva as condições técnicas (conhecimento e/ou treinamentos) necessárias para implantação da mudança, e analise se é necessário prover novas capacitações.',
    data.viabilidadeTecnica, 24
  );
  block(
    'F)   Recursos',
    'Descreva todos os custos necessários para a implantação da mudança.\nExemplo: compra de equipamentos, contratação de mão-de-obra, treinamentos, aquisição de software etc.',
    data.recursos, 24
  );
  need(30);
  bar('2.   Cronograma da Mudança', 9.5);
  y += 3;
  const rows = data.cronograma
    .filter(c => c.acao || c.responsavel || c.prazo)
    .map(c => [clean(c.acao), clean(c.responsavel), date(c.prazo), clean(c.status)]);
  while (rows.length < 7) rows.push(['', '', '', '']);
  table(rows, {
    head: [['Ação', 'Responsável', 'Prazo', 'Status']],
    headStyles: { fillColor: 255, textColor: 0, fontStyle: 'bold', halign: 'center', lineWidth: 0.2, lineColor: 0 },
    styles: { lineColor: 0, minCellHeight: 5.2 },
    rowPageBreak: 'avoid',
    columnStyles: { 0: { cellWidth: 72 }, 1: { cellWidth: 48 }, 2: { cellWidth: 27, halign: 'center' }, 3: { cellWidth: 33, halign: 'center' } }
  });
  y += 2;
  need(60);
  bar('3.   Análise da Solicitação de Mudança', 9.5);
  bar('3.1. Identificação do Avaliador');
  table(
    [
      [label('Avaliado por:'), clean(data.avaliadoPor)],
      [label('Função:'), clean(data.avaliadorFuncao)],
      [label('Data da Análise:'), date(data.dataAnalise)]
    ],
    { columnStyles: { 0: { cellWidth: 32 } }, styles: { minCellHeight: 5.6, lineWidth: H } }
  );
  bar('3.2. Grau de Prioridade da Mudança');
  checks((['Emergencial', 'Alta', 'Média', 'Baixa'] as const).map(p => [box(data.prioridade === p), p]));

  // ---------------- Folha 3 ----------------
  startsOnPage(3);
  need(40);
  const just = (v: string) => (data.liberacaoRecursos === v ? clean(data.liberacaoJustificativa) : '');
  const head = (t: string): CellInput => ({ content: t, colSpan: 2, styles: { fontStyle: 'bold', fillColor: GREY } });
  checks(
    [
      [head('3.3.  Parecer da Solicitação'), head('3.4.  Liberação de Recursos')],
      [box(data.parecer === 'Aprovada'), 'Aprovada', box(data.liberacaoRecursos === 'Liberados'), 'Liberados'],
      [
        box(data.parecer === 'Aprovada parcialmente', { rowSpan: 2 }),
        { content: 'Aprovada parcialmente\n(Enviada para revisão)', rowSpan: 2 },
        box(data.liberacaoRecursos === 'Liberados parcialmente'),
        `Liberados parcialmente. Justificativa: ${just('Liberados parcialmente')}`
      ],
      [box(data.liberacaoRecursos === 'Não liberados'), `Não liberados. Justificativa: ${just('Não liberados')}`],
      [box(data.parecer === 'Rejeitada'), 'Rejeitada', box(data.liberacaoRecursos === 'Não aplicável'), 'Não aplicável']
    ],
    { 0: { cellWidth: 8 }, 1: { cellWidth: 60 }, 2: { cellWidth: 8 }, 3: { cellWidth: 104 } }
  );
  need(36);
  bar('4.   Validação Final', 9.5);
  const sign = (v: string): CellInput => ({ content: clean(v), styles: { font: 'times', fontStyle: 'italic', fontSize: 10, halign: 'center' } });
  const c = (t: string): CellInput => ({ content: t, styles: { halign: 'center' } });
  const signDate = (v: string) => date(v) || '/        /';
  table(
    [
      [clean(data.solicitanteNome), c('Solicitante da Mudança'), sign(data.solicitanteAssinatura), c(signDate(data.solicitanteData))],
      [clean(data.aprovadorNome), c('Aprovador da Mudança'), sign(data.aprovadorAssinatura), c(signDate(data.aprovadorData))]
    ],
    {
      head: [['Nome/Função', 'Título', 'Assinatura', 'Data']],
      headStyles: { fillColor: 255, textColor: 0, fontStyle: 'bold', halign: 'center', lineWidth: 0.15, lineColor: LINE },
      styles: { minCellHeight: 9 },
      rowPageBreak: 'avoid',
      columnStyles: { 0: { cellWidth: 62 }, 1: { cellWidth: 42 }, 2: { cellWidth: 48 }, 3: { cellWidth: 28 } }
    }
  );
  y += 5;
  need(95);
  bar('5.   Eficácia da Mudança Implementada', 9.5);
  const question = (t: string, options: readonly string[], value: string) => {
    table([[{ content: t, styles: { fontStyle: 'bold', lineWidth: 0, cellPadding: { top: 2, bottom: 1.1, left: 1.8, right: 1.8 } } }]]);
    checks(options.map(o => [box(value === o), o]));
  };
  question('5.1 A Mudança atingiu o objetivo proposto?', ['Sim', 'Parcialmente', 'Não'], data.eficaciaObjetivo);
  question('5.2 A Mudança foi comunicada?', ['Sim, para todos os envolvidos', 'Parcialmente', 'Não'], data.eficaciaComunicada);
  question('5.3 A mudança foi implantada de acordo com o cronograma aprovado?', ['Sim', 'Não'], data.eficaciaCronograma);

  need(28);
  y += 18;
  doc.setDrawColor(0).setLineWidth(0.25);
  doc.line(LEFT, y, LEFT + 78, y).line(LEFT + 104, y, LEFT + 174, y);
  doc.setFont('times', 'italic').setFontSize(11);
  doc.text(clean(data.avaliadorEficacia), LEFT + 39, y - 1.5, { align: 'center', maxWidth: 76 });
  doc.setFont('helvetica', 'normal').setFontSize(9).text(date(data.dataEficacia), LEFT + 139, y - 1.5, { align: 'center' });
  doc.setFont('helvetica', 'bold').setFontSize(8.5);
  doc.text(['Avaliador da Eficácia', '(SGI)'], LEFT + 39, y + 4, { align: 'center' });
  doc.text('Data', LEFT + 139, y + 4, { align: 'center' });

  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    drawHeader(doc, logo, p, total);
  }
  // Cópia dos dados dentro do PDF: permite reimportar o documento com todos os campos exatos
  doc.setProperties({
    title: `FORM.92 - Gestão de Mudanças - ${clean(data.titulo)}`,
    subject: MARCADOR_DADOS_PDF + paraBase64(JSON.stringify(data))
  });
  return doc;
}

export async function downloadMocPdf(data: MocFormData) {
  const doc = await createMocPdf(data);
  const nome = (data.numeroControle || data.titulo || 'Solicitação')
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  doc.save(`FORM.92 - Gestão de Mudanças - ${nome}.pdf`);
}
