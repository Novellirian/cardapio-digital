-- Situação da loja (aberta, pausada, próxima abertura) e cardápio público.
-- O cliente anônimo não lê tabelas: o cardápio sai destas funções (DT-04).

-- Situação da loja num momento (HOR-01 a HOR-06).
-- proxima_abertura só vem preenchida com a loja fechada e com horário cadastrado.
create function privado.situacao_loja(p_loja_id uuid, p_momento timestamptz default now())
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_loja public.lojas;
  v_local timestamp;
  v_minuto integer;
  v_aberta boolean;
  v_faltam integer;
begin
  select * into v_loja from public.lojas where id = p_loja_id;
  if not found then
    return null;
  end if;

  -- Minuto da semana no fuso da loja (domingo 00:00 = 0).
  v_local := p_momento at time zone v_loja.fuso_horario;
  v_minuto := extract(dow from v_local)::integer * 1440
    + extract(hour from v_local)::integer * 60
    + extract(minute from v_local)::integer;

  select
    coalesce(bool_or(x.faixa @> v_minuto or x.faixa @> (v_minuto + 10080)), false),
    min(case when lower(x.faixa) > v_minuto then lower(x.faixa) - v_minuto
             else lower(x.faixa) + 10080 - v_minuto end)
  into v_aberta, v_faltam
  from public.horarios h,
    lateral (select privado.faixa_semanal(h.dia_semana, h.abre, h.fecha) as faixa) x
  where h.loja_id = p_loja_id;

  return jsonb_build_object(
    'aberta', v_aberta,
    'pausada', v_loja.pedidos_pausados,
    'aceita_pedidos', v_aberta and not v_loja.pedidos_pausados,
    'proxima_abertura', case
      when not v_aberta and v_faltam is not null
        then date_trunc('minute', p_momento) + make_interval(mins => v_faltam)
    end,
    'fuso_horario', v_loja.fuso_horario
  );
end;
$$;

-- Dados públicos da loja (sem campos de controle).
create function privado.dados_publicos_loja(p_loja_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'nome', l.nome,
    'descricao', l.descricao,
    'logo_path', l.logo_path,
    'capa_path', l.capa_path,
    'formas_pagamento', to_jsonb(l.formas_pagamento),
    'tipo', l.tipo
  )
  from public.lojas l
  where l.id = p_loja_id;
$$;

-- Cardápio visível da loja (CARD-02 a CARD-08).
-- Categorias ocultas ou sem produto visível não aparecem; produto com grupo obrigatório
-- sem opções disponíveis suficientes aparece como esgotado (CARD-08).
create function privado.montar_cardapio(p_loja_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with opcoes as (
    select
      o.grupo_id,
      jsonb_agg(
        jsonb_build_object(
          'id', o.id, 'nome', o.nome, 'preco_centavos', o.preco_centavos, 'esgotado', o.esgotado
        ) order by o.ordem, o.nome
      ) as lista,
      count(*) filter (where not o.esgotado) as disponiveis
    from public.opcoes_adicionais o
    where o.loja_id = p_loja_id
    group by o.grupo_id
  ),
  grupos_do_produto as (
    select
      pg.produto_id,
      jsonb_agg(
        jsonb_build_object(
          'id', g.id, 'nome', g.nome, 'minimo', g.minimo, 'maximo', g.maximo,
          'opcoes', coalesce(op.lista, '[]'::jsonb)
        ) order by pg.ordem, g.nome
      ) as lista,
      bool_or(g.minimo > coalesce(op.disponiveis, 0)) as falta_obrigatorio
    from public.produto_grupos pg
    join public.grupos_adicionais g on g.id = pg.grupo_id and g.loja_id = pg.loja_id
    left join opcoes op on op.grupo_id = g.id
    where pg.loja_id = p_loja_id
    group by pg.produto_id
  ),
  produtos as (
    select
      p.categoria_id,
      jsonb_agg(
        jsonb_build_object(
          'id', p.id,
          'nome', p.nome,
          'descricao', p.descricao,
          'preco_centavos', p.preco_centavos,
          'foto_path', p.foto_path,
          'esgotado', p.esgotado or coalesce(gp.falta_obrigatorio, false),
          'grupos', coalesce(gp.lista, '[]'::jsonb)
        ) order by p.ordem, p.nome
      ) as lista
    from public.produtos p
    left join grupos_do_produto gp on gp.produto_id = p.id
    where p.loja_id = p_loja_id and p.visivel
    group by p.categoria_id
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object('id', c.id, 'nome', c.nome, 'produtos', pr.lista)
      order by c.ordem, c.nome
    ),
    '[]'::jsonb
  )
  from public.categorias c
  join produtos pr on pr.categoria_id = c.id
  where c.loja_id = p_loja_id and c.visivel;
$$;

-- Cardápio aberto pelo QR code da mesa (CARD-10, MESA-04).
-- Resposta: { ok: true, loja, mesa, situacao, categorias } ou { ok: false, erro }.
create function public.cardapio_da_mesa(p_codigo text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_mesa public.mesas;
  v_loja public.lojas;
begin
  select * into v_mesa from public.mesas where codigo = p_codigo;
  if not found or not v_mesa.ativa then
    return jsonb_build_object('ok', false, 'erro', 'mesa_inativa');
  end if;

  select * into v_loja from public.lojas where id = v_mesa.loja_id;
  if v_loja.expira_em is not null and v_loja.expira_em <= now() then
    return jsonb_build_object('ok', false, 'erro', 'loja_expirada');
  end if;

  return jsonb_build_object(
    'ok', true,
    'loja', privado.dados_publicos_loja(v_loja.id),
    'mesa', jsonb_build_object('nome', v_mesa.nome),
    'situacao', privado.situacao_loja(v_loja.id),
    'categorias', privado.montar_cardapio(v_loja.id)
  );
end;
$$;

-- Cardápio só para consulta, da loja que não é de teste (CARD-10).
create function public.cardapio_principal()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_loja_id uuid;
begin
  select id into v_loja_id from public.lojas where tipo <> 'teste';
  if not found then
    return jsonb_build_object('ok', false, 'erro', 'loja_nao_encontrada');
  end if;

  return jsonb_build_object(
    'ok', true,
    'loja', privado.dados_publicos_loja(v_loja_id),
    'mesa', null,
    'situacao', privado.situacao_loja(v_loja_id),
    'categorias', privado.montar_cardapio(v_loja_id)
  );
end;
$$;

grant execute on function public.cardapio_da_mesa(text) to anon, authenticated;
grant execute on function public.cardapio_principal() to anon, authenticated;
