-- =====================================================================
-- Schema sgi_rac – Plataforma RAC / SGI
-- Projeto Supabase compartilhado com outros sistemas (gestao_asos,
-- hub_ferramentas, ...). Tudo deste sistema fica dentro de sgi_rac.
-- Login: Supabase Auth (auth.users). Autorização: sgi_rac.usuario + perfil.
--
-- COMO USAR: colar o arquivo inteiro no SQL Editor do Supabase e rodar.
-- Roda numa transação só: se der erro em qualquer ponto, nada é criado.
-- =====================================================================

begin;

create schema sgi_rac;

-- ---------------------------------------------------------------------
-- Cadastros base
-- ---------------------------------------------------------------------
create table sgi_rac.obra (
  id            uuid primary key default gen_random_uuid(),
  codigo        text unique,
  nome          text not null,
  localizacao   text,
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table sgi_rac.perfil (
  id                       uuid primary key default gen_random_uuid(),
  nome                     text not null unique,
  pode_ver_todas_obras     boolean not null default false,
  pode_criar_rac           boolean not null default false,
  pode_editar_rac          boolean not null default false,
  pode_excluir_rac         boolean not null default false,
  pode_verificar_eficacia  boolean not null default false,
  pode_acessar_manutencao  boolean not null default false,
  -- "Administrador SGI": na Gestão de Mudança vê todas as MOCs da obra, faz
  -- análise, aprovação e eficácia. Os demais só abrem e acompanham as próprias.
  pode_administrar_sgi     boolean not null default false,
  criado_em                timestamptz not null default now(),
  atualizado_em            timestamptz not null default now()
);

create table sgi_rac.usuario (
  id_usuario    uuid primary key references auth.users(id) on delete cascade,
  nome          text not null,
  email         text not null,
  id_perfil     uuid not null references sgi_rac.perfil(id),
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create unique index usuario_email_uk on sgi_rac.usuario (lower(email));

create table sgi_rac.usuario_obra (
  id_usuario uuid not null references sgi_rac.usuario(id_usuario) on delete cascade,
  id_obra    uuid not null references sgi_rac.obra(id) on delete cascade,
  primary key (id_usuario, id_obra)
);
create index usuario_obra_obra_idx on sgi_rac.usuario_obra (id_obra);

-- ---------------------------------------------------------------------
-- RAC – Registro de Análise de Causa
-- ---------------------------------------------------------------------
create table sgi_rac.rac_sequencia (
  ano           integer primary key,
  ultimo_numero integer not null default 0
);

create table sgi_rac.rac (
  id                          uuid primary key default gen_random_uuid(),
  numero                      integer not null,
  ano                         integer not null,
  codigo_controle             text generated always as (lpad(numero::text, 3, '0') || '/' || ano::text) stored,
  formulario_identificacao    text not null default 'FORM.07',
  formulario_versao           text not null default '06',
  formulario_data_emissao     date not null default date '2025-01-02',
  data_abertura               date not null default current_date,
  id_aberto_por               uuid default auth.uid() references sgi_rac.usuario(id_usuario) on delete set null,
  id_obra                     uuid not null references sgi_rac.obra(id),

  -- Identificação do problema
  setor                       text not null,
  local                       text,
  classificacao               text not null check (classificacao in ('Inicial','Recorrente','Reclamação de Cliente')),
  origem                      text not null check (origem in ('Processo','Auditoria Interna','Auditoria Externa','Reclamação','Outros')),
  origem_outros_detalhes      text,
  forma_contato_reclamacao    text,
  descricao_problema          text not null,

  -- Ação imediata / contenção
  acao_imediata               text,
  id_responsavel_acao_imediata uuid references sgi_rac.usuario(id_usuario) on delete set null,
  responsavel_acao_imediata_nome text,   -- para responsáveis sem login no sistema
  prazo_acao_imediata         date,

  -- Abrangência
  tem_impacto_outros_processos boolean not null default false,
  processos_impactados        text[] not null default '{}',
  descricao_impacto           text,

  -- Risco
  associado_risco_negocio     boolean not null default false,
  detalhes_risco              text,

  -- Padronização / SGI
  necessita_revisao_documento boolean not null default false,
  detalhes_revisao_documento  text,
  necessita_mudanca_sgi       boolean not null default false,

  -- Verificação de eficácia
  status_eficacia             text not null default 'Em Avaliação' check (status_eficacia in ('Em Avaliação','Eficaz','Ineficaz')),
  evidencia_eficacia          text,
  id_verificador              uuid references sgi_rac.usuario(id_usuario) on delete set null,
  verificador_nome            text,
  verificador_cargo           text,
  data_verificacao            date,

  criado_em                   timestamptz not null default now(),
  criado_por                  uuid default auth.uid() references sgi_rac.usuario(id_usuario) on delete set null,
  atualizado_em               timestamptz not null default now(),
  atualizado_por              uuid default auth.uid() references sgi_rac.usuario(id_usuario) on delete set null,

  unique (ano, numero)
);
create index rac_obra_idx on sgi_rac.rac (id_obra);
create index rac_status_idx on sgi_rac.rac (status_eficacia);

-- Estudo de causa (5 porquês)
create table sgi_rac.rac_causa (
  id       uuid primary key default gen_random_uuid(),
  id_rac   uuid not null references sgi_rac.rac(id) on delete cascade,
  ordem    integer not null default 0,
  causa    text not null,
  porques  text[] not null default '{}' check (cardinality(porques) <= 5)
);
create index rac_causa_rac_idx on sgi_rac.rac_causa (id_rac);

-- Plano de ação
create table sgi_rac.rac_acao (
  id               uuid primary key default gen_random_uuid(),
  id_rac           uuid not null references sgi_rac.rac(id) on delete cascade,
  ordem            integer not null default 0,
  acao             text not null,
  id_responsavel   uuid references sgi_rac.usuario(id_usuario) on delete set null,
  responsavel_nome text,
  prazo            date,
  status           text not null default 'Pendente' check (status in ('Pendente','Em Andamento','Concluída')),
  evidencia        text
);
create index rac_acao_rac_idx on sgi_rac.rac_acao (id_rac);
create index rac_acao_resp_idx on sgi_rac.rac_acao (id_responsavel);

-- Anexos (arquivo no Storage, bucket sgi-rac-anexos, caminho "<id_rac>/<arquivo>")
create table sgi_rac.rac_anexo (
  id              uuid primary key default gen_random_uuid(),
  id_rac          uuid not null references sgi_rac.rac(id) on delete cascade,
  caminho_storage text not null unique,
  nome_arquivo    text not null,
  tipo_mime       text,
  tamanho_bytes   bigint,
  criado_em       timestamptz not null default now(),
  criado_por      uuid default auth.uid() references sgi_rac.usuario(id_usuario) on delete set null
);
create index rac_anexo_rac_idx on sgi_rac.rac_anexo (id_rac);

-- ---------------------------------------------------------------------
-- Módulos SGI (MOC e Mapeamento de Processo)
-- ---------------------------------------------------------------------
create table sgi_rac.sgi_registro (
  id               uuid primary key default gen_random_uuid(),
  id_obra          uuid not null references sgi_rac.obra(id),
  modulo           text not null check (modulo in ('mudanca','processo_fluxo','processo_riscos','processo_oportunidades','processo_indicadores','processo_acoes')),
  titulo           text not null,          -- MOC: título da solicitação
  descricao        text,                   -- MOC: mudança solicitada
  -- Cada módulo tem a sua esteira. Se o app não mandar a etapa, o trigger
  -- sgi_registro_etapa_inicial coloca a primeira da esteira do módulo.
  etapa            text not null,
  id_responsavel   uuid references sgi_rac.usuario(id_usuario) on delete set null,
  responsavel_nome text,                   -- MOC: solicitado por
  data             date not null default current_date, -- MOC: data da solicitação
  prioridade       text check (prioridade in ('Baixa','Média','Alta','Crítica')),
  area_impacto     text,                   -- MOC: setor
  valor_meta       text,
  valor_atual      text,
  criado_em        timestamptz not null default now(),
  criado_por       uuid default auth.uid() references sgi_rac.usuario(id_usuario) on delete set null,
  atualizado_em    timestamptz not null default now(),
  atualizado_por   uuid default auth.uid() references sgi_rac.usuario(id_usuario) on delete set null,

  constraint sgi_registro_etapa_check check (
    case when modulo = 'mudanca'
      then etapa in ('Abertas','Aguardando Aprovação','Em Execução','Concluídas','Aguardando Eficácia')
      else etapa in ('Abertura','Planejamento','Avaliação','Execução','Concluído')
    end),
  unique (id, modulo)  -- permite que sgi_rac.moc exija modulo = 'mudanca'
);
create index sgi_registro_obra_modulo_idx on sgi_rac.sgi_registro (id_obra, modulo);
create index sgi_registro_criado_por_idx on sgi_rac.sgi_registro (criado_por);

-- ---------------------------------------------------------------------
-- Gestão de Mudança – FORM.92 (uma linha por MOC, só para modulo 'mudanca')
-- Título, mudança solicitada, solicitante, data e setor ficam em
-- sgi_registro (ver comentários acima); aqui vai o restante do formulário.
-- Campos vazios no app ('') devem ser gravados como null.
-- ---------------------------------------------------------------------
create table sgi_rac.moc (
  id_registro             uuid primary key,
  modulo                  text not null default 'mudanca' check (modulo = 'mudanca'),

  -- Cabeçalho (preenchido pelo SGI)
  numero_controle         text unique,             -- ex.: GM 01.2026

  -- 1.1 Descrição e origem da necessidade
  situacao_atual          text,
  origens                 text[] not null default '{}',
  origem_outra            text,

  -- 1.2 Riscos, impactos e atualização do SGI
  riscos_impactos         text,
  atualizacao_sgi         text check (atualizacao_sgi in ('Documentos','Não se aplica')),
  documentos_especificar  text,

  -- 1.3 Viabilidade e recursos
  viabilidade_tecnica     text,
  recursos                text,

  -- 3. Análise (SGI)
  avaliado_por            text,
  avaliador_funcao        text,
  data_analise            date,
  prioridade              text check (prioridade in ('Emergencial','Alta','Média','Baixa')),
  parecer                 text check (parecer in ('Aprovada','Aprovada parcialmente','Rejeitada')),
  liberacao_recursos      text check (liberacao_recursos in ('Liberados','Liberados parcialmente','Não liberados','Não aplicável')),
  liberacao_justificativa text,

  -- 4. Validação final
  solicitante_nome        text,
  solicitante_assinatura  text,
  solicitante_data        date,
  aprovador_nome          text,                    -- SGI
  aprovador_assinatura    text,                    -- SGI
  aprovador_data          date,                    -- SGI

  -- 5. Eficácia (SGI)
  eficacia_objetivo       text check (eficacia_objetivo in ('Sim','Parcialmente','Não')),
  eficacia_comunicada     text check (eficacia_comunicada in ('Sim, para todos os envolvidos','Parcialmente','Não')),
  eficacia_cronograma     text check (eficacia_cronograma in ('Sim','Não')),
  avaliador_eficacia      text,
  data_eficacia           date,

  criado_em               timestamptz not null default now(),
  atualizado_em           timestamptz not null default now(),
  atualizado_por          uuid default auth.uid() references sgi_rac.usuario(id_usuario) on delete set null,

  foreign key (id_registro, modulo) references sgi_rac.sgi_registro (id, modulo) on delete cascade
);

-- 2. Cronograma de implementação da MOC
create table sgi_rac.moc_cronograma (
  id               uuid primary key default gen_random_uuid(),
  id_registro      uuid not null references sgi_rac.moc(id_registro) on delete cascade,
  ordem            integer not null default 0,
  acao             text not null,
  responsavel_nome text,
  prazo            date,
  status           text not null default 'Não iniciado' check (status in ('Não iniciado','Em andamento','Concluído'))
);
create index moc_cronograma_registro_idx on sgi_rac.moc_cronograma (id_registro);

-- ---------------------------------------------------------------------
-- Configuração de e-mail (linha única). A SENHA NÃO FICA AQUI:
-- vai como secret da Edge Function de envio.
-- ---------------------------------------------------------------------
create table sgi_rac.config_email (
  id                         boolean primary key default true check (id),
  smtp_host                  text,
  smtp_porta                 integer,
  smtp_seguranca             text check (smtp_seguranca in ('TLS','SSL','NONE')),
  smtp_requer_autenticacao   boolean not null default true,
  smtp_usuario               text,
  remetente_email            text,
  remetente_nome             text,
  destinatarios_padrao       text,
  destinatarios_cc           text,
  enviar_para_equipe_obra    boolean not null default true,
  enviar_ao_criar            boolean not null default true,
  enviar_ao_atualizar        boolean not null default false,
  assunto_modelo             text,
  cabecalho_logo_url         text,
  cabecalho_titulo           text,
  cabecalho_subtitulo        text,
  mensagem_intro             text,
  incluir_descricao_problema boolean not null default true,
  incluir_acao_imediata      boolean not null default true,
  incluir_5_porques          boolean not null default true,
  incluir_plano_acao         boolean not null default true,
  incluir_fotos              boolean not null default true,
  texto_adicional            text,
  imagem_adicional_url       text,
  rodape                     text,
  atualizado_em              timestamptz not null default now(),
  atualizado_por             uuid default auth.uid() references sgi_rac.usuario(id_usuario) on delete set null
);

-- ---------------------------------------------------------------------
-- Auditoria
-- ---------------------------------------------------------------------
create table sgi_rac.log_auditoria (
  id            bigint generated always as identity primary key,
  tabela        text not null,
  id_registro   text,
  acao          text not null check (acao in ('INSERT','UPDATE','DELETE')),
  dados_antigos jsonb,
  dados_novos   jsonb,
  id_usuario    uuid,
  ocorrido_em   timestamptz not null default now()
);
create index log_auditoria_registro_idx on sgi_rac.log_auditoria (tabela, id_registro);

-- =====================================================================
-- Funções auxiliares (padrão dos outros schemas: SECURITY DEFINER,
-- search_path vazio)
-- =====================================================================
create or replace function sgi_rac.eh_usuario_ativo()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from sgi_rac.usuario u where u.id_usuario = (select auth.uid()) and u.ativo);
$$;

create or replace function sgi_rac.tem_permissao(p_permissao text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case p_permissao
      when 'ver_todas_obras'    then pf.pode_ver_todas_obras
      when 'criar_rac'          then pf.pode_criar_rac
      when 'editar_rac'         then pf.pode_editar_rac
      when 'excluir_rac'        then pf.pode_excluir_rac
      when 'verificar_eficacia' then pf.pode_verificar_eficacia
      when 'manutencao'         then pf.pode_acessar_manutencao
      when 'administrar_sgi'    then pf.pode_administrar_sgi
      else false end
    from sgi_rac.usuario u
    join sgi_rac.perfil pf on pf.id = u.id_perfil
    where u.id_usuario = (select auth.uid()) and u.ativo
  ), false);
