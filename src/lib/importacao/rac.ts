/**
 * Importação da RAC a partir da planilha FORM.07 - Registro de Análise de Causa (.xlsx).
 *
 * A leitura é feita pelos rótulos da planilha ("Local:", "Data de Abertura:" etc.), e não por
 * posições fixas, para funcionar também com versões anteriores do formulário. As listas de seleção
 * do Excel (Setor, Classificação, Origem, Forma de contato) são lidas dos controles de formulário.
 */
import { strFromU8 } from 'fflate';
import { ActionPlanItem, RAC, WhyAnalysis } from '../../types';
import { CLASSIFICATIONS, COMPLAINT_CONTACTS, ORIGINS, SECTORS } from '../../data/mockData';
import { acharNaLista, decodeXml, normalizar, paraDataIso, ResultadoImportacao, simNao } from './comum';
import { lerXlsx, montarRef, partesRef, Pasta, Planilha } from './xlsx';

/** Setores da planilha que têm outro nome na aplicação */
const SETOR_ALIAS: Record<string, string> = {
  rh: 'Pessoas e Cultura',
  usina: 'Usina e Manutenção',
  manutencao: 'Usina e Manutenção',
  pos_obras: 'Pós Obra',
  'pos obras': 'Pós Obra',
  'pos-obras': 'Pós Obra',
  'gestao estrategica': 'Gestão Estratégica'
};

export function mapearSetor(texto: string): string {
  const t = normalizar(texto);
  if (!t || t === 'selecione') return '';
  return SETOR_ALIAS[t] || acharNaLista(texto, SECTORS);
}

const STATUS_ACAO: Record<string, ActionPlanItem['status']> = {
  'para iniciar': 'Pendente',
  pendente: 'Pendente',
  'em andamento': 'Em Andamento',
  concluida: 'Concluída',
  cancelada: 'Cancelada'
};

/** Valores escolhidos nas listas suspensas (controles de formulário) do Excel, pelo título da lista */
function lerListasSuspensas(pasta: Pasta): Map<string, string> {
  const escolhidos = new Map<string, string>();
  const porNome = new Map(pasta.planilhas.map(p => [p.nome, p]));
  for (const [nome, bytes] of Object.entries(pasta.arquivos)) {
    if (!/^xl\/ctrlProps\/ctrlProp\d+\.xml$/.test(nome)) continue;
    const xml = strFromU8(bytes);
    if (!/objectType="Drop"/.test(xml)) continue;
    const faixa = decodeXml(xml.match(/fmlaRange="([^"]+)"/)?.[1] || '');
    const vinculo = decodeXml(xml.match(/fmlaLink="([^"]+)"/)?.[1] || '');
    const m = faixa.match(/^'?(.+?)'?!\$?([A-Z]+)\$?(\d+)/);
    if (!m) continue;
    const aba = porNome.get(m[1]);
    if (!aba) continue;
    const col = partesRef(`${m[2]}1`).col;
    const inicio = Number(m[3]);
    // Índice escolhido: atributo "sel" do controle ou a célula vinculada
    let sel = Number(xml.match(/\bsel="(\d+)"/)?.[1] || 0);
    const v = vinculo.match(/^'?(.+?)'?!\$?([A-Z]+)\$?(\d+)/);
    if (v) {
      const valorVinculado = Number(porNome.get(v[1])?.celulas.get(`${v[2]}${v[3]}`));
      if (valorVinculado) sel = valorVinculado;
    }
    const titulo = aba.celulas.get(montarRef(col, inicio - 1)) || '';
    const escolhido = sel > 0 ? aba.celulas.get(montarRef(col, inicio + sel - 1)) || '' : '';
    if (titulo) escolhidos.set(normalizar(titulo), escolhido.trim());
  }
  return escolhidos;
}

/** Acesso às células da aba principal pelos rótulos */
function leitorDeRotulos(aba: Planilha) {
  const rotulos: { texto: string; col: number; row: number }[] = [];
  aba.celulas.forEach((valor, ref) => rotulos.push({ texto: normalizar(valor), ...partesRef(ref) }));
  rotulos.sort((a, b) => a.row - b.row || a.col - b.col);

  const todos = (inicio: string) => rotulos.filter(r => r.texto.startsWith(normalizar(inicio)));
  const primeiro = (inicio: string) => todos(inicio)[0];
  const celula = (col: number, row: number) => (aba.celulas.get(montarRef(col, row)) || '').trim();
  /** Valor logo abaixo do rótulo (primeira célula preenchida nas próximas `linhas` linhas) */
  const abaixo = (inicio: string, linhas = 1): string => {
    const r = primeiro(inicio);
    if (!r) return '';
    for (let i = 1; i <= linhas; i++) {
      const v = celula(r.col, r.row + i);
      if (v) return v;
    }
    return '';
  };
  return { todos, primeiro, celula, abaixo };
}

