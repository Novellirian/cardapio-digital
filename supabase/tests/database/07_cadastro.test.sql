-- Cadastro pelo painel: código da mesa, ordem, grupos do produto, horários e exclusões.
-- Regras: MESA-03, MESA-05, PAIN-09, PAIN-10, CARD-05, HOR-01.
begin;
select plan(26);

insert into auth.users (id, email) values
  ('d4d4d4d4-0000-4000-8000-0000000000d4', 'cadastro@teste.local'),
  ('e5e5e5e5-0000-4000-8000-0000000000e5', 'outra-cadastro@teste.local');
insert into public.lojas (id, nome, tipo, expira_em) values
  ('d4d4d4d4-0000-4000-8000-000000000001', 'Loja cadastro', 'teste', now() + interval '1 day'),
  ('e5e5e5e5-0000-4000-8000-000000000001', 'Outra cadastro', 'teste', now() + interval '1 day');
insert into public.membros_loja (loja_id, user_id) values
  ('d4d4d4d4-0000-4000-8000-000000000001', 'd4d4d4d4-0000-4000-8000-0000000000d4'),
  ('e5e5e5e5-0000-4000-8000-000000000001', 'e5e5e5e5-0000-4000-8000-0000000000e5');
insert into public.categorias (id, loja_id, nome, ordem) values
  ('d4d4d4d4-0000-4000-8000-000000000101', 'd4d4d4d4-0000-4000-8000-000000000001', 'Lanches', 0),
  ('d4d4d4d4-0000-4000-8000-000000000102', 'd4d4d4d4-0000-4000-8000-000000000001', 'Bebidas', 0),
  ('d4d4d4d4-0000-4000-8000-000000000103', 'd4d4d4d4-0000-4000-8000-000000000001', 'Vazia', 0),
  ('e5e5e5e5-0000-4000-8000-000000000101', 'e5e5e5e5-0000-4000-8000-000000000001', 'Da outra', 7);
insert into public.produtos (id, loja_id, categoria_id, nome, preco_centavos) values
  ('d4d4d4d4-0000-4000-8000-000000000201', 'd4d4d4d4-0000-4000-8000-000000000001', 'd4d4d4d4-0000-4000-8000-000000000101', 'Burger', 3000);
insert into public.grupos_adicionais (id, loja_id, nome, minimo, maximo) values
  ('d4d4d4d4-0000-4000-8000-000000000301', 'd4d4d4d4-0000-4000-8000-000000000001', 'Ponto', 1, 1),
  ('d4d4d4d4-0000-4000-8000-000000000302', 'd4d4d4d4-0000-4000-8000-000000000001', 'Extras', 0, 3),
  ('e5e5e5e5-0000-4000-8000-000000000301', 'e5e5e5e5-0000-4000-8000-000000000001', 'Da outra', 0, 1);
insert into public.mesas (id, loja_id, nome, codigo) values
  ('d4d4d4d4-0000-4000-8000-000000000401', 'd4d4d4d4-0000-4000-8000-000000000001', 'Mesa 1', 'cadastro-mesa-1'),
  ('d4d4d4d4-0000-4000-8000-000000000402', 'd4d4d4d4-0000-4000-8000-000000000001', 'Mesa 2', 'cadastro-mesa-2');
-- A Mesa 2 tem uma conta já fechada: tem histórico.
insert into public.comandas (loja_id, mesa_id, status, fechada_em) values
  ('d4d4d4d4-0000-4000-8000-000000000001', 'd4d4d4d4-0000-4000-8000-000000000402', 'fechada', now());

create function pg_temp.entrar_como(p_usuario uuid)
returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_usuario, 'role', 'authenticated', 'is_anonymous', false)::text, true);
$$;

-- ---------------------------------------------------------------------------
-- Novo QR code (MESA-03)
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('e5e5e5e5-0000-4000-8000-0000000000e5');
set local role authenticated;
select is(public.gerar_novo_codigo_mesa('d4d4d4d4-0000-4000-8000-000000000401') ->> 'erro', 'mesa_nao_encontrada',
  'DT-04: a equipe de outra loja não troca o QR da mesa');
