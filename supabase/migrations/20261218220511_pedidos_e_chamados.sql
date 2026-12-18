-- Pedido do cliente, pedidos da mesa, cancelamento pelo cliente e chamados.
-- Regras: PED-01 a PED-11, STAT-05, STAT-06, CONTA-01 a CONTA-04, CHAM-01 a CHAM-04, HOR-07.
-- Erros esperados voltam como { ok: false, erro: '<codigo>' } para a interface mostrar a mensagem certa.

-- Ordem dos itens e das opções dentro do pedido (todos são gravados no mesmo instante).
alter table public.itens_pedido add column posicao smallint not null default 0;
alter table public.itens_pedido_opcoes add column posicao smallint not null default 0;

-- ---------------------------------------------------------------------------
-- criar_pedido (PED-01 a PED-11, CONTA-01, CONTA-07)
-- ---------------------------------------------------------------------------
-- p_itens: [{ produto_id, quantidade, observacao, opcoes: [opcao_id, ...] }, ...]
-- Respostas de recusa:
--   mesa_inativa, loja_expirada, loja_fechada (com situacao), loja_pausada, limite_demonstracao,
--   carrinho_vazio, carrinho_grande, pedido_invalido,
--   itens_indisponiveis (indices), escolhas_invalidas (indices),
--   preco_mudou (total_centavos e os preços atuais de cada linha).
create function public.criar_pedido(
  p_codigo_mesa text,
  p_chave uuid,
  p_itens jsonb,
  p_total_esperado integer,
  p_nome text default null,
  p_observacao text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_mesa public.mesas;
  v_loja public.lojas;
  v_existente public.pedidos;
  v_situacao jsonb;
  v_nome text := nullif(btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g')), '');
  v_observacao text := nullif(btrim(coalesce(p_observacao, '')), '');
  v_item jsonb;
  v_indice integer;
  v_produto_id uuid;
  v_produto public.produtos;
  v_quantidade integer;
  v_obs_item text;
  v_ids_texto text[];
  v_ids uuid[];
  v_opcoes jsonb;
  v_encontradas integer;
  v_esgotada boolean;
  v_fora_da_regra boolean;
  v_preco_opcoes integer;
  v_total_linha integer;
  v_total integer := 0;
  v_indisponiveis integer[] := '{}';
  v_invalidas integer[] := '{}';
  v_precos jsonb := '[]';
  v_linhas jsonb := '[]';
  v_linha jsonb;
  v_comanda_id uuid;
  v_numero integer;
  v_pedido_id uuid;
  v_codigo_cliente text;
  v_item_id uuid;
begin
  select * into v_mesa from public.mesas where codigo = p_codigo_mesa;
  if not found or not v_mesa.ativa then
    return jsonb_build_object('ok', false, 'erro', 'mesa_inativa');
  end if;

  -- Os pedidos da mesma loja entram um de cada vez: numeração, limite diário e chave de envio
  -- ficam consistentes mesmo com toques simultâneos.
  select * into v_loja from public.lojas where id = v_mesa.loja_id for update;
  if v_loja.expira_em is not null and v_loja.expira_em <= now() then
    return jsonb_build_object('ok', false, 'erro', 'loja_expirada');
  end if;

  if p_chave is null or p_total_esperado is null then
    return jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  end if;

  -- PED-07: o mesmo envio (toque duplo, reenvio por falha de rede) devolve o pedido já criado.
  select * into v_existente
  from public.pedidos
  where loja_id = v_loja.id and chave_idempotencia = p_chave;
  if found then
    return jsonb_build_object(
      'ok', true,
      'numero', v_existente.numero,
      'codigo_cliente', v_existente.codigo_cliente,
      'total_centavos', v_existente.total_centavos,
      'repetido', true
    );
  end if;

  -- HOR-04, HOR-05, HOR-06: vale o horário do servidor.
  v_situacao := privado.situacao_loja(v_loja.id);
  if not (v_situacao ->> 'aberta')::boolean then
    return jsonb_build_object('ok', false, 'erro', 'loja_fechada', 'situacao', v_situacao);
  end if;
  if (v_situacao ->> 'pausada')::boolean then
    return jsonb_build_object('ok', false, 'erro', 'loja_pausada', 'situacao', v_situacao);
  end if;

  -- PED-11: limite diário das lojas da demonstração (dia no fuso da loja).
  if v_loja.tipo <> 'real' and (
    select count(*) from public.pedidos
    where loja_id = v_loja.id
      and criado_em >= (date_trunc('day', now() at time zone v_loja.fuso_horario) at time zone v_loja.fuso_horario)
  ) >= 300 then
    return jsonb_build_object('ok', false, 'erro', 'limite_demonstracao');
  end if;

  -- PED-02: nome até 30 e observação até 280 caracteres.
  if char_length(v_nome) > 30 or char_length(v_observacao) > 280 then
    return jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  end if;

  -- CARR-04: de 1 a 30 linhas.
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' then
    return jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  end if;
  if jsonb_array_length(p_itens) = 0 then
    return jsonb_build_object('ok', false, 'erro', 'carrinho_vazio');
  end if;
  if jsonb_array_length(p_itens) > 30 then
    return jsonb_build_object('ok', false, 'erro', 'carrinho_grande');
  end if;

  for v_item, v_indice in
    select e.value, (e.ordinality - 1)::integer
    from jsonb_array_elements(p_itens) with ordinality e
  loop
    -- Formato da linha: qualquer desvio é pedido inválido (a interface nunca envia assim).
    if jsonb_typeof(v_item) <> 'object'
      or jsonb_typeof(v_item -> 'quantidade') is distinct from 'number'
      or (v_item ->> 'quantidade') !~ '^[0-9]{1,2}$'
      or jsonb_typeof(coalesce(v_item -> 'opcoes', '[]')) <> 'array'
      or coalesce(jsonb_typeof(v_item -> 'observacao'), 'null') not in ('string', 'null')
    then
      return jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
    end if;

    v_produto_id := privado.uuid_ou_nulo(v_item ->> 'produto_id');
    v_quantidade := (v_item ->> 'quantidade')::integer;
    v_obs_item := nullif(btrim(coalesce(v_item ->> 'observacao', '')), '');
    select coalesce(array_agg(x), '{}') into v_ids_texto
    from jsonb_array_elements_text(coalesce(v_item -> 'opcoes', '[]')) x;
    select coalesce(array_agg(privado.uuid_ou_nulo(x)), '{}') into v_ids from unnest(v_ids_texto) x;

    if v_produto_id is null
      or v_quantidade not between 1 and 20
      or char_length(v_obs_item) > 140
      or array_position(v_ids, null) is not null
    then
      return jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
    end if;

    -- CARD-02, CARD-04: produto excluído, oculto, esgotado ou em categoria oculta.
    select p.* into v_produto
    from public.produtos p
    join public.categorias c on c.id = p.categoria_id and c.loja_id = p.loja_id
    where p.id = v_produto_id and p.loja_id = v_loja.id and p.visivel and not p.esgotado and c.visivel;
    if not found then
      v_indisponiveis := v_indisponiveis || v_indice;
      continue;
    end if;

    -- Opção repetida na mesma linha não faz sentido.
    if cardinality(v_ids) <> (select count(distinct x) from unnest(v_ids) x) then
      v_invalidas := v_invalidas || v_indice;
      continue;
    end if;

    -- Opções escolhidas que existem na loja, com o grupo e se o grupo pertence ao produto.
    select
      coalesce(jsonb_agg(jsonb_build_object(
        'id', x.id,
        'nome_opcao', x.nome_opcao,
        'nome_grupo', x.nome_grupo,
        'preco_centavos', x.preco_centavos,
        'posicao', x.posicao
      ) order by x.posicao), '[]'),
      count(*),
      coalesce(bool_or(x.esgotado), false),
      coalesce(bool_or(not x.do_produto), false),
      coalesce(sum(x.preco_centavos), 0)
    into v_opcoes, v_encontradas, v_esgotada, v_fora_da_regra, v_preco_opcoes
    from (
      select
        o.id,
        o.nome as nome_opcao,
        g.nome as nome_grupo,
        o.preco_centavos,
        o.esgotado,
        pg.produto_id is not null as do_produto,
        row_number() over (order by pg.ordem, g.nome, o.ordem, o.nome)::smallint as posicao
      from public.opcoes_adicionais o
      join public.grupos_adicionais g on g.id = o.grupo_id and g.loja_id = o.loja_id
      left join public.produto_grupos pg on pg.grupo_id = o.grupo_id and pg.produto_id = v_produto.id
      where o.id = any(v_ids) and o.loja_id = v_loja.id
    ) x;

    -- CARD-07, PED-03: opção excluída ou esgotada.
    if v_encontradas < cardinality(v_ids) or v_esgotada then
      v_indisponiveis := v_indisponiveis || v_indice;
      continue;
    end if;

    -- PED-03: opção de outro produto, ou escolhas fora do mínimo e do máximo de algum grupo.
    if v_fora_da_regra or exists (
      select 1
      from public.produto_grupos pg
      join public.grupos_adicionais g on g.id = pg.grupo_id and g.loja_id = pg.loja_id
      where pg.produto_id = v_produto.id
        and (select count(*) from public.opcoes_adicionais o where o.grupo_id = g.id and o.id = any(v_ids))
            not between g.minimo and g.maximo
    ) then
      v_invalidas := v_invalidas || v_indice;
      continue;
    end if;

    -- CARR-05, PED-05: preço recalculado com os valores atuais.
    v_total_linha := (v_produto.preco_centavos + v_preco_opcoes) * v_quantidade;
    v_total := v_total + v_total_linha;

    v_precos := v_precos || jsonb_build_object(
      'indice', v_indice,
      'preco_produto_centavos', v_produto.preco_centavos,
      'opcoes', coalesce((select jsonb_object_agg(o ->> 'id', (o ->> 'preco_centavos')::integer)
                          from jsonb_array_elements(v_opcoes) o), '{}')
    );
    v_linhas := v_linhas || jsonb_build_object(
      'posicao', v_indice,
      'produto_id', v_produto.id,
      'nome_produto', v_produto.nome,
      'preco_unitario_centavos', v_produto.preco_centavos,
      'quantidade', v_quantidade,
      'observacao', v_obs_item,
      'total_centavos', v_total_linha,
      'opcoes', v_opcoes
    );
  end loop;

  if cardinality(v_indisponiveis) > 0 then
    return jsonb_build_object('ok', false, 'erro', 'itens_indisponiveis', 'indices', to_jsonb(v_indisponiveis));
  end if;
  if cardinality(v_invalidas) > 0 then
    return jsonb_build_object('ok', false, 'erro', 'escolhas_invalidas', 'indices', to_jsonb(v_invalidas));
  end if;
  -- PED-03, PED-05: o total do celular serve só para detectar mudança de preço.
  if v_total <> p_total_esperado then
    return jsonb_build_object('ok', false, 'erro', 'preco_mudou', 'total_centavos', v_total, 'precos', v_precos);
  end if;

  -- PED-08, CONTA-01: o pedido entra na conta aberta da mesa ou abre uma.
  -- A trava na conta faz o fechamento simultâneo esperar; se ela fechou antes, abre outra (CONTA-07).
  select id into v_comanda_id
  from public.comandas
  where mesa_id = v_mesa.id and status = 'aberta'
  for update;
  if not found then
    insert into public.comandas (loja_id, mesa_id) values (v_loja.id, v_mesa.id)
    returning id into v_comanda_id;
  end if;

  -- PED-09: numeração própria e sequencial da loja.
  update public.lojas
  set proximo_numero_pedido = proximo_numero_pedido + 1
  where id = v_loja.id
  returning proximo_numero_pedido - 1 into v_numero;

  insert into public.pedidos (
    loja_id, comanda_id, numero, chave_idempotencia, cliente_nome, observacao, total_centavos
  ) values (
    v_loja.id, v_comanda_id, v_numero, p_chave, v_nome, v_observacao, v_total
  )
  returning id, codigo_cliente into v_pedido_id, v_codigo_cliente;

  -- PED-06: cópia de nome e preço de cada produto e opção.
  for v_linha in select value from jsonb_array_elements(v_linhas) loop
    insert into public.itens_pedido (
      loja_id, pedido_id, produto_id, nome_produto, preco_unitario_centavos,
      quantidade, observacao, total_centavos, posicao
    ) values (
      v_loja.id, v_pedido_id, (v_linha ->> 'produto_id')::uuid, v_linha ->> 'nome_produto',
      (v_linha ->> 'preco_unitario_centavos')::integer, (v_linha ->> 'quantidade')::smallint,
      v_linha ->> 'observacao', (v_linha ->> 'total_centavos')::integer, (v_linha ->> 'posicao')::smallint
    )
    returning id into v_item_id;

    insert into public.itens_pedido_opcoes (loja_id, item_id, opcao_id, nome_grupo, nome_opcao, preco_centavos, posicao)
    select v_loja.id, v_item_id, o.id, o.nome_grupo, o.nome_opcao, o.preco_centavos, o.posicao
    from jsonb_to_recordset(v_linha -> 'opcoes')
      as o(id uuid, nome_grupo text, nome_opcao text, preco_centavos integer, posicao smallint);
  end loop;

  -- STAT-06: a criação também entra na linha do tempo.
  insert into public.pedido_eventos (loja_id, pedido_id, status, autor)
  values (v_loja.id, v_pedido_id, 'recebido', 'cliente');

  return jsonb_build_object(
    'ok', true,
    'numero', v_numero,
    'codigo_cliente', v_codigo_cliente,
    'total_centavos', v_total,
    'repetido', false
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- pedidos_da_mesa (CONTA-02 a CONTA-04, CHAM-04)
-- ---------------------------------------------------------------------------
-- Pedidos da conta aberta da mesa (de qualquer pessoa da mesa), total e chamados abertos.
-- Nunca devolve o código do cliente nem ids internos.
create function public.pedidos_da_mesa(p_codigo text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_mesa public.mesas;
  v_loja public.lojas;
  v_comanda public.comandas;
begin
  select * into v_mesa from public.mesas where codigo = p_codigo;
  if not found or not v_mesa.ativa then
    return jsonb_build_object('ok', false, 'erro', 'mesa_inativa');
  end if;

  select * into v_loja from public.lojas where id = v_mesa.loja_id;
  if v_loja.expira_em is not null and v_loja.expira_em <= now() then
    return jsonb_build_object('ok', false, 'erro', 'loja_expirada');
  end if;

  select * into v_comanda from public.comandas where mesa_id = v_mesa.id and status = 'aberta';

  return jsonb_build_object(
    'ok', true,
    'agora', now(),
    'loja', jsonb_build_object(
      'nome', v_loja.nome,
      'tipo', v_loja.tipo,
      'formas_pagamento', to_jsonb(v_loja.formas_pagamento)
    ),
    'mesa', jsonb_build_object('nome', v_mesa.nome),
    'conta', case when v_comanda.id is not null then jsonb_build_object(
      'aberta_em', v_comanda.aberta_em,
      'total_centavos', (
        select coalesce(sum(p.total_centavos), 0)
        from public.pedidos p
        where p.comanda_id = v_comanda.id and p.status <> 'cancelado'
      )
    ) end,
    'pedidos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'numero', p.numero,
        'status', p.status,
        'cliente_nome', p.cliente_nome,
        'observacao', p.observacao,
        'total_centavos', p.total_centavos,
        'criado_em', p.criado_em,
        'cancelado_por', p.cancelado_por,
        'motivo_cancelamento', p.motivo_cancelamento,
        'itens', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'nome', i.nome_produto,
            'quantidade', i.quantidade,
            'observacao', i.observacao,
            'total_centavos', i.total_centavos,
            'opcoes', (
              select coalesce(jsonb_agg(o.nome_opcao order by o.posicao, o.nome_opcao), '[]')
              from public.itens_pedido_opcoes o
              where o.item_id = i.id
            )
          ) order by i.posicao), '[]')
          from public.itens_pedido i
          where i.pedido_id = p.id
        )
      ) order by p.numero desc)
      from public.pedidos p
      where p.comanda_id = v_comanda.id
    ), '[]'),
    'chamados', jsonb_build_object(
      'garcom', (
        select jsonb_build_object('criado_em', c.criado_em)
        from public.chamados c
        where c.mesa_id = v_mesa.id and c.tipo = 'garcom' and c.status = 'aberto'
      ),
      'conta', (
        select jsonb_build_object(
          'criado_em', c.criado_em,
          'forma_pagamento', c.forma_pagamento,
          'troco_para_centavos', c.troco_para_centavos
        )
        from public.chamados c
        where c.mesa_id = v_mesa.id and c.tipo = 'conta' and c.status = 'aberto'
      )
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- cancelar_pedido_cliente (STAT-05, STAT-06)
-- ---------------------------------------------------------------------------
-- Só quem tem o código do pedido (guardado no celular que enviou) cancela, e só enquanto "Recebido".
-- A trava na linha decide quem chegou primeiro se a equipe aceitar no mesmo instante.
create function public.cancelar_pedido_cliente(p_codigo_cliente text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_pedido public.pedidos;
begin
  select * into v_pedido from public.pedidos where codigo_cliente = p_codigo_cliente for update;
  if not found then
    return jsonb_build_object('ok', false, 'erro', 'pedido_nao_encontrado');
  end if;

  if v_pedido.status = 'cancelado' then
    return jsonb_build_object('ok', true, 'numero', v_pedido.numero);
  end if;
  if v_pedido.status <> 'recebido' then
    return jsonb_build_object('ok', false, 'erro', 'ja_aceito', 'numero', v_pedido.numero);
  end if;

  update public.pedidos
  set status = 'cancelado', cancelado_por = 'cliente'
  where id = v_pedido.id;

  insert into public.pedido_eventos (loja_id, pedido_id, status, autor)
  values (v_pedido.loja_id, v_pedido.id, 'cancelado', 'cliente');

  return jsonb_build_object('ok', true, 'numero', v_pedido.numero);
end;
$$;

-- ---------------------------------------------------------------------------
-- chamar (CHAM-01 a CHAM-04, HOR-07)
-- ---------------------------------------------------------------------------
-- Abre o chamado ou devolve o que já está aberto. Funciona com a loja fechada ou pausada.
-- Recusas: mesa_inativa, loja_expirada, sem_conta, forma_invalida, troco_invalido.
create function public.chamar(
  p_codigo_mesa text,
  p_tipo public.tipo_chamado,
  p_forma_pagamento public.forma_pagamento default null,
  p_troco_para_centavos integer default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_mesa public.mesas;
  v_loja public.lojas;
  v_comanda_id uuid;
  v_total integer;
  v_criado timestamptz;
begin
  select * into v_mesa from public.mesas where codigo = p_codigo_mesa;
  if not found or not v_mesa.ativa then
    return jsonb_build_object('ok', false, 'erro', 'mesa_inativa');
  end if;

  select * into v_loja from public.lojas where id = v_mesa.loja_id;
  if v_loja.expira_em is not null and v_loja.expira_em <= now() then
    return jsonb_build_object('ok', false, 'erro', 'loja_expirada');
  end if;

  if p_tipo is null then
    return jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  end if;

  select id into v_comanda_id
  from public.comandas
  where mesa_id = v_mesa.id and status = 'aberta'
  for update;

  if p_tipo = 'conta' then
    -- CHAM-03: pedir a conta exige conta aberta.
    if v_comanda_id is null then
      return jsonb_build_object('ok', false, 'erro', 'sem_conta');
    end if;
    -- CHAM-02, PAG-02: só as formas aceitas pela loja.
    if p_forma_pagamento is null or not (p_forma_pagamento = any(v_loja.formas_pagamento)) then
      return jsonb_build_object('ok', false, 'erro', 'forma_invalida');
    end if;
    -- CHAM-02: troco só no dinheiro e maior que o total da conta.
    if p_troco_para_centavos is not null then
      select coalesce(sum(total_centavos), 0) into v_total
      from public.pedidos
      where comanda_id = v_comanda_id and status <> 'cancelado';
      if p_forma_pagamento <> 'dinheiro' or p_troco_para_centavos <= v_total or p_troco_para_centavos > 10000000 then
        return jsonb_build_object('ok', false, 'erro', 'troco_invalido', 'total_centavos', v_total);
      end if;
    end if;
  end if;

  -- CHAM-04: um chamado aberto de cada tipo por mesa.
  insert into public.chamados (loja_id, mesa_id, comanda_id, tipo, forma_pagamento, troco_para_centavos)
  values (
    v_loja.id, v_mesa.id, v_comanda_id, p_tipo,
    case when p_tipo = 'conta' then p_forma_pagamento end,
    case when p_tipo = 'conta' then p_troco_para_centavos end
  )
  on conflict (mesa_id, tipo) where status = 'aberto' do nothing
  returning criado_em into v_criado;

  if v_criado is null then
    select criado_em into v_criado
    from public.chamados
    where mesa_id = v_mesa.id and tipo = p_tipo and status = 'aberto';
    return jsonb_build_object('ok', true, 'tipo', p_tipo, 'criado_em', v_criado, 'ja_existia', true);
  end if;

  return jsonb_build_object('ok', true, 'tipo', p_tipo, 'criado_em', v_criado, 'ja_existia', false);
end;
$$;

revoke execute on function public.criar_pedido(text, uuid, jsonb, integer, text, text) from public;
revoke execute on function public.pedidos_da_mesa(text) from public;
revoke execute on function public.cancelar_pedido_cliente(text) from public;
revoke execute on function public.chamar(text, public.tipo_chamado, public.forma_pagamento, integer) from public;

grant execute on function public.criar_pedido(text, uuid, jsonb, integer, text, text) to anon, authenticated;
grant execute on function public.pedidos_da_mesa(text) to anon, authenticated;
grant execute on function public.cancelar_pedido_cliente(text) to anon, authenticated;
grant execute on function public.chamar(text, public.tipo_chamado, public.forma_pagamento, integer) to anon, authenticated;
