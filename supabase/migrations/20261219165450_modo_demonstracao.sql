-- Modo demonstração: loja de teste por visitante e limpeza diária (DT-06, DT-07).
-- Regras: DEMO-03 a DEMO-06, DEMO-09, DEMO-10, HOR-08.

-- ---------------------------------------------------------------------------
-- Cópia do cardápio e das mesas (interna)
-- ---------------------------------------------------------------------------
-- Copia categorias, produtos, grupos, opções, vínculos produto-grupo e mesas de uma loja para outra.
-- As fotos são as mesmas (caminhos "modelo/…", arquivos do site); as mesas ganham códigos novos.
create function privado.copiar_loja(p_origem uuid, p_destino uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_categorias jsonb;
  v_produtos jsonb;
  v_grupos jsonb;
begin
  -- Cada CTE "mapa" é calculada uma vez só: os ids novos da cópia e do mapa são os mesmos.
  with mapa as (
    select id as antigo, gen_random_uuid() as novo from public.categorias where loja_id = p_origem
  ), copia as (
    insert into public.categorias (id, loja_id, nome, ordem, visivel)
    select m.novo, p_destino, c.nome, c.ordem, c.visivel
    from public.categorias c join mapa m on m.antigo = c.id
  )
  select coalesce(jsonb_object_agg(antigo, novo), '{}') into v_categorias from mapa;

  with mapa as (
    select id as antigo, gen_random_uuid() as novo from public.produtos where loja_id = p_origem
  ), copia as (
    insert into public.produtos (
      id, loja_id, categoria_id, nome, descricao, preco_centavos, foto_path, visivel, esgotado, ordem
    )
    select m.novo, p_destino, (v_categorias ->> p.categoria_id::text)::uuid, p.nome, p.descricao,
           p.preco_centavos, p.foto_path, p.visivel, p.esgotado, p.ordem
    from public.produtos p join mapa m on m.antigo = p.id
  )
  select coalesce(jsonb_object_agg(antigo, novo), '{}') into v_produtos from mapa;

  with mapa as (
    select id as antigo, gen_random_uuid() as novo from public.grupos_adicionais where loja_id = p_origem
  ), copia as (
    insert into public.grupos_adicionais (id, loja_id, nome, minimo, maximo)
    select m.novo, p_destino, g.nome, g.minimo, g.maximo
    from public.grupos_adicionais g join mapa m on m.antigo = g.id
  )
  select coalesce(jsonb_object_agg(antigo, novo), '{}') into v_grupos from mapa;

  insert into public.opcoes_adicionais (loja_id, grupo_id, nome, preco_centavos, esgotado, ordem)
  select p_destino, (v_grupos ->> o.grupo_id::text)::uuid, o.nome, o.preco_centavos, o.esgotado, o.ordem
  from public.opcoes_adicionais o
  where o.loja_id = p_origem;

  insert into public.produto_grupos (loja_id, produto_id, grupo_id, ordem)
  select p_destino, (v_produtos ->> pg.produto_id::text)::uuid, (v_grupos ->> pg.grupo_id::text)::uuid, pg.ordem
  from public.produto_grupos pg
  where pg.loja_id = p_origem;

  insert into public.mesas (loja_id, nome, ativa, ordem)
  select p_destino, m.nome, m.ativa, m.ordem
  from public.mesas m
  where m.loja_id = p_origem;
end;
$$;

-- ---------------------------------------------------------------------------
-- Pedidos de exemplo (interna, DEMO-06)
-- ---------------------------------------------------------------------------
-- p_itens: [{ produto: "<nome>", quantidade, observacao?, opcoes: ["<nome da opção>", ...] }, ...]
-- Preços e nomes vêm do cardápio da própria loja, como num pedido de verdade (PED-06).
create function privado.criar_pedido_de_exemplo(
  p_loja_id uuid,
  p_mesa text,
  p_cliente text,
  p_status public.status_pedido,
  p_minutos_atras integer,
  p_itens jsonb
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_criado timestamptz := now() - make_interval(mins => p_minutos_atras);
  v_mesa_id uuid;
  v_comanda_id uuid;
  v_numero integer;
  v_pedido_id uuid := gen_random_uuid();
  v_item jsonb;
  v_produto public.produtos;
  v_quantidade integer;
  v_opcoes jsonb;
  v_linhas jsonb := '[]';
  v_linha jsonb;
  v_total integer := 0;
  v_total_linha integer;
  v_posicao integer := 0;
  v_item_id uuid;
  v_passo public.status_pedido;
  v_momento timestamptz;
begin
  select id into strict v_mesa_id from public.mesas where loja_id = p_loja_id and nome = p_mesa;

  for v_item in select value from jsonb_array_elements(p_itens) loop
    select * into strict v_produto
    from public.produtos
    where loja_id = p_loja_id and nome = v_item ->> 'produto';
    v_quantidade := coalesce((v_item ->> 'quantidade')::integer, 1);

    -- Só opções dos grupos do próprio produto (há opções com o mesmo nome em grupos diferentes).
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', o.id, 'nome_grupo', g.nome, 'nome_opcao', o.nome,
             'preco_centavos', o.preco_centavos, 'posicao', e.posicao - 1
           ) order by e.posicao), '[]')
    into v_opcoes
    from jsonb_array_elements_text(coalesce(v_item -> 'opcoes', '[]')) with ordinality as e(nome, posicao)
    join public.opcoes_adicionais o on o.loja_id = p_loja_id and o.nome = e.nome
    join public.grupos_adicionais g on g.id = o.grupo_id
    join public.produto_grupos pg on pg.grupo_id = g.id and pg.produto_id = v_produto.id;

    v_total_linha := (v_produto.preco_centavos
      + coalesce((select sum((o ->> 'preco_centavos')::integer) from jsonb_array_elements(v_opcoes) o), 0))
      * v_quantidade;
    v_total := v_total + v_total_linha;
    v_linhas := v_linhas || jsonb_build_object(
      'produto_id', v_produto.id, 'nome', v_produto.nome, 'preco', v_produto.preco_centavos,
      'quantidade', v_quantidade, 'observacao', v_item ->> 'observacao', 'total', v_total_linha,
      'posicao', v_posicao, 'opcoes', v_opcoes
    );
    v_posicao := v_posicao + 1;
  end loop;

  select id into v_comanda_id from public.comandas where mesa_id = v_mesa_id and status = 'aberta';
  if not found then
    insert into public.comandas (loja_id, mesa_id, aberta_em)
    values (p_loja_id, v_mesa_id, v_criado)
    returning id into v_comanda_id;
  end if;

  update public.lojas
  set proximo_numero_pedido = proximo_numero_pedido + 1
  where id = p_loja_id
  returning proximo_numero_pedido - 1 into v_numero;

  insert into public.pedidos (
    id, loja_id, comanda_id, numero, chave_idempotencia, cliente_nome, status, total_centavos, criado_em, atualizado_em
  ) values (
    v_pedido_id, p_loja_id, v_comanda_id, v_numero, gen_random_uuid(), p_cliente, p_status, v_total, v_criado, v_criado
  );

  for v_linha in select value from jsonb_array_elements(v_linhas) loop
    insert into public.itens_pedido (
      loja_id, pedido_id, produto_id, nome_produto, preco_unitario_centavos,
      quantidade, observacao, total_centavos, posicao, criado_em
    ) values (
      p_loja_id, v_pedido_id, (v_linha ->> 'produto_id')::uuid, v_linha ->> 'nome', (v_linha ->> 'preco')::integer,
      (v_linha ->> 'quantidade')::smallint, v_linha ->> 'observacao', (v_linha ->> 'total')::integer,
      (v_linha ->> 'posicao')::smallint, v_criado
    )
    returning id into v_item_id;

    insert into public.itens_pedido_opcoes (loja_id, item_id, opcao_id, nome_grupo, nome_opcao, preco_centavos, posicao, criado_em)
    select p_loja_id, v_item_id, o.id, o.nome_grupo, o.nome_opcao, o.preco_centavos, o.posicao, v_criado
    from jsonb_to_recordset(v_linha -> 'opcoes')
      as o(id uuid, nome_grupo text, nome_opcao text, preco_centavos integer, posicao smallint);
  end loop;

  -- Linha do tempo coerente com o status (STAT-06): três minutos entre cada passo.
  v_momento := v_criado;
  foreach v_passo in array array['recebido', 'em_preparo', 'pronto', 'entregue']::public.status_pedido[] loop
    insert into public.pedido_eventos (loja_id, pedido_id, status, autor, criado_em)
    values (p_loja_id, v_pedido_id, v_passo, (case when v_passo = 'recebido' then 'cliente' else 'equipe' end)::public.autor_evento,
            least(v_momento, now()));
    exit when v_passo = p_status;
    v_momento := v_momento + interval '3 minutes';
  end loop;

  return v_pedido_id;