reset role;

select pg_temp.entrar_como('d4d4d4d4-0000-4000-8000-0000000000d4');
set local role authenticated;
create temporary table novo_qr on commit drop as
  select public.gerar_novo_codigo_mesa('d4d4d4d4-0000-4000-8000-000000000401') as r;
reset role;
grant select on novo_qr to anon;
select is((select r ->> 'ok' from novo_qr), 'true', 'MESA-03: a equipe gera um novo QR code');
select is(
  (select codigo from public.mesas where id = 'd4d4d4d4-0000-4000-8000-000000000401'),
  (select r ->> 'codigo' from novo_qr),
  'MESA-03: o código novo fica gravado'
);
select ok((select char_length(r ->> 'codigo') >= 20 from novo_qr), 'MESA-03: o código novo é aleatório e longo');
set local role anon;
select is(public.cardapio_da_mesa('cadastro-mesa-1') ->> 'erro', 'mesa_inativa', 'MESA-03, MESA-04: o QR antigo para de funcionar na hora');
select is(public.cardapio_da_mesa((select r ->> 'codigo' from novo_qr)) ->> 'ok', 'true', 'MESA-03: o QR novo abre o cardápio');
reset role;

-- ---------------------------------------------------------------------------
-- Ordem (PAIN-09)
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('d4d4d4d4-0000-4000-8000-0000000000d4');
set local role authenticated;
select is(
  public.reordenar('categorias', array[
    'd4d4d4d4-0000-4000-8000-000000000102', 'd4d4d4d4-0000-4000-8000-000000000101',
    'd4d4d4d4-0000-4000-8000-000000000103', 'e5e5e5e5-0000-4000-8000-000000000101']::uuid[]),
  3,
  'PAIN-09: reordena as categorias da loja numa vez só'
);
select throws_ok($$ select public.reordenar('pedidos', array[gen_random_uuid()]) $$, '22023', 'tabela_invalida',
  'PAIN-09: só reordena as listas do cadastro');
reset role;
select is(
  array(select nome from public.categorias where loja_id = 'd4d4d4d4-0000-4000-8000-000000000001' order by ordem),
  array['Bebidas', 'Lanches', 'Vazia'],
  'PAIN-09: a nova ordem fica gravada'
);
select is((select ordem from public.categorias where id = 'e5e5e5e5-0000-4000-8000-000000000101'), 7,
  'DT-04: a categoria de outra loja no meio da lista não muda');

-- ---------------------------------------------------------------------------
-- Grupos do produto (CARD-05)
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('d4d4d4d4-0000-4000-8000-0000000000d4');
set local role authenticated;
select ok(public.definir_grupos_do_produto('d4d4d4d4-0000-4000-8000-000000000201',
  array['d4d4d4d4-0000-4000-8000-000000000302', 'd4d4d4d4-0000-4000-8000-000000000301']::uuid[]),
  'CARD-05: a equipe escolhe os grupos do produto');
select ok(public.definir_grupos_do_produto('d4d4d4d4-0000-4000-8000-000000000201',
  array['d4d4d4d4-0000-4000-8000-000000000301', 'd4d4d4d4-0000-4000-8000-000000000302']::uuid[]),
  'CARD-05: trocar de novo substitui os anteriores');
select throws_ok(
  $$ select public.definir_grupos_do_produto('d4d4d4d4-0000-4000-8000-000000000201',
       array['e5e5e5e5-0000-4000-8000-000000000301']::uuid[]) $$,
  '23503', null,
  'DT-04: grupo de outra loja é recusado'
);
reset role;
select is(
  array(select g.nome from public.produto_grupos pg join public.grupos_adicionais g on g.id = pg.grupo_id
        where pg.produto_id = 'd4d4d4d4-0000-4000-8000-000000000201' order by pg.ordem),
  array['Ponto', 'Extras'],
  'CARD-05: os grupos ficam na ordem escolhida, sem repetir'
);
select pg_temp.entrar_como('e5e5e5e5-0000-4000-8000-0000000000e5');
set local role authenticated;
select ok(not public.definir_grupos_do_produto('d4d4d4d4-0000-4000-8000-000000000201', '{}'),
  'DT-04: a equipe de outra loja não mexe nos grupos do produto');
