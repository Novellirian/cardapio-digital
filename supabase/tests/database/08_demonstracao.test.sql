-- Modo demonstração: loja de teste por visitante, isolamento entre visitantes, limite e limpeza.
-- Regras: DEMO-03 a DEMO-06, DEMO-09, DEMO-10, HOR-08.
begin;
select plan(36);

insert into auth.users (id, email, is_anonymous, created_at) values
  ('f1f1f1f1-0000-4000-8000-0000000000a1', null, true, now()),
  ('f1f1f1f1-0000-4000-8000-0000000000b2', null, true, now()),
  ('f1f1f1f1-0000-4000-8000-0000000000c3', null, true, now()),
  ('f1f1f1f1-0000-4000-8000-0000000000d4', null, true, now()),
  ('f1f1f1f1-0000-4000-8000-0000000000e5', null, true, now() - interval '3 days'),
  ('f1f1f1f1-0000-4000-8000-0000000000f6', 'equipe-demo@teste.local', false, now());

create function pg_temp.entrar_como(p_usuario uuid, p_anonimo boolean default true)
returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_usuario, 'role', 'authenticated', 'is_anonymous', p_anonimo)::text, true);
$$;

create temporary table resultados (nome text primary key, r jsonb) on commit drop;
grant all on resultados to authenticated, service_role;

create function pg_temp.loja(p_nome text) returns uuid language sql as $$
  select (r ->> 'loja_id')::uuid from resultados where nome = p_nome;