$$;

create or replace function sgi_rac.obras_do_usuario()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select o.id from sgi_rac.obra o
   where sgi_rac.tem_permissao('ver_todas_obras')
  union
  select uo.id_obra from sgi_rac.usuario_obra uo
    join sgi_rac.usuario u on u.id_usuario = uo.id_usuario
   where uo.id_usuario = (select auth.uid()) and u.ativo;
$$;

-- Perfil + permissões + obras do usuário logado (para o front)
create or replace function sgi_rac.meu_perfil()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id_usuario', u.id_usuario,
    'nome', u.nome,
    'email', u.email,
    'perfil', to_jsonb(pf),
    'obras', coalesce((select jsonb_agg(x) from sgi_rac.obras_do_usuario() x), '[]'::jsonb)
  )
  from sgi_rac.usuario u
  join sgi_rac.perfil pf on pf.id = u.id_perfil
  where u.id_usuario = (select auth.uid()) and u.ativo;
$$;

-- Cadastro de usuário pela tela de manutenção (o login já precisa existir em auth.users)
create or replace function sgi_rac.adicionar_usuario_por_email(
  p_email text, p_nome text, p_id_perfil uuid, p_obras uuid[] default '{}')
returns sgi_rac.usuario language plpgsql security definer set search_path = '' as $$
declare
  v_id  uuid;
  v_row sgi_rac.usuario;
