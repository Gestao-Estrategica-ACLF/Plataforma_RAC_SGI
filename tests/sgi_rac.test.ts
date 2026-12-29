import { describe, it, expect, beforeEach } from 'vitest';
import { Banco, Consultor, EMAIL_GESTAO, novoBanco } from './banco';

// ---------------------------------------------------------------------
// Cenário comum
// ---------------------------------------------------------------------
interface Cenario {
  banco: Banco;
  gestao: string;
  ana: string;   // Coordenadora da Obra A
  bia: string;   // Coordenadora da Obra B
  caio: string;  // Leitor da Obra A
  obraA: string;
  obraB: string;
}

async function montarCenario(): Promise<Cenario> {
  const banco = await novoBanco();
  const gestao = await banco.idDoLogin(EMAIL_GESTAO);
  const ana = await banco.criarLogin('ana@aclf.com.br');
  const bia = await banco.criarLogin('bia@aclf.com.br');
  const caio = await banco.criarLogin('caio@aclf.com.br');

  const { obraA, obraB } = await banco.como(gestao, async (q) => {
    const [a] = await q.sql<{ id: string }>(
      "insert into sgi_rac.obra (codigo, nome) values ('OBR-A', 'Obra A') returning id");
    const [b] = await q.sql<{ id: string }>(
      "insert into sgi_rac.obra (codigo, nome) values ('OBR-B', 'Obra B') returning id");
    const [coord] = await q.sql<{ id: string }>(
      `insert into sgi_rac.perfil (nome, pode_criar_rac, pode_editar_rac)
       values ('Coordenador de Obra', true, true) returning id`);
    const [leitor] = await q.sql<{ id: string }>(
      "insert into sgi_rac.perfil (nome) values ('Leitor') returning id");
    await q.sql('select sgi_rac.adicionar_usuario_por_email($1, $2, $3, $4)',
      ['ana@aclf.com.br', 'Ana', coord.id, [a.id]]);
    await q.sql('select sgi_rac.adicionar_usuario_por_email($1, $2, $3, $4)',
      ['bia@aclf.com.br', 'Bia', coord.id, [b.id]]);
    await q.sql('select sgi_rac.adicionar_usuario_por_email($1, $2, $3, $4)',
      ['caio@aclf.com.br', 'Caio', leitor.id, [a.id]]);
    return { obraA: a.id, obraB: b.id };
  });

  return { banco, gestao, ana, bia, caio, obraA, obraB };
}

async function criarRac(q: Consultor, idObra: string, dataAbertura = '2026-03-10') {
  const [r] = await q.sql<{ id: string; numero: number; ano: number; codigo_controle: string }>(
    `insert into sgi_rac.rac (id_obra, data_abertura, setor, classificacao, origem, descricao_problema)
     values ($1, $2, 'Engenharia', 'Inicial', 'Processo', 'Problema de teste')
     returning id, numero, ano, codigo_controle`,
    [idObra, dataAbertura]);
  return r;
}

