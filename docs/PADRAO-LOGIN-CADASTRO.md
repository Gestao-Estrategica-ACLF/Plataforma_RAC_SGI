# Prompt: padrão de login, cadastro e e-mails das ferramentas da Gestão Estratégica (Grupo ACLF)

> Cole este documento inteiro no início da conversa com a IA (ou entregue ao desenvolvedor) ao criar uma nova ferramenta do setor.
> Ele descreve o padrão já implementado e validado no **SGIntegra**. Troque tudo que estiver entre `<sinais>` pelos valores da nova ferramenta.

---

## 0. Contexto e regras gerais

Você vai implementar login, cadastro, confirmação de e-mail, recuperação de senha, controle de acesso e notificações por e-mail numa nova ferramenta interna do Grupo ACLF, seguindo **exatamente** o padrão abaixo.

- **Idioma:** toda a interface, mensagens de erro e e-mails em **português do Brasil**.
- **Stack de referência:** React + TypeScript + Vite + Tailwind, `@supabase/supabase-js@2`.
- **Backend:** um projeto Supabase **compartilhado** por todas as ferramentas do setor.
  - O **Auth (`auth.users`) é único e compartilhado**: a mesma conta (e-mail + senha) serve para todas as ferramentas.
  - Cada ferramenta tem **seu próprio schema** (ex.: `plataforma_rac_sgi`). A nova usará `<schema_da_ferramenta>`.
  - O "acesso" a uma ferramenta é decidido pela tabela `usuarios` **do schema dela**, e não pela existência da conta no Auth.
- **Nunca** altere tabelas, triggers ou configurações do Auth que afetem as outras ferramentas sem aprovação explícita. Nunca apague nem bloqueie contas do Auth.
- **Nunca** coloque senhas, service role key ou senha SMTP no código ou em arquivos versionados. O front-end usa só a URL e a publishable key, em `.env.local` (no `.gitignore`):
  ```
  VITE_SUPABASE_URL=...
  VITE_SUPABASE_PUBLISHABLE_KEY=...
  ```
- **Domínio permitido para cadastro:** só `@aclf.com.br`, validado no front **e** no banco.

---

## 1. Estrutura do banco (schema da ferramenta)

### 1.1 Tabelas mínimas

```sql
create schema if not exists <schema>;

create table <schema>.perfis (
  id text primary key,                -- ex.: 'perfil-comum', 'perfil-sgi'
  nome text not null,
  admin_sgi boolean not null default false,   -- administradores: recebem notificações, aprovam cadastros
  pode_manutencao boolean not null default false,
  -- ...demais flags pode_* específicas da ferramenta
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table <schema>.usuarios (
  id text primary key default gen_random_uuid()::text,
  email text not null unique,          -- sempre em minúsculas
  nome text not null,
  perfil_id text references <schema>.perfis(id),
  setor text,
  status text not null default 'ativo' check (status in ('ativo','pendente','recusado')),
  ativo boolean not null default true,
  avatar text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

Crie o trigger `tg_set_updated_at` para manter `updated_at` atualizado.

### 1.2 Funções auxiliares de permissão (SECURITY DEFINER)

Todas com `security definer`, `set search_path = <schema>, public`, comparando o e-mail do JWT (`lower(auth.jwt() ->> 'email')`) com `usuarios.email`.

- `eh_usuario_autorizado() returns boolean`: existe usuário com esse e-mail, `ativo = true` e `status = 'ativo'`.
- `tem_permissao(p text) returns boolean`: o usuário autorizado tem a flag `pode_<p>` (ou `admin_sgi`) verdadeira no perfil.
- Outras de escopo, se a ferramenta precisar (no RAC existe `pode_ver_obra(text)`).

### 1.3 RLS

Ative RLS em **todas** as tabelas do schema.

- `usuarios`:
  - **select:** `eh_usuario_autorizado()` **ou** `lower(email) = lower(auth.jwt()->>'email')` (o usuário sempre enxerga o próprio cadastro, mesmo pendente, para a tela saber o motivo do bloqueio).
  - **insert/update/delete:** só `tem_permissao('manutencao')`.
- Demais tabelas: leitura e escrita exigem `eh_usuario_autorizado()` mais a permissão específica de cada ação.

### 1.4 Autocadastro: trigger em `auth.users`

Quando alguém cria conta **pela tela desta ferramenta**, o cadastro em `<schema>.usuarios` é criado automaticamente por um trigger. Como o Auth é compartilhado, o trigger **só age** quando o metadado `origem` é o desta ferramenta. Assim, contas criadas por outras ferramentas não ganham acesso aqui.

```sql
create or replace function <schema>.tg_autocadastro_usuario()
returns trigger language plpgsql security definer
set search_path = <schema>, public as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_email text := lower(new.email);
  v_setor text := nullif(trim(v_meta->>'setor'), '');
