/**
 * Banco PostgreSQL de teste (PGlite, Postgres 17 dentro do Node).
 *
 * Cada chamada de novoBanco() cria um banco vazio, simula as partes
 * exclusivas do Supabase (auth, papéis, storage) e roda, em ordem,
 * todos os arquivos de supabase/migrations/.
 *
 * Nada aqui toca no Supabase real.
 */
import { PGlite, type Transaction } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const PASTA_MIGRATIONS = join(__dirname, '..', 'supabase', 'migrations');

/** Login que já existe no auth.users do Supabase real e que a migration usa. */
export const EMAIL_GESTAO = 'gestaoestrategica@aclf.com.br';

/** Imitação mínima do Supabase: papéis, auth.users, auth.uid() e storage. */
const SIMULACAO_SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create table auth.users (
    id         uuid primary key default gen_random_uuid(),
    email      text unique,
    created_at timestamptz not null default now()
  );
  -- Igual ao Supabase: o PostgREST coloca o "sub" do JWT nesta configuração
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;

  create schema storage;
  create table storage.buckets (
    id                 text primary key,
    name               text not null,
    public             boolean default false,
    file_size_limit    bigint,
    allowed_mime_types text[]
  );
  create table storage.objects (
    id         uuid primary key default gen_random_uuid(),
    bucket_id  text references storage.buckets(id),
    name       text not null,
    owner      uuid default auth.uid(),
    created_at timestamptz not null default now()
  );
  alter table storage.objects enable row level security;
  -- Mesmo comportamento da função do Supabase: pastas do caminho, sem o arquivo
  create function storage.foldername(name text) returns text[] language sql immutable as $$
    select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1]
  $$;
  grant usage on schema storage to anon, authenticated, service_role;
  grant select on storage.buckets to authenticated;
  grant select, insert, update, delete on storage.objects to authenticated;
`;

export function arquivosMigration(): string[] {
  return readdirSync(PASTA_MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort();
}

type Executor = PGlite | Transaction;

export class Banco {
  constructor(public readonly db: PGlite) {}

  /** Consulta como superusuário (equivale ao SQL Editor). */
  async sql<T = Record<string, unknown>>(query: string, params: unknown[] = []): Promise<T[]> {
    return (await this.db.query<T>(query, params)).rows;
  }

  /** Cria um login em auth.users (equivale a alguém entrar no sistema pela 1ª vez). */
  async criarLogin(email: string): Promise<string> {
    const [r] = await this.sql<{ id: string }>(
      'insert into auth.users (email) values ($1) returning id',
      [email],
    );
    return r.id;
  }

  async idDoLogin(email: string): Promise<string> {
    const [r] = await this.sql<{ id: string }>('select id from auth.users where email = $1', [email]);
    return r.id;
  }

  /**
   * Executa consultas "como" um usuário logado, do mesmo jeito que o PostgREST:
   * papel authenticated + auth.uid() devolvendo o id do usuário.
   * Tudo roda numa transação que é desfeita se der erro.
   */
  async como<T>(idUsuario: string, fn: (q: Consultor) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [idUsuario]);
      await tx.exec('set local role authenticated');
      return fn(new Consultor(tx));
    });
  }

  /** Executa como visitante não logado (papel anon). */
  async comoAnonimo<T>(fn: (q: Consultor) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx.exec('set local role anon');
      return fn(new Consultor(tx));
    });
  }
}

export class Consultor {
  constructor(private readonly ex: Executor) {}

  async sql<T = Record<string, unknown>>(query: string, params: unknown[] = []): Promise<T[]> {
    return (await this.ex.query<T>(query, params)).rows;
  }

  /** Número de linhas afetadas por um INSERT/UPDATE/DELETE. */
  async afetadas(query: string, params: unknown[] = []): Promise<number> {
    return (await this.ex.query(query, params)).affectedRows ?? 0;
  }
}

export interface OpcoesBanco {
  /** Cria o login da Gestão Estratégica antes das migrations (como no Supabase real). Padrão: true. */
  comLoginGestao?: boolean;
  /** Roda as migrations. Padrão: true. */
  rodarMigrations?: boolean;
}

export async function novoBanco(opcoes: OpcoesBanco = {}): Promise<Banco> {
  const { comLoginGestao = true, rodarMigrations = true } = opcoes;
  const db = new PGlite();
  await db.exec(SIMULACAO_SUPABASE);
  const banco = new Banco(db);
  if (comLoginGestao) await banco.criarLogin(EMAIL_GESTAO);
  if (rodarMigrations) await rodarTodasMigrations(banco);
  return banco;
}

export async function rodarTodasMigrations(banco: Banco): Promise<void> {
  for (const arquivo of arquivosMigration()) {
    const sql = readFileSync(join(PASTA_MIGRATIONS, arquivo), 'utf8');
    try {
      await banco.db.exec(sql);
    } catch (e) {
      // Garante que uma transação aberta pela migration não fique pendurada
      await banco.db.exec('rollback').catch(() => {});
      throw new Error(`Falha na migration ${arquivo}: ${(e as Error).message}`);
    }
  }
}