// ---------------------------------------------------------------------
// Migration
// ---------------------------------------------------------------------
describe('migration', () => {
  it('roda sem erro e cadastra a Gestão Estratégica como Administrador', async () => {
    const banco = await novoBanco();
    const usuarios = await banco.sql<{ nome: string; email: string; perfil: string }>(
      `select u.nome, u.email, p.nome as perfil
         from sgi_rac.usuario u join sgi_rac.perfil p on p.id = u.id_perfil`);
    expect(usuarios).toEqual([
      { nome: 'Gestão Estratégica', email: EMAIL_GESTAO, perfil: 'Administrador' },
    ]);
  });

  it('não deixa dados fictícios: só o perfil Administrador, nenhuma obra, nenhum RAC', async () => {
    const banco = await novoBanco();
    const [c] = await banco.sql<{ perfis: number; obras: number; racs: number; email: number }>(
      `select (select count(*)::int from sgi_rac.perfil) perfis,
              (select count(*)::int from sgi_rac.obra) obras,
              (select count(*)::int from sgi_rac.rac) racs,
              (select count(*)::int from sgi_rac.config_email) email`);
    expect(c).toEqual({ perfis: 1, obras: 0, racs: 0, email: 1 });
  });

  it('se o login da Gestão Estratégica não existir, falha e não cria nada', async () => {
    const banco = await novoBanco({ comLoginGestao: false, rodarMigrations: false });
    const { rodarTodasMigrations } = await import('./banco');
    await expect(rodarTodasMigrations(banco)).rejects.toThrow(/não encontrado em auth.users/);
    const [r] = await banco.sql<{ existe: boolean }>(
      "select exists (select 1 from pg_namespace where nspname = 'sgi_rac') existe");
    expect(r.existe).toBe(false);
    const [b] = await banco.sql<{ n: number }>('select count(*)::int n from storage.buckets');
    expect(b.n).toBe(0);
  });

  it('meu_perfil devolve permissões do usuário logado', async () => {
    const banco = await novoBanco();
    const gestao = await banco.idDoLogin(EMAIL_GESTAO);
    const perfil = await banco.como(gestao, async (q) =>
      (await q.sql<{ p: any }>('select sgi_rac.meu_perfil() p'))[0].p);
    expect(perfil.nome).toBe('Gestão Estratégica');
    expect(perfil.perfil.pode_acessar_manutencao).toBe(true);
    expect(perfil.perfil.pode_administrar_sgi).toBe(true);
  });
});

// ---------------------------------------------------------------------
// Numeração do RAC
// ---------------------------------------------------------------------
describe('numeração do RAC', () => {
  let c: Cenario;
  beforeEach(async () => { c = await montarCenario(); });

  it('é sequencial por ano e recomeça no ano seguinte', async () => {
    const codigos = await c.banco.como(c.gestao, async (q) => [
      (await criarRac(q, c.obraA)).codigo_controle,
      (await criarRac(q, c.obraB)).codigo_controle,
      (await criarRac(q, c.obraA)).codigo_controle,
      (await criarRac(q, c.obraA, '2027-01-05')).codigo_controle,
    ]);
    expect(codigos).toEqual(['001/2026', '002/2026', '003/2026', '001/2027']);
  });

  it('ignora número enviado pelo app e não deixa alterar depois', async () => {
    await c.banco.como(c.gestao, async (q) => {
      const [r] = await q.sql<{ id: string; codigo_controle: string }>(
        `insert into sgi_rac.rac (numero, ano, id_obra, data_abertura, setor, classificacao, origem, descricao_problema)
         values (999, 1999, $1, '2026-03-10', 'Eng', 'Inicial', 'Processo', 'x')
         returning id, codigo_controle`, [c.obraA]);
      expect(r.codigo_controle).toBe('001/2026');
      await q.sql('update sgi_rac.rac set numero = 50, ano = 2000 where id = $1', [r.id]);
      const [d] = await q.sql<{ codigo_controle: string }>(
        'select codigo_controle from sgi_rac.rac where id = $1', [r.id]);
      expect(d.codigo_controle).toBe('001/2026');
    });
  });
});

