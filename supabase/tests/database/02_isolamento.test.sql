-- Isolamento entre lojas (DT-04, docs/modelo-de-dados.md, "Testes de isolamento").
-- Loja A e loja B são lojas de teste; cada uma tem um usuário da equipe.
begin;
select plan(39);

-- ---------------------------------------------------------------------------
-- Dados (como postgres, sem RLS)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-00000000a001', 'equipe-a@teste.local'),
  ('bbbbbbbb-0000-4000-8000-00000000b001', 'equipe-b@teste.local'),
  ('cccccccc-0000-4000-8000-00000000c001', null),  -- visitante anônimo da loja A
  ('dddddddd-0000-4000-8000-00000000d001', null);  -- anônimo vinculado à loja modelo

insert into public.lojas (id, nome, tipo, expira_em) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'Loja A', 'teste', now() + interval '1 day'),
  ('bbbbbbbb-0000-4000-8000-000000000001', 'Loja B', 'teste', now() + interval '1 day');

insert into public.membros_loja (loja_id, user_id) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-00000000a001'),
  ('bbbbbbbb-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-00000000b001'),
  ('aaaaaaaa-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-00000000c001'),
  ('00000000-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-00000000d001');

-- Loja A
insert into public.categorias (id, loja_id, nome) values
  ('aaaaaaaa-0000-4000-8000-000000000101', 'aaaaaaaa-0000-4000-8000-000000000001', 'Categoria A');
insert into public.produtos (id, loja_id, categoria_id, nome, preco_centavos) values
  ('aaaaaaaa-0000-4000-8000-000000000102', 'aaaaaaaa-0000-4000-8000-000000000001',
   'aaaaaaaa-0000-4000-8000-000000000101', 'Produto A', 1000);
insert into public.mesas (id, loja_id, nome) values
  ('aaaaaaaa-0000-4000-8000-000000000105', 'aaaaaaaa-0000-4000-8000-000000000001', 'Mesa A');

-- Loja B: uma linha em cada tabela
insert into public.horarios (loja_id, dia_semana, abre, fecha) values
  ('bbbbbbbb-0000-4000-8000-000000000001', 1, '18:00', '23:00');
insert into public.categorias (id, loja_id, nome) values
  ('bbbbbbbb-0000-4000-8000-000000000101', 'bbbbbbbb-0000-4000-8000-000000000001', 'Categoria B');
insert into public.produtos (id, loja_id, categoria_id, nome, preco_centavos) values
  ('bbbbbbbb-0000-4000-8000-000000000102', 'bbbbbbbb-0000-4000-8000-000000000001',
   'bbbbbbbb-0000-4000-8000-000000000101', 'Produto B', 1000);
insert into public.grupos_adicionais (id, loja_id, nome) values
  ('bbbbbbbb-0000-4000-8000-000000000103', 'bbbbbbbb-0000-4000-8000-000000000001', 'Grupo B');
insert into public.opcoes_adicionais (id, loja_id, grupo_id, nome) values
  ('bbbbbbbb-0000-4000-8000-000000000104', 'bbbbbbbb-0000-4000-8000-000000000001',
   'bbbbbbbb-0000-4000-8000-000000000103', 'Opção B');
insert into public.produto_grupos (loja_id, produto_id, grupo_id) values
  ('bbbbbbbb-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000102',
   'bbbbbbbb-0000-4000-8000-000000000103');
insert into public.mesas (id, loja_id, nome) values
  ('bbbbbbbb-0000-4000-8000-000000000105', 'bbbbbbbb-0000-4000-8000-000000000001', 'Mesa B');
insert into public.comandas (id, loja_id, mesa_id) values
  ('bbbbbbbb-0000-4000-8000-000000000106', 'bbbbbbbb-0000-4000-8000-000000000001',
   'bbbbbbbb-0000-4000-8000-000000000105');
insert into public.pedidos (id, loja_id, comanda_id, numero, chave_idempotencia, total_centavos) values
  ('bbbbbbbb-0000-4000-8000-000000000107', 'bbbbbbbb-0000-4000-8000-000000000001',
   'bbbbbbbb-0000-4000-8000-000000000106', 1, gen_random_uuid(), 1000);
