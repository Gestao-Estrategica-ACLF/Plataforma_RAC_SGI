/**
 * Camada de dados da Plataforma RAC SGI (Supabase).
 * Converte entre o formato do banco (snake_case, em português) e os tipos usados na aplicação.
 */
import { supabase } from './supabase';
import { RAC, Obra, Perfil, Usuario, EmailConfig } from '../types';
import { SgiRecord } from '../data/mockSgiModules';

// ---------------- Mapeadores ----------------
type ObraRow = { id: string; nome: string; codigo: string; localizacao: string | null };
type PerfilRow = {
  id: string;
  nome: string;
  pode_ver_todas_obras: boolean;
  pode_criar_rac: boolean;
  pode_editar_rac: boolean;
  pode_excluir_rac: boolean;
  pode_verificar_eficacia: boolean;
  pode_acessar_manutencao: boolean;
  admin_sgi: boolean;
};
type UsuarioRow = { id: string; email: string; nome: string; perfil_id: string; obra_id: string; ativo: boolean; setor: string | null; status: 'ativo' | 'pendente' | 'recusado'; avatar?: string | null };

const obraFromRow = (r: ObraRow): Obra => ({ id: r.id, name: r.nome, code: r.codigo, location: r.localizacao || undefined });
const obraToRow = (o: Obra): ObraRow => ({ id: o.id, nome: o.name, codigo: o.code, localizacao: o.location || null });

const perfilFromRow = (r: PerfilRow): Perfil => ({
  id: r.id,
  name: r.nome,
  canViewAllObras: r.pode_ver_todas_obras,
  canCreateRac: r.pode_criar_rac,
  canEditRac: r.pode_editar_rac,
  canDeleteRac: r.pode_excluir_rac,
  canVerifyEfficacy: r.pode_verificar_eficacia,
  canAccessMaintenance: r.pode_acessar_manutencao,
  isSgiAdmin: r.admin_sgi
});
const perfilToRow = (p: Perfil): PerfilRow => ({
  id: p.id,
  nome: p.name,
  pode_ver_todas_obras: !!p.canViewAllObras,
  pode_criar_rac: !!p.canCreateRac,
  pode_editar_rac: !!p.canEditRac,
  pode_excluir_rac: !!p.canDeleteRac,
  pode_verificar_eficacia: !!p.canVerifyEfficacy,
  pode_acessar_manutencao: !!p.canAccessMaintenance,
  admin_sgi: !!p.isSgiAdmin
});

const usuarioFromRow = (r: UsuarioRow): Usuario => ({
  id: r.id,
  username: r.email.split('@')[0],
  name: r.nome,
  email: r.email,
  perfilId: r.perfil_id,
  obraId: r.obra_id,
  setor: r.setor || undefined,
  status: r.status,
  avatar: r.avatar || undefined
});
const usuarioToRow = (u: Usuario) => ({
  id: u.id,
  email: (u.email || `${u.username}@aclf.com.br`).trim().toLowerCase(),
  nome: u.name,
  perfil_id: u.perfilId,
  obra_id: u.obraId || 'all',
  setor: u.setor || null,
  status: u.status || 'ativo',
  ativo: (u.status || 'ativo') === 'ativo'
});

const racToRow = (r: RAC) => ({
  id: r.id,
  obra_id: r.obraId,
  codigo: r.controlCode,
  setor: r.sector,
  status_eficacia: r.efficacyStatus,
  dados: r
});

const sgiToRow = (r: SgiRecord) => ({ id: r.id, obra_id: r.obraId, modulo: r.module, status: r.status, dados: r });

const fail = (contexto: string, error: { message: string } | null) => {
  if (error) throw new Error(`${contexto}: ${error.message}`);
};

// ---------------- Autenticação ----------------
export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) {
    if (/invalid login credentials/i.test(error.message)) throw new Error('E-mail ou senha incorretos.');
    if (/email not confirmed/i.test(error.message)) throw new Error(MSG_EMAIL_NAO_CONFIRMADO);
    throw new Error(error.message);
  }
}

export const MSG_EMAIL_NAO_CONFIRMADO = 'E-mail ainda não confirmado. Clique no link que enviamos para sua caixa de entrada (confira também o Lixo Eletrônico).';

/** Reenvia o e-mail de confirmação de cadastro */
const MSG_LIMITE = 'Muitos envios em pouco tempo. Aguarde alguns minutos e tente novamente.';
const MSG_FALHA_ENVIO = 'O servidor de e-mail não conseguiu enviar a mensagem. Avise a equipe de SGI.';
const erroDeEnvio = (msg: string): string | null =>
  /rate limit|security purposes/i.test(msg) ? MSG_LIMITE : /error sending/i.test(msg) ? MSG_FALHA_ENVIO : null;

