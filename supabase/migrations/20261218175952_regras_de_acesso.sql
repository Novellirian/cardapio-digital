-- Regras de acesso: funções internas, RLS, permissões por coluna e gatilhos de validação.
-- Princípio: a equipe acessa por pertencimento à loja; o cliente anônimo não acessa nenhuma tabela (DT-04).
--
-- Convenção de erros de negócio em gatilhos e funções: SQLSTATE P0001 com a mensagem igual a um
-- código curto (ex.: 'mesa_com_conta_aberta'). A interface traduz o código para o texto da regra.

-- ---------------------------------------------------------------------------
-- Funções internas
-- ---------------------------------------------------------------------------

-- Usuário logado pertence à loja? Usuários anônimos (visitantes da demonstração)
-- só alcançam lojas de teste, mesmo que alguém os vincule a outra loja.
create function privado.pode_acessar(p_loja_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.membros_loja m
    join public.lojas l on l.id = m.loja_id
    where m.loja_id = p_loja_id
      and m.user_id = (select auth.uid())
      and (
        l.tipo = 'teste'
        or not coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false)
      )
  );
$$;

-- Converte texto em uuid sem erro (usada nos caminhos do Storage).
create function privado.uuid_ou_nulo(p_texto text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return p_texto::uuid;
exception
  when invalid_text_representation then
    return null;
end;
$$;

-- Minutos desde a meia-noite (24:00 vira 1440).
create function privado.minutos(p_hora time)
returns integer
language sql
immutable
set search_path = ''
as $$
  select (extract(epoch from p_hora) / 60)::integer;
$$;

-- Intervalo em minutos dentro da semana (domingo 00:00 = 0). Pode passar de 10080
-- quando o intervalo de sábado vira a meia-noite (HOR-02).
create function privado.faixa_semanal(p_dia smallint, p_abre time, p_fecha time)
returns int4range
language sql
immutable
set search_path = ''
as $$
  select int4range(
    p_dia * 1440 + privado.minutos(p_abre),
    p_dia * 1440 + privado.minutos(p_abre)
      + case
          when p_fecha > p_abre then privado.minutos(p_fecha) - privado.minutos(p_abre)
          else privado.minutos(p_fecha) + 1440 - privado.minutos(p_abre)
        end
  );
$$;

-- A mesma faixa uma semana depois, para comparar intervalos que viram a semana.
create function privado.semana_seguinte(p_faixa int4range)
returns int4range
language sql
immutable
set search_path = ''
as $$
  select int4range(lower(p_faixa) + 10080, upper(p_faixa) + 10080);
$$;

-- ---------------------------------------------------------------------------
-- Gatilhos de validação
-- ---------------------------------------------------------------------------

-- Intervalos da mesma loja não se sobrepõem, inclusive os que passam da meia-noite (HOR-01).
create function privado.validar_horario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nova int4range := privado.faixa_semanal(new.dia_semana, new.abre, new.fecha);
begin
  if exists (
    select 1
    from public.horarios h,
      lateral (select privado.faixa_semanal(h.dia_semana, h.abre, h.fecha) as faixa) x
    where h.loja_id = new.loja_id
      and h.id <> new.id
      and (
        x.faixa && v_nova
        or x.faixa && privado.semana_seguinte(v_nova)
        or privado.semana_seguinte(x.faixa) && v_nova
      )
  ) then
    raise exception 'horario_sobreposto' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger horarios_sem_sobreposicao
  before insert or update on public.horarios
  for each row execute function privado.validar_horario();

-- Mesa com conta aberta não pode ser desativada (MESA-05).
create function privado.validar_desativacao_mesa()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.ativa and not new.ativa and exists (
    select 1 from public.comandas c where c.mesa_id = new.id and c.status = 'aberta'
  ) then
    raise exception 'mesa_com_conta_aberta' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger mesas_desativacao
  before update of ativa on public.mesas
  for each row execute function privado.validar_desativacao_mesa();

-- ---------------------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------------------

-- O papel authenticated precisa enxergar o schema privado para avaliar as políticas e os
-- valores padrão, mas só executa as funções liberadas abaixo. O schema não é exposto pela API.
grant usage on schema privado to authenticated;
grant execute on function privado.pode_acessar(uuid) to authenticated;
grant execute on function privado.uuid_ou_nulo(text) to authenticated;
grant execute on function privado.gerar_codigo() to authenticated;

-- Garantia extra: nenhuma permissão herdada nas tabelas.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- Loja: a equipe lê e altera só alguns campos.
grant select on public.lojas to authenticated;
grant update (nome, descricao, formas_pagamento, pedidos_pausados) on public.lojas to authenticated;

grant select on public.membros_loja to authenticated;

grant select, delete on public.horarios to authenticated;
grant insert (loja_id, dia_semana, abre, fecha) on public.horarios to authenticated;
grant update (dia_semana, abre, fecha) on public.horarios to authenticated;

grant select, delete on public.categorias to authenticated;
grant insert (loja_id, nome, ordem, visivel) on public.categorias to authenticated;
grant update (nome, ordem, visivel) on public.categorias to authenticated;

grant select, delete on public.produtos to authenticated;
grant insert (loja_id, categoria_id, nome, descricao, preco_centavos, foto_path, visivel, esgotado, ordem)
  on public.produtos to authenticated;
grant update (categoria_id, nome, descricao, preco_centavos, foto_path, visivel, esgotado, ordem)
  on public.produtos to authenticated;

grant select, delete on public.grupos_adicionais to authenticated;
grant insert (loja_id, nome, minimo, maximo) on public.grupos_adicionais to authenticated;
grant update (nome, minimo, maximo) on public.grupos_adicionais to authenticated;

grant select, delete on public.opcoes_adicionais to authenticated;
grant insert (loja_id, grupo_id, nome, preco_centavos, esgotado, ordem) on public.opcoes_adicionais to authenticated;
grant update (nome, preco_centavos, esgotado, ordem) on public.opcoes_adicionais to authenticated;

grant select, delete on public.produto_grupos to authenticated;
grant insert (loja_id, produto_id, grupo_id, ordem) on public.produto_grupos to authenticated;
grant update (ordem) on public.produto_grupos to authenticated;

-- Mesas: o código é gerado pelo banco e só muda por função (MESA-03).
grant select, delete on public.mesas to authenticated;
grant insert (loja_id, nome, ordem, ativa) on public.mesas to authenticated;
grant update (nome, ativa, ordem) on public.mesas to authenticated;

-- Contas, pedidos e chamados: só leitura; mudanças apenas pelas funções do banco (DT-05).
grant select on public.comandas, public.pedidos, public.itens_pedido, public.itens_pedido_opcoes,
  public.pedido_eventos, public.chamados to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.lojas enable row level security;
alter table public.membros_loja enable row level security;
alter table public.horarios enable row level security;
alter table public.categorias enable row level security;
alter table public.produtos enable row level security;
alter table public.grupos_adicionais enable row level security;
alter table public.opcoes_adicionais enable row level security;
alter table public.produto_grupos enable row level security;
alter table public.mesas enable row level security;
alter table public.comandas enable row level security;
alter table public.pedidos enable row level security;
alter table public.itens_pedido enable row level security;
alter table public.itens_pedido_opcoes enable row level security;
alter table public.pedido_eventos enable row level security;
alter table public.chamados enable row level security;

create policy "equipe lê a própria loja" on public.lojas
  for select to authenticated using (privado.pode_acessar(id));
create policy "equipe altera a própria loja" on public.lojas
  for update to authenticated using (privado.pode_acessar(id)) with check (privado.pode_acessar(id));

create policy "usuário lê os próprios vínculos" on public.membros_loja
  for select to authenticated using (user_id = (select auth.uid()));

-- Tabelas que a equipe cadastra: ler, criar, alterar e excluir dentro da própria loja.
do $$
declare
  v_tabela text;
begin
  foreach v_tabela in array array[
    'horarios', 'categorias', 'produtos', 'grupos_adicionais',
    'opcoes_adicionais', 'produto_grupos', 'mesas'
  ] loop
    execute format(
      'create policy "equipe lê" on public.%I for select to authenticated using (privado.pode_acessar(loja_id))',
      v_tabela);
    execute format(
      'create policy "equipe cria" on public.%I for insert to authenticated with check (privado.pode_acessar(loja_id))',
      v_tabela);
    execute format(
      'create policy "equipe altera" on public.%I for update to authenticated using (privado.pode_acessar(loja_id)) with check (privado.pode_acessar(loja_id))',
      v_tabela);
    execute format(
      'create policy "equipe exclui" on public.%I for delete to authenticated using (privado.pode_acessar(loja_id))',
      v_tabela);
  end loop;

  -- Tabelas só de leitura para a equipe.
  foreach v_tabela in array array[
    'comandas', 'pedidos', 'itens_pedido', 'itens_pedido_opcoes', 'pedido_eventos', 'chamados'
  ] loop
    execute format(
      'create policy "equipe lê" on public.%I for select to authenticated using (privado.pode_acessar(loja_id))',
      v_tabela);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tempo real para o painel (o Realtime respeita o RLS)
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.pedidos, public.chamados, public.comandas;