begin
  if v_meta->>'origem' is distinct from '<schema>' then
    return new;                                   -- conta de outra ferramenta: ignora
  end if;

  if v_email not like '%@aclf.com.br' then
    raise exception '<SCHEMA_EM_MAIUSCULAS>_DOMINIO';  -- o front traduz para mensagem amigável
  end if;

  insert into <schema>.usuarios (email, nome, setor, perfil_id, status, ativo)
  values (
    v_email,
    coalesce(nullif(trim(v_meta->>'nome'), ''), split_part(v_email, '@', 1)),
    v_setor,
    case when upper(v_setor) = 'SGI' then 'perfil-sgi' else 'perfil-comum' end,
    case when upper(v_setor) = 'SGI' then 'pendente'   else 'ativo' end,
    case when upper(v_setor) = 'SGI' then false        else true end
  )
  on conflict (email) do nothing;                 -- já cadastrado pelo admin: mantém o que existe

  return new;
end $$;

create trigger <schema>_autocadastro
after insert on auth.users
for each row execute function <schema>.tg_autocadastro_usuario();
```

**Regra de aprovação:** quem escolhe o setor de administração (no RAC, "SGI") entra como **pendente** e só acessa depois que um administrador aprovar na tela de Manutenção. Os demais entram como **ativos** com perfil comum.

### 1.5 RPC pública para "Esqueci minha senha"

Permite dizer ao usuário, antes de enviar o e-mail, se ele tem conta. A função é chamável por `anon` e devolve só um código, nunca dados pessoais.

```sql
create or replace function <schema>.situacao_email_recuperacao(p_email text)
returns text language sql security definer
set search_path = <schema>, public as $$
  select case
    when not exists (select 1 from <schema>.usuarios where lower(email) = lower(trim(p_email))) then 'sem_cadastro'
    when not exists (select 1 from auth.users where lower(email) = lower(trim(p_email))) then 'sem_conta'
    else 'ok'
  end;
$$;
grant execute on function <schema>.situacao_email_recuperacao(text) to anon, authenticated;
```

- `sem_cadastro`: o e-mail não tem acesso a esta ferramenta.
- `sem_conta`: foi cadastrado pelo admin, mas nunca criou a senha. A tela orienta a usar "Criar conta".
- `ok`: envia o e-mail de redefinição.

### 1.6 RPC para o usuário editar o próprio perfil

`atualizar_meu_perfil(p_nome text, p_avatar text)`, SECURITY DEFINER, atualiza **apenas** `nome` e `avatar` do registro cujo e-mail é o do JWT.

**O usuário nunca altera o próprio setor, perfil ou status.** Só o administrador faz isso, na tela de Manutenção, inclusive para si mesmo.

### 1.7 Exponha o schema

No Supabase: Settings → API → **Exposed schemas**, adicione `<schema>`. Dê `usage` no schema e os grants nas tabelas para `authenticated`. A RLS faz o resto.

---

## 2. Cliente Supabase (`src/lib/supabase.ts`)

Leia o `#hash` da URL **antes** do `createClient`, porque ele limpa a URL ao processar o link do e-mail:

```ts
const hashParams = new URLSearchParams(window.location.hash.slice(1));
export const ABERTO_POR_LINK_DE_SENHA = hashParams.get('type') === 'recovery';
export const LINK_DE_EMAIL_INVALIDO = hashParams.has('error_code') || hashParams.has('error_description');

export const supabase = createClient(url, key, {
  db: { schema: '<schema>' },
  auth: { persistSession: true, autoRefreshToken: true }
});
```

---

## 3. Funções de autenticação (`src/lib/db.ts`)

Centralize tudo aqui. A interface só chama estas funções e exibe `err.message`.

### 3.1 Mensagens padronizadas