// ---------------------------------------------------------------------
// Segurança (RLS e permissões)
// ---------------------------------------------------------------------
describe('acesso por obra e perfil', () => {
  let c: Cenario;
  let racA: string;
  let racB: string;

  beforeEach(async () => {
    c = await montarCenario();
    racA = await c.banco.como(c.ana, async (q) => (await criarRac(q, c.obraA)).id);
    racB = await c.banco.como(c.bia, async (q) => (await criarRac(q, c.obraB)).id);
  });

  it('cada coordenadora só vê os RACs da sua obra; o admin vê todos', async () => {
    const daAna = await c.banco.como(c.ana, (q) => q.sql<{ id: string }>('select id from sgi_rac.rac'));
    const daBia = await c.banco.como(c.bia, (q) => q.sql<{ id: string }>('select id from sgi_rac.rac'));
    const doAdmin = await c.banco.como(c.gestao, (q) => q.sql('select id from sgi_rac.rac'));
    expect(daAna.map((r) => r.id)).toEqual([racA]);
    expect(daBia.map((r) => r.id)).toEqual([racB]);
    expect(doAdmin).toHaveLength(2);
  });

  it('Ana não consegue abrir RAC na obra da Bia', async () => {
    await expect(c.banco.como(c.ana, (q) => criarRac(q, c.obraB)))
      .rejects.toThrow(/row-level security/);
  });

  it('Bia não consegue alterar nem excluir o RAC da Ana', async () => {
    const alteradas = await c.banco.como(c.bia, (q) =>
      q.afetadas("update sgi_rac.rac set descricao_problema = 'hack' where id = $1", [racA]));
    const excluidas = await c.banco.como(c.bia, (q) =>
      q.afetadas('delete from sgi_rac.rac where id = $1', [racA]));
    expect(alteradas).toBe(0);
    expect(excluidas).toBe(0);
    const [r] = await c.banco.sql<{ descricao_problema: string }>(
      'select descricao_problema from sgi_rac.rac where id = $1', [racA]);
    expect(r.descricao_problema).toBe('Problema de teste');
  });

  it('coordenadora edita o próprio RAC, mas não exclui (perfil sem exclusão)', async () => {
    const alteradas = await c.banco.como(c.ana, (q) =>
      q.afetadas("update sgi_rac.rac set local = 'Bloco 2' where id = $1", [racA]));
    const excluidas = await c.banco.como(c.ana, (q) =>
      q.afetadas('delete from sgi_rac.rac where id = $1', [racA]));
    expect(alteradas).toBe(1);
    expect(excluidas).toBe(0);
  });

  it('coordenadora não consegue mover o RAC para outra obra', async () => {
    await expect(c.banco.como(c.ana, (q) =>
      q.sql('update sgi_rac.rac set id_obra = $1 where id = $2', [c.obraB, racA])))
      .rejects.toThrow(/row-level security/);
  });

  it('leitor vê os RACs da obra, mas não cria nem altera', async () => {
    const vistos = await c.banco.como(c.caio, (q) => q.sql('select id from sgi_rac.rac'));
    expect(vistos).toHaveLength(1);
    await expect(c.banco.como(c.caio, (q) => criarRac(q, c.obraA))).rejects.toThrow(/row-level security/);
    const alteradas = await c.banco.como(c.caio, (q) =>
      q.afetadas("update sgi_rac.rac set local = 'x' where id = $1", [racA]));
    expect(alteradas).toBe(0);
  });

  it('plano de ação e 5 porquês seguem o acesso do RAC', async () => {
    await c.banco.como(c.ana, async (q) => {
      await q.sql("insert into sgi_rac.rac_acao (id_rac, acao) values ($1, 'Treinar equipe')", [racA]);
      await q.sql("insert into sgi_rac.rac_causa (id_rac, causa, porques) values ($1, 'Falha', $2)",
        [racA, ['a', 'b', 'c']]);
    });
    await expect(c.banco.como(c.bia, (q) =>
      q.sql("insert into sgi_rac.rac_acao (id_rac, acao) values ($1, 'Intrusa')", [racA])))
      .rejects.toThrow(/row-level security/);
    const vistosBia = await c.banco.como(c.bia, (q) => q.sql('select id from sgi_rac.rac_acao'));
    expect(vistosBia).toHaveLength(0);
  });

  it('5 porquês aceita no máximo 5 respostas', async () => {
    await expect(c.banco.como(c.ana, (q) =>
      q.sql("insert into sgi_rac.rac_causa (id_rac, causa, porques) values ($1, 'x', $2)",
        [racA, ['1', '2', '3', '4', '5', '6']])))
      .rejects.toThrow(/check constraint/);
  });

  it('login sem cadastro no sistema não vê nada', async () => {
    const estranho = await c.banco.criarLogin('outro.sistema@aclf.com.br');
    const r = await c.banco.como(estranho, async (q) => ({
      racs: await q.sql('select id from sgi_rac.rac'),
      obras: await q.sql('select id from sgi_rac.obra'),
      usuarios: await q.sql('select id_usuario from sgi_rac.usuario'),
      perfil: (await q.sql<{ p: unknown }>('select sgi_rac.meu_perfil() p'))[0].p,
    }));
    expect(r).toEqual({ racs: [], obras: [], usuarios: [], perfil: null });
  });

  it('usuário desativado perde o acesso', async () => {
    await c.banco.como(c.gestao, (q) =>
      q.sql('update sgi_rac.usuario set ativo = false where id_usuario = $1', [c.ana]));
    const vistos = await c.banco.como(c.ana, (q) => q.sql('select id from sgi_rac.rac'));
    expect(vistos).toHaveLength(0);
  });

  it('visitante não logado (anon) não acessa o schema', async () => {
    await expect(c.banco.comoAnonimo((q) => q.sql('select id from sgi_rac.rac')))
      .rejects.toThrow(/permission denied/);
  });
});

