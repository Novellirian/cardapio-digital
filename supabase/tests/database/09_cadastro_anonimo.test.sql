-- Cadastro pelo site só para o login anônimo da demonstração (PAIN-01, DT-25).
begin;
select plan(7);

select has_function('privado', 'antes_de_criar_usuario', array['jsonb'],
  'PAIN-01: o gancho de cadastro existe no schema privado');

select is(
  privado.antes_de_criar_usuario(
    '{"user": {"is_anonymous": true, "email": ""}, "metadata": {"name": "before-user-created"}}'),
  '{}'::jsonb,
  'PAIN-01: aceita o cadastro anônimo da demonstração'
);

select is(
  privado.antes_de_criar_usuario(
    '{"user": {"is_anonymous": false, "email": "estranho@example.com"}}') -> 'error' ->> 'http_code',
  '403',
  'PAIN-01: recusa o cadastro por e-mail'
);

select is(
  privado.antes_de_criar_usuario('{"user": {"phone": "5511999999999"}}') -> 'error' ->> 'http_code',
  '403',
  'PAIN-01: recusa cadastro sem a marca de anônimo'
);

select ok(
  has_function_privilege('supabase_auth_admin', 'privado.antes_de_criar_usuario(jsonb)', 'execute'),
  'PAIN-01: o serviço de login consegue chamar o gancho'
);

select ok(
  not has_function_privilege('anon', 'privado.antes_de_criar_usuario(jsonb)', 'execute'),
  'PAIN-01: o visitante sem login não chama o gancho'
);

select ok(
  not has_function_privilege('authenticated', 'privado.antes_de_criar_usuario(jsonb)', 'execute'),
  'PAIN-01: a equipe não chama o gancho'
);

select * from finish();
rollback;
