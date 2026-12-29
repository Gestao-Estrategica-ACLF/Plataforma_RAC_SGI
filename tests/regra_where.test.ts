/**
 * O Supabase da empresa bloqueia UPDATE e DELETE sem WHERE.
 * Este teste lê todas as migrations e falha se encontrar algum.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PASTA_MIGRATIONS, arquivosMigration } from './banco';

/** Remove comentários e conteúdo de strings ('...') para não confundir a análise. */
function limpar(sql: string): string {
  return sql
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/'(?:[^']|'')*'/g, "''");
}

export function comandosSemWhere(sql: string): string[] {
  const texto = limpar(sql).toLowerCase();
  const problemas: string[] = [];
  // UPDATE <tabela> [as x] SET ... ;   (não pega "do update set" do ON CONFLICT)
  // DELETE FROM <tabela> ... ;
  const padrao = /\b(update\s+[\w."]+(?:\s+(?:as\s+)?\w+)?\s+set\b|delete\s+from\s+[\w."]+)/g;
  for (const m of texto.matchAll(padrao)) {
    const inicio = m.index ?? 0;
    const fim = texto.indexOf(';', inicio);
    const comando = texto.slice(inicio, fim === -1 ? undefined : fim);
    if (!/\bwhere\b/.test(comando)) problemas.push(comando.replace(/\s+/g, ' ').trim());
  }
  return problemas;
}

describe('regra do WHERE', () => {
  it('o detector funciona', () => {
    expect(comandosSemWhere('update t set a = 1;')).toHaveLength(1);
    expect(comandosSemWhere('delete from t;')).toHaveLength(1);
    expect(comandosSemWhere('update t set a = 1 where id = 2;')).toHaveLength(0);
    expect(comandosSemWhere('insert into t values (1) on conflict (id) do update set a = 2;')).toHaveLength(0);
    expect(comandosSemWhere("grant select, update, delete on t to x; -- update t set a=1;")).toHaveLength(0);
  });

  for (const arquivo of arquivosMigration()) {
    it(`${arquivo} não tem UPDATE/DELETE sem WHERE`, () => {
      const sql = readFileSync(join(PASTA_MIGRATIONS, arquivo), 'utf8');
      expect(comandosSemWhere(sql)).toEqual([]);
    });
  }
});