describe('manutenção (cadastros) só para administrador', () => {
  let c: Cenario;
  beforeEach(async () => { c = await montarCenario(); });

  it('coordenadora não cria obra, não altera perfil e não cadastra usuário', async () => {
    await expect(c.banco.como(c.ana, (q) =>
      q.sql("insert into sgi_rac.obra (nome) values ('Obra pirata')"))).rejects.toThrow(/row-level security/);
    const perfis = await c.banco.como(c.ana, (q) =>
      q.afetadas('update sgi_rac.perfil set pode_excluir_rac = true where pode_excluir_rac = false'));
    expect(perfis).toBe(0);
    await expect(c.banco.como(c.ana, async (q) => {
      const [p] = await q.sql<{ id: string }>("select id from sgi_rac.perfil where nome = 'Administrador'");
      await q.sql('select sgi_rac.adicionar_usuario_por_email($1, $2, $3)', ['bia@aclf.com.br', 'Bia', p.id]);
    })).rejects.toThrow(/Somente usuários com acesso à Manutenção/);
  });

  it('coordenadora não consegue se promover a administradora', async () => {
    const alteradas = await c.banco.como(c.ana, async (q) => {
      const [p] = await q.sql<{ id: string }>("select id from sgi_rac.perfil where nome = 'Administrador'");
      return q.afetadas('update sgi_rac.usuario set id_perfil = $1 where id_usuario = $2', [p.id, c.ana]);
    });
    expect(alteradas).toBe(0);
  });

  it('cadastrar usuário com e-mail sem login dá erro claro', async () => {
    await expect(c.banco.como(c.gestao, async (q) => {
      const [p] = await q.sql<{ id: string }>("select id from sgi_rac.perfil where nome = 'Leitor'");
      await q.sql('select sgi_rac.adicionar_usuario_por_email($1, $2, $3)', ['ninguem@aclf.com.br', 'X', p.id]);
    })).rejects.toThrow(/Não existe login com o e-mail/);
  });

  it('configuração de e-mail: só o admin altera', async () => {
    const pelaAna = await c.banco.como(c.ana, (q) =>
      q.afetadas("update sgi_rac.config_email set remetente_nome = 'x' where id"));
    const peloAdmin = await c.banco.como(c.gestao, (q) =>
      q.afetadas("update sgi_rac.config_email set remetente_nome = 'SGI' where id"));
    expect(pelaAna).toBe(0);
    expect(peloAdmin).toBe(1);
  });

  it('definir_admin_inicial não pode ser chamada pelo app e recusa um 2º admin inicial', async () => {
    await expect(c.banco.como(c.ana, (q) =>
      q.sql("select sgi_rac.definir_admin_inicial('ana@aclf.com.br', 'Ana')")))
      .rejects.toThrow(/permission denied/);
    await expect(c.banco.sql("select sgi_rac.definir_admin_inicial('ana@aclf.com.br', 'Ana')"))
      .rejects.toThrow(/Já existe administrador ativo/);
  });
});