end;
$$;

-- Os 4 pedidos e o chamado que fazem o painel da loja de teste não abrir vazio (DEMO-06).
-- A Mesa 1 fica livre para o visitante fazer o próprio pedido (DEMO-07).
create function privado.criar_pedidos_de_exemplo(p_loja_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform privado.criar_pedido_de_exemplo(p_loja_id, 'Mesa 2', 'Exemplo 1', 'entregue', 24,
    '[{"produto": "Clássico da Brasa", "opcoes": ["Ao ponto", "Bacon extra"]},
      {"produto": "Refrigerante lata", "opcoes": ["Guaraná"]}]');
  perform privado.criar_pedido_de_exemplo(p_loja_id, 'Mesa 2', 'Exemplo 2', 'pronto', 13,
    '[{"produto": "Batata frita", "opcoes": ["Grande", "Maionese da casa"]}]');
  perform privado.criar_pedido_de_exemplo(p_loja_id, 'Mesa 3', 'Exemplo 3', 'em_preparo', 7,
    '[{"produto": "Duplo Smash", "quantidade": 2, "observacao": "Um sem picles", "opcoes": ["Cheddar extra"]}]');
  perform privado.criar_pedido_de_exemplo(p_loja_id, 'Mesa 3', 'Exemplo 4', 'recebido', 1,
    '[{"produto": "Milkshake", "opcoes": ["Chocolate"]}, {"produto": "Anéis de cebola"}]');

  insert into public.chamados (loja_id, mesa_id, comanda_id, tipo, criado_em)
  select p_loja_id, m.id, c.id, 'garcom', now() - interval '2 minutes'
  from public.mesas m
  join public.comandas c on c.mesa_id = m.id and c.status = 'aberta'
  where m.loja_id = p_loja_id and m.nome = 'Mesa 3';
end;
$$;

-- ---------------------------------------------------------------------------
-- criar_loja_teste (DEMO-03, DEMO-04, DEMO-05, DEMO-10)
-- ---------------------------------------------------------------------------
-- Só para visitantes da demonstração (login anônimo). Respostas:
--   { ok: true, loja_id, criada }            loja nova ou a que o visitante já tinha
--   { ok: false, erro: 'loja_expirada' }     a loja venceu; chame de novo com p_criar_outra
--   { ok: false, erro: 'demonstracao_cheia' }
--   { ok: false, erro: 'so_visitante' }      conta da equipe, não é visitante
--   { ok: false, erro: 'sem_demonstracao' }  instalação real, sem loja modelo
create function public.criar_loja_teste(p_criar_outra boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_modelo public.lojas;
  v_loja_id uuid;
begin
  if v_usuario is null or not coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    return jsonb_build_object('ok', false, 'erro', 'so_visitante');
  end if;

  select * into v_modelo from public.lojas where tipo = 'modelo';
  if not found then
    return jsonb_build_object('ok', false, 'erro', 'sem_demonstracao');
  end if;

  -- Uma criação de cada vez: o limite e "uma loja por navegador" valem mesmo com toques repetidos.
  perform pg_advisory_xact_lock(hashtext('criar_loja_teste'));

  -- DEMO-04: o mesmo navegador volta para a mesma loja enquanto ela vale.
  select l.id into v_loja_id
  from public.membros_loja m
  join public.lojas l on l.id = m.loja_id
  where m.user_id = v_usuario and l.tipo = 'teste' and l.expira_em > now()
  order by l.criado_em desc
  limit 1;
  if found then
    return jsonb_build_object('ok', true, 'loja_id', v_loja_id, 'criada', false);
  end if;

  -- DEMO-05: loja vencida só é trocada a pedido ("Criar outra"). A vencida fica para a limpeza.
  if exists (
    select 1 from public.membros_loja m join public.lojas l on l.id = m.loja_id
    where m.user_id = v_usuario and l.tipo = 'teste'
  ) then
    if not p_criar_outra then
      return jsonb_build_object('ok', false, 'erro', 'loja_expirada');
    end if;
    delete from public.membros_loja m
    using public.lojas l
    where l.id = m.loja_id and m.user_id = v_usuario and l.tipo = 'teste';
  end if;

  -- DEMO-10
  if (select count(*) from public.lojas where tipo = 'teste' and expira_em > now()) >= 200 then
    return jsonb_build_object('ok', false, 'erro', 'demonstracao_cheia');
  end if;

  insert into public.lojas (nome, descricao, logo_path, capa_path, fuso_horario, formas_pagamento, tipo, expira_em)
  values (v_modelo.nome, v_modelo.descricao, v_modelo.logo_path, v_modelo.capa_path, v_modelo.fuso_horario,
          v_modelo.formas_pagamento, 'teste', now() + interval '24 hours')
  returning id into v_loja_id;

  insert into public.membros_loja (loja_id, user_id) values (v_loja_id, v_usuario);

  -- HOR-08: aberta o dia inteiro, todos os dias (o visitante pode mudar para ver a loja fechada).
  insert into public.horarios (loja_id, dia_semana, abre, fecha)
  select v_loja_id, d, '00:00', '24:00' from generate_series(0, 6) d;

  perform privado.copiar_loja(v_modelo.id, v_loja_id);
  perform privado.criar_pedidos_de_exemplo(v_loja_id);

  return jsonb_build_object('ok', true, 'loja_id', v_loja_id, 'criada', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- limpar_demo (DEMO-09)
-- ---------------------------------------------------------------------------
-- Chamada uma vez por dia pela rota de limpeza, com a chave secreta. Devolve os ids das lojas
-- apagadas para a rota remover as fotos delas do Storage.
create function public.limpar_demo()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_limite timestamptz := now() - interval '24 hours';
  v_lojas uuid[];
  v_usuarios integer;
  v_contas integer;
  v_chamados integer;
begin
  select coalesce(array_agg(id), '{}') into v_lojas
  from public.lojas
  where tipo = 'teste' and expira_em <= now();

  -- Visitantes sem loja de teste válida: os das lojas vencidas e os que nunca criaram loja.
  with apagados as (
    delete from auth.users u
    where u.is_anonymous
      and not exists (
        select 1 from public.membros_loja m
        where m.user_id = u.id and not (m.loja_id = any(v_lojas))
      )
      and (
        exists (select 1 from public.membros_loja m where m.user_id = u.id)
        or u.created_at < v_limite
      )
    returning 1
  )
  select count(*) into v_usuarios from apagados;

  delete from public.lojas where id = any(v_lojas);

  -- Loja modelo: contas paradas há mais de 24 horas (com pedidos e chamados) e chamados antigos.
  with apagadas as (
    delete from public.comandas c
    using public.lojas l
    where l.id = c.loja_id
      and l.tipo = 'modelo'
      and greatest(
            c.aberta_em,
            coalesce(c.fechada_em, c.aberta_em),
            coalesce((select max(p.criado_em) from public.pedidos p where p.comanda_id = c.id), c.aberta_em)
          ) < v_limite
    returning 1
  )
  select count(*) into v_contas from apagadas;

  with apagados as (
    delete from public.chamados ch
    using public.lojas l
    where l.id = ch.loja_id and l.tipo = 'modelo' and ch.criado_em < v_limite
    returning 1
  )
  select count(*) into v_chamados from apagados;

  return jsonb_build_object(
    'ok', true,
    'lojas', to_jsonb(v_lojas),
    'usuarios', v_usuarios,
    'contas_modelo', v_contas,
    'chamados_modelo', v_chamados
  );
end;
$$;

revoke execute on function privado.copiar_loja(uuid, uuid) from public;
revoke execute on function privado.criar_pedido_de_exemplo(uuid, text, text, public.status_pedido, integer, jsonb) from public;
revoke execute on function privado.criar_pedidos_de_exemplo(uuid) from public;
revoke execute on function public.criar_loja_teste(boolean) from public;
revoke execute on function public.limpar_demo() from public;

grant execute on function public.criar_loja_teste(boolean) to authenticated;
grant execute on function public.limpar_demo() to service_role;
