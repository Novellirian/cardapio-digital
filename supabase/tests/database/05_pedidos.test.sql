-- Pedido do cliente, pedidos da mesa, cancelamento e chamados, chamados como cliente anônimo.
-- Regras: PED-01 a PED-11, STAT-05, STAT-06, CONTA-01 a CONTA-04, CHAM-01 a CHAM-04, HOR-07.
begin;
select plan(67);

-- ---------------------------------------------------------------------------
-- Loja de teste com cardápio próprio
-- ---------------------------------------------------------------------------
insert into public.lojas (id, nome, tipo, expira_em) values
  ('eeeeeeee-0000-4000-8000-000000000001', 'Loja pedidos', 'teste', now() + interval '1 day');
insert into public.horarios (loja_id, dia_semana, abre, fecha)
  select 'eeeeeeee-0000-4000-8000-000000000001', d, '00:00', '24:00' from generate_series(0, 6) d;

insert into public.mesas (loja_id, nome, codigo, ativa) values
  ('eeeeeeee-0000-4000-8000-000000000001', 'Mesa A', 'mesa-a', true),
  ('eeeeeeee-0000-4000-8000-000000000001', 'Mesa B', 'mesa-b', true),
  ('eeeeeeee-0000-4000-8000-000000000001', 'Mesa C', 'mesa-c', true),
  ('eeeeeeee-0000-4000-8000-000000000001', 'Mesa D', 'mesa-off', false);

insert into public.categorias (id, loja_id, nome, visivel) values
  ('eeeeeeee-0000-4000-8000-000000000101', 'eeeeeeee-0000-4000-8000-000000000001', 'Lanches', true),
  ('eeeeeeee-0000-4000-8000-000000000102', 'eeeeeeee-0000-4000-8000-000000000001', 'Escondida', false);

insert into public.produtos (id, loja_id, categoria_id, nome, preco_centavos, visivel, esgotado) values
  ('eeeeeeee-0000-4000-8000-000000000201', 'eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000101', 'Burger', 3000, true, false),
  ('eeeeeeee-0000-4000-8000-000000000202', 'eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000101', 'Refri', 800, true, false),
  ('eeeeeeee-0000-4000-8000-000000000203', 'eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000101', 'Acabou', 1000, true, true),
  ('eeeeeeee-0000-4000-8000-000000000204', 'eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000101', 'Oculto', 1000, false, false),
  ('eeeeeeee-0000-4000-8000-000000000205', 'eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000102', 'Na oculta', 1000, true, false);

insert into public.grupos_adicionais (id, loja_id, nome, minimo, maximo) values
  ('eeeeeeee-0000-4000-8000-000000000301', 'eeeeeeee-0000-4000-8000-000000000001', 'Ponto', 1, 1),
  ('eeeeeeee-0000-4000-8000-000000000302', 'eeeeeeee-0000-4000-8000-000000000001', 'Extras', 0, 2),
  ('eeeeeeee-0000-4000-8000-000000000303', 'eeeeeeee-0000-4000-8000-000000000001', 'De outro produto', 0, 1);
insert into public.opcoes_adicionais (id, loja_id, grupo_id, nome, preco_centavos, esgotado, ordem) values
  ('eeeeeeee-0000-4000-8000-000000000401', 'eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000301', 'Mal passado', 0, false, 1),
  ('eeeeeeee-0000-4000-8000-000000000402', 'eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000301', 'Ao ponto', 0, false, 2),
  ('eeeeeeee-0000-4000-8000-000000000403', 'eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000302', 'Bacon', 500, false, 1),
  ('eeeeeeee-0000-4000-8000-000000000404', 'eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000302', 'Queijo', 400, false, 2),
  ('eeeeeeee-0000-4000-8000-000000000405', 'eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000302', 'Ovo', 300, true, 3),
  ('eeeeeeee-0000-4000-8000-000000000406', 'eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000303', 'Molho', 0, false, 1);
