-- Cardápio público (CARD-01 a CARD-10, MESA-04), chamado como cliente anônimo.
begin;
select plan(15);

insert into public.lojas (id, nome, tipo, expira_em) values
  ('ffffffff-0000-4000-8000-000000000001', 'Loja cardápio', 'teste', now() + interval '1 day'),
  ('ffffffff-0000-4000-8000-000000000002', 'Loja vencida', 'teste', now() - interval '1 minute');
insert into public.horarios (loja_id, dia_semana, abre, fecha)
  select 'ffffffff-0000-4000-8000-000000000001', d, '00:00', '24:00' from generate_series(0, 6) d;

insert into public.mesas (loja_id, nome, codigo, ativa) values
  ('ffffffff-0000-4000-8000-000000000001', 'Mesa 7', 'codigo-ativo', true),
  ('ffffffff-0000-4000-8000-000000000001', 'Mesa 8', 'codigo-inativo', false),
  ('ffffffff-0000-4000-8000-000000000002', 'Mesa 1', 'codigo-vencido', true);

insert into public.categorias (id, loja_id, nome, ordem, visivel) values
  ('ffffffff-0000-4000-8000-000000000101', 'ffffffff-0000-4000-8000-000000000001', 'Segunda', 2, true),
  ('ffffffff-0000-4000-8000-000000000102', 'ffffffff-0000-4000-8000-000000000001', 'Primeira', 1, true),
  ('ffffffff-0000-4000-8000-000000000103', 'ffffffff-0000-4000-8000-000000000001', 'Oculta', 3, false),
  ('ffffffff-0000-4000-8000-000000000104', 'ffffffff-0000-4000-8000-000000000001', 'Só ocultos', 4, true);

insert into public.produtos (id, loja_id, categoria_id, nome, preco_centavos, visivel, esgotado) values
  ('ffffffff-0000-4000-8000-000000000201', 'ffffffff-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-000000000101', 'Visível', 1000, true, false),
  ('ffffffff-0000-4000-8000-000000000202', 'ffffffff-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-000000000101', 'Escondido', 1000, false, false),
  ('ffffffff-0000-4000-8000-000000000203', 'ffffffff-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-000000000101', 'Acabou', 1000, true, true),
  ('ffffffff-0000-4000-8000-000000000204', 'ffffffff-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-000000000102', 'Sem opção', 1000, true, false),
  ('ffffffff-0000-4000-8000-000000000205', 'ffffffff-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-000000000103', 'Na oculta', 1000, true, false),
  ('ffffffff-0000-4000-8000-000000000206', 'ffffffff-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-000000000104', 'Também escondido', 1000, false, false);

-- Grupo obrigatório com todas as opções esgotadas, ligado ao produto "Sem opção" (CARD-08).
insert into public.grupos_adicionais (id, loja_id, nome, minimo, maximo) values
  ('ffffffff-0000-4000-8000-000000000301', 'ffffffff-0000-4000-8000-000000000001', 'Obrigatório', 1, 1),
  ('ffffffff-0000-4000-8000-000000000302', 'ffffffff-0000-4000-8000-000000000001', 'Opcional', 0, 2);
insert into public.opcoes_adicionais (loja_id, grupo_id, nome, esgotado) values
  ('ffffffff-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-000000000301', 'Única', true),
  ('ffffffff-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-000000000302', 'Livre', false),
  ('ffffffff-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-000000000302', 'Em falta', true);
insert into public.produto_grupos (loja_id, produto_id, grupo_id, ordem) values
  ('ffffffff-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-000000000204', 'ffffffff-0000-4000-8000-000000000301', 1),
  ('ffffffff-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-000000000201', 'ffffffff-0000-4000-8000-000000000302', 1);

-- Resposta guardada como o cliente anônimo a recebe.
set local role anon;
create temporary table resposta on commit drop as select public.cardapio_da_mesa('codigo-ativo') as r;
reset role;

create function pg_temp.produto(p_nome text)
returns jsonb language sql as $$
  select p
  from resposta, jsonb_array_elements(r -> 'categorias') c, jsonb_array_elements(c -> 'produtos') p
  where p ->> 'nome' = p_nome;
$$;

select is((select (r ->> 'ok')::boolean from resposta), true, 'CARD-10: cliente anônimo abre o cardápio pelo código da mesa');
select is((select r #>> '{mesa,nome}' from resposta), 'Mesa 7', 'o cardápio informa a mesa');
select is(
  (select array(select c ->> 'nome' from resposta, jsonb_array_elements(r -> 'categorias') c)),
  array['Primeira', 'Segunda'],
  'CARD-02: categorias na ordem definida; oculta e sem produto visível não aparecem'
);
select ok(pg_temp.produto('Escondido') is null, 'CARD-04: produto oculto não aparece');
select is((pg_temp.produto('Acabou') ->> 'esgotado')::boolean, true, 'CARD-04: produto esgotado aparece marcado');
select is((pg_temp.produto('Visível') ->> 'esgotado')::boolean, false, 'produto disponível não aparece esgotado');
select is((pg_temp.produto('Sem opção') ->> 'esgotado')::boolean, true,
  'CARD-08: grupo obrigatório sem opção disponível deixa o produto esgotado');
select is(
  (select o ->> 'esgotado' from jsonb_array_elements(pg_temp.produto('Visível') #> '{grupos,0,opcoes}') o where o ->> 'nome' = 'Em falta'),
  'true',
  'CARD-07: opção esgotada aparece marcada'
);
select is((select (r #>> '{situacao,aceita_pedidos}')::boolean from resposta), true, 'o cardápio traz a situação da loja');
select is(
  (select array(select jsonb_object_keys(r -> 'loja') order by 1) from resposta),
  array['capa_path', 'descricao', 'formas_pagamento', 'logo_path', 'nome', 'tipo'],
  'a resposta não expõe campos de controle da loja'
);

set local role anon;
select is(public.cardapio_da_mesa('codigo-inativo') ->> 'erro', 'mesa_inativa', 'MESA-04: mesa desativada não abre o cardápio de pedido');
select is(public.cardapio_da_mesa('nao-existe') ->> 'erro', 'mesa_inativa', 'MESA-04: código desconhecido não abre o cardápio');
select is(public.cardapio_da_mesa(null) ->> 'erro', 'mesa_inativa', 'código vazio não abre o cardápio');
select is(public.cardapio_da_mesa('codigo-vencido') ->> 'erro', 'loja_expirada', 'DEMO-05: loja de teste vencida não abre');
select is(public.cardapio_principal() #>> '{loja,tipo}', 'modelo', 'CARD-10: o cardápio de consulta é o da loja que não é de teste');
reset role;

select * from finish();
rollback;