```ts
export const DOMINIO_PERMITIDO = '@aclf.com.br';
export const MSG_DOMINIO = 'O cadastro é permitido apenas para e-mails corporativos @aclf.com.br.';
export const MSG_EMAIL_NAO_CONFIRMADO = 'E-mail ainda não confirmado. Clique no link que enviamos para sua caixa de entrada (confira também o Lixo Eletrônico).';
const MSG_LIMITE = 'Muitos envios em pouco tempo. Aguarde alguns minutos e tente novamente.';
const MSG_FALHA_ENVIO = 'O servidor de e-mail não conseguiu enviar a mensagem. Avise a equipe de SGI.';
export const EMAIL_JA_EXISTE = 'Já existe uma conta com este e-mail. Se você já usa outra ferramenta do setor, entre com a mesma senha ou peça acesso à equipe de SGI.';

const erroDeEnvio = (msg: string) =>
  /rate limit|security purposes/i.test(msg) ? MSG_LIMITE : /error sending/i.test(msg) ? MSG_FALHA_ENVIO : null;
```

### 3.2 Funções

- **`signIn(email, senha)`:** `signInWithPassword` com e-mail em minúsculas. Traduz os erros:
  - `invalid login credentials` → "E-mail ou senha incorretos."
  - `email not confirmed` → `MSG_EMAIL_NAO_CONFIRMADO`
- **`signUp({ nome, email, senha, setor })`:**
  1. Valida o domínio (`MSG_DOMINIO`).
  2. Chama `supabase.auth.signUp` com `options.emailRedirectTo: window.location.origin` e `options.data: { origem: '<schema>', nome, setor }`.
  3. Trata os erros:
     - `already registered|already exists` → `EMAIL_JA_EXISTE`
     - `<SCHEMA>_DOMINIO|database error saving new user` → `MSG_DOMINIO`
     - `erroDeEnvio(...)`
  4. **Detecção de e-mail já existente com confirmação ligada:** se `data.user.identities.length === 0`, lance `EMAIL_JA_EXISTE`. O Supabase não devolve erro nesse caso.
  5. Faça `signOut()` logo após o cadastro, para o usuário entrar pela tela de login.
  6. Retorne `{ precisaConfirmarEmail: !data.session }`.
- **`resendConfirmation(email)`:** `auth.resend({ type: 'signup', email, options: { emailRedirectTo: origin } })`, com `erroDeEnvio`.
- **`sendPasswordReset(email)`:**
  1. Chama a RPC `situacao_email_recuperacao` e trata os três códigos com mensagens claras.
  2. Se `ok`, chama `resetPasswordForEmail(email, { redirectTo: window.location.origin })`, com `erroDeEnvio`.
- **`updatePassword(nova)`:** `auth.updateUser({ password })`, usada na tela "Nova senha".
- **`fetchMyUser(email)`:** busca em `usuarios` pelo e-mail (com o perfil).
- **`getSessionEmail()`** e **`signOut()`**.
- **`updateMyProfile({ nome, avatar })`:** chama a RPC `atualizar_meu_perfil`.

---

## 4. Fluxos de tela

### 4.1 Tela de login (`Login.tsx`)

- **Layout:** painel com a marca do Grupo ACLF, um carrossel com os módulos da ferramenta e, no rodapé, os valores da empresa: **ÉTICA E TRANSPARÊNCIA · VISÃO DE DONO · FOCO NO CLIENTE · JUNTOS SOMOS MAIS FORTES · EMPREENDEDORISMO**.
- **Cores:** verde institucional `#1b4324`. Campo de e-mail com ícone de envelope (lucide `Mail`).
- **Dois modos na mesma tela:** `login` e `signup`. O endereço `#criar-conta` abre direto no cadastro.
- **Login:** e-mail, senha (com mostrar/ocultar), "Lembrar-me", "Esqueci minha senha".
  - Se o erro for `MSG_EMAIL_NAO_CONFIRMADO`, mostre o botão **"Reenviar e-mail de confirmação"**.
- **Criar conta:** nome, e-mail corporativo, senha, confirmar senha e setor (select).
  - Validações no front: tudo preenchido, e-mail válido, domínio `@aclf.com.br`, senha com pelo menos 6 caracteres, senhas iguais.
  - Em caso de sucesso, volte ao modo login com o e-mail preenchido e a mensagem:
    - "Conta criada! Enviamos um link de confirmação para {email}. Confirme o e-mail antes de entrar."
    - Mais, se o setor for o de administração: "Como você selecionou o setor SGI (administrador), seu acesso ficará pendente até alguém da equipe de SGI aprovar."
- **"Esqueci minha senha":** modal próprio.
  - Pede o e-mail, chama `sendPasswordReset` e mostra o resultado **dentro do modal**: sucesso ("Enviamos um link para…") ou o erro específico.