insert into public.produto_grupos (loja_id, produto_id, grupo_id, ordem) values
  ('eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000201', 'eeeeeeee-0000-4000-8000-000000000301', 1),
  ('eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000201', 'eeeeeeee-0000-4000-8000-000000000302', 2);

-- Linhas do carrinho usadas nos testes.
-- Burger ao ponto com bacon (3000 + 0 + 500) × 2 = 7000; opções enviadas fora da ordem do cardápio.
create function pg_temp.burger(p_opcoes text[] default array['403', '402'], p_quantidade integer default 2)
returns jsonb language sql as $$
  select jsonb_build_object(
    'produto_id', 'eeeeeeee-0000-4000-8000-000000000201',
    'quantidade', p_quantidade,
    'observacao', '  sem cebola ',
    'opcoes', (select coalesce(jsonb_agg('eeeeeeee-0000-4000-8000-000000000' || o), '[]') from unnest(p_opcoes) o)
  );
$$;
create function pg_temp.linha(p_produto text, p_quantidade integer default 1)
returns jsonb language sql as $$
  select jsonb_build_object('produto_id', 'eeeeeeee-0000-4000-8000-000000000' || p_produto, 'quantidade', p_quantidade, 'opcoes', '[]'::jsonb);
$$;
grant execute on function pg_temp.burger(text[], integer), pg_temp.linha(text, integer) to anon;

-- ---------------------------------------------------------------------------
-- Pedido válido (PED-04 a PED-09, CONTA-01, STAT-06)
-- ---------------------------------------------------------------------------
set local role anon;
create temporary table r1 on commit drop as
  select public.criar_pedido('mesa-a', '11111111-1111-4111-8111-111111111111',
    jsonb_build_array(pg_temp.burger(), pg_temp.linha('202')), 7800, null, '  Tudo junto, por favor ') as r;
create temporary table r1_repetido on commit drop as
  select public.criar_pedido('mesa-a', '11111111-1111-4111-8111-111111111111',
    jsonb_build_array(pg_temp.burger(), pg_temp.linha('202')), 7800) as r;
create temporary table r2 on commit drop as
  select public.criar_pedido('mesa-a', '22222222-2222-4222-8222-222222222222',
    jsonb_build_array(pg_temp.linha('202', 3)), 2400, '  Ana   Maria ') as r;
create temporary table r3 on commit drop as
  select public.criar_pedido('mesa-c', '33333333-3333-4333-8333-333333333333',
    jsonb_build_array(pg_temp.linha('202')), 800) as r;
reset role;