export function importarRacXlsx(conteudo: ArrayBuffer | Uint8Array): ResultadoImportacao<Partial<RAC>> {
  const pasta = lerXlsx(conteudo);
  const aba =
    pasta.planilhas.find(p => normalizar(p.nome).includes('analise de causa')) ||
    pasta.planilhas.find(p => Array.from(p.celulas.values()).some(v => normalizar(v).includes('registro de analise de causa')));
  if (!aba) throw new Error('Não encontramos a aba "Registro de Análise de Causa" nesta planilha. Confira se é o FORM.07.');

  const { todos, primeiro, celula, abaixo } = leitorDeRotulos(aba);
  const listas = lerListasSuspensas(pasta);
  const lista = (titulo: string) => listas.get(normalizar(titulo)) || '';

  const lidos: string[] = [];
  const pendentes: string[] = [];
  const marcar = (rotulo: string, ok: boolean) => (ok ? lidos : pendentes).push(rotulo);
  const dados: Partial<RAC> = { importado: true };

  // ---------- Cabeçalho ----------
  const setorTexto = lista('Processo/Setor:') || abaixo('Processo/Setor:');
  dados.sector = mapearSetor(setorTexto);
  marcar(setorTexto && !dados.sector ? `Setor ("${setorTexto}" não existe na aplicação)` : 'Setor', !!dados.sector);

  dados.location = abaixo('Local:');
  if (normalizar(dados.location).startsWith('nao necessario')) dados.location = '';
  marcar('Local', !!dados.location);

  dados.openedBy = abaixo('Responsável Pela Abertura:');
  marcar('Responsável pela abertura', !!dados.openedBy);

  dados.createdAt = paraDataIso(abaixo('Data de Abertura:'));
  marcar('Data de abertura', !!dados.createdAt);

  dados.controlCode = abaixo('Código de Controle:');
  marcar('Código de controle', !!dados.controlCode);

  // ---------- Identificação do problema ----------
  const classificacao = acharNaLista(lista('Classificação:') || abaixo('Classificação:'), CLASSIFICATIONS);
  if (classificacao) dados.classification = classificacao;
  marcar('Classificação', !!classificacao);

  const origemTexto = lista('Origem da Anomalia') || abaixo('Origem:');
  const origem = acharNaLista(origemTexto, ORIGINS) || (normalizar(origemTexto).startsWith('reclamacao') ? 'Reclamação do cliente' : '');
  if (origem) dados.origin = origem;
  marcar('Origem', !!origem);

  dados.originOtherDetails = abaixo('Em caso de Outros');
  const contato = lista('Reclamação do cliente:') || abaixo('Em caso de Reclamação de Clientes');
  dados.customerComplaintContactForm = acharNaLista(contato, COMPLAINT_CONTACTS) || (normalizar(contato) === 'selecione' ? '' : contato);

  dados.problemDescription = abaixo('Descrição do Problema', 3);
  marcar('Descrição do problema', !!dados.problemDescription);

  // ---------- Ação imediata ----------
  const acaoImediata = primeiro('Ação Imediata ou Contenção');
  const linhaAcao = todos('Ação:').find(r => !acaoImediata || r.row > acaoImediata.row);
  if (linhaAcao) {
    dados.immediateAction = celula(linhaAcao.col, linhaAcao.row + 1);
    const resp = todos('Responsável:').find(r => r.row === linhaAcao.row);
    const prazo = todos('Prazo:').find(r => r.row === linhaAcao.row);
    dados.immediateResponsible = resp ? celula(resp.col, resp.row + 1) : '';
    dados.immediateDeadline = prazo ? paraDataIso(celula(prazo.col, prazo.row + 1)) : '';
  }
  marcar('Ação imediata', !!dados.immediateAction);

  // ---------- Estudo de causa (5 porquês) ----------
  const causas: WhyAnalysis[] = [];
  for (const titulo of todos('').filter(r => /^\do causa/.test(r.texto))) {
    const causa = celula(titulo.col, titulo.row + 1);
    const whys = [1, 2, 3, 4, 5].map(n => {
      const rotulo = todos(`${n}o por que`).find(r => r.col === titulo.col && r.row > titulo.row);
      return rotulo ? celula(rotulo.col, rotulo.row + 1) : '';
    });
    if (causa || whys.some(Boolean)) causas.push({ cause: causa, whys });
  }
  if (causas.length) dados.causesAnalysis = causas;
  marcar('Estudo de causa (5 porquês)', causas.length > 0);

  // ---------- Plano de ação ----------
  const tituloPlano = primeiro('Plano de Ação');
  const fimPlano = primeiro('Avaliação da Abrangência')?.row ?? Infinity;
  const cab = (texto: string) => todos(texto).find(r => tituloPlano && r.row > tituloPlano.row && r.row < fimPlano);
  const colAcao = cab('Ação');
  const plano: ActionPlanItem[] = [];
  if (colAcao) {
    const cResp = cab('Responsável');
    const cPrazo = cab('Prazo');
    const cStatus = cab('Status da Ação');
    const cEvid = cab('Evidência');
    for (let row = colAcao.row + 1; row < Math.min(fimPlano, colAcao.row + 40); row++) {
      const acao = celula(colAcao.col, row);
      if (!acao) continue;
      const status = STATUS_ACAO[normalizar(cStatus ? celula(cStatus.col, row) : '')] || 'Pendente';
      plano.push({
        id: `ap-imp-${row}-${Math.random().toString(36).slice(2, 6)}`,
        action: acao,
        responsible: cResp ? celula(cResp.col, row) : '',
        deadline: cPrazo ? paraDataIso(celula(cPrazo.col, row)) : '',
        status,
        evidence: cEvid ? celula(cEvid.col, row) : ''
      });
    }
  }
  dados.actionPlan = plano;
  marcar('Plano de ação', plano.length > 0);

  // ---------- Abrangência ----------
  const impacto = simNao(abaixo('Há impactos em outros processos?'));
  dados.hasOtherProcessImpacts = !!impacto;
  const colunaAbaixo = (inicio: string, linhas = 6) => {
    const r = primeiro(inicio);
    if (!r) return [] as string[];
    return Array.from({ length: linhas }, (_, i) => celula(r.col, r.row + 1 + i)).filter(Boolean);
  };
  dados.impactedProcesses = colunaAbaixo('Se sim, indique o(s) processo(s)')
    .map(p => mapearSetor(p) || p)
    .filter(p => normalizar(p) !== 'selecione');
  dados.impactDescription = colunaAbaixo('Se sim, descreva aqui o impacto').join('\n');
  marcar('Abrangência do problema', impacto !== undefined);

  // ---------- Risco, padronização e mudança no SGI ----------
  const risco = simNao(abaixo('Está associado a algum risco'));
  dados.isAssociatedWithBusinessRisk = !!risco;
  dados.associatedRiskDetails = [abaixo('Se sim, Qual? Se não'), abaixo('Se sim, Qual? Se não', 2)]
    .filter((v, i, arr) => v && arr.indexOf(v) === i)
    .join('\n');
  marcar('Análise de risco no SGI', risco !== undefined);

  const revisao = simNao(abaixo('Há necessidade de revisão'));
  dados.needsDocRevision = !!revisao;
  const qualDoc = todos('Se sim, Qual?').find(r => !r.texto.includes('se nao'));
  dados.docRevisionDetails = qualDoc ? celula(qualDoc.col, qualDoc.row + 1) : '';
  marcar('Padronização', revisao !== undefined);

  const mudanca = simNao(abaixo('É necessário realizar mudança no SGI'));
  dados.needsSGIChange = !!mudanca;
  marcar('Mudança no SGI', mudanca !== undefined);

  // ---------- Verificação da eficácia ----------
  const eficacia = normalizar(abaixo('Eficácia das Ações:'));
  dados.efficacyStatus = eficacia === 'eficaz' ? 'Eficaz' : eficacia.startsWith('nao eficaz') || eficacia === 'ineficaz' ? 'Ineficaz' : 'Em Avaliação';
  const tituloEficacia = primeiro('Verificação da Eficácia');
  const naEficacia = (inicio: string) => {
    const r = todos(inicio).find(x => !tituloEficacia || x.row > tituloEficacia.row);
    return r ? celula(r.col, r.row + 1) : '';
  };
  dados.efficacyEvidence = naEficacia('Evidência:');
  dados.verifierName = naEficacia('Responsável pela Verificação');
  dados.verifierRole = naEficacia('Função:');
  dados.verificationDate = paraDataIso(naEficacia('Data da Verificação'));
  if (eficacia || dados.verifierName) marcar('Verificação da eficácia', true);

  const avisos = ['A ilustração do problema (foto ou desenho) não é importada. Se houver, anexe no formulário.'];
  return { dados, lidos, pendentes, avisos };
}