export async function resendConfirmation(email: string) {
  const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim().toLowerCase(), options: { emailRedirectTo: window.location.origin } });
  if (error) throw new Error(erroDeEnvio(error.message) || error.message);
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function getSessionEmail(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.email?.toLowerCase() || null;
}

/** Confere se o e-mail tem conta no Gestor de RAC e envia o link para criar uma nova senha */
export async function sendPasswordReset(email: string) {
  const { data: situacao, error: erroConsulta } = await supabase.rpc('situacao_email_recuperacao', { p_email: email.trim() });
  if (erroConsulta) throw new Error('Não foi possível verificar o e-mail agora. Tente novamente em instantes.');
  if (situacao === 'sem_cadastro') throw new Error('Não existe usuário com este e-mail.');
  if (situacao === 'sem_conta')
    throw new Error('Este e-mail está liberado no Gestor de RAC, mas a conta de acesso ainda não foi criada. Use "Criar conta" na tela de login.');
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: window.location.origin });
  if (error) throw new Error(erroDeEnvio(error.message) || error.message);
}

/** Grava a nova senha de quem abriu o link de redefinição */
export async function updatePassword(senha: string) {
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (!error) return;
  if (/session/i.test(error.message)) throw new Error('Este link venceu ou já foi usado. Peça outro em "Esqueci minha senha".');
  if (/different/i.test(error.message)) throw new Error('A nova senha precisa ser diferente da atual.');
  if (/password/i.test(error.message)) throw new Error('Senha fraca: escolha uma senha mais longa ou mais difícil.');
  throw new Error(error.message);
}

/** Retorna o cadastro do usuário logado no Gestor de RAC (ativo, pendente ou recusado), ou null se não existir. */
export async function fetchMyUser(email: string): Promise<Usuario | null> {
  const { data, error } = await supabase.from('usuarios').select('*').ilike('email', email).maybeSingle();
  fail('Erro ao carregar seu usuário', error);
  return data ? usuarioFromRow(data as UsuarioRow) : null;
}

/**
 * Cria a conta no Supabase Auth a partir da tela de login.
 * O cadastro no Gestor de RAC é criado automaticamente no banco (gatilho), com base no setor:
 * SGI fica pendente de aprovação; os demais entram como Usuário Comum.
 */
export const DOMINIO_PERMITIDO = '@aclf.com.br';
export const MSG_DOMINIO = 'O cadastro é permitido apenas para e-mails corporativos @aclf.com.br.';

export async function signUp(params: { nome: string; email: string; senha: string; setor: string }): Promise<{ precisaConfirmarEmail: boolean }> {
  if (!params.email.trim().toLowerCase().endsWith(DOMINIO_PERMITIDO)) throw new Error(MSG_DOMINIO);
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim().toLowerCase(),
    password: params.senha,
    options: {
      emailRedirectTo: window.location.origin,
      data: { origem: 'plataforma_rac_sgi', nome: params.nome.trim(), setor: params.setor }
    }
  });
  if (error) {
    const envio = erroDeEnvio(error.message);
    if (envio) throw new Error(envio);
    if (/already registered|already exists/i.test(error.message)) throw new Error(EMAIL_JA_EXISTE);
    // o banco recusa e-mails fora do domínio corporativo (erro genérico do Supabase ao salvar o usuário)
    if (/PLATAFORMA_RAC_SGI_DOMINIO|database error saving new user/i.test(error.message)) throw new Error(MSG_DOMINIO);
    if (/password/i.test(error.message)) throw new Error('Senha fraca: use pelo menos 6 caracteres.');
    if (/invalid/i.test(error.message)) throw new Error('E-mail inválido.');
    throw new Error(error.message);
  }
  // Com confirmação de e-mail ativa, o Supabase devolve um usuário "vazio" (sem identidades) quando o e-mail já existe
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error(EMAIL_JA_EXISTE);
  }
  if (data.session) await supabase.auth.signOut(); // entra só pela tela de login
  return { precisaConfirmarEmail: !data.session };
}

export const EMAIL_JA_EXISTE =
  'Já existe uma conta com este e-mail. Se você já usa outra ferramenta do setor, entre com a mesma senha ou peça acesso à equipe de SGI.';