select is((select (r ->> 'ok')::boolean from r1), true, 'PED-01: cliente anônimo envia pedido pelo QR de uma mesa ativa');
select is((select (r ->> 'numero')::integer from r1), 1, 'PED-09: o primeiro pedido da loja é o número 1');
select is(
  (select total_centavos from public.pedidos where loja_id = 'eeeeeeee-0000-4000-8000-000000000001' and numero = 1),
  7800,
  'PED-05: o total é recalculado pelo banco'
);
select is(
  (select observacao from public.pedidos where loja_id = 'eeeeeeee-0000-4000-8000-000000000001' and numero = 1),
  'Tudo junto, por favor',
  'PED-02: a observação geral é guardada sem espaços nas pontas'
);
select is(
  array(select i.nome_produto || ':' || i.quantidade || ':' || i.total_centavos || ':' || coalesce(i.observacao, '-')
        from public.itens_pedido i join public.pedidos p on p.id = i.pedido_id
        where p.loja_id = 'eeeeeeee-0000-4000-8000-000000000001' and p.numero = 1
        order by i.posicao),
  array['Burger:2:7000:sem cebola', 'Refri:1:800:-'],
  'PED-06: os itens guardam nome, quantidade, total e observação, na ordem do carrinho'
);
select is(
  array(select o.nome_grupo || ':' || o.nome_opcao || ':' || o.preco_centavos
        from public.itens_pedido_opcoes o
        join public.itens_pedido i on i.id = o.item_id
        join public.pedidos p on p.id = i.pedido_id
        where p.loja_id = 'eeeeeeee-0000-4000-8000-000000000001' and p.numero = 1
        order by o.posicao),
  array['Ponto:Ao ponto:0', 'Extras:Bacon:500'],
  'PED-06: as opções guardam grupo, nome e preço, na ordem do cardápio'
);
select is(
  array(select e.status || ':' || e.autor
        from public.pedido_eventos e join public.pedidos p on p.id = e.pedido_id
        where p.loja_id = 'eeeeeeee-0000-4000-8000-000000000001' and p.numero = 1),
  array['recebido:cliente'],
  'STAT-06: a criação do pedido entra na linha do tempo'
);
select is(
  (select (r1.r ->> 'codigo_cliente') = p.codigo_cliente
   from r1, public.pedidos p where p.loja_id = 'eeeeeeee-0000-4000-8000-000000000001' and p.numero = 1),
  true,
  'PED-10: o celular recebe o código secreto do pedido'
);
select is(
  (select r - 'codigo_cliente' from r1_repetido),
  '{"ok": true, "numero": 1, "repetido": true, "total_centavos": 7800}'::jsonb,
  'PED-07: o mesmo envio repetido devolve o pedido já criado'
);
select is((select (r ->> 'numero')::integer from r2), 2, 'PED-09: a numeração segue em sequência');
select is(
  (select cliente_nome from public.pedidos where loja_id = 'eeeeeeee-0000-4000-8000-000000000001' and numero = 2),
  'Ana Maria',
  'PED-02: o nome é guardado sem espaços sobrando'
);
select is(
  (select count(*)::integer from public.comandas c join public.mesas m on m.id = c.mesa_id
   where m.codigo = 'mesa-a' and c.status = 'aberta'),
  1,
  'CONTA-01: o primeiro pedido abre a conta da mesa'
);
select is(
  (select count(distinct p.comanda_id)::integer from public.pedidos p
   where p.loja_id = 'eeeeeeee-0000-4000-8000-000000000001' and p.numero in (1, 2)),
  1,
  'PED-08: o segundo pedido entra na mesma conta aberta'
);

-- ---------------------------------------------------------------------------
-- Recusas (PED-03), sempre sem criar pedido
-- ---------------------------------------------------------------------------
set local role anon;
select is(public.criar_pedido('mesa-off', gen_random_uuid(), jsonb_build_array(pg_temp.linha('202')), 800) ->> 'erro',
  'mesa_inativa', 'PED-03: mesa desativada recusa o pedido (MESA-04)');
select is(public.criar_pedido('nao-existe', gen_random_uuid(), jsonb_build_array(pg_temp.linha('202')), 800) ->> 'erro',
  'mesa_inativa', 'PED-03: código de mesa desconhecido recusa o pedido');
