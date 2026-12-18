-- Somente no banco local. Nunca rodar em produção.
-- Conta da equipe da loja modelo para desenvolvimento:
--   e-mail: equipe@example.com
--   senha:  senha-local-123
-- E um código fixo para a Mesa 1, para abrir sempre o mesmo endereço:
--   http://localhost:3000/mesa/mesa-1-local

do $$
declare
  v_loja constant uuid := '00000000-0000-4000-8000-000000000001';
  v_usuario constant uuid := '00000000-0000-4000-8000-0000000000a1';
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', v_usuario, 'authenticated', 'authenticated',
    'equipe@example.com', extensions.crypt('senha-local-123', extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}', '{}', now(), now(),
    '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), v_usuario, v_usuario::text, 'email',
    jsonb_build_object('sub', v_usuario::text, 'email', 'equipe@example.com', 'email_verified', true),
    now(), now(), now()
  );

  insert into public.membros_loja (loja_id, user_id, papel) values (v_loja, v_usuario, 'dono');

  update public.mesas set codigo = 'mesa-1-local' where loja_id = v_loja and nome = 'Mesa 1';
end;
$$;
