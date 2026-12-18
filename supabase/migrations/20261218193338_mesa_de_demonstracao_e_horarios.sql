-- Horários no cardápio público e mesa de demonstração da página inicial.

-- Dados públicos da loja, agora com os horários de funcionamento (CARD-01, HOR-08).
-- O cardápio usa os horários para mostrar "Horário de demonstração: aberto 24 horas".
create or replace function privado.dados_publicos_loja(p_loja_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'nome', l.nome,
    'descricao', l.descricao,
    'logo_path', l.logo_path,
    'capa_path', l.capa_path,
    'formas_pagamento', to_jsonb(l.formas_pagamento),
    'tipo', l.tipo,
    'horarios', coalesce(
      (select jsonb_agg(
                jsonb_build_object(
                  'dia_semana', h.dia_semana,
                  'abre', to_char(h.abre, 'HH24:MI'),
                  'fecha', to_char(h.fecha, 'HH24:MI')
                ) order by h.dia_semana, h.abre)
       from public.horarios h
       where h.loja_id = l.id),
      '[]'::jsonb
    )
  )
  from public.lojas l
  where l.id = p_loja_id;
$$;

revoke execute on function privado.dados_publicos_loja(uuid) from public;

-- Código da mesa de demonstração (DEMO-01): a primeira mesa ativa da loja modelo.
-- Só existe na demonstração; numa instalação real (sem loja modelo) devolve nulo.
create function public.mesa_de_demonstracao()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.codigo
  from public.mesas m
  join public.lojas l on l.id = m.loja_id
  where l.tipo = 'modelo' and m.ativa
  order by m.ordem, m.nome
  limit 1;
$$;

revoke execute on function public.mesa_de_demonstracao() from public;
grant execute on function public.mesa_de_demonstracao() to anon, authenticated;