begin
  if not sgi_rac.tem_permissao('manutencao') then
    raise exception 'Somente usuários com acesso à Manutenção podem cadastrar usuários.';
  end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then
    raise exception 'Não existe login com o e-mail %. A pessoa precisa entrar no sistema uma vez (ou ser convidada) antes.', p_email;
  end if;
  insert into sgi_rac.usuario (id_usuario, nome, email, id_perfil)
  values (v_id, p_nome, lower(trim(p_email)), p_id_perfil)
  on conflict (id_usuario) do update
    set nome = excluded.nome, email = excluded.email, id_perfil = excluded.id_perfil, ativo = true
  returning * into v_row;
  delete from sgi_rac.usuario_obra where id_usuario = v_id;
  insert into sgi_rac.usuario_obra (id_usuario, id_obra)
  select v_id, unnest(coalesce(p_obras, '{}'));
  return v_row;
end $$;

-- Primeiro administrador: rodar UMA vez pelo SQL Editor
--   select sgi_rac.definir_admin_inicial('email@aclf.com.br', 'Nome');
create or replace function sgi_rac.definir_admin_inicial(p_email text, p_nome text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_perfil uuid;
begin
  if exists (select 1 from sgi_rac.usuario u join sgi_rac.perfil pf on pf.id = u.id_perfil
             where pf.pode_acessar_manutencao and u.ativo) then
    raise exception 'Já existe administrador ativo. Cadastre novos usuários pela aplicação.';
  end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then raise exception 'Login % não encontrado em auth.users.', p_email; end if;
  select id into v_perfil from sgi_rac.perfil where nome = 'Administrador';
  insert into sgi_rac.usuario (id_usuario, nome, email, id_perfil)
  values (v_id, p_nome, lower(trim(p_email)), v_perfil)
  on conflict (id_usuario) do update set id_perfil = excluded.id_perfil, ativo = true;
end $$;

-- =====================================================================
-- Triggers
-- =====================================================================
create or replace function sgi_rac.trg_atualizado_em()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

create or replace function sgi_rac.trg_atualizado_por()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.atualizado_por := (select auth.uid());
  return new;
end $$;

-- Numeração sequencial do RAC por ano, gerada no banco (sem repetição)
create or replace function sgi_rac.trg_rac_numerar()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.ano := extract(year from coalesce(new.data_abertura, current_date))::int;
    insert into sgi_rac.rac_sequencia as s (ano, ultimo_numero) values (new.ano, 1)
    on conflict (ano) do update set ultimo_numero = s.ultimo_numero + 1
    returning ultimo_numero into new.numero;
  else
    new.numero := old.numero;
    new.ano    := old.ano;
  end if;
  return new;
end $$;

-- Etapa inicial conforme a esteira do módulo
create or replace function sgi_rac.trg_sgi_registro_etapa_inicial()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.etapa is null then
    new.etapa := case when new.modulo = 'mudanca' then 'Abertas' else 'Abertura' end;
  end if;
  return new;
end $$;

-- MOC: campos de análise, aprovação e eficácia são exclusivos do Administrador SGI.
-- (Alterações já são barradas pelo RLS; isto cobre a inclusão pelo solicitante.)
-- Sem usuário logado (SQL Editor / service_role) não há restrição.
create or replace function sgi_rac.trg_moc_campos_sgi()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and not sgi_rac.tem_permissao('administrar_sgi')
     and (new.numero_controle is not null or new.avaliado_por is not null or new.avaliador_funcao is not null
          or new.data_analise is not null or new.prioridade is not null or new.parecer is not null
          or new.liberacao_recursos is not null or new.liberacao_justificativa is not null
          or new.aprovador_nome is not null or new.aprovador_assinatura is not null or new.aprovador_data is not null
          or new.eficacia_objetivo is not null or new.eficacia_comunicada is not null
          or new.eficacia_cronograma is not null or new.avaliador_eficacia is not null or new.data_eficacia is not null)
  then
    raise exception 'Somente o Administrador SGI preenche nº de controle, análise, aprovação e eficácia da MOC.';
  end if;
  return new;
end $$;

-- Log de auditoria genérico
create or replace function sgi_rac.trg_auditoria()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_old jsonb; v_new jsonb;
begin
  if tg_op <> 'INSERT' then v_old := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then v_new := to_jsonb(new); end if;
  insert into sgi_rac.log_auditoria (tabela, id_registro, acao, dados_antigos, dados_novos, id_usuario)
  values (tg_table_name,
          coalesce(v_new->>'id', v_old->>'id', v_new->>'id_registro', v_old->>'id_registro',
                   v_new->>'id_usuario', v_old->>'id_usuario'),
          tg_op, v_old, v_new, (select auth.uid()));
  return null;
end $$;

create trigger rac_numerar before insert or update on sgi_rac.rac
  for each row execute function sgi_rac.trg_rac_numerar();

create trigger obra_atualizado_em before update on sgi_rac.obra for each row execute function sgi_rac.trg_atualizado_em();
create trigger perfil_atualizado_em before update on sgi_rac.perfil for each row execute function sgi_rac.trg_atualizado_em();
create trigger usuario_atualizado_em before update on sgi_rac.usuario for each row execute function sgi_rac.trg_atualizado_em();
create trigger rac_atualizado_em before update on sgi_rac.rac for each row execute function sgi_rac.trg_atualizado_em();
create trigger rac_atualizado_por before update on sgi_rac.rac for each row execute function sgi_rac.trg_atualizado_por();
create trigger sgi_registro_atualizado_em before update on sgi_rac.sgi_registro for each row execute function sgi_rac.trg_atualizado_em();
create trigger sgi_registro_atualizado_por before update on sgi_rac.sgi_registro for each row execute function sgi_rac.trg_atualizado_por();
create trigger sgi_registro_etapa_inicial before insert on sgi_rac.sgi_registro for each row execute function sgi_rac.trg_sgi_registro_etapa_inicial();
create trigger moc_atualizado_em before update on sgi_rac.moc for each row execute function sgi_rac.trg_atualizado_em();
create trigger moc_atualizado_por before update on sgi_rac.moc for each row execute function sgi_rac.trg_atualizado_por();
create trigger moc_campos_sgi before insert or update on sgi_rac.moc for each row execute function sgi_rac.trg_moc_campos_sgi();
create trigger config_email_atualizado_em before update on sgi_rac.config_email for each row execute function sgi_rac.trg_atualizado_em();
create trigger config_email_atualizado_por before update on sgi_rac.config_email for each row execute function sgi_rac.trg_atualizado_por();

create trigger auditoria after insert or update or delete on sgi_rac.rac          for each row execute function sgi_rac.trg_auditoria();
create trigger auditoria after insert or update or delete on sgi_rac.rac_causa    for each row execute function sgi_rac.trg_auditoria();
create trigger auditoria after insert or update or delete on sgi_rac.rac_acao     for each row execute function sgi_rac.trg_auditoria();
create trigger auditoria after insert or update or delete on sgi_rac.rac_anexo    for each row execute function sgi_rac.trg_auditoria();
create trigger auditoria after insert or update or delete on sgi_rac.sgi_registro for each row execute function sgi_rac.trg_auditoria();
create trigger auditoria after insert or update or delete on sgi_rac.moc          for each row execute function sgi_rac.trg_auditoria();
create trigger auditoria after insert or update or delete on sgi_rac.moc_cronograma for each row execute function sgi_rac.trg_auditoria();
create trigger auditoria after insert or update or delete on sgi_rac.usuario      for each row execute function sgi_rac.trg_auditoria();
create trigger auditoria after insert or update or delete on sgi_rac.usuario_obra for each row execute function sgi_rac.trg_auditoria();
create trigger auditoria after insert or update or delete on sgi_rac.perfil       for each row execute function sgi_rac.trg_auditoria();
create trigger auditoria after insert or update or delete on sgi_rac.obra         for each row execute function sgi_rac.trg_auditoria();
create trigger auditoria after insert or update or delete on sgi_rac.config_email for each row execute function sgi_rac.trg_auditoria();

-- =====================================================================
-- RLS
-- =====================================================================
alter table sgi_rac.obra          enable row level security;
alter table sgi_rac.perfil        enable row level security;
alter table sgi_rac.usuario       enable row level security;
alter table sgi_rac.usuario_obra  enable row level security;
alter table sgi_rac.rac_sequencia enable row level security;
alter table sgi_rac.rac           enable row level security;
alter table sgi_rac.rac_causa     enable row level security;
alter table sgi_rac.rac_acao      enable row level security;
alter table sgi_rac.rac_anexo     enable row level security;
alter table sgi_rac.sgi_registro  enable row level security;
alter table sgi_rac.moc           enable row level security;
alter table sgi_rac.moc_cronograma enable row level security;
alter table sgi_rac.config_email  enable row level security;
alter table sgi_rac.log_auditoria enable row level security;

-- Cadastros: leitura para usuários ativos, escrita para quem tem Manutenção
create policy obra_select on sgi_rac.obra for select to authenticated using ((select sgi_rac.eh_usuario_ativo()));
create policy obra_write  on sgi_rac.obra for all to authenticated
  using ((select sgi_rac.tem_permissao('manutencao'))) with check ((select sgi_rac.tem_permissao('manutencao')));

create policy perfil_select on sgi_rac.perfil for select to authenticated using ((select sgi_rac.eh_usuario_ativo()));
create policy perfil_write  on sgi_rac.perfil for all to authenticated
  using ((select sgi_rac.tem_permissao('manutencao'))) with check ((select sgi_rac.tem_permissao('manutencao')));

create policy usuario_select on sgi_rac.usuario for select to authenticated
  using (id_usuario = (select auth.uid()) or (select sgi_rac.eh_usuario_ativo()));
create policy usuario_write  on sgi_rac.usuario for all to authenticated
  using ((select sgi_rac.tem_permissao('manutencao'))) with check ((select sgi_rac.tem_permissao('manutencao')));

create policy usuario_obra_select on sgi_rac.usuario_obra for select to authenticated
  using (id_usuario = (select auth.uid()) or (select sgi_rac.tem_permissao('manutencao')));
create policy usuario_obra_write  on sgi_rac.usuario_obra for all to authenticated
  using ((select sgi_rac.tem_permissao('manutencao'))) with check ((select sgi_rac.tem_permissao('manutencao')));

-- rac_sequencia: sem policy (só o trigger SECURITY DEFINER mexe)

-- RAC: só vê/edita RACs das obras a que tem acesso
create policy rac_select on sgi_rac.rac for select to authenticated
  using (id_obra in (select sgi_rac.obras_do_usuario()));
create policy rac_insert on sgi_rac.rac for insert to authenticated
  with check ((select sgi_rac.tem_permissao('criar_rac')) and id_obra in (select sgi_rac.obras_do_usuario()));
create policy rac_update on sgi_rac.rac for update to authenticated
  using (((select sgi_rac.tem_permissao('editar_rac')) or (select sgi_rac.tem_permissao('verificar_eficacia')))
         and id_obra in (select sgi_rac.obras_do_usuario()))
  with check (((select sgi_rac.tem_permissao('editar_rac')) or (select sgi_rac.tem_permissao('verificar_eficacia')))
         and id_obra in (select sgi_rac.obras_do_usuario()));
create policy rac_delete on sgi_rac.rac for delete to authenticated
  using ((select sgi_rac.tem_permissao('excluir_rac')) and id_obra in (select sgi_rac.obras_do_usuario()));

-- Filhos do RAC: herdam o acesso do RAC
create policy rac_causa_select on sgi_rac.rac_causa for select to authenticated
  using (exists (select 1 from sgi_rac.rac r where r.id = id_rac));
create policy rac_causa_write on sgi_rac.rac_causa for all to authenticated
  using (((select sgi_rac.tem_permissao('criar_rac')) or (select sgi_rac.tem_permissao('editar_rac')))
         and exists (select 1 from sgi_rac.rac r where r.id = id_rac))
  with check (((select sgi_rac.tem_permissao('criar_rac')) or (select sgi_rac.tem_permissao('editar_rac')))
         and exists (select 1 from sgi_rac.rac r where r.id = id_rac));

create policy rac_acao_select on sgi_rac.rac_acao for select to authenticated
  using (exists (select 1 from sgi_rac.rac r where r.id = id_rac));
create policy rac_acao_write on sgi_rac.rac_acao for all to authenticated
  using (((select sgi_rac.tem_permissao('criar_rac')) or (select sgi_rac.tem_permissao('editar_rac')))
         and exists (select 1 from sgi_rac.rac r where r.id = id_rac))
  with check (((select sgi_rac.tem_permissao('criar_rac')) or (select sgi_rac.tem_permissao('editar_rac')))
         and exists (select 1 from sgi_rac.rac r where r.id = id_rac));

create policy rac_anexo_select on sgi_rac.rac_anexo for select to authenticated
  using (exists (select 1 from sgi_rac.rac r where r.id = id_rac));
create policy rac_anexo_write on sgi_rac.rac_anexo for all to authenticated
  using (((select sgi_rac.tem_permissao('criar_rac')) or (select sgi_rac.tem_permissao('editar_rac')))
         and exists (select 1 from sgi_rac.rac r where r.id = id_rac))
  with check (((select sgi_rac.tem_permissao('criar_rac')) or (select sgi_rac.tem_permissao('editar_rac')))
         and exists (select 1 from sgi_rac.rac r where r.id = id_rac));

-- Módulos SGI: sempre restritos às obras do usuário.
--  * Mapeamento de Processo: mesmas permissões do RAC (criar/editar/excluir).
--  * Gestão de Mudança (MOC):
--      - qualquer usuário ativo da obra abre uma MOC (na 1ª etapa, em nome próprio);
--      - usuário comum vê só as MOCs que abriu;
--      - Administrador SGI vê todas, muda etapa, edita e exclui.
create policy sgi_registro_select on sgi_rac.sgi_registro for select to authenticated
  using (id_obra in (select sgi_rac.obras_do_usuario())
         and (modulo <> 'mudanca'
              or (select sgi_rac.tem_permissao('administrar_sgi'))
              or criado_por = (select auth.uid())));
create policy sgi_registro_insert on sgi_rac.sgi_registro for insert to authenticated
  with check (id_obra in (select sgi_rac.obras_do_usuario())
              and case when modulo = 'mudanca'
                    then criado_por = (select auth.uid())
                         and ((select sgi_rac.tem_permissao('administrar_sgi')) or etapa = 'Abertas')
                    else (select sgi_rac.tem_permissao('criar_rac'))
                  end);
create policy sgi_registro_update on sgi_rac.sgi_registro for update to authenticated
  using (id_obra in (select sgi_rac.obras_do_usuario())
         and case when modulo = 'mudanca' then (select sgi_rac.tem_permissao('administrar_sgi'))
                  else (select sgi_rac.tem_permissao('editar_rac')) end)
  with check (id_obra in (select sgi_rac.obras_do_usuario())
         and case when modulo = 'mudanca' then (select sgi_rac.tem_permissao('administrar_sgi'))
                  else (select sgi_rac.tem_permissao('editar_rac')) end);
create policy sgi_registro_delete on sgi_rac.sgi_registro for delete to authenticated
  using (id_obra in (select sgi_rac.obras_do_usuario())
         and case when modulo = 'mudanca' then (select sgi_rac.tem_permissao('administrar_sgi'))
                  else (select sgi_rac.tem_permissao('excluir_rac')) end);

-- FORM.92 e cronograma: herdam a visibilidade da MOC. O solicitante só inclui
-- enquanto a MOC dele está em 'Abertas'; depois disso, só o Administrador SGI.
create policy moc_select on sgi_rac.moc for select to authenticated
  using (exists (select 1 from sgi_rac.sgi_registro r where r.id = id_registro));
create policy moc_insert on sgi_rac.moc for insert to authenticated
  with check (exists (select 1 from sgi_rac.sgi_registro r
                      where r.id = id_registro
                        and ((select sgi_rac.tem_permissao('administrar_sgi'))
                             or (r.criado_por = (select auth.uid()) and r.etapa = 'Abertas'))));
create policy moc_update on sgi_rac.moc for update to authenticated
  using ((select sgi_rac.tem_permissao('administrar_sgi'))
         and exists (select 1 from sgi_rac.sgi_registro r where r.id = id_registro))
  with check ((select sgi_rac.tem_permissao('administrar_sgi'))
         and exists (select 1 from sgi_rac.sgi_registro r where r.id = id_registro));
create policy moc_delete on sgi_rac.moc for delete to authenticated
  using ((select sgi_rac.tem_permissao('administrar_sgi'))
         and exists (select 1 from sgi_rac.sgi_registro r where r.id = id_registro));

create policy moc_cronograma_select on sgi_rac.moc_cronograma for select to authenticated
  using (exists (select 1 from sgi_rac.sgi_registro r where r.id = id_registro));
create policy moc_cronograma_insert on sgi_rac.moc_cronograma for insert to authenticated
  with check (exists (select 1 from sgi_rac.sgi_registro r
                      where r.id = id_registro
                        and ((select sgi_rac.tem_permissao('administrar_sgi'))
                             or (r.criado_por = (select auth.uid()) and r.etapa = 'Abertas'))));
create policy moc_cronograma_update on sgi_rac.moc_cronograma for update to authenticated
  using ((select sgi_rac.tem_permissao('administrar_sgi'))
         and exists (select 1 from sgi_rac.sgi_registro r where r.id = id_registro))
  with check ((select sgi_rac.tem_permissao('administrar_sgi'))
         and exists (select 1 from sgi_rac.sgi_registro r where r.id = id_registro));
create policy moc_cronograma_delete on sgi_rac.moc_cronograma for delete to authenticated
  using ((select sgi_rac.tem_permissao('administrar_sgi'))
         and exists (select 1 from sgi_rac.sgi_registro r where r.id = id_registro));

create policy config_email_select on sgi_rac.config_email for select to authenticated using ((select sgi_rac.eh_usuario_ativo()));
create policy config_email_update on sgi_rac.config_email for update to authenticated
  using ((select sgi_rac.tem_permissao('manutencao'))) with check ((select sgi_rac.tem_permissao('manutencao')));

create policy log_auditoria_select on sgi_rac.log_auditoria for select to authenticated
  using ((select sgi_rac.tem_permissao('manutencao')));

-- =====================================================================
-- Grants
-- =====================================================================
grant usage on schema sgi_rac to authenticated, service_role;
grant select, insert, update, delete on all tables in schema sgi_rac to authenticated;
grant all on all tables in schema sgi_rac to service_role;
grant usage, select on all sequences in schema sgi_rac to authenticated, service_role;
revoke insert, update, delete on sgi_rac.log_auditoria, sgi_rac.rac_sequencia from authenticated;

revoke execute on all functions in schema sgi_rac from public, anon;
grant execute on function sgi_rac.eh_usuario_ativo(), sgi_rac.tem_permissao(text), sgi_rac.obras_do_usuario(),
  sgi_rac.meu_perfil(), sgi_rac.adicionar_usuario_por_email(text, text, uuid, uuid[]) to authenticated;
revoke execute on function sgi_rac.definir_admin_inicial(text, text) from authenticated;
grant execute on all functions in schema sgi_rac to service_role;

-- =====================================================================
-- Storage: bucket privado para anexos/fotos dos RACs
-- Caminho do arquivo: "<id_rac>/<nome-do-arquivo>"
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sgi-rac-anexos', 'sgi-rac-anexos', false, 10485760,
        array['image/png','image/jpeg','image/webp','image/gif','application/pdf'])
