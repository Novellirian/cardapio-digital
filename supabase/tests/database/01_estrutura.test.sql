-- Invariantes de segurança da estrutura (DT-04). Se uma migration nova quebrar
-- alguma destas regras, este teste falha antes de chegar à produção.
begin;
select plan(10);

select is_empty(
  $$ select tablename from pg_tables where schemaname = 'public' and not rowsecurity $$,
  'RLS ativado em todas as tabelas do schema public'
);

select is_empty(
  $$ select table_name from information_schema.role_table_grants
     where grantee = 'anon' and table_schema = 'public' $$,
  'anon não tem permissão em nenhuma tabela'
);

select is_empty(
  $$ select table_name from information_schema.column_privileges
     where grantee = 'anon' and table_schema = 'public' $$,
  'anon não tem permissão em nenhuma coluna'
);

select is_empty(
  $$ select table_name || ':' || privilege_type from information_schema.role_table_grants
     where grantee = 'authenticated' and table_schema = 'public'
       and privilege_type in ('INSERT', 'UPDATE', 'TRUNCATE', 'REFERENCES', 'TRIGGER') $$,
  'authenticated nunca tem INSERT ou UPDATE na tabela inteira, só em colunas escolhidas'
);

select is(
  array(select p.proname::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')
        order by 1),
  array['cancelar_pedido_cliente', 'cardapio_da_mesa', 'cardapio_principal', 'chamar', 'criar_pedido', 'mesa_de_demonstracao', 'pedidos_da_mesa'],
  'anon só executa as funções públicas previstas'
);

select ok(
  not has_schema_privilege('anon', 'privado', 'usage'),
  'anon não enxerga o schema privado'
);

select is(
  array(select p.proname::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'privado' and has_function_privilege('authenticated', p.oid, 'execute')
        order by 1),
  array['gerar_codigo', 'pode_acessar', 'uuid_ou_nulo'],
  'authenticated só executa as funções internas necessárias às políticas'
);

select is_empty(
  $$ select n.nspname || '.' || p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'privado') and p.prosecdef
       and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%') $$,
  'toda função security definer fixa o search_path'
);

select throws_ok(
  $$ insert into public.lojas (nome, tipo) values ('Segunda loja', 'real') $$,
  '23505',
  null,
  'só pode existir uma loja que não é de teste (DT-03)'
);

select throws_ok(
  $$ insert into public.lojas (nome, tipo) values ('Teste sem prazo', 'teste') $$,
  '23514',
  null,
  'loja de teste precisa de data de expiração (DEMO-05)'
);

select * from finish();
rollback;