select is(
  public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.linha('202'), pg_temp.linha('203')), 1800) - 'ok',
  '{"erro": "itens_indisponiveis", "indices": [1]}'::jsonb,
  'PED-03: produto esgotado recusa o pedido e indica a linha'
);
select is(
  public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.linha('204')), 1000) - 'ok',
  '{"erro": "itens_indisponiveis", "indices": [0]}'::jsonb,
  'PED-03: produto oculto recusa o pedido'
);
select is(
  public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.linha('205')), 1000) - 'ok',
  '{"erro": "itens_indisponiveis", "indices": [0]}'::jsonb,
  'PED-03: produto de categoria oculta recusa o pedido'
);
select is(
  public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.linha('999')), 1000) - 'ok',
  '{"erro": "itens_indisponiveis", "indices": [0]}'::jsonb,
  'PED-03: produto que saiu do cardápio recusa o pedido'
);
select is(
  public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.linha('202'), pg_temp.burger(array['402', '405'], 1)), 4100) - 'ok',
  '{"erro": "itens_indisponiveis", "indices": [1]}'::jsonb,
  'PED-03: opção esgotada recusa o pedido'
);
select is(
  public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.burger(array['403'], 1)), 3500) - 'ok',
  '{"erro": "escolhas_invalidas", "indices": [0]}'::jsonb,
  'PED-03: grupo obrigatório sem escolha recusa o pedido'
);
select is(
  public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.burger(array['401', '402'], 1)), 3000) ->> 'erro',
  'escolhas_invalidas',
  'PED-03: escolhas acima do máximo do grupo recusam o pedido'
);
select is(
  public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.burger(array['402', '406'], 1)), 3000) ->> 'erro',
  'escolhas_invalidas',
  'PED-03: opção que não pertence ao produto recusa o pedido'
);
select is(
  public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.burger(array['402', '403', '403'], 1)), 4000) ->> 'erro',
  'escolhas_invalidas',
  'PED-03: opção repetida na mesma linha recusa o pedido'
);
select is(public.criar_pedido('mesa-a', gen_random_uuid(), '[]', 0) ->> 'erro',
  'carrinho_vazio', 'PED-03: carrinho vazio recusa o pedido');
select is(
  public.criar_pedido('mesa-a', gen_random_uuid(), (select jsonb_agg(pg_temp.linha('202')) from generate_series(1, 31)), 24800) ->> 'erro',
  'carrinho_grande',
  'PED-03: mais de 30 linhas recusa o pedido (CARR-04)'
);
select is(public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.linha('202', 21)), 16800) ->> 'erro',
  'pedido_invalido', 'PED-03: quantidade acima de 20 recusa o pedido (CARR-04)');
select is(
  public.criar_pedido('mesa-a', gen_random_uuid(),
    jsonb_build_array(pg_temp.linha('202') || jsonb_build_object('observacao', repeat('a', 141))), 800) ->> 'erro',
  'pedido_invalido',
  'PED-03: observação do item acima de 140 caracteres recusa o pedido (CARR-04)'
);
select is(public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.linha('202')), 800, repeat('a', 31)) ->> 'erro',
  'pedido_invalido', 'PED-02: nome acima de 30 caracteres recusa o pedido');
select is(public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.linha('202')), 800, null, repeat('a', 281)) ->> 'erro',
  'pedido_invalido', 'PED-02: observação geral acima de 280 caracteres recusa o pedido');
select is(public.criar_pedido('mesa-a', gen_random_uuid(), '[{"produto_id": "x", "quantidade": "1"}]', 800) ->> 'erro',
  'pedido_invalido', 'PED-03: linha em formato inválido recusa o pedido');
select is(
  public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.linha('202'), pg_temp.burger(array['402', '404'], 1)), 1) - 'ok',
  '{"erro": "preco_mudou", "total_centavos": 4200, "precos": [
     {"indice": 0, "preco_produto_centavos": 800, "opcoes": {}},
     {"indice": 1, "preco_produto_centavos": 3000, "opcoes": {"eeeeeeee-0000-4000-8000-000000000402": 0, "eeeeeeee-0000-4000-8000-000000000404": 400}}
   ]}'::jsonb,
  'PED-03, PED-05: preço diferente do esperado recusa o pedido e mostra os valores novos'
);
reset role;

update public.lojas set pedidos_pausados = true where id = 'eeeeeeee-0000-4000-8000-000000000001';
set local role anon;
select is(public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.linha('202')), 800) ->> 'erro',
  'loja_pausada', 'PED-03: pedidos pausados recusam o pedido (HOR-05)');
reset role;

update public.lojas set pedidos_pausados = false where id = 'eeeeeeee-0000-4000-8000-000000000001';
create temporary table horarios_guardados on commit drop as
  select * from public.horarios where loja_id = 'eeeeeeee-0000-4000-8000-000000000001';