reset role;
select is((select count(*)::integer from public.produto_grupos where produto_id = 'd4d4d4d4-0000-4000-8000-000000000201'), 2,
  'os grupos do produto continuam como estavam');

-- ---------------------------------------------------------------------------
-- Horários (HOR-01, HOR-02)
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('d4d4d4d4-0000-4000-8000-0000000000d4');
set local role authenticated;
select is(public.definir_horarios('d4d4d4d4-0000-4000-8000-000000000001',
  '[{"dia_semana": 5, "abre": "11:00", "fecha": "15:00"}, {"dia_semana": 5, "abre": "18:00", "fecha": "02:00"},
    {"dia_semana": 6, "abre": "11:00", "fecha": "23:00"}]'),
  '{"ok": true}'::jsonb, 'HOR-01, HOR-02: grava vários intervalos, inclusive passando da meia-noite');
select is(public.definir_horarios('d4d4d4d4-0000-4000-8000-000000000001',
  '[{"dia_semana": 1, "abre": "11:00", "fecha": "15:00"}, {"dia_semana": 1, "abre": "14:00", "fecha": "18:00"}]') ->> 'erro',
  'horario_sobreposto', 'HOR-01: intervalos sobrepostos são recusados');
select is(public.definir_horarios('d4d4d4d4-0000-4000-8000-000000000001',
  '[{"dia_semana": 1, "abre": "11:00", "fecha": "11:00"}]') ->> 'erro',
  'horario_invalido', 'HOR-01: intervalo que abre e fecha na mesma hora é recusado');
select is(public.definir_horarios('d4d4d4d4-0000-4000-8000-000000000001',
  '[{"dia_semana": 6, "abre": "18:00", "fecha": "02:00"}, {"dia_semana": 0, "abre": "01:00", "fecha": "05:00"}]') ->> 'erro',
  'horario_sobreposto', 'HOR-02: o intervalo que passa da meia-noite conta para o dia seguinte');
reset role;
select is((select count(*)::integer from public.horarios where loja_id = 'd4d4d4d4-0000-4000-8000-000000000001'), 3,
  'uma troca recusada não apaga os horários que já estavam');
select pg_temp.entrar_como('e5e5e5e5-0000-4000-8000-0000000000e5');
set local role authenticated;
select is(public.definir_horarios('d4d4d4d4-0000-4000-8000-000000000001', '[]') ->> 'erro', 'loja_nao_encontrada',
  'DT-04: a equipe de outra loja não troca os horários');
reset role;

-- ---------------------------------------------------------------------------
-- Exclusões (PAIN-10, MESA-05)
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('d4d4d4d4-0000-4000-8000-0000000000d4');
set local role authenticated;
select throws_ok($$ delete from public.categorias where id = 'd4d4d4d4-0000-4000-8000-000000000101' $$, '23503', null,
  'PAIN-10: categoria com produtos não pode ser excluída');
delete from public.grupos_adicionais where id = 'd4d4d4d4-0000-4000-8000-000000000302';
select throws_ok($$ delete from public.mesas where id = 'd4d4d4d4-0000-4000-8000-000000000402' $$, '23503', null,
  'MESA-05: mesa com histórico de contas não é excluída');
reset role;
select is((select count(*)::integer from public.produto_grupos where produto_id = 'd4d4d4d4-0000-4000-8000-000000000201'), 1,
  'PAIN-10: grupo excluído sai dos produtos que o usavam');

set local role anon;
select throws_ok($$ select public.gerar_novo_codigo_mesa('d4d4d4d4-0000-4000-8000-000000000401') $$, '42501', null,
  'o cliente anônimo não executa as funções do cadastro');
reset role;

select * from finish();
rollback;