- **Link vencido:** se `LINK_DE_EMAIL_INVALIDO`, mostre na tela de login: "Este link venceu ou já foi usado. Se sua conta já foi confirmada, é só entrar. Se não, peça um novo e-mail."
### 4.2 Tela "Nova senha"

Se `ABERTO_POR_LINK_DE_SENHA`, **não** carregue a sessão normal.

1. Mostre a tela de criar a nova senha (nova + confirmar, mínimo de 6 caracteres).
2. Chame `updatePassword`.
3. Faça `signOut` e volte ao login com a mensagem de sucesso.

### 4.3 Entrada no sistema (`App.tsx`, `loadSession`)

Depois do login, ou ao restaurar a sessão salva:

1. Chame `fetchMyUser(email)`.
2. Se o usuário não existir ou `status !== 'ativo'`, faça `signOut()` e mostre no login:
   - **sem cadastro:** "Seu e-mail ainda não está liberado no <Nome da ferramenta>. Solicite o acesso à equipe de SGI."
   - **pendente:** "Seu cadastro como SGI (administrador) está aguardando a aprovação de alguém da equipe de SGI."
   - **recusado:** "Seu pedido de acesso ao <Nome da ferramenta> foi recusado. Fale com a equipe de SGI."
3. Se estiver ativo, carregue os dados e entre.
4. Assine `onAuthStateChange`: em `SIGNED_OUT`, limpe o usuário atual.

### 4.4 Configurações do usuário

- **Pode editar:** nome e foto.
- **Somente leitura:** setor e perfil, com a nota "alterado apenas pelo administrador".
- **Senha:** **não** há campo de troca. Há só o botão **"Enviar e-mail para redefinir senha"**, que chama `sendPasswordReset(email do usuário)`.

### 4.5 Manutenção (somente administradores)

- CRUD de usuários: nome, e-mail, perfil, setor e ativo.
- Aprovar ou recusar cadastros **pendentes**.
- É o **único** lugar onde setor e perfil mudam.

---

## 5. E-mails

### 5.1 E-mails do Auth (confirmação e redefinição)

Os e-mails do Auth são enviados pelo **SMTP corporativo (Skymail)**, configurado uma vez no projeto compartilhado e válido para todas as ferramentas.

**Dashboard → Authentication → Emails → SMTP Settings:**

| Campo | Valor |
|---|---|
| Host | `smtp-ha.skymail.net.br` |
| Porta | `465` (SSL) |
| Usuário / remetente | `<conta @aclf.com.br do remetente>` (o ideal é uma conta institucional, como gestaoestrategica@) |
| Nome do remetente | `Gestão Estratégica ACLF` |
| Senha | digitada **só no dashboard** |

**Dashboard → Authentication → URL Configuration:**
- **Site URL:** a URL publicada da ferramenta principal.
- **Redirect URLs:** adicione a URL de **cada** ferramenta (produção e `http://localhost:<porta>`). Sem isso, `emailRedirectTo` e `redirectTo` voltam para a Site URL.

**Templates** (Authentication → Emails → Templates). Modelos em `supabase/email-templates/` do SGIntegra:

- **Confirm signup:** assunto "Confirme seu cadastro – Gestão Estratégica ACLF". Arquivo `confirmar-cadastro.html`.
- **Reset password:** assunto "Crie uma nova senha – Gestão Estratégica ACLF". Arquivo `redefinir-senha.html`.

Os textos são genéricos ("ferramentas da Gestão Estratégica do Grupo ACLF") porque os templates são compartilhados. **Não** cite uma ferramenta específica neles.

### 5.2 Padrão visual dos e-mails (obrigatório em todos)

HTML de e-mail com tabelas e estilos inline, compatível com Outlook e webmail:

- **Fundo e cartão:** fundo `#f1f5f2`. Cartão branco de no máximo 520px (600px em notificações), `border-radius:16px`, borda `#e2e8f0`.
- **Cabeçalho:** verde `#1b4324`, com "**ACLF**" (24px, bold, `letter-spacing:3px`, branco) e "EMPREENDIMENTOS" (11px, `#a7c4ad`).
- **Corpo:**
  - Selo (pílula) opcional com o tipo da mensagem.
  - H1 22px `#0f172a`.
  - Parágrafos 15px `#475569`.
  - Tabela de dados (rótulo cinza, valor escuro).
  - Citações com borda esquerda verde.
