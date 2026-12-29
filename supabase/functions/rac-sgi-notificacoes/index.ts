// Envia os e-mails automáticos do SGIntegra pelo SMTP da ACLF (Skymail).
//  - tipo "rac_aberta":  nova RAC  -> todos os usuários ativos com perfil Administrador SGI
//  - tipo "moc_enviada": nova Gestão de Mudança -> SGI + aprovador informado no formulário
//  - tipo "lembrete_planos": pendências dos planos de ação -> cada responsável (só o Administrador SGI pode pedir)
// Os dados e os destinatários são lidos do banco (não do navegador), para ninguém usar a função
// para mandar e-mail com conteúdo ou destinatário inventado.
import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@6.9.16';
import { blocosDoLembrete, montarLembretes } from './lembretes.ts';

const SCHEMA = 'plataforma_rac_sgi';
const SMTP_HOST = Deno.env.get('SMTP_HOST') ?? 'smtp-ha.skymail.net.br';
const SMTP_PORT = Number(Deno.env.get('SMTP_PORT') ?? '465');
const SMTP_USER = Deno.env.get('SMTP_USER') ?? 'arthurleite@aclf.com.br';
const SMTP_FROM = Deno.env.get('SMTP_FROM') ?? SMTP_USER;
const SMTP_PASS = Deno.env.get('SMTP_PASS') ?? '';
const APP_URL = Deno.env.get('APP_URL') ?? '';
/** Só avisa sobre registros criados há pouco (evita reenvio de registros antigos) */
const JANELA_MINUTOS = 30;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const multiline = (v: unknown) => esc(v).replace(/\r?\n/g, '<br>');
const fmtData = (d?: string) => {
  if (!d) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : d;
};

// ---------------- Modelo do e-mail (mesmo padrão dos e-mails de login) ----------------
interface Modelo {
  previa: string;
  selo: string;
  titulo: string;
  intro: string; // HTML já escapado
  linhas: [string, string][];
  blocos?: [string, string][]; // [título, texto]
  botao?: { texto: string; url: string };
  nota?: string;
}

