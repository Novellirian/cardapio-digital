-- Confere que o banco local e o pgTAP estão funcionando.
-- Os testes de isolamento e de regras entram na fase 1.
begin;
create extension if not exists pgtap with schema extensions;
select plan(2);
select has_schema('public', 'schema public existe');
select has_schema('auth', 'schema auth do Supabase existe');
select * from finish();
rollback;