- **Botão:** `td bgcolor="#1b4324"`, link branco em bold, `padding:15px 36px`, `border-radius:10px`.
- **Rodapé:** 12px `#94a3b8`, com linha superior: "Grupo ACLF • Gestão Estratégica • Mensagem automática, não responda."
- Inclua um *preheader* oculto e sempre envie também a versão **texto simples**.

### 5.3 Notificações da ferramenta (Edge Function)

Notificações de negócio (ex.: "nova RAC aberta" para os administradores, "nova gestão de mudança" para o aprovador) saem por uma **Edge Function** que usa o mesmo SMTP. Referência: `supabase/functions/rac-sgi-notificacoes/index.ts`.

**Secrets da função** (Dashboard → Edge Functions → Secrets):
- **Obrigatório:** `SMTP_PASS`.
- **Opcionais, com padrão no código:** `SMTP_HOST`, `SMTP_PORT=465`, `SMTP_USER`, `SMTP_FROM`, `APP_URL`.
- As portas 25 e 587 são **bloqueadas** nas Edge Functions. Use **465**.

**Comportamento obrigatório da função:**

1. `verify_jwt = true`. Pegue o e-mail do JWT do chamador e confirme que ele é um usuário **ativo** em `<schema>.usuarios`. Se não for, devolva 403.
2. O corpo recebe **só** `{ tipo, id, appUrl }`. **Nunca** aceite destinatários nem conteúdo vindos do front.
3. Com o service role (`SUPABASE_SERVICE_ROLE_KEY`, já disponível na função), carregue o registro pelo `id` e:
   - Envie só se `created_at` for dos últimos **30 minutos**. Isso evita reenvio abusivo.
   - Monte os destinatários **a partir do banco**. Exemplos:
     - Administradores: usuários ativos cujo perfil tem `admin_sgi = true`.
     - Aprovador: e-mail informado no formulário, aceito só se terminar em `@aclf.com.br`.
4. Envie com `npm:nodemailer@6.9.16` (`secure: true` na porta 465), em HTML no padrão da seção 5.2 mais texto simples.
5. Responda `{ resultado: [{ grupo, ok, para, erro? }] }`, com status 502 se algum envio falhar.

**Chamada no front**, depois de salvar o registro com sucesso:

```ts
const { data, error } = await supabase.functions.invoke('<nome-da-funcao>', {
  body: { tipo: 'registro_criado', id, appUrl: window.location.origin }
});
```

Mostre um **toast discreto** com o resultado real:
- **Sucesso:** ícone `MailCheck` e "E-mail enviado para N pessoa(s)".
- **Falha:** ícone `MailWarning`, "Registro salvo, mas o e-mail não foi enviado" e o detalhe do erro.

A falha no e-mail **nunca** desfaz o salvamento.

---

## 6. Checklist de implantação de uma nova ferramenta

1. [ ] Criar `<schema>`, as tabelas `perfis` e `usuarios`, as funções auxiliares, a RLS e os grants.
2. [ ] Inserir os perfis `perfil-comum` e `perfil-sgi` (`admin_sgi = true`) e o primeiro administrador **com e-mail @aclf.com.br**.
3. [ ] Criar o trigger de autocadastro com `origem = '<schema>'`.
4. [ ] Criar as RPCs `situacao_email_recuperacao` (anon) e `atualizar_meu_perfil`.
5. [ ] Expor o schema na API.
6. [ ] Adicionar a URL da ferramenta (produção e localhost) em **Redirect URLs**.
7. [ ] Configurar `.env.local` com a URL e a publishable key, e confirmar que o arquivo está no `.gitignore`.
8. [ ] Implementar `supabase.ts`, as funções de auth em `db.ts`, `Login.tsx`, a tela Nova senha, o bloqueio por status em `App.tsx`, as Configurações e a Manutenção.
9. [ ] Se houver notificações: criar a Edge Function, cadastrar o secret `SMTP_PASS` no dashboard e testar pelos logs.
10. [ ] Testar:
    - cadastro comum;
    - cadastro do setor de administração (fica pendente);
    - e-mail de outro domínio (bloqueado);
    - e-mail que já tem conta em outra ferramenta (mensagem `EMAIL_JA_EXISTE`, e o trigger **não** cria acesso aqui);
    - confirmação de e-mail e link vencido;
    - "Esqueci minha senha" nos três casos;
    - usuário sem cadastro na ferramenta (bloqueado com mensagem).
