-- Estrutura inicial: tipos, tabelas, chaves e índices.
-- Referência: docs/modelo-de-dados.md. Os códigos entre parênteses (PED-06) são regras de docs/regras-de-negocio.md.

-- ---------------------------------------------------------------------------
-- Nada criado a partir daqui fica acessível por padrão aos papéis da API.
-- Cada permissão é concedida explicitamente na migration regras_de_acesso.
-- ---------------------------------------------------------------------------
alter default privileges for role postgres revoke execute on functions from public;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated;

-- Schema das funções internas. Não é exposto pela API (ver api.schemas em supabase/config.jsonc).
create schema privado;

-- Código aleatório de 16 bytes em base64url (22 caracteres), difícil de adivinhar (MESA-01).
create function privado.gerar_codigo()
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select rtrim(translate(encode(extensions.gen_random_bytes(16), 'base64'), '+/', '-_'), '=');
$$;

-- Mantém a coluna atualizado_em.
create function privado.definir_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.status_pedido as enum ('recebido', 'em_preparo', 'pronto', 'entregue', 'cancelado');
create type public.status_comanda as enum ('aberta', 'fechada');
create type public.tipo_chamado as enum ('garcom', 'conta');
create type public.status_chamado as enum ('aberto', 'atendido');
create type public.forma_pagamento as enum ('cartao', 'pix', 'dinheiro');
create type public.tipo_loja as enum ('real', 'modelo', 'teste');
create type public.papel_membro as enum ('dono');
create type public.autor_evento as enum ('cliente', 'equipe', 'sistema');

-- ---------------------------------------------------------------------------
-- Loja e equipe
-- ---------------------------------------------------------------------------
create table public.lojas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 2 and 60),
  descricao text check (char_length(descricao) <= 300),
  logo_path text,
  capa_path text,
  fuso_horario text not null default 'America/Sao_Paulo',
  formas_pagamento public.forma_pagamento[] not null default '{cartao,pix,dinheiro}'
    check (cardinality(formas_pagamento) >= 1),
  pedidos_pausados boolean not null default false,
  tipo public.tipo_loja not null default 'real',
  expira_em timestamptz,
  proximo_numero_pedido integer not null default 1 check (proximo_numero_pedido >= 1),
  criado_em timestamptz not null default now(),
  constraint lojas_expiracao_so_em_teste check ((tipo = 'teste') = (expira_em is not null))
);

-- Uma única loja que não é de teste: o produto atende uma loja (DT-03).
create unique index lojas_uma_principal on public.lojas ((true)) where tipo <> 'teste';

create table public.membros_loja (
  loja_id uuid not null references public.lojas (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  papel public.papel_membro not null default 'dono',
  criado_em timestamptz not null default now(),
  primary key (loja_id, user_id)
);
create index membros_loja_user_id_idx on public.membros_loja (user_id);

-- Intervalos de funcionamento (HOR-01, HOR-02). fecha < abre: passa da meia-noite; 00:00–24:00: dia inteiro.
create table public.horarios (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  dia_semana smallint not null check (dia_semana between 0 and 6),
  abre time not null check (abre < '24:00'),
  fecha time not null check (fecha <= '24:00'),
  criado_em timestamptz not null default now(),
  constraint horarios_intervalo_valido check (abre <> fecha)
);
create index horarios_loja_id_idx on public.horarios (loja_id);

-- ---------------------------------------------------------------------------
-- Cardápio
-- ---------------------------------------------------------------------------
create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 40),
  ordem integer not null default 0,
  visivel boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (id, loja_id),
  unique (loja_id, nome)
);

create table public.produtos (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  categoria_id uuid not null,
  nome text not null check (char_length(nome) between 1 and 60),
  descricao text check (char_length(descricao) <= 300),
  preco_centavos integer not null check (preco_centavos between 1 and 999999),
  foto_path text,
  visivel boolean not null default true,
  esgotado boolean not null default false,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (id, loja_id),
  -- Sem cascata: categoria com produtos não pode ser excluída (PAIN-10).
  foreign key (categoria_id, loja_id) references public.categorias (id, loja_id)
);
create index produtos_loja_id_idx on public.produtos (loja_id);
create index produtos_categoria_idx on public.produtos (categoria_id, loja_id);
create trigger produtos_atualizado_em before update on public.produtos
  for each row execute function privado.definir_atualizado_em();

