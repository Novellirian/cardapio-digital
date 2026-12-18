-- Ações da equipe: status do pedido, fechar a conta e atender chamados.
-- Regras: STAT-01 a STAT-06, CONTA-05 a CONTA-07, CHAM-05.
begin;
select plan(31);

insert into auth.users (id, email) values
  ('a1a1a1a1-0000-4000-8000-0000000000a1', 'equipe-painel@teste.local'),
  ('b2b2b2b2-0000-4000-8000-0000000000b2', 'outra-loja@teste.local'),
  ('c3c3c3c3-0000-4000-8000-0000000000c3', null);

insert into public.lojas (id, nome, tipo, expira_em, proximo_numero_pedido) values
  ('a1a1a1a1-0000-4000-8000-000000000001', 'Loja painel', 'teste', now() + interval '1 day', 4),
  ('b2b2b2b2-0000-4000-8000-000000000001', 'Outra loja', 'teste', now() + interval '1 day', 1);
insert into public.membros_loja (loja_id, user_id) values
  ('a1a1a1a1-0000-4000-8000-000000000001', 'a1a1a1a1-0000-4000-8000-0000000000a1'),
  ('b2b2b2b2-0000-4000-8000-000000000001', 'b2b2b2b2-0000-4000-8000-0000000000b2'),
  -- Visitante anônimo vinculado à loja modelo: a defesa extra de pode_acessar o barra.
  ('00000000-0000-4000-8000-000000000001', 'c3c3c3c3-0000-4000-8000-0000000000c3');
insert into public.horarios (loja_id, dia_semana, abre, fecha)
  select 'a1a1a1a1-0000-4000-8000-000000000001', d, '00:00', '24:00' from generate_series(0, 6) d;
insert into public.categorias (id, loja_id, nome) values
  ('a1a1a1a1-0000-4000-8000-000000000101', 'a1a1a1a1-0000-4000-8000-000000000001', 'Lanches');
insert into public.produtos (id, loja_id, categoria_id, nome, preco_centavos) values
  ('a1a1a1a1-0000-4000-8000-000000000201', 'a1a1a1a1-0000-4000-8000-000000000001',
   'a1a1a1a1-0000-4000-8000-000000000101', 'Burger', 3000);
insert into public.mesas (id, loja_id, nome, codigo) values
  ('a1a1a1a1-0000-4000-8000-000000000301', 'a1a1a1a1-0000-4000-8000-000000000001', 'Mesa 1', 'painel-mesa-1');
insert into public.comandas (id, loja_id, mesa_id) values
  ('a1a1a1a1-0000-4000-8000-000000000401', 'a1a1a1a1-0000-4000-8000-000000000001', 'a1a1a1a1-0000-4000-8000-000000000301');
insert into public.pedidos (id, loja_id, comanda_id, numero, chave_idempotencia, total_centavos) values
  ('a1a1a1a1-0000-4000-8000-000000000501', 'a1a1a1a1-0000-4000-8000-000000000001', 'a1a1a1a1-0000-4000-8000-000000000401', 1, gen_random_uuid(), 3000),
  ('a1a1a1a1-0000-4000-8000-000000000502', 'a1a1a1a1-0000-4000-8000-000000000001', 'a1a1a1a1-0000-4000-8000-000000000401', 2, gen_random_uuid(), 2000),
  ('a1a1a1a1-0000-4000-8000-000000000503', 'a1a1a1a1-0000-4000-8000-000000000001', 'a1a1a1a1-0000-4000-8000-000000000401', 3, gen_random_uuid(), 1000);
insert into public.chamados (id, loja_id, mesa_id, comanda_id, tipo, forma_pagamento) values
  ('a1a1a1a1-0000-4000-8000-000000000601', 'a1a1a1a1-0000-4000-8000-000000000001', 'a1a1a1a1-0000-4000-8000-000000000301', null, 'garcom', null),
  ('a1a1a1a1-0000-4000-8000-000000000602', 'a1a1a1a1-0000-4000-8000-000000000001', 'a1a1a1a1-0000-4000-8000-000000000301',
   'a1a1a1a1-0000-4000-8000-000000000401', 'conta', 'pix');

