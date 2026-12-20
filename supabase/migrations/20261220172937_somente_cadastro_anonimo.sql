-- Cadastro pelo site só para o login anônimo da demonstração (PAIN-01, DT-25).
--
-- O login anônimo exige o cadastro de usuários ligado no Supabase: com ele desligado, até o
-- visitante anônimo é recusado. Este gancho ("before user created") recusa qualquer cadastro
-- que não seja anônimo. As contas da equipe são criadas pela plataforma (painel do Supabase
-- ou chave secreta), caminho em que o gancho não roda.
--
-- Precisa ser ligado no Supabase: localmente em supabase/config.jsonc (auth.hook);
-- em produção, em Authentication > Auth Hooks.
create function privado.antes_de_criar_usuario(event jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
begin
  if coalesce((event -> 'user' ->> 'is_anonymous')::boolean, false) then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'O cadastro é feito pela plataforma.'
    )
  );
end;
$$;

revoke execute on function privado.antes_de_criar_usuario(jsonb) from public, anon, authenticated;
grant usage on schema privado to supabase_auth_admin;
grant execute on function privado.antes_de_criar_usuario(jsonb) to supabase_auth_admin;
