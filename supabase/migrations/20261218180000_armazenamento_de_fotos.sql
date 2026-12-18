-- Fotos dos produtos (PAIN-11). Leitura pública; gravação só por membros da loja,
-- na pasta da própria loja: {loja_id}/{arquivo}.webp

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "equipe lista as fotos da loja" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'fotos'
    and privado.pode_acessar(privado.uuid_ou_nulo((storage.foldername(name))[1]))
  );

create policy "equipe envia fotos da loja" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'fotos'
    and privado.pode_acessar(privado.uuid_ou_nulo((storage.foldername(name))[1]))
  );

create policy "equipe substitui fotos da loja" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'fotos'
    and privado.pode_acessar(privado.uuid_ou_nulo((storage.foldername(name))[1]))
  )
  with check (
    bucket_id = 'fotos'
    and privado.pode_acessar(privado.uuid_ou_nulo((storage.foldername(name))[1]))
  );

create policy "equipe exclui fotos da loja" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'fotos'
    and privado.pode_acessar(privado.uuid_ou_nulo((storage.foldername(name))[1]))
  );