function montarEmail(m: Modelo) {
  const linhas = m.linhas
    .filter(([, v]) => v && String(v).trim())
    .map(
      ([k, v]) => `
        <tr>
          <td style="padding:9px 0;border-bottom:1px solid #eef2ef;font-size:12px;color:#64748b;width:38%;vertical-align:top;">${esc(k)}</td>
          <td style="padding:9px 0;border-bottom:1px solid #eef2ef;font-size:14px;color:#0f172a;font-weight:bold;vertical-align:top;">${esc(v)}</td>
        </tr>`
    )
    .join('');
  const blocos = (m.blocos || [])
    .filter(([, v]) => v && String(v).trim())
    .map(
      ([t, v]) => `
      <p style="margin:22px 0 6px 0;font-size:11px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:#1b4324;">${esc(t)}</p>
      <div style="font-size:14px;line-height:1.6;color:#334155;background-color:#f6f8f6;border-left:3px solid #1b4324;border-radius:6px;padding:12px 14px;">${multiline(v)}</div>`
    )
    .join('');
  const botao = m.botao
    ? `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:30px auto 0 auto;">
        <tr><td align="center" bgcolor="#1b4324" style="border-radius:10px;">
          <a href="${esc(m.botao.url)}" target="_blank" style="display:inline-block;padding:15px 36px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:10px;background-color:#1b4324;">${esc(m.botao.texto)}</a>
        </td></tr>
      </table>`
    : '';
  const nota = m.nota ? `<p style="margin:26px 0 0 0;font-size:13px;line-height:1.6;color:#64748b;">${m.nota}</p>` : '';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
<title>${esc(m.titulo)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f2;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(m.previa)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f1f5f2;">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#ffffff;border-radius:16px;border:1px solid #e2e8f0;">
    <tr><td style="background-color:#1b4324;border-radius:16px 16px 0 0;padding:22px 32px;">
      <span style="font-family:Arial,Helvetica,sans-serif;font-size:24px;font-weight:bold;letter-spacing:3px;color:#ffffff;">ACLF</span>
      <span style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:2px;color:#a7c4ad;">&nbsp;&nbsp;EMPREENDIMENTOS</span>
    </td></tr>
    <tr><td style="padding:32px 32px 8px 32px;font-family:Arial,Helvetica,sans-serif;">
      <span style="display:inline-block;font-size:11px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:#1b4324;background-color:#e7f0e9;border-radius:999px;padding:5px 12px;">${esc(m.selo)}</span>
      <h1 style="margin:14px 0 12px 0;font-size:22px;line-height:1.3;color:#0f172a;">${esc(m.titulo)}</h1>
      <p style="margin:0 0 20px 0;font-size:15px;line-height:1.6;color:#475569;">${m.intro}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;">${linhas}
      </table>${blocos}${botao}${nota}
    </td></tr>
    <tr><td style="padding:24px 32px 28px 32px;font-family:Arial,Helvetica,sans-serif;">
      <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:16px;">
        Você recebeu este aviso porque faz parte do fluxo do SGIntegra do Grupo ACLF.
      </p>
    </td></tr>
  </table>
  <p style="margin:18px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#94a3b8;">Grupo ACLF &bull; Gestão Estratégica &bull; Mensagem automática, não responda.</p>
</td></tr>
</table>
</body>
</html>`;
}

/** Texto simples (para leitores que não mostram HTML) */
function textoSimples(m: Modelo) {
  const strip = (h: string) => h.replace(/<br>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
  return [
    m.titulo,
    '',
    strip(m.intro),
    '',
    ...m.linhas.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
    ...(m.blocos || []).filter(([, v]) => v).flatMap(([t, v]) => ['', `${t}:`, v]),
    ...(m.botao ? ['', `${m.botao.texto}: ${m.botao.url}`] : []),
    '',
    'Grupo ACLF • Gestão Estratégica • Mensagem automática, não responda.'
  ].join('\n');
}

// ---------------- Função ----------------
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ erro: 'Método não permitido' }, 405);
  if (!SMTP_PASS) return json({ erro: 'Senha do e-mail (SMTP_PASS) não configurada na função.' }, 500);

  let body: { tipo?: string; id?: string; appUrl?: string; simular?: boolean };
  try {
    body = await req.json();
  } catch {
    return json({ erro: 'Pedido inválido' }, 400);
  }
  const { tipo, id } = body;
  const lembrete = tipo === 'lembrete_planos';
  if (!lembrete && ((tipo !== 'rac_aberta' && tipo !== 'moc_enviada') || !id || typeof id !== 'string')) return json({ erro: 'Pedido inválido' }, 400);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    db: { schema: SCHEMA },
    auth: { persistSession: false }
  });

  // Quem chamou precisa ser um usuário ativo do SGIntegra
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: auth } = await admin.auth.getUser(token);
  const emailChamador = auth?.user?.email?.toLowerCase();
  if (!emailChamador) return json({ erro: 'Sessão inválida' }, 401);
  const { data: chamador } = await admin.from('usuarios').select('nome, status, ativo, perfil_id').eq('email', emailChamador).maybeSingle();
  if (!chamador || chamador.status !== 'ativo' || chamador.ativo === false) return json({ erro: 'Usuário sem acesso' }, 403);

  // Destinatários do SGI: usuários ativos com perfil Administrador SGI
  const { data: perfisSgi } = await admin.from('perfis').select('id').eq('admin_sgi', true);
  const idsPerfis = (perfisSgi || []).map(p => p.id);
  const { data: usuariosSgi } = idsPerfis.length
    ? await admin.from('usuarios').select('email').in('perfil_id', idsPerfis).eq('status', 'ativo').neq('ativo', false)
    : { data: [] as { email: string }[] };
  const emailsSgi: string[] = Array.from(
    new Set<string>((usuariosSgi || []).map((u: { email: string }) => String(u.email || '').toLowerCase()).filter(Boolean))
  );

  // Link do botão: endereço configurado ou o app rodando no próprio computador
  const appUrl =
    typeof body.appUrl === 'string' && (body.appUrl === APP_URL || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(body.appUrl))
      ? body.appUrl
      : APP_URL;

  // ---------- Lembrete dos planos de ação ----------
  if (lembrete) {
    if (!idsPerfis.includes(chamador.perfil_id)) return json({ erro: 'Só o Administrador SGI pode enviar lembretes.' }, 403);
    const [racs, mudancas] = await Promise.all([
      admin.from('racs').select('dados'),
      admin.from('registros_sgi').select('dados').eq('modulo', 'mudanca')
    ]);
    if (racs.error || mudancas.error) return json({ erro: 'Não foi possível ler os planos de ação.' }, 500);
    const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    const { lembretes, semEmail } = montarLembretes(racs.data.map(r => r.dados), mudancas.data.map(r => r.dados), hoje);

    // Prévia: mostra quem receberia, sem enviar nada
    if (body.simular !== false) {
      return json({ pessoas: lembretes.map(l => ({ email: l.email, total: l.pendencias.length })), semEmail });
    }

    const correio = nodemailer.createTransport({
      pool: true,
      maxConnections: 3,
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS }
    });
    const falhas: string[] = [];
    // Um e-mail por pessoa: ninguém vê o endereço nem as pendências dos outros
    await Promise.all(
      lembretes.map(async l => {
        const n = l.pendencias.length;
        const atrasadas = l.pendencias.filter(p => p.atrasada).length;
        const qtd = n === 1 ? '1 ação pendente' : `${n} ações pendentes`;
        const modelo: Modelo = {
          previa: `Você tem ${qtd} no SGIntegra.`,
          selo: 'Lembrete',
          titulo: `Você tem ${qtd}`,
          intro: `Olá${l.nome ? `, <strong style="color:#0f172a;">${esc(l.nome)}</strong>` : ''}. Você é responsável por ações dos planos de ação do SGIntegra que ainda não foram concluídas. Veja o resumo abaixo.`,
          linhas: atrasadas ? [['Com prazo vencido', String(atrasadas)]] : [],
          blocos: blocosDoLembrete(l, fmtData),
          // Sempre o endereço oficial: um link localhost não abre para os responsáveis
          botao: APP_URL ? { texto: 'Abrir no SGIntegra', url: APP_URL } : undefined,
          nota: 'Quando terminar uma ação, mude o status dela em <strong>Planos de Ação</strong>. Se já concluiu, basta atualizar o status.'
        };
        try {
          await correio.sendMail({
            from: `"SGIntegra - ACLF" <${SMTP_FROM}>`,
            to: l.email,
            subject: `[SGIntegra] Lembrete: você tem ${qtd}`,
            html: montarEmail(modelo),
            text: textoSimples(modelo)
          });
        } catch (err) {
          console.error('Falha no lembrete', err);
          falhas.push(l.email);
        }
      })
    );
    correio.close();
    return json({ enviados: lembretes.length - falhas.length, falhas, semEmail });
  }

  const recente = (criado: string) => Date.now() - new Date(criado).getTime() < JANELA_MINUTOS * 60_000;
  const nomeObra = async (obraId: string) =>
    obraId ? ((await admin.from('obras').select('nome').eq('id', obraId).maybeSingle()).data?.nome as string | undefined) || '' : '';

  // A lista do SGI vem do cadastro (só a Manutenção altera); o aprovador é digitado no formulário
  // e por isso só é aceito se for um e-mail da ACLF (verificado abaixo).
  const envios: { para: string[]; assunto: string; modelo: Modelo }[] = [];

  if (tipo === 'rac_aberta') {
    const { data: row } = await admin.from('racs').select('id, codigo, setor, obra_id, dados, created_at').eq('id', id).maybeSingle();
    if (!row) return json({ erro: 'RAC não encontrada' }, 404);
    if (!recente(row.created_at)) return json({ erro: 'Esta RAC não é nova; aviso não enviado.' }, 409);
    const r = row.dados || {};
    const codigo = r.controlCode || row.codigo || '';
    const obra = r.obraName || (await nomeObra(row.obra_id));
    envios.push({
      para: emailsSgi,
      assunto: `[RAC ${codigo}] Nova RAC aberta${obra ? ` - ${obra}` : ''}`,
      modelo: {
        previa: `${r.openedBy || chamador.nome} abriu a RAC ${codigo}.`,
        selo: 'Nova RAC',
        titulo: `RAC ${codigo} aberta`,
        intro: `<strong style="color:#0f172a;">${esc(r.openedBy || chamador.nome)}</strong> abriu um novo Relatório de Ação Corretiva no SGIntegra. Confira os dados abaixo.`,
        linhas: [
          ['Nº da RAC', codigo],
          ['Obra', obra],
          ['Setor / Processo', r.sector || row.setor],
          ['Local', r.location],
          ['Classificação', r.classification],
          ['Origem', r.origin === 'Outros' && r.originOtherDetails ? `Outros: ${r.originOtherDetails}` : r.origin],
          ['Aberta por', r.openedBy || chamador.nome],
          ['Data de abertura', fmtData(r.createdAt)]
        ],
        blocos: [
          ['Descrição do problema', r.problemDescription],
          ['Ação imediata', r.immediateAction]
        ],
        botao: appUrl ? { texto: 'Abrir no SGIntegra', url: appUrl } : undefined
      }
    });
  } else {
    const { data: row } = await admin
      .from('registros_sgi')
      .select('id, obra_id, modulo, dados, created_at')
      .eq('id', id)
      .eq('modulo', 'mudanca')
      .maybeSingle();
    if (!row || !row.dados?.moc) return json({ erro: 'Solicitação de mudança não encontrada' }, 404);
    if (!recente(row.created_at)) return json({ erro: 'Esta solicitação não é nova; aviso não enviado.' }, 409);
    const m = row.dados.moc;
    const obra = await nomeObra(row.obra_id);
    const aprovador = String(m.aprovadorEmail || '').trim().toLowerCase();
    const aprovadorOk = /^[^@\s]+@aclf\.com\.br$/.test(aprovador);
    const acoes = (m.cronograma || []).filter((c: { acao?: string }) => c.acao && c.acao.trim());
    const linhas: [string, string][] = [
      ['Mudança', m.titulo],
      ['Solicitante', m.solicitadoPor],
      ['Setor', m.setor],
      ['Obra', obra],
      ['Data da solicitação', fmtData(m.dataSolicitacao)],
      ['Origem', (m.origens || []).join(', ')],
      ['Ações no cronograma', acoes.length ? String(acoes.length) : ''],
      ['Aprovador indicado', aprovadorOk ? aprovador : '']
    ];
    const blocos: [string, string][] = [
      ['Mudança solicitada', m.mudancaSolicitada],
      ['Situação atual', m.situacaoAtual],
      ['Riscos e impactos', m.riscosImpactos]
    ];
    const botao = appUrl ? { texto: 'Abrir no SGIntegra', url: appUrl } : undefined;

    envios.push({
      para: emailsSgi,
      assunto: `[Gestão de Mudança] Nova solicitação para análise - ${m.titulo || 'sem título'}`,
      modelo: {
        previa: `${m.solicitadoPor || chamador.nome} enviou uma solicitação de mudança para análise.`,
        selo: 'Análise SGI',
        titulo: 'Nova solicitação de mudança',
        intro: `<strong style="color:#0f172a;">${esc(m.solicitadoPor || chamador.nome)}</strong> enviou uma solicitação de Gestão de Mudança (FORM.92). Ela está aguardando a <strong style="color:#0f172a;">análise da equipe de SGI</strong>.`,
        linhas,
        blocos,
        botao
      }
    });
    if (aprovadorOk) {
      envios.push({
        para: [aprovador],
        assunto: `[Gestão de Mudança] Você foi indicado como aprovador - ${m.titulo || 'sem título'}`,
        modelo: {
          previa: `${m.solicitadoPor || chamador.nome} indicou você para aprovar uma mudança.`,
          selo: 'Aprovação',
          titulo: 'Você foi indicado como aprovador',
          intro: `<strong style="color:#0f172a;">${esc(m.solicitadoPor || chamador.nome)}</strong> enviou uma solicitação de Gestão de Mudança e indicou você como <strong style="color:#0f172a;">aprovador</strong>. Veja o resumo abaixo.`,
          linhas: linhas.filter(([k]) => k !== 'Aprovador indicado'),
          blocos: [...blocos, ['Viabilidade técnica', m.viabilidadeTecnica], ['Recursos / custos', m.recursos]],
          botao,
          nota: 'Para aprovar, entre no SGIntegra com este e-mail, abra <strong>Gestão de Mudança</strong> e localize a solicitação. Em caso de dúvida, fale com o solicitante.'
        }
      });
    }
  }

  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });

  const resultado: { assunto: string; para: number; ok: boolean; erro?: string }[] = [];
  for (const e of envios) {
    const para = e.para.filter(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));
    if (!para.length) {
      resultado.push({ assunto: e.assunto, para: 0, ok: false, erro: 'Nenhum destinatário' });
      continue;
    }
    try {
      await transport.sendMail({
        from: `"SGIntegra - ACLF" <${SMTP_FROM}>`,
        to: para.join(', '),
        subject: e.assunto,
        html: montarEmail(e.modelo),
        text: textoSimples(e.modelo)
      });
      resultado.push({ assunto: e.assunto, para: para.length, ok: true });
    } catch (err) {
      console.error('Falha no envio', e.assunto, err);
      resultado.push({ assunto: e.assunto, para: para.length, ok: false, erro: err instanceof Error ? err.message : String(err) });
    }
  }

  const falhou = resultado.some(r => !r.ok && r.para > 0);
  return json({ resultado }, falhou ? 502 : 200);
});