delete from public.horarios where loja_id = 'eeeeeeee-0000-4000-8000-000000000001';
set local role anon;
select is(public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.linha('202')), 800) ->> 'erro',
  'loja_fechada', 'PED-03: loja fechada recusa o pedido (HOR-04)');
reset role;
insert into public.horarios select * from horarios_guardados;

update public.lojas set expira_em = now() - interval '1 minute' where id = 'eeeeeeee-0000-4000-8000-000000000001';
set local role anon;
select is(public.criar_pedido('mesa-a', gen_random_uuid(), jsonb_build_array(pg_temp.linha('202')), 800) ->> 'erro',
  'loja_expirada', 'DEMO-05: loja de teste vencida recusa o pedido');
reset role;
update public.lojas set expira_em = now() + interval '1 day' where id = 'eeeeeeee-0000-4000-8000-000000000001';

select is(
  (select count(*)::integer from public.pedidos where loja_id = 'eeeeeeee-0000-4000-8000-000000000001'),
  3,
  'PED-04: nenhuma recusa criou pedido (só os 3 pedidos válidos existem)'
);

-- PED-06: mudar o cardápio não altera pedidos já feitos.
update public.produtos set nome = 'Burger novo', preco_centavos = 9999 where id = 'eeeeeeee-0000-4000-8000-000000000201';
select is(
  (select i.nome_produto || ':' || i.preco_unitario_centavos
   from public.itens_pedido i join public.pedidos p on p.id = i.pedido_id
   where p.loja_id = 'eeeeeeee-0000-4000-8000-000000000001' and p.numero = 1 and i.posicao = 0),
  'Burger:3000',
  'PED-06: o pedido mantém o nome e o preço copiados'
);

-- ---------------------------------------------------------------------------
-- Pedidos da mesa (CONTA-02 a CONTA-04)
-- ---------------------------------------------------------------------------
-- Conta já fechada da Mesa A, com um pedido antigo: não pode aparecer (CONTA-04).
insert into public.comandas (id, loja_id, mesa_id, status, fechada_em)
  select 'eeeeeeee-0000-4000-8000-000000000501', loja_id, id, 'fechada', now() from public.mesas where codigo = 'mesa-a';
insert into public.pedidos (loja_id, comanda_id, numero, chave_idempotencia, status, total_centavos)
  values ('eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000501', 500, gen_random_uuid(), 'entregue', 1234);

set local role anon;
create temporary table mesa_a on commit drop as select public.pedidos_da_mesa('mesa-a') as r;
create temporary table mesa_b on commit drop as select public.pedidos_da_mesa('mesa-b') as r;
reset role;

