// Monta os lembretes de planos de ação: junta as ações em aberto das RACs e das Gestões de Mudança por responsável.
// Só regras, sem acesso a banco ou e-mail.

export interface Pendencia {
  origem: 'rac' | 'mudanca';
  acao: string;
  referencia: string;
  prazo: string; // AAAA-MM-DD ou vazio
  status: string;
  atrasada: boolean;
}
export interface Lembrete {
  email: string;
  nome: string;
  pendencias: Pendencia[];
}

// deno-lint-ignore no-explicit-any
type Dados = any;

/** Um único endereço (sem vírgula ou ponto e vírgula, que virariam vários destinatários) */
const EMAIL = /^[^@\s,;<>"()]+@[^@\s,;<>"()]+\.[^@\s,;<>"()]+$/;
/** Ação cancelada não é pendência */
const encerrada = (status: unknown) => /^(conclu[ií]d|cancelad)/i.test(String(status ?? '').trim());
const texto = (v: unknown) => String(v ?? '').trim();

export function montarLembretes(racs: Dados[], mudancas: Dados[], hoje: string): { lembretes: Lembrete[]; semEmail: number } {
  const porEmail = new Map<string, Lembrete>();
  let semEmail = 0;

  const incluir = (emailBruto: unknown, nome: unknown, p: Omit<Pendencia, 'atrasada'>) => {
    if (!p.acao || encerrada(p.status)) return;
    const email = texto(emailBruto).toLowerCase();
    if (!EMAIL.test(email)) {
      semEmail++;
      return;
    }
    const l = porEmail.get(email) || { email, nome: '', pendencias: [] };
    l.nome ||= texto(nome);
    l.pendencias.push({ ...p, atrasada: /^\d{4}-\d{2}-\d{2}$/.test(p.prazo) && p.prazo < hoje });
    porEmail.set(email, l);
  };

  for (const r of racs) {
    for (const a of r?.actionPlan || []) {
      incluir(a.responsibleEmail, a.responsible, {
        origem: 'rac',
        acao: texto(a.action),
        referencia: `RAC ${texto(r.controlCode)}`.trim(),
        prazo: texto(a.deadline),
        status: texto(a.status) || 'Pendente'
      });
    }
  }
  for (const g of mudancas) {
    const m = g?.moc;
    if (!m || m.parecer === 'Rejeitada') continue; // mudança rejeitada não será implantada
    const numero = texto(m.numeroControle);
    for (const c of m.cronograma || []) {
      incluir(c.email, c.responsavel, {
        origem: 'mudanca',
        acao: texto(c.acao),
        referencia: numero ? (/^GM/i.test(numero) ? numero : `GM_${numero}`) : `Mudança "${texto(m.titulo)}"`,
        prazo: texto(c.prazo),
        status: texto(c.status) || 'Não iniciado'
      });
    }
  }

  const lembretes = [...porEmail.values()].sort((a, b) => a.email.localeCompare(b.email));
  // Prazo mais próximo (ou mais atrasado) primeiro; sem prazo no fim
  for (const l of lembretes) l.pendencias.sort((a, b) => (a.prazo || '9999').localeCompare(b.prazo || '9999'));
  return { lembretes, semEmail };
}

const MAX_ITENS = 15;
const encurtar = (t: string) => (t.length > 140 ? `${t.slice(0, 139).trimEnd()}…` : t);

/** Blocos [título, texto] do e-mail, um para cada origem */
export function blocosDoLembrete(l: Lembrete, fmtData: (d?: string) => string): [string, string][] {
  const bloco = (origem: Pendencia['origem'], titulo: string): [string, string] => {
    const itens = l.pendencias.filter(p => p.origem === origem);
    const linhas = itens
      .slice(0, MAX_ITENS)
      .map(p => `• ${encurtar(p.acao)}\n   ${p.referencia} | ${p.prazo ? `Prazo: ${fmtData(p.prazo)}` : 'Sem prazo'} | ${p.atrasada ? 'ATRASADA' : p.status}`);
    if (itens.length > MAX_ITENS) linhas.push(`... e mais ${itens.length - MAX_ITENS} no SGIntegra.`);
    return [`${titulo} (${itens.length})`, linhas.join('\n')];
  };
  return [bloco('rac', 'Ações de RAC'), bloco('mudanca', 'Ações de Gestão de Mudança')].filter(([, t]) => t) as [string, string][];
}