create function pg_temp.entrar_como(p_usuario uuid, p_anonimo boolean default false)
returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_usuario, 'role', 'authenticated', 'is_anonymous', p_anonimo)::text, true);
$$;
grant execute on function pg_temp.entrar_como(uuid, boolean) to authenticated, anon;

create function pg_temp.status(p_numero integer)
returns text language sql as $$
  select status::text from public.pedidos where loja_id = 'a1a1a1a1-0000-4000-8000-000000000001' and numero = p_numero;
$$;

-- ---------------------------------------------------------------------------
-- Status do pedido (STAT-01 a STAT-04, STAT-06)
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('a1a1a1a1-0000-4000-8000-0000000000a1');
set local role authenticated;
select is(public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000501', 'recebido', 'em_preparo'),
  '{"ok": true, "status": "em_preparo"}'::jsonb, 'STAT-01: Recebido → Em preparo (a equipe confirma)');
select is(public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000501', 'recebido', 'em_preparo'),
  '{"ok": false, "erro": "ja_atualizado", "status": "em_preparo"}'::jsonb,
  'STAT-02: ação feita sobre um status antigo é recusada e devolve o status de agora');
select is(public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000501', 'em_preparo', 'recebido') ->> 'erro',
  'transicao_invalida', 'STAT-01: não existe voltar status');
select is(public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000502', 'recebido', 'pronto') ->> 'erro',
  'transicao_invalida', 'STAT-01: não existe pular etapa');
select is(public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000501', 'em_preparo', 'pronto') ->> 'ok',
  'true', 'STAT-01: Em preparo → Pronto');
select is(public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000501', 'pronto', 'entregue') ->> 'ok',
  'true', 'STAT-01: Pronto → Entregue');
select is(public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000501', 'entregue', 'cancelado', 'Outro motivo') ->> 'erro',
  'transicao_invalida', 'STAT-01: "Entregue" é final');
select is(public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000502', 'recebido', 'cancelado') ->> 'erro',
  'motivo_obrigatorio', 'STAT-04: cancelar exige motivo');
select is(public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000502', 'recebido', 'cancelado', '   ') ->> 'erro',
  'motivo_obrigatorio', 'STAT-04: motivo em branco não vale');
select is(public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000502', 'recebido', 'cancelado', repeat('a', 141)) ->> 'erro',
  'motivo_obrigatorio', 'STAT-04: motivo acima de 140 caracteres é recusado');
select is(public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000502', 'recebido', 'cancelado', ' Item  acabou ') ->> 'ok',
  'true', 'STAT-04: a equipe cancela com motivo');
reset role;

select is(pg_temp.status(1), 'entregue', 'o pedido 1 chegou a "Entregue"');
select is(
  (select cancelado_por || ':' || motivo_cancelamento from public.pedidos
   where loja_id = 'a1a1a1a1-0000-4000-8000-000000000001' and numero = 2),
  'equipe:Item acabou',
  'STAT-04: o cancelamento guarda quem cancelou e o motivo'
);
select is(
  array(select e.status || ':' || e.autor || ':' || (e.user_id = 'a1a1a1a1-0000-4000-8000-0000000000a1')
        from public.pedido_eventos e
        where e.pedido_id = 'a1a1a1a1-0000-4000-8000-000000000501' order by e.id),
  array['em_preparo:equipe:true', 'pronto:equipe:true', 'entregue:equipe:true'],
  'STAT-06: cada mudança fica na linha do tempo com o autor, e as recusas não entram'
);

set local role anon;
select is(
  public.pedidos_da_mesa('painel-mesa-1') #>> '{pedidos,1,motivo_cancelamento}',
  'Item acabou',
  'STAT-04: o cliente vê o motivo do cancelamento'
);
select throws_ok(
  $$ select public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000503', 'recebido', 'em_preparo') $$,
  '42501', null,
  'o cliente anônimo não muda status'
);
reset role;

-- Equipe de outra loja e visitante anônimo da loja modelo não alcançam o pedido.
select pg_temp.entrar_como('b2b2b2b2-0000-4000-8000-0000000000b2');
set local role authenticated;
select is(public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000503', 'recebido', 'em_preparo') ->> 'erro',
  'pedido_nao_encontrado', 'DT-04: a equipe de outra loja não muda o pedido');
