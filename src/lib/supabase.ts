/**
 * Cliente Supabase do SGIntegra.
 * Projeto: gestaoestrategica@aclf.com.br's Project — schema próprio "plataforma_rac_sgi".
 */
import { createClient } from '@supabase/supabase-js';

export const SUPABASE_SCHEMA = 'plataforma_rac_sgi';

// Configuração padrão, para o app funcionar onde o .env.local não existe (AI Studio, intranet).
// Estes dois valores são públicos: vão para o navegador de quem usa. Quem protege os dados é o login e as regras do banco (RLS).
// Nunca coloque aqui a chave secreta (sb_secret_... / service_role).
const URL_PADRAO = 'https://ikeudwdcffqrbrcuwwqe.supabase.co';
const CHAVE_PADRAO = 'sb_publishable_7E4GONLkXXsxzhCalLqLIg_sI12fOqv';

const urlEnv = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const chaveEnv = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim();
// Ignora variáveis vazias ou com o texto de exemplo do .env.example; as duas valem juntas
const envValido = !!urlEnv && !!chaveEnv && !urlEnv.includes('SEU-PROJETO') && !chaveEnv.endsWith('...');
const url = envValido ? urlEnv : URL_PADRAO;
const key = envValido ? chaveEnv : CHAVE_PADRAO;

// Lido antes do createClient, que limpa o endereço ao processar o link do e-mail
const hashParams = new URLSearchParams(window.location.hash.slice(1));
/** A página foi aberta pelo link de redefinição de senha */
export const ABERTO_POR_LINK_DE_SENHA = hashParams.get('type') === 'recovery';
/** A página foi aberta por um link de e-mail vencido ou já usado */
export const LINK_DE_EMAIL_INVALIDO = hashParams.has('error_code') || hashParams.has('error_description');

export const supabase = createClient(url, key, {
  db: { schema: SUPABASE_SCHEMA },
  auth: { persistSession: true, autoRefreshToken: true }
});