insert into public.itens_pedido (id, loja_id, pedido_id, produto_id, nome_produto, preco_unitario_centavos, quantidade, total_centavos) values
  ('bbbbbbbb-0000-4000-8000-000000000108', 'bbbbbbbb-0000-4000-8000-000000000001',
   'bbbbbbbb-0000-4000-8000-000000000107', 'bbbbbbbb-0000-4000-8000-000000000102', 'Produto B', 1000, 1, 1000);
insert into public.itens_pedido_opcoes (loja_id, item_id, opcao_id, nome_grupo, nome_opcao, preco_centavos) values
  ('bbbbbbbb-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000108',
   'bbbbbbbb-0000-4000-8000-000000000104', 'Grupo B', 'Opção B', 0);
insert into public.pedido_eventos (loja_id, pedido_id, status, autor) values
  ('bbbbbbbb-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000107', 'recebido', 'cliente');
insert into public.chamados (loja_id, mesa_id, tipo) values
  ('bbbbbbbb-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000105', 'garcom');

-- Entra como um usuário (anonimo = visitante da demonstração).
create function pg_temp.entrar_como(p_usuario uuid, p_anonimo boolean default false)
returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_usuario, 'role', 'authenticated', 'is_anonymous', p_anonimo)::text, true);
$$;

-- ---------------------------------------------------------------------------
-- Equipe da loja A não lê nada da loja B
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('aaaaaaaa-0000-4000-8000-00000000a001');
set local role authenticated;