select is(public.fechar_conta('a1a1a1a1-0000-4000-8000-000000000401') ->> 'erro',
  'conta_nao_encontrada', 'DT-04: a equipe de outra loja não fecha a conta');
select is(public.atender_chamado('a1a1a1a1-0000-4000-8000-000000000601') ->> 'erro',
  'chamado_nao_encontrado', 'DT-04: a equipe de outra loja não atende o chamado');
reset role;
select is(pg_temp.status(3), 'recebido', 'o pedido da loja continua como estava');

-- ---------------------------------------------------------------------------
-- Chamados (CHAM-05)
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('a1a1a1a1-0000-4000-8000-0000000000a1');
set local role authenticated;
select is(public.atender_chamado('a1a1a1a1-0000-4000-8000-000000000601') ->> 'ok', 'true', 'CHAM-05: a equipe marca o chamado como atendido');
select is(public.atender_chamado('a1a1a1a1-0000-4000-8000-000000000601') ->> 'ok', 'true', 'CHAM-05: atender de novo não dá erro');
reset role;
select is(
  (select status || ':' || (atendido_em is not null) from public.chamados where id = 'a1a1a1a1-0000-4000-8000-000000000601'),
  'atendido:true',
  'CHAM-05: o chamado fica atendido, com a hora'
);

-- ---------------------------------------------------------------------------
-- Fechar a conta (CONTA-05 a CONTA-07)
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('a1a1a1a1-0000-4000-8000-0000000000a1');
set local role authenticated;
select is(public.fechar_conta('a1a1a1a1-0000-4000-8000-000000000401'),
  '{"ok": false, "erro": "pedidos_em_andamento", "numeros": [3]}'::jsonb,
  'CONTA-05: não fecha com pedido em andamento e mostra quais impedem');
select is(public.atualizar_status_pedido('a1a1a1a1-0000-4000-8000-000000000503', 'recebido', 'cancelado', 'Cliente desistiu') ->> 'ok',
  'true', 'o pedido que impedia é cancelado');
select is(public.fechar_conta('a1a1a1a1-0000-4000-8000-000000000401'),
  '{"ok": true, "total_centavos": 3000}'::jsonb,
  'CONTA-05: sem pedidos em andamento, a conta fecha com o total sem os cancelados');
select is(public.fechar_conta('a1a1a1a1-0000-4000-8000-000000000401') ->> 'erro', 'ja_fechada', 'fechar de novo é recusado');
reset role;
select is(
  (select c.status || ':' || (c.fechada_por = 'a1a1a1a1-0000-4000-8000-0000000000a1') || ':' ||
          (select count(*) from public.chamados h where h.mesa_id = c.mesa_id and h.status = 'aberto')
   from public.comandas c where c.id = 'a1a1a1a1-0000-4000-8000-000000000401'),
  'fechada:true:0',
  'CONTA-06: a conta fecha com o autor e os chamados abertos da mesa são encerrados'
);

set local role anon;
select is(
  (public.criar_pedido('painel-mesa-1', gen_random_uuid(),
     '[{"produto_id": "a1a1a1a1-0000-4000-8000-000000000201", "quantidade": 1, "opcoes": []}]', 3000) ->> 'ok'),
  'true',
  'CONTA-07: depois do fechamento, a mesa volta a pedir'
);
reset role;
select is(
  (select count(*)::integer from public.comandas where mesa_id = 'a1a1a1a1-0000-4000-8000-000000000301' and status = 'aberta'),
  1,
  'CONTA-06, CONTA-07: o próximo pedido abre uma conta nova'
);

-- Visitante anônimo vinculado à loja modelo não alcança nada dela (DEMO-03).
select pg_temp.entrar_como('c3c3c3c3-0000-4000-8000-0000000000c3', true);
set local role authenticated;
select is(
  public.fechar_conta(coalesce(
    (select id from public.comandas where loja_id = '00000000-0000-4000-8000-000000000001' limit 1),
    gen_random_uuid())) ->> 'ok',
  'false',
  'DEMO-03: visitante anônimo não age na loja modelo'
);
reset role;

select * from finish();
rollback;
