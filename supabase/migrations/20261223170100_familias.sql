-- Tabelas do app. O esquema "app" não é exposto pela API do Supabase:
-- só o servidor Next acessa, depois de conferir sessão e papel.
create schema if not exists app;
revoke all on schema app from public, anon, authenticated;

create type app.papel as enum ('dono', 'cuidador', 'leitor');

create table app.familias (
  id uuid primary key default gen_random_uuid(),
  fuso text not null default 'America/Sao_Paulo',
  versao bigint not null default 0,
  criada_em timestamptz not null default now()
);

create table app.membros (
  familia_id uuid not null references app.familias on delete cascade,
  usuario_id text not null references login."user" (id) on delete cascade,
  papel app.papel not null,
  receber_avisos boolean not null default true,
  consentiu_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  primary key (familia_id, usuario_id)
);
create index on app.membros (usuario_id);

-- O celular da pessoa cuidada: sem e-mail nem senha, pode ser desconectado pela família.
create table app.aparelhos (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid not null references app.familias on delete cascade,
  token_hash text not null unique,
  criado_em timestamptz not null default now(),
  visto_em timestamptz not null default now()
);
create index on app.aparelhos (familia_id);

create table app.convites (
  codigo_hash text primary key,
  familia_id uuid not null references app.familias on delete cascade,
  tipo text not null check (tipo in ('membro', 'aparelho')),
  papel app.papel check (papel <> 'dono'),
  criado_por text not null references login."user" (id) on delete cascade,
  expira_em timestamptz not null,
  usado_em timestamptz,
  check ((tipo = 'membro') = (papel is not null))
);
create index on app.convites (familia_id);

-- Um registro por item sincronizado. "versao" cresce por família e serve de cursor.
create table app.registros (
  familia_id uuid not null references app.familias on delete cascade,
  tabela text not null check (tabela in ('pessoa', 'remedios', 'marcacoes', 'eventos', 'perguntas')),
  id text not null check (length(id) between 1 and 120),
  dados jsonb,
  alterado_em timestamptz not null,
  versao bigint not null,
  autor_nome text not null,
  primary key (familia_id, tabela, id)
);
create index on app.registros (familia_id, versao);

create table app.inscricoes_push (
  endpoint text primary key,
  usuario_id text not null references login."user" (id) on delete cascade,
  chaves jsonb not null,
  criada_em timestamptz not null default now()
);
create index on app.inscricoes_push (usuario_id);

-- Garante um único aviso por dose, mesmo se a tarefa rodar duas vezes ao mesmo tempo.
create table app.avisos (
  familia_id uuid not null references app.familias on delete cascade,
  dose_id text not null,
  criado_em timestamptz not null default now(),
  primary key (familia_id, dose_id)
);

create table app.leituras_receita (
  id bigint generated always as identity primary key,
  usuario_id text not null references login."user" (id) on delete cascade,
  criada_em timestamptz not null default now()
);
create index on app.leituras_receita (usuario_id, criada_em);

-- Defesa extra: sem políticas, nenhum papel do navegador lê nada, nem se o esquema for exposto por engano.
do $$ declare t record; begin
  for t in select schemaname, tablename from pg_tables where schemaname in ('app', 'login') loop
    execute format('alter table %I.%I enable row level security', t.schemaname, t.tablename);
  end loop;
end $$;

-- Tempo real: o aparelho só escuta o canal da própria família, e o aviso não leva dados.
create policy "escuta a propria familia" on realtime.messages for select to authenticated
using (
  realtime.messages.extension = 'broadcast'
  and (select realtime.topic()) = 'familia:' || (select nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'familia_id')
);