on conflict (id) do nothing;

create policy sgi_rac_anexos_select on storage.objects for select to authenticated
  using (bucket_id = 'sgi-rac-anexos'
         and exists (select 1 from sgi_rac.rac r
                     where r.id::text = (storage.foldername(name))[1]
                       and r.id_obra in (select sgi_rac.obras_do_usuario())));
create policy sgi_rac_anexos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'sgi-rac-anexos'
         and ((select sgi_rac.tem_permissao('criar_rac')) or (select sgi_rac.tem_permissao('editar_rac')))
         and exists (select 1 from sgi_rac.rac r
                     where r.id::text = (storage.foldername(name))[1]
                       and r.id_obra in (select sgi_rac.obras_do_usuario())));
create policy sgi_rac_anexos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'sgi-rac-anexos'
         and ((select sgi_rac.tem_permissao('editar_rac')) or (select sgi_rac.tem_permissao('excluir_rac')))
         and exists (select 1 from sgi_rac.rac r
                     where r.id::text = (storage.foldername(name))[1]
                       and r.id_obra in (select sgi_rac.obras_do_usuario())));

-- =====================================================================
-- Dados iniciais (mínimo necessário, sem dados fictícios)
-- Obras, demais perfis e usuários são cadastrados pela tela de Manutenção.
-- =====================================================================

-- Perfil administrador (necessário para o primeiro acesso)
insert into sgi_rac.perfil (nome, pode_ver_todas_obras, pode_criar_rac, pode_editar_rac, pode_excluir_rac, pode_verificar_eficacia, pode_acessar_manutencao, pode_administrar_sgi)
values ('Administrador', true, true, true, true, true, true, true);

-- Linha única de configuração de e-mail, em branco (preenchida pela tela)
insert into sgi_rac.config_email (id) values (true);

-- Primeiro usuário: Gestão Estratégica (o login já existe em auth.users)
insert into sgi_rac.usuario (id_usuario, nome, email, id_perfil)
select u.id, 'Gestão Estratégica', lower(u.email), p.id
  from auth.users u
  cross join sgi_rac.perfil p
 where lower(u.email) = 'gestaoestrategica@aclf.com.br'
   and p.nome = 'Administrador';

do $$
begin
  if not exists (select 1 from sgi_rac.usuario where email = 'gestaoestrategica@aclf.com.br') then
    raise exception 'Login gestaoestrategica@aclf.com.br não encontrado em auth.users. Nada foi criado.';
  end if;
end $$;

commit;