// ---------------- Minha conta (Configurações) ----------------
/** Altera nome e foto do próprio usuário (setor, perfil, obra e e-mail ficam com a Manutenção) */
export async function updateMyProfile(dados: { nome: string; avatar: string | null }) {
  // O setor atual é reenviado sem mudança: a pessoa não pode alterá-lo
  const { data: atual } = await supabase.from('usuarios').select('setor').ilike('email', (await getSessionEmail()) || '').maybeSingle();
  const { error } = await supabase.rpc('atualizar_meu_perfil', { p_nome: dados.nome, p_setor: (atual as { setor: string | null } | null)?.setor || '', p_avatar: dados.avatar || '' });
  if (!error) return;
  if (/nome entre/i.test(error.message)) throw new Error('Informe um nome entre 2 e 120 caracteres.');
  if (/avatar_tamanho/i.test(error.message)) throw new Error('A foto ficou grande demais. Tente outra imagem.');
  throw new Error('Não foi possível salvar seus dados. Tente novamente.');
}

// ---------------- Carga inicial ----------------
export async function fetchAll() {
  const [obras, perfis, usuarios, racs] = await Promise.all([
    supabase.from('obras').select('*').order('nome'),
    supabase.from('perfis').select('*').order('nome'),
    supabase.from('usuarios').select('*').order('nome'),
    supabase.from('racs').select('dados').order('created_at', { ascending: false })
  ]);
  fail('Erro ao carregar obras', obras.error);
  fail('Erro ao carregar perfis', perfis.error);
  fail('Erro ao carregar usuários', usuarios.error);
  fail('Erro ao carregar RACs', racs.error);
  return {
    obras: (obras.data as ObraRow[]).map(obraFromRow),
    perfis: (perfis.data as PerfilRow[]).map(perfilFromRow),
    usuarios: (usuarios.data as UsuarioRow[]).map(usuarioFromRow),
    racs: (racs.data as { dados: RAC }[]).map(r => r.dados)
  };
}

// ---------------- RACs ----------------
export async function saveRac(rac: RAC) {
  const { error } = await supabase.from('racs').upsert(racToRow(rac));
  fail('Erro ao salvar a RAC', error);
}

export async function deleteRac(id: string) {
  const { error } = await supabase.from('racs').delete().eq('id', id);
  fail('Erro ao excluir a RAC', error);
}

// ---------------- Cadastros (sincroniza a lista inteira) ----------------
async function syncTable<T extends { id: string }>(table: string, prev: T[], next: T[], toRow: (x: T) => object) {
  const nextIds = new Set(next.map(x => x.id));
  const removed = prev.filter(x => !nextIds.has(x.id)).map(x => x.id);
  const changed = next.filter(x => {
    const old = prev.find(p => p.id === x.id);
    return !old || JSON.stringify(old) !== JSON.stringify(x);
  });
  if (changed.length) {
    const { error } = await supabase.from(table).upsert(changed.map(toRow));
    fail(`Erro ao salvar ${table}`, error);
  }
  if (removed.length) {
    const { error } = await supabase.from(table).delete().in('id', removed);
    fail(`Erro ao excluir de ${table}`, error);
  }
}

export const syncObras = (prev: Obra[], next: Obra[]) => syncTable('obras', prev, next, obraToRow);
export const syncPerfis = (prev: Perfil[], next: Perfil[]) => syncTable('perfis', prev, next, perfilToRow);
export const syncUsuarios = (prev: Usuario[], next: Usuario[]) => syncTable('usuarios', prev, next, usuarioToRow);

// ---------------- Registros SGI (Gestão de Mudança / Mapeamento) ----------------
export async function fetchSgiRecords(): Promise<SgiRecord[]> {
  const { data, error } = await supabase.from('registros_sgi').select('dados').order('created_at', { ascending: false });
  fail('Erro ao carregar os registros do SGI', error);
  return (data as { dados: SgiRecord }[]).map(r => r.dados);
}

export const syncSgiRecords = (prev: SgiRecord[], next: SgiRecord[]) => syncTable('registros_sgi', prev, next, sgiToRow);

// ---------------- Configuração de e-mail ----------------
export async function fetchEmailConfig(): Promise<Partial<EmailConfig> | null> {
  const { data, error } = await supabase.from('config_email').select('dados').eq('id', 1).maybeSingle();
  if (error) return null;
  return (data?.dados as Partial<EmailConfig>) || null;
}

export async function saveEmailConfig(config: EmailConfig) {
  const { error } = await supabase.from('config_email').upsert({ id: 1, dados: config });
  fail('Erro ao salvar a configuração de e-mail', error);
}