describe('módulos SGI', () => {
  it('registros seguem a mesma regra de obra', async () => {
    const c = await montarCenario();
    await c.banco.como(c.ana, (q) =>
      q.sql("insert into sgi_rac.sgi_registro (id_obra, modulo, titulo) values ($1, 'mudanca', 'MOC A')", [c.obraA]));
    await expect(c.banco.como(c.ana, (q) =>
      q.sql("insert into sgi_rac.sgi_registro (id_obra, modulo, titulo) values ($1, 'mudanca', 'MOC B')", [c.obraB])))
      .rejects.toThrow(/row-level security/);
    const daBia = await c.banco.como(c.bia, (q) => q.sql('select id from sgi_rac.sgi_registro'));
    expect(daBia).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------
// Gestão de Mudança (MOC – FORM.92)
// ---------------------------------------------------------------------
describe('Gestão de Mudança (MOC)', () => {
  let c: Cenario;
  let davi: string; // Administrador SGI, só da Obra A

  beforeEach(async () => {
    c = await montarCenario();
    davi = await c.banco.criarLogin('davi@aclf.com.br');
    await c.banco.como(c.gestao, async (q) => {
      const [p] = await q.sql<{ id: string }>(
        "insert into sgi_rac.perfil (nome, pode_administrar_sgi) values ('Analista SGI', true) returning id");
      await q.sql('select sgi_rac.adicionar_usuario_por_email($1, $2, $3, $4)',
        ['davi@aclf.com.br', 'Davi', p.id, [c.obraA]]);
    });
  });

  const abrirMoc = (q: Consultor, idObra: string, titulo = 'Trocar aditivo') =>
    q.sql<{ id: string; etapa: string }>(
      "insert into sgi_rac.sgi_registro (id_obra, modulo, titulo) values ($1, 'mudanca', $2) returning id, etapa",
      [idObra, titulo]).then((r) => r[0]);

  it('cada módulo começa na 1ª etapa da sua esteira e só aceita etapas dela', async () => {
    await c.banco.como(c.gestao, async (q) => {
      expect((await abrirMoc(q, c.obraA)).etapa).toBe('Abertas');
      const [p] = await q.sql<{ etapa: string }>(
        "insert into sgi_rac.sgi_registro (id_obra, modulo, titulo) values ($1, 'processo_riscos', 'R') returning etapa",
        [c.obraA]);
      expect(p.etapa).toBe('Abertura');
    });
    await expect(c.banco.como(c.gestao, (q) => q.sql(
      "insert into sgi_rac.sgi_registro (id_obra, modulo, titulo, etapa) values ($1, 'mudanca', 'x', 'Execução')",
      [c.obraA]))).rejects.toThrow(/sgi_registro_etapa_check/);
    await expect(c.banco.como(c.gestao, (q) => q.sql(
      "insert into sgi_rac.sgi_registro (id_obra, modulo, titulo, etapa) values ($1, 'processo_acoes', 'x', 'Em Execução')",
      [c.obraA]))).rejects.toThrow(/sgi_registro_etapa_check/);
  });

  it('qualquer usuário da obra abre MOC; comum vê só as suas; Admin SGI vê todas da obra', async () => {
    const mocCaio = await c.banco.como(c.caio, async (q) => (await abrirMoc(q, c.obraA, 'Do Caio')).id);
    const mocAna = await c.banco.como(c.ana, async (q) => (await abrirMoc(q, c.obraA, 'Da Ana')).id);
    const ver = (u: string) => c.banco.como(u, (q) =>
      q.sql<{ id: string }>("select id from sgi_rac.sgi_registro where modulo = 'mudanca' order by titulo"))
      .then((r) => r.map((x) => x.id));

    expect(await ver(c.caio)).toEqual([mocCaio]);
    expect(await ver(c.ana)).toEqual([mocAna]);
    expect(await ver(davi)).toEqual([mocAna, mocCaio]);
    expect(await ver(c.bia)).toEqual([]);
    await expect(c.banco.como(c.caio, (q) => abrirMoc(q, c.obraB))).rejects.toThrow(/row-level security/);
  });

  it('comum não abre MOC já adiantada nem em nome de outra pessoa', async () => {
    await expect(c.banco.como(c.caio, (q) => q.sql(
      "insert into sgi_rac.sgi_registro (id_obra, modulo, titulo, etapa) values ($1, 'mudanca', 'x', 'Em Execução')",
      [c.obraA]))).rejects.toThrow(/row-level security/);
    await expect(c.banco.como(c.caio, (q) => q.sql(
      "insert into sgi_rac.sgi_registro (id_obra, modulo, titulo, criado_por) values ($1, 'mudanca', 'x', $2)",
      [c.obraA, c.ana]))).rejects.toThrow(/row-level security/);
  });

  it('só o Admin SGI muda etapa, edita e exclui MOC', async () => {
    const moc = await c.banco.como(c.ana, async (q) => (await abrirMoc(q, c.obraA)).id);
    const pelaAna = await c.banco.como(c.ana, async (q) => ({
      upd: await q.afetadas("update sgi_rac.sgi_registro set etapa = 'Concluídas' where id = $1", [moc]),
      del: await q.afetadas('delete from sgi_rac.sgi_registro where id = $1', [moc]),
    }));
    expect(pelaAna).toEqual({ upd: 0, del: 0 });
    const peloDavi = await c.banco.como(davi, (q) =>
      q.afetadas("update sgi_rac.sgi_registro set etapa = 'Aguardando Aprovação' where id = $1", [moc]));
    expect(peloDavi).toBe(1);
  });

  it('coordenadora não transforma registro de processo em MOC', async () => {
    const proc = await c.banco.como(c.ana, async (q) => (await q.sql<{ id: string }>(
      "insert into sgi_rac.sgi_registro (id_obra, modulo, titulo) values ($1, 'processo_acoes', 'A') returning id",
      [c.obraA]))[0].id);
    await expect(c.banco.como(c.ana, (q) => q.sql(
      "update sgi_rac.sgi_registro set modulo = 'mudanca', etapa = 'Abertas' where id = $1", [proc])))
      .rejects.toThrow(/row-level security/);
  });

  it('FORM.92: solicitante preenche a parte dele; análise/eficácia só o Admin SGI', async () => {
    const moc = await c.banco.como(c.caio, async (q) => {
      const m = await abrirMoc(q, c.obraA);
      await q.sql(
        `insert into sgi_rac.moc (id_registro, situacao_atual, origens, solicitante_nome, solicitante_assinatura)
         values ($1, 'Aditivo atual atrasa a pega', $2, 'Caio', 'Caio')`, [m.id, ['Melhoria contínua']]);
      await q.sql("insert into sgi_rac.moc_cronograma (id_registro, acao, prazo) values ($1, 'Teste de traço', '2026-12-10')", [m.id]);
      return m.id;
    });

    // Solicitante não pode dar parecer na própria MOC
    await expect(c.banco.como(c.caio, async (q) => {
      const m = await abrirMoc(q, c.obraA, 'Outra');
      await q.sql("insert into sgi_rac.moc (id_registro, parecer) values ($1, 'Aprovada')", [m.id]);
    })).rejects.toThrow(/Somente o Administrador SGI/);
    const altCaio = await c.banco.como(c.caio, (q) =>
      q.afetadas("update sgi_rac.moc set situacao_atual = 'mudou' where id_registro = $1", [moc]));
    expect(altCaio).toBe(0);

    // Ana (mesma obra) não enxerga nem complementa a MOC do Caio
    await expect(c.banco.como(c.ana, (q) =>
      q.sql("insert into sgi_rac.moc_cronograma (id_registro, acao) values ($1, 'Intrusa')", [moc])))
      .rejects.toThrow(/row-level security/);
    expect(await c.banco.como(c.ana, (q) => q.sql('select id_registro from sgi_rac.moc'))).toHaveLength(0);

    // Admin SGI analisa e avança; depois disso o solicitante não inclui mais ações
    await c.banco.como(davi, async (q) => {
      await q.sql(
        `update sgi_rac.moc set numero_controle = 'GM 01.2026', prioridade = 'Emergencial', parecer = 'Aprovada'
          where id_registro = $1`, [moc]);
      await q.sql("update sgi_rac.sgi_registro set etapa = 'Em Execução' where id = $1", [moc]);
    });
    await expect(c.banco.como(c.caio, (q) =>
      q.sql("insert into sgi_rac.moc_cronograma (id_registro, acao) values ($1, 'Depois')", [moc])))
      .rejects.toThrow(/row-level security/);

    const [m] = await c.banco.como(c.caio, (q) => q.sql<{ parecer: string; acoes: number }>(
      `select m.parecer, (select count(*)::int from sgi_rac.moc_cronograma x where x.id_registro = m.id_registro) acoes
         from sgi_rac.moc m where m.id_registro = $1`, [moc]));
    expect(m).toEqual({ parecer: 'Aprovada', acoes: 1 });
  });

  it('FORM.92 só existe para registros de Gestão de Mudança', async () => {
    await expect(c.banco.como(c.gestao, async (q) => {
      const [p] = await q.sql<{ id: string }>(
        "insert into sgi_rac.sgi_registro (id_obra, modulo, titulo) values ($1, 'processo_riscos', 'R') returning id",
        [c.obraA]);
      await q.sql('insert into sgi_rac.moc (id_registro) values ($1)', [p.id]);
    })).rejects.toThrow(/foreign key/);
  });

  it('auditoria registra o FORM.92 pelo id da MOC', async () => {
    const moc = await c.banco.como(c.caio, async (q) => {
      const m = await abrirMoc(q, c.obraA);
      await q.sql("insert into sgi_rac.moc (id_registro, situacao_atual) values ($1, 'x')", [m.id]);
      return m.id;
    });
    const logs = await c.banco.sql<{ acao: string; id_usuario: string }>(
      "select acao, id_usuario from sgi_rac.log_auditoria where tabela = 'moc' and id_registro = $1", [moc]);
    expect(logs).toEqual([{ acao: 'INSERT', id_usuario: c.caio }]);
  });
});

describe('auditoria', () => {
  it('registra quem criou e alterou; só o admin lê; ninguém grava direto', async () => {
    const c = await montarCenario();
    const racA = await c.banco.como(c.ana, async (q) => {
      const r = await criarRac(q, c.obraA);
      await q.sql("update sgi_rac.rac set local = 'Térreo' where id = $1", [r.id]);
      return r.id;
    });
    const logs = await c.banco.como(c.gestao, (q) => q.sql<{ acao: string; id_usuario: string }>(
      "select acao, id_usuario from sgi_rac.log_auditoria where tabela = 'rac' and id_registro = $1 order by id",
      [racA]));
    expect(logs).toEqual([
      { acao: 'INSERT', id_usuario: c.ana },
      { acao: 'UPDATE', id_usuario: c.ana },
    ]);
    const [r] = await c.banco.sql<{ atualizado_por: string }>(
      'select atualizado_por from sgi_rac.rac where id = $1', [racA]);
    expect(r.atualizado_por).toBe(c.ana);

    const vistosAna = await c.banco.como(c.ana, (q) => q.sql('select id from sgi_rac.log_auditoria'));
    expect(vistosAna).toHaveLength(0);
    await expect(c.banco.como(c.ana, (q) =>
      q.sql("insert into sgi_rac.log_auditoria (tabela, acao) values ('rac', 'DELETE')")))
      .rejects.toThrow(/permission denied/);
    await expect(c.banco.como(c.gestao, (q) =>
      q.sql('delete from sgi_rac.log_auditoria where id > 0')))
      .rejects.toThrow(/permission denied/);
  });
});

describe('anexos no Storage', () => {
  it('só envia e vê arquivos de RACs das suas obras', async () => {
    const c = await montarCenario();
    const racA = await c.banco.como(c.ana, async (q) => (await criarRac(q, c.obraA)).id);
    const racB = await c.banco.como(c.bia, async (q) => (await criarRac(q, c.obraB)).id);

    await c.banco.como(c.ana, (q) =>
      q.sql("insert into storage.objects (bucket_id, name) values ('sgi-rac-anexos', $1)", [`${racA}/foto.png`]));
    await expect(c.banco.como(c.ana, (q) =>
      q.sql("insert into storage.objects (bucket_id, name) values ('sgi-rac-anexos', $1)", [`${racB}/foto.png`])))
      .rejects.toThrow(/row-level security/);
    await expect(c.banco.como(c.caio, (q) =>
      q.sql("insert into storage.objects (bucket_id, name) values ('sgi-rac-anexos', $1)", [`${racA}/leitor.png`])))
      .rejects.toThrow(/row-level security/);

    const vistosBia = await c.banco.como(c.bia, (q) =>
      q.sql("select name from storage.objects where bucket_id = 'sgi-rac-anexos'"));
    const vistosCaio = await c.banco.como(c.caio, (q) =>
      q.sql("select name from storage.objects where bucket_id = 'sgi-rac-anexos'"));
    expect(vistosBia).toHaveLength(0);
    expect(vistosCaio).toHaveLength(1);
  });
});