select is(
  (select array(select (p ->> 'numero')::integer from mesa_a, jsonb_array_elements(r -> 'pedidos') p)),
  array[2, 1],
  'CONTA-03, CONTA-04: só os pedidos da conta aberta desta mesa, do mais novo ao mais antigo (nem outra mesa, nem conta fechada)'
);
select is((select (r #>> '{conta,total_centavos}')::integer from mesa_a), 10200, 'CONTA-02: total da conta é a soma dos pedidos');
select is(
  (select r #> '{pedidos,1,itens,0}' from mesa_a),
  '{"nome": "Burger", "quantidade": 2, "observacao": "sem cebola", "total_centavos": 7000, "opcoes": ["Ao ponto", "Bacon"]}'::jsonb,
  'CONTA-03: cada pedido mostra os itens com as opções'
);
select is(
  (select r #>> '{pedidos,0,cliente_nome}' from mesa_a),
  'Ana Maria',
  'CONTA-03: o pedido mostra o nome, se informado'
);
select ok(
  (select position(p.codigo_cliente in m.r::text) = 0 and m.r::text not like '%codigo_cliente%'
   from mesa_a m, public.pedidos p where p.loja_id = 'eeeeeeee-0000-4000-8000-000000000001' and p.numero = 1),
  'STAT-05: a página da mesa nunca mostra o código secreto dos pedidos'
);
select is(
  (select r - 'agora' from mesa_b),
  '{"ok": true, "loja": {"nome": "Loja pedidos", "tipo": "teste", "formas_pagamento": ["cartao", "pix", "dinheiro"]},
    "mesa": {"nome": "Mesa B"}, "conta": null, "pedidos": [], "chamados": {"garcom": null, "conta": null}}'::jsonb,
  'CONTA-03: mesa sem conta aberta não tem pedidos'
);
set local role anon;
select is(public.pedidos_da_mesa('mesa-off') ->> 'erro', 'mesa_inativa', 'MESA-04: mesa desativada não mostra pedidos');
reset role;

-- ---------------------------------------------------------------------------
-- Cancelamento pelo cliente (STAT-05)
-- ---------------------------------------------------------------------------
set local role anon;
select is(
  public.cancelar_pedido_cliente((select r ->> 'codigo_cliente' from r2)),
  '{"ok": true, "numero": 2}'::jsonb,
  'STAT-05: o cliente cancela o próprio pedido enquanto está "Recebido"'
);
select is(
  public.cancelar_pedido_cliente((select r ->> 'codigo_cliente' from r2)),
  '{"ok": true, "numero": 2}'::jsonb,
  'STAT-05: cancelar de novo não dá erro'
);
reset role;
select is(
  (select status || ':' || cancelado_por from public.pedidos where loja_id = 'eeeeeeee-0000-4000-8000-000000000001' and numero = 2),
  'cancelado:cliente',
  'STAT-05: o pedido fica cancelado pelo cliente'
);
select is(
  array(select e.status || ':' || e.autor
        from public.pedido_eventos e join public.pedidos p on p.id = e.pedido_id
        where p.loja_id = 'eeeeeeee-0000-4000-8000-000000000001' and p.numero = 2 order by e.id),
  array['recebido:cliente', 'cancelado:cliente'],
  'STAT-06: o cancelamento entra na linha do tempo uma vez só'
);
set local role anon;
select is((public.pedidos_da_mesa('mesa-a') #>> '{conta,total_centavos}')::integer, 7800,
  'CONTA-02: pedido cancelado não entra no total da conta');
reset role;

update public.pedidos set status = 'em_preparo' where loja_id = 'eeeeeeee-0000-4000-8000-000000000001' and numero = 1;
set local role anon;
select is(public.cancelar_pedido_cliente((select r ->> 'codigo_cliente' from r1)) ->> 'erro',
  'ja_aceito', 'STAT-05: pedido já em preparo não pode ser cancelado pelo cliente');
select is(public.cancelar_pedido_cliente('codigo-qualquer') ->> 'erro',
  'pedido_nao_encontrado', 'STAT-05: código desconhecido não cancela nada');
reset role;

-- ---------------------------------------------------------------------------
-- Chamados (CHAM-01 a CHAM-04, HOR-07)
-- ---------------------------------------------------------------------------
set local role anon;
select is(public.chamar('mesa-a', 'garcom') ->> 'ja_existia', 'false', 'CHAM-01: a mesa chama o garçom');
select is(public.chamar('mesa-a', 'garcom') ->> 'ja_existia', 'true', 'CHAM-04: chamar de novo devolve o chamado aberto');
reset role;
select is(
  (select count(*)::integer from public.chamados c join public.mesas m on m.id = c.mesa_id
   where m.codigo = 'mesa-a' and c.tipo = 'garcom' and c.status = 'aberto'),
  1,
  'CHAM-04: um chamado aberto de cada tipo por mesa'
);

set local role anon;
select is(public.chamar('mesa-b', 'conta', 'pix') ->> 'erro', 'sem_conta', 'CHAM-03: pedir a conta exige conta aberta');
select is(public.chamar('mesa-b', 'garcom') ->> 'ok', 'true', 'CHAM-03: chamar o garçom funciona sem conta aberta');
select is(public.chamar('mesa-a', 'conta') ->> 'erro', 'forma_invalida', 'CHAM-02: pedir a conta exige a forma de pagamento');
select is(public.chamar('mesa-a', 'conta', 'pix', 10000) ->> 'erro', 'troco_invalido', 'CHAM-02: troco só no dinheiro');
select is(public.chamar('mesa-a', 'conta', 'dinheiro', 7800) - 'ok', '{"erro": "troco_invalido", "total_centavos": 7800}'::jsonb,
  'CHAM-02: o troco precisa ser maior que o total da conta');
reset role;

update public.lojas set formas_pagamento = '{cartao,pix}' where id = 'eeeeeeee-0000-4000-8000-000000000001';
set local role anon;
select is(public.chamar('mesa-a', 'conta', 'dinheiro') ->> 'erro', 'forma_invalida', 'PAG-02: só as formas aceitas pela loja');
reset role;
update public.lojas set formas_pagamento = '{cartao,pix,dinheiro}' where id = 'eeeeeeee-0000-4000-8000-000000000001';

set local role anon;
select is(public.chamar('mesa-a', 'conta', 'dinheiro', 10000) ->> 'ok', 'true', 'CHAM-02: a mesa pede a conta no dinheiro, com troco');
reset role;
select is(
  (select c.forma_pagamento || ':' || c.troco_para_centavos || ':' || (c.comanda_id is not null)
   from public.chamados c join public.mesas m on m.id = c.mesa_id
   where m.codigo = 'mesa-a' and c.tipo = 'conta' and c.status = 'aberto'),
  'dinheiro:10000:true',
  'CHAM-02: o chamado guarda a forma de pagamento, o troco e a conta'
);
set local role anon;
select is(
  (public.pedidos_da_mesa('mesa-a') #> '{chamados,conta}') - 'criado_em',
  '{"forma_pagamento": "dinheiro", "troco_para_centavos": 10000}'::jsonb,
  'CHAM-04: a página da mesa mostra o chamado aberto'
);
select is(public.chamar('mesa-off', 'garcom') ->> 'erro', 'mesa_inativa', 'MESA-04: mesa desativada não chama a equipe');
reset role;

-- HOR-07: com a loja fechada e pausada, chamar continua funcionando.
delete from public.horarios where loja_id = 'eeeeeeee-0000-4000-8000-000000000001';
update public.lojas set pedidos_pausados = true where id = 'eeeeeeee-0000-4000-8000-000000000001';
set local role anon;
select is(public.chamar('mesa-c', 'garcom') ->> 'ok', 'true', 'HOR-07: chamar o garçom funciona com a loja fechada ou pausada');
select is(public.chamar('mesa-c', 'conta', 'cartao') ->> 'ok', 'true', 'HOR-07: pedir a conta funciona com a loja fechada ou pausada');
reset role;
insert into public.horarios select * from horarios_guardados;
update public.lojas set pedidos_pausados = false where id = 'eeeeeeee-0000-4000-8000-000000000001';

-- ---------------------------------------------------------------------------
-- PED-11: limite diário da demonstração
-- ---------------------------------------------------------------------------
insert into public.pedidos (loja_id, comanda_id, numero, chave_idempotencia, total_centavos)
  select 'eeeeeeee-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000501', 1000 + n, gen_random_uuid(), 0
  from generate_series(1, 296) n;
set local role anon;
select is(public.criar_pedido('mesa-b', gen_random_uuid(), jsonb_build_array(pg_temp.linha('202')), 800) ->> 'erro',
  'limite_demonstracao', 'PED-11: a loja da demonstração aceita no máximo 300 pedidos por dia');
reset role;

select * from finish();
rollback;