create table public.grupos_adicionais (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 40),
  minimo smallint not null default 0 check (minimo >= 0),
  maximo smallint not null default 1 check (maximo between 1 and 20),
  criado_em timestamptz not null default now(),
  unique (id, loja_id),
  constraint grupos_minimo_ate_maximo check (minimo <= maximo)
);

create table public.opcoes_adicionais (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  grupo_id uuid not null,
  nome text not null check (char_length(nome) between 1 and 40),
  preco_centavos integer not null default 0 check (preco_centavos between 0 and 99999),
  esgotado boolean not null default false,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  unique (id, loja_id),
  foreign key (grupo_id, loja_id) references public.grupos_adicionais (id, loja_id) on delete cascade
);
create index opcoes_grupo_idx on public.opcoes_adicionais (grupo_id, loja_id);

create table public.produto_grupos (
  loja_id uuid not null references public.lojas (id) on delete cascade,
  produto_id uuid not null,
  grupo_id uuid not null,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  primary key (produto_id, grupo_id),
  foreign key (produto_id, loja_id) references public.produtos (id, loja_id) on delete cascade,
  foreign key (grupo_id, loja_id) references public.grupos_adicionais (id, loja_id) on delete cascade
);
create index produto_grupos_produto_idx on public.produto_grupos (produto_id, loja_id);
create index produto_grupos_grupo_idx on public.produto_grupos (grupo_id, loja_id);
create index produto_grupos_loja_idx on public.produto_grupos (loja_id);

-- ---------------------------------------------------------------------------
-- Mesas, contas, pedidos e chamados
-- ---------------------------------------------------------------------------
create table public.mesas (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 20),
  codigo text not null unique default privado.gerar_codigo(),
  ativa boolean not null default true,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  unique (id, loja_id),
  unique (loja_id, nome)
);

-- Conta da mesa (CONTA-01).
create table public.comandas (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  mesa_id uuid not null,
  status public.status_comanda not null default 'aberta',
  aberta_em timestamptz not null default now(),
  fechada_em timestamptz,
  fechada_por uuid references auth.users (id) on delete set null,
  unique (id, loja_id),
  -- Sem cascata: mesa com histórico de contas não é excluída (MESA-05).
  foreign key (mesa_id, loja_id) references public.mesas (id, loja_id),
  constraint comandas_fechamento check ((status = 'fechada') = (fechada_em is not null))
);
create unique index comandas_uma_aberta_por_mesa on public.comandas (mesa_id) where status = 'aberta';
create index comandas_loja_status_idx on public.comandas (loja_id, status);
create index comandas_mesa_idx on public.comandas (mesa_id, loja_id);
create index comandas_fechada_por_idx on public.comandas (fechada_por);

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  comanda_id uuid not null,
  numero integer not null check (numero >= 1),
  codigo_cliente text not null unique default privado.gerar_codigo(),
  chave_idempotencia uuid not null,
  cliente_nome text check (char_length(cliente_nome) between 1 and 30),
  observacao text check (char_length(observacao) between 1 and 280),
  status public.status_pedido not null default 'recebido',
  total_centavos integer not null check (total_centavos >= 0),
  cancelado_por public.autor_evento,
  motivo_cancelamento text check (char_length(motivo_cancelamento) <= 200),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (id, loja_id),
  unique (loja_id, numero),
  unique (loja_id, chave_idempotencia),
  foreign key (comanda_id, loja_id) references public.comandas (id, loja_id) on delete cascade,
  constraint pedidos_cancelamento check ((status = 'cancelado') = (cancelado_por is not null)),
  constraint pedidos_motivo_da_equipe check (cancelado_por is distinct from 'equipe' or motivo_cancelamento is not null)
);
create index pedidos_quadro_idx on public.pedidos (loja_id, status, criado_em);
create index pedidos_comanda_idx on public.pedidos (comanda_id, loja_id);
create trigger pedidos_atualizado_em before update on public.pedidos
  for each row execute function privado.definir_atualizado_em();

