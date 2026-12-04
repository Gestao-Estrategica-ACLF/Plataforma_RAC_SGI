/**
 * Cliente Supabase da Plataforma RAC SGI.
 * Projeto: gestaoestrategica@aclf.com.br's Project — schema próprio "plataforma_rac_sgi".
 */
import { createClient } from '@supabase/supabase-js';

export const SUPABASE_SCHEMA = 'plataforma_rac_sgi';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

if (!url || !key) {
  // eslint-disable-next-line no-console
  console.error('Supabase não configurado: defina VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY no arquivo .env.local');
}

// Lido antes do createClient, que limpa o endereço ao processar o link do e-mail
const hashParams = new URLSearchParams(window.location.hash.slice(1));
/** A página foi aberta pelo link de redefinição de senha */
export const ABERTO_POR_LINK_DE_SENHA = hashParams.get('type') === 'recovery';
/** A página foi aberta por um link de e-mail vencido ou já usado */
export const LINK_DE_EMAIL_INVALIDO = hashParams.has('error_code') || hashParams.has('error_description');

export const supabase = createClient(url || 'http://localhost', key || 'missing-key', {
  db: { schema: SUPABASE_SCHEMA },
  auth: { persistSession: true, autoRefreshToken: true }
});