select is_empty($$ select 1 from public.lojas where id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê a loja B');
select is_empty($$ select 1 from public.membros_loja where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê a equipe de B');
select is_empty($$ select 1 from public.horarios where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê horários de B');
select is_empty($$ select 1 from public.categorias where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê categorias de B');
select is_empty($$ select 1 from public.produtos where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê produtos de B');
select is_empty($$ select 1 from public.grupos_adicionais where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê grupos de B');
select is_empty($$ select 1 from public.opcoes_adicionais where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê opções de B');
select is_empty($$ select 1 from public.produto_grupos where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê vínculos produto-grupo de B');
select is_empty($$ select 1 from public.mesas where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê mesas de B');
select is_empty($$ select 1 from public.comandas where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê contas de B');
select is_empty($$ select 1 from public.pedidos where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê pedidos de B');
select is_empty($$ select 1 from public.itens_pedido where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê itens de B');
select is_empty($$ select 1 from public.itens_pedido_opcoes where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê opções de itens de B');
select is_empty($$ select 1 from public.pedido_eventos where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê eventos de B');
select is_empty($$ select 1 from public.chamados where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'A não lê chamados de B');

select isnt_empty($$ select 1 from public.produtos where loja_id = 'aaaaaaaa-0000-4000-8000-000000000001' $$, 'A lê os próprios produtos');

-- Tentativas de alterar e excluir dados de B (o RLS filtra: nada muda).
update public.produtos set nome = 'Invadido' where id = 'bbbbbbbb-0000-4000-8000-000000000102';
update public.mesas set nome = 'Invadida' where id = 'bbbbbbbb-0000-4000-8000-000000000105';
update public.lojas set nome = 'Invadida' where id = 'bbbbbbbb-0000-4000-8000-000000000001';
delete from public.produtos where id = 'bbbbbbbb-0000-4000-8000-000000000102';
delete from public.mesas where id = 'bbbbbbbb-0000-4000-8000-000000000105';

select throws_ok(
  $$ insert into public.categorias (loja_id, nome) values ('bbbbbbbb-0000-4000-8000-000000000001', 'Intrusa') $$,
  '42501', null, 'A não cria categoria na loja B'
);
select throws_ok(
  $$ insert into public.produtos (loja_id, categoria_id, nome, preco_centavos)
     values ('aaaaaaaa-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000101', 'Misturado', 1000) $$,
  '23503', null, 'produto da loja A não aponta para categoria da loja B (chave composta)'
);
select throws_ok(
  $$ update public.produtos set loja_id = 'bbbbbbbb-0000-4000-8000-000000000001'
     where id = 'aaaaaaaa-0000-4000-8000-000000000102' $$,
  '42501', null, 'ninguém muda o loja_id de uma linha'
);
select throws_ok(
  $$ insert into public.mesas (loja_id, nome, codigo) values ('aaaaaaaa-0000-4000-8000-000000000001', 'Mesa X', 'escolhido') $$,
  '42501', null, 'a equipe não escolhe o código da mesa (MESA-01)'
);
select throws_ok(
  $$ update public.mesas set codigo = 'escolhido' where id = 'aaaaaaaa-0000-4000-8000-000000000105' $$,
  '42501', null, 'a equipe não troca o código da mesa direto (MESA-03)'
);
select throws_ok(
  $$ insert into public.comandas (loja_id, mesa_id) values ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000105') $$,
  '42501', null, 'a equipe não abre conta direto na tabela (DT-05)'
);
select throws_ok(
  $$ update public.pedidos set status = 'entregue' $$,
  '42501', null, 'a equipe não muda status direto na tabela (STAT-02)'
);

reset role;

select is((select nome from public.produtos where id = 'bbbbbbbb-0000-4000-8000-000000000102'), 'Produto B', 'A não alterou produto de B');
select is((select nome from public.mesas where id = 'bbbbbbbb-0000-4000-8000-000000000105'), 'Mesa B', 'A não alterou mesa de B');
select is((select nome from public.lojas where id = 'bbbbbbbb-0000-4000-8000-000000000001'), 'Loja B', 'A não alterou a loja B');
select isnt_empty($$ select 1 from public.produtos where id = 'bbbbbbbb-0000-4000-8000-000000000102' $$, 'A não excluiu produto de B');
select isnt_empty($$ select 1 from public.mesas where id = 'bbbbbbbb-0000-4000-8000-000000000105' $$, 'A não excluiu mesa de B');

-- ---------------------------------------------------------------------------
-- Cliente anônimo (papel anon) não lê tabelas nem funções internas
-- ---------------------------------------------------------------------------
set local role anon;
select throws_ok($$ select 1 from public.produtos $$, '42501', null, 'anon não lê produtos');
select throws_ok($$ select 1 from public.pedidos $$, '42501', null, 'anon não lê pedidos');
select throws_ok($$ select privado.pode_acessar('aaaaaaaa-0000-4000-8000-000000000001') $$, '42501', null, 'anon não executa funções internas');
reset role;

-- ---------------------------------------------------------------------------
-- Visitantes anônimos da demonstração
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('cccccccc-0000-4000-8000-00000000c001', true);
set local role authenticated;
select isnt_empty($$ select 1 from public.produtos where loja_id = 'aaaaaaaa-0000-4000-8000-000000000001' $$, 'visitante anônimo lê a própria loja de teste');
reset role;

select pg_temp.entrar_como('dddddddd-0000-4000-8000-00000000d001', true);
set local role authenticated;
select is_empty($$ select 1 from public.produtos where loja_id = '00000000-0000-4000-8000-000000000001' $$, 'visitante anônimo nunca alcança a loja modelo, mesmo vinculado');
reset role;

-- ---------------------------------------------------------------------------
-- Equipe da loja B e regras de mesa
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('bbbbbbbb-0000-4000-8000-00000000b001');
set local role authenticated;
select isnt_empty($$ select 1 from public.pedidos where loja_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$, 'B lê os próprios pedidos');
select throws_ok(
  $$ update public.mesas set ativa = false where id = 'bbbbbbbb-0000-4000-8000-000000000105' $$,
  'P0001', 'mesa_com_conta_aberta', 'MESA-05: mesa com conta aberta não é desativada'
);
reset role;

select matches(
  (select codigo from public.mesas where id = 'aaaaaaaa-0000-4000-8000-000000000105'),
  '^[A-Za-z0-9_-]{22}$',
  'MESA-01: código da mesa tem 22 caracteres aleatórios'
);

-- ---------------------------------------------------------------------------
-- Fotos: cada loja grava só na própria pasta
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('aaaaaaaa-0000-4000-8000-00000000a001');
set local role authenticated;
select lives_ok(
  $$ insert into storage.objects (bucket_id, name) values ('fotos', 'aaaaaaaa-0000-4000-8000-000000000001/foto.webp') $$,
  'A envia foto para a pasta da própria loja'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('fotos', 'bbbbbbbb-0000-4000-8000-000000000001/foto.webp') $$,
  '42501', null, 'A não envia foto para a pasta da loja B'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('fotos', 'qualquer-pasta/foto.webp') $$,
  '42501', null, 'foto fora de uma pasta de loja é recusada'
);
reset role;

select * from finish();
rollback;