$$;
grant execute on function pg_temp.loja(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Quem pode criar
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('f1f1f1f1-0000-4000-8000-0000000000f6', false);
set local role authenticated;
select is(public.criar_loja_teste() ->> 'erro', 'so_visitante', 'DEMO-03: conta da equipe não cria loja de teste');
reset role;

set local role anon;
select throws_ok('select public.criar_loja_teste()', '42501', null, 'DEMO-03: sem login anônimo não há loja de teste');
reset role;

-- ---------------------------------------------------------------------------
-- Cópia da loja modelo (DEMO-03, DEMO-06, HOR-08)
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('f1f1f1f1-0000-4000-8000-0000000000a1');
set local role authenticated;
insert into resultados values ('a', public.criar_loja_teste());
reset role;

select is((select r ->> 'ok' from resultados where nome = 'a'), 'true', 'DEMO-03: o visitante recebe uma loja de teste');
select is((select r ->> 'criada' from resultados where nome = 'a'), 'true', 'DEMO-03: a loja é nova');
select is(
  (select tipo::text || ' ' || (expira_em between now() + interval '23 hours 59 minutes' and now() + interval '24 hours 1 minute')::text
   from public.lojas where id = pg_temp.loja('a')),
  'teste true',
  'DEMO-05: a loja de teste vence em 24 horas'
);

select is((select count(*)::int from public.categorias where loja_id = pg_temp.loja('a')),
  (select count(*)::int from public.categorias c join public.lojas l on l.id = c.loja_id where l.tipo = 'modelo'),
  'DEMO-03: copia as categorias');
select is((select count(*)::int from public.produtos where loja_id = pg_temp.loja('a')),
  (select count(*)::int from public.produtos p join public.lojas l on l.id = p.loja_id where l.tipo = 'modelo'),
  'DEMO-03: copia os produtos');
select is((select count(*)::int from public.opcoes_adicionais where loja_id = pg_temp.loja('a')),
  (select count(*)::int from public.opcoes_adicionais o join public.lojas l on l.id = o.loja_id where l.tipo = 'modelo'),
  'DEMO-03: copia as opções dos adicionais');
select is((select count(*)::int from public.produto_grupos where loja_id = pg_temp.loja('a')),
  (select count(*)::int from public.produto_grupos pg join public.lojas l on l.id = pg.loja_id where l.tipo = 'modelo'),
  'DEMO-03: copia os grupos de cada produto');
select is(
  (select count(*)::int from public.produtos p
   join public.categorias c on c.id = p.categoria_id
   where p.loja_id = pg_temp.loja('a') and c.loja_id = pg_temp.loja('a')),
  (select count(*)::int from public.produtos where loja_id = pg_temp.loja('a')),
  'DT-04: os produtos copiados apontam para as categorias da cópia'
);
select is(
  (select string_agg(p.nome || ':' || p.esgotado || ':' || coalesce(p.foto_path, '-'), ',' order by p.nome)
   from public.produtos p where p.loja_id = pg_temp.loja('a')),
  (select string_agg(p.nome || ':' || p.esgotado || ':' || coalesce(p.foto_path, '-'), ',' order by p.nome)
   from public.produtos p join public.lojas l on l.id = p.loja_id where l.tipo = 'modelo'),
  'DEMO-03: mesmos produtos, fotos e esgotados da loja modelo'
);
select is((select count(*)::int from public.mesas where loja_id = pg_temp.loja('a')), 6, 'DEMO-03: 6 mesas');
select is(
  (select count(*)::int from public.mesas m
   where m.loja_id = pg_temp.loja('a')
     and m.codigo in (select codigo from public.mesas mm join public.lojas l on l.id = mm.loja_id where l.tipo = 'modelo')),
  0,
  'MESA-01: as mesas da cópia têm códigos próprios'
);
select is(
  (select count(*)::int from public.horarios where loja_id = pg_temp.loja('a') and abre = '00:00' and fecha = '24:00'),
  7,
  'HOR-08: a loja de teste abre o dia inteiro, todos os dias'
);

select is(
  (select string_agg(cliente_nome || ':' || status, ',' order by numero) from public.pedidos where loja_id = pg_temp.loja('a')),
  'Exemplo 1:entregue,Exemplo 2:pronto,Exemplo 3:em_preparo,Exemplo 4:recebido',
  'DEMO-06: 4 pedidos de exemplo, numerados, em status diferentes'
);
select is(
  (select count(distinct c.mesa_id)::int from public.pedidos p join public.comandas c on c.id = p.comanda_id
   where p.loja_id = pg_temp.loja('a')),
  2,
  'DEMO-06: os pedidos de exemplo ficam em 2 mesas'
);
select is(
  (select string_agg(total_centavos::text, ',' order by numero) from public.pedidos where loja_id = pg_temp.loja('a')),
  '4680,2590,8180,4080',
  'PED-06: totais calculados com os preços do cardápio'
);
select is(
  (select string_agg(nome_grupo || '=' || nome_opcao, ',' order by o.posicao)
   from public.itens_pedido_opcoes o join public.itens_pedido i on i.id = o.item_id
   join public.pedidos p on p.id = i.pedido_id
   where p.loja_id = pg_temp.loja('a') and p.cliente_nome = 'Exemplo 1' and i.nome_produto = 'Refrigerante lata'),
  'Sabor do refrigerante=Guaraná',
  'DEMO-06: a opção vem do grupo do próprio produto'
);
select is(
  (select count(*)::int from public.pedido_eventos e join public.pedidos p on p.id = e.pedido_id
   where p.loja_id = pg_temp.loja('a') and p.cliente_nome = 'Exemplo 1'),
  4,
  'STAT-06: a linha do tempo do pedido entregue tem os 4 passos'
);
select is(
  (select tipo::text || ':' || status::text from public.chamados where loja_id = pg_temp.loja('a')),
  'garcom:aberto',
  'DEMO-06: um chamado de garçom aberto'
);
select is(
  (select count(*)::int from public.comandas c join public.mesas m on m.id = c.mesa_id
   where c.loja_id = pg_temp.loja('a') and m.nome = 'Mesa 1'),
  0,
  'DEMO-07: a Mesa 1 fica livre para o visitante'
);

-- ---------------------------------------------------------------------------
-- Um por navegador e isolamento entre visitantes (DEMO-04)
-- ---------------------------------------------------------------------------
select pg_temp.entrar_como('f1f1f1f1-0000-4000-8000-0000000000a1');
set local role authenticated;
select is(public.criar_loja_teste() ->> 'loja_id', pg_temp.loja('a')::text, 'DEMO-04: o mesmo visitante volta para a mesma loja');
select is((select count(*)::int from public.pedidos), 4, 'DEMO-03: o visitante vê os pedidos da própria loja');
reset role;

select pg_temp.entrar_como('f1f1f1f1-0000-4000-8000-0000000000b2');
set local role authenticated;
insert into resultados values ('b', public.criar_loja_teste());
select isnt(pg_temp.loja('b'), pg_temp.loja('a'), 'DEMO-04: outro visitante recebe outra loja');
select is(
  (select count(*)::int from public.pedidos where loja_id = pg_temp.loja('a'))
  + (select count(*)::int from public.produtos where loja_id = pg_temp.loja('a'))
  + (select count(*)::int from public.mesas where loja_id = pg_temp.loja('a')),
  0,
  'DT-04: um visitante não vê nada da loja do outro'
);
select is((select count(*)::int from public.lojas), 1, 'DT-04: o visitante só enxerga a própria loja');
reset role;

-- ---------------------------------------------------------------------------
-- Loja vencida (DEMO-05)
-- ---------------------------------------------------------------------------
update public.lojas set expira_em = now() - interval '1 minute' where id = pg_temp.loja('a');
select pg_temp.entrar_como('f1f1f1f1-0000-4000-8000-0000000000a1');
set local role authenticated;
select is(public.criar_loja_teste() ->> 'erro', 'loja_expirada', 'DEMO-05: a loja vencida não volta sozinha');
insert into resultados values ('a2', public.criar_loja_teste(true));
select is((select r ->> 'criada' from resultados where nome = 'a2'), 'true', 'DEMO-05: "Criar outra" cria uma loja nova');
select is((select count(*)::int from public.membros_loja), 1, 'DEMO-04: o visitante fica com uma loja só');
reset role;

-- ---------------------------------------------------------------------------
-- Limite (DEMO-10)
-- ---------------------------------------------------------------------------
insert into public.lojas (nome, tipo, expira_em)
select 'Lotação ' || n, 'teste', now() + interval '1 hour'
from generate_series(1, 200 - (select count(*)::int from public.lojas where tipo = 'teste' and expira_em > now())) n;
select pg_temp.entrar_como('f1f1f1f1-0000-4000-8000-0000000000c3');
set local role authenticated;
select is(public.criar_loja_teste() ->> 'erro', 'demonstracao_cheia', 'DEMO-10: no máximo 200 lojas de teste ativas');
reset role;
delete from public.lojas where nome like 'Lotação %';

-- ---------------------------------------------------------------------------
-- Limpeza (DEMO-09)
-- ---------------------------------------------------------------------------
-- O visitante D fica só com uma loja vencida; o E entrou há 3 dias e nunca criou loja.
select pg_temp.entrar_como('f1f1f1f1-0000-4000-8000-0000000000d4');
set local role authenticated;
insert into resultados values ('d', public.criar_loja_teste());
reset role;
update public.lojas set expira_em = now() - interval '1 minute' where id = pg_temp.loja('d');

-- Loja modelo: uma conta parada há 2 dias e uma de agora.
insert into public.comandas (id, loja_id, mesa_id, aberta_em)
select 'f1f1f1f1-0000-4000-8000-000000000c01', l.id, m.id, now() - interval '2 days'
from public.lojas l join public.mesas m on m.loja_id = l.id and m.nome = 'Mesa 5' where l.tipo = 'modelo';
insert into public.comandas (id, loja_id, mesa_id)
select 'f1f1f1f1-0000-4000-8000-000000000c02', l.id, m.id
from public.lojas l join public.mesas m on m.loja_id = l.id and m.nome = 'Mesa 6' where l.tipo = 'modelo';

select pg_temp.entrar_como('f1f1f1f1-0000-4000-8000-0000000000b2');
set local role authenticated;
select throws_ok('select public.limpar_demo()', '42501', null, 'DEMO-09: o visitante não roda a limpeza');
reset role;

set local role service_role;
insert into resultados values ('limpeza', public.limpar_demo());
reset role;

select ok(
  (select (r -> 'lojas') @> to_jsonb(array[pg_temp.loja('a')::text, pg_temp.loja('d')::text]) from resultados where nome = 'limpeza'),
  'DEMO-09: devolve as lojas vencidas, para apagar as fotos'
);
select is(
  (select count(*)::int from public.lojas where id in (pg_temp.loja('a'), pg_temp.loja('d'))),
  0,
  'DEMO-09: as lojas vencidas somem, com tudo o que tinham'
);
select is(
  (select count(*)::int from public.pedidos where loja_id in (pg_temp.loja('a'), pg_temp.loja('d'))),
  0,
  'DEMO-09: os pedidos das lojas vencidas somem'
);
select is(
  (select string_agg(right(id::text, 2), ',' order by id) from auth.users where id::text like 'f1f1f1f1-%'),
  'a1,b2,c3,f6',
  'DEMO-09: apaga os visitantes sem loja válida e mantém quem tem loja, quem acabou de entrar e a equipe'
);
select is(
  (select string_agg(right(id::text, 2), ',' order by id) from public.comandas where id::text like 'f1f1f1f1-%'),
  '02',
  'DEMO-09: na loja modelo, apaga só as contas paradas há mais de 24 horas'
);

select * from finish();
rollback;