-- Itens guardam cópia de nome e preço (PED-06).
create table public.itens_pedido (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  pedido_id uuid not null,
  produto_id uuid,
  nome_produto text not null,
  preco_unitario_centavos integer not null check (preco_unitario_centavos >= 0),
  quantidade smallint not null check (quantidade between 1 and 20),
  observacao text check (char_length(observacao) between 1 and 140),
  total_centavos integer not null check (total_centavos >= 0),
  criado_em timestamptz not null default now(),
  unique (id, loja_id),
  foreign key (pedido_id, loja_id) references public.pedidos (id, loja_id) on delete cascade,
  foreign key (produto_id, loja_id) references public.produtos (id, loja_id) on delete set null (produto_id)
);
create index itens_pedido_pedido_idx on public.itens_pedido (pedido_id, loja_id);
create index itens_pedido_produto_idx on public.itens_pedido (produto_id, loja_id);

create table public.itens_pedido_opcoes (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  item_id uuid not null,
  opcao_id uuid,
  nome_grupo text not null,
  nome_opcao text not null,
  preco_centavos integer not null check (preco_centavos >= 0),
  criado_em timestamptz not null default now(),
  foreign key (item_id, loja_id) references public.itens_pedido (id, loja_id) on delete cascade,
  foreign key (opcao_id, loja_id) references public.opcoes_adicionais (id, loja_id) on delete set null (opcao_id)
);
create index itens_opcoes_item_idx on public.itens_pedido_opcoes (item_id, loja_id);
create index itens_opcoes_opcao_idx on public.itens_pedido_opcoes (opcao_id, loja_id);

-- Linha do tempo do pedido (STAT-06).
create table public.pedido_eventos (
  id bigint generated always as identity primary key,
  loja_id uuid not null references public.lojas (id) on delete cascade,
  pedido_id uuid not null,
  status public.status_pedido not null,
  autor public.autor_evento not null,
  user_id uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  foreign key (pedido_id, loja_id) references public.pedidos (id, loja_id) on delete cascade
);
create index pedido_eventos_pedido_idx on public.pedido_eventos (pedido_id, loja_id);
create index pedido_eventos_user_idx on public.pedido_eventos (user_id);

create table public.chamados (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  mesa_id uuid not null,
  comanda_id uuid,
  tipo public.tipo_chamado not null,
  forma_pagamento public.forma_pagamento,
  troco_para_centavos integer check (troco_para_centavos > 0),
  status public.status_chamado not null default 'aberto',
  criado_em timestamptz not null default now(),
  atendido_em timestamptz,
  foreign key (mesa_id, loja_id) references public.mesas (id, loja_id),
  foreign key (comanda_id, loja_id) references public.comandas (id, loja_id) on delete cascade,
  constraint chamados_conta_com_pagamento check ((tipo = 'conta') = (forma_pagamento is not null)),
  constraint chamados_conta_com_comanda check (tipo <> 'conta' or comanda_id is not null),
  constraint chamados_troco_so_dinheiro check (troco_para_centavos is null or forma_pagamento = 'dinheiro'),
  constraint chamados_atendimento check ((status = 'atendido') = (atendido_em is not null))
);
-- Um chamado aberto de cada tipo por mesa (CHAM-04).
create unique index chamados_um_aberto_por_tipo on public.chamados (mesa_id, tipo) where status = 'aberto';
create index chamados_loja_status_idx on public.chamados (loja_id, status);
create index chamados_comanda_idx on public.chamados (comanda_id, loja_id);
create index chamados_mesa_idx on public.chamados (mesa_id, loja_id);

-- Índices de loja_id para as chaves que ainda não começam por ele (exclusão em cascata da loja).
create index grupos_adicionais_loja_idx on public.grupos_adicionais (loja_id);
create index opcoes_adicionais_loja_idx on public.opcoes_adicionais (loja_id);
create index itens_pedido_loja_idx on public.itens_pedido (loja_id);
create index itens_pedido_opcoes_loja_idx on public.itens_pedido_opcoes (loja_id);
create index pedido_eventos_loja_idx on public.pedido_eventos (loja_id);
