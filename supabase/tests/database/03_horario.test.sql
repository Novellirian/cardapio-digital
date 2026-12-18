-- Horário de funcionamento (HOR-01 a HOR-06).
-- Fuso America/Sao_Paulo = UTC-3 (sem horário de verão). Semana de referência:
-- domingo 13/12/2026, segunda 14/12/2026 ... sábado 19/12/2026.
begin;
select plan(18);

insert into public.lojas (id, nome, tipo, expira_em) values
  ('eeeeeeee-0000-4000-8000-000000000001', 'Loja horário', 'teste', now() + interval '1 day'),
  ('eeeeeeee-0000-4000-8000-000000000002', 'Loja sem horário', 'teste', now() + interval '1 day');

insert into public.horarios (loja_id, dia_semana, abre, fecha) values
  ('eeeeeeee-0000-4000-8000-000000000001', 1, '11:00', '15:00'),  -- segunda, almoço
  ('eeeeeeee-0000-4000-8000-000000000001', 1, '18:00', '02:00'),  -- segunda à noite, vira a meia-noite
  ('eeeeeeee-0000-4000-8000-000000000001', 6, '20:00', '01:00');  -- sábado, vira para domingo

create function pg_temp.situacao(p_momento timestamptz)
returns jsonb language sql as $$
  select privado.situacao_loja('eeeeeeee-0000-4000-8000-000000000001', p_momento);
$$;

-- Dentro e fora dos intervalos
select is((pg_temp.situacao('2026-12-14 15:00Z') ->> 'aberta')::boolean, true,
  'HOR-01: segunda 12h está aberta');
select is((pg_temp.situacao('2026-12-14 19:00Z') ->> 'aberta')::boolean, false,
  'HOR-01: segunda 16h, entre os intervalos, está fechada');
select is((pg_temp.situacao('2026-12-14 19:00Z') ->> 'proxima_abertura')::timestamptz, '2026-12-14 21:00Z'::timestamptz,
  'HOR-04: fechada às 16h, a próxima abertura é segunda 18h');

-- Passando da meia-noite
select is((pg_temp.situacao('2026-12-15 04:30Z') ->> 'aberta')::boolean, true,
  'HOR-02: terça 1h30 ainda pertence ao intervalo de segunda 18h–2h');
select is((pg_temp.situacao('2026-12-15 05:00Z') ->> 'aberta')::boolean, false,
  'HOR-02: terça 2h em ponto já está fechada');
select is((pg_temp.situacao('2026-12-15 05:00Z') ->> 'proxima_abertura')::timestamptz, '2026-12-19 23:00Z'::timestamptz,
  'HOR-04: depois de terça 2h, a próxima abertura é sábado 20h');
select is((pg_temp.situacao('2026-12-20 03:30Z') ->> 'aberta')::boolean, true,
  'HOR-02: domingo 0h30 pertence ao intervalo de sábado (virada da semana)');
select is((pg_temp.situacao('2026-12-20 04:00Z') ->> 'proxima_abertura')::timestamptz, '2026-12-21 14:00Z'::timestamptz,
  'HOR-04: domingo 1h, a próxima abertura é segunda 11h');

-- Pausa e fuso
update public.lojas set pedidos_pausados = true where id = 'eeeeeeee-0000-4000-8000-000000000001';
select is((pg_temp.situacao('2026-12-14 15:00Z') ->> 'aceita_pedidos')::boolean, false,
  'HOR-05: com pedidos pausados, a loja aberta não aceita pedidos');
update public.lojas set pedidos_pausados = false where id = 'eeeeeeee-0000-4000-8000-000000000001';
select is((pg_temp.situacao('2026-12-14 15:00Z') ->> 'aceita_pedidos')::boolean, true,
  'loja aberta e sem pausa aceita pedidos');

update public.lojas set fuso_horario = 'UTC' where id = 'eeeeeeee-0000-4000-8000-000000000001';
select is((pg_temp.situacao('2026-12-14 17:30Z') ->> 'aberta')::boolean, false,
  'HOR-03: 17h30 UTC é 14h30 em São Paulo, mas no fuso UTC a loja está fechada');
update public.lojas set fuso_horario = 'America/Sao_Paulo' where id = 'eeeeeeee-0000-4000-8000-000000000001';
select is((pg_temp.situacao('2026-12-14 17:30Z') ->> 'aberta')::boolean, true,
  'HOR-03: no fuso de São Paulo, segunda 14h30 está aberta');

-- Sem horário e dia inteiro
select is(privado.situacao_loja('eeeeeeee-0000-4000-8000-000000000002', '2026-12-14 15:00Z') ->> 'aberta', 'false',
  'HOR-04: sem horário cadastrado, fechada');
select is(privado.situacao_loja('eeeeeeee-0000-4000-8000-000000000002', '2026-12-14 15:00Z') -> 'proxima_abertura', 'null'::jsonb,
  'HOR-04: sem horário cadastrado, sem próxima abertura');
select is((privado.situacao_loja('00000000-0000-4000-8000-000000000001', '2026-12-17 06:59Z') ->> 'aberta')::boolean, true,
  'HOR-08: a loja modelo fica aberta 24 horas');

-- Sobreposição (HOR-01)
select throws_ok(
  $$ insert into public.horarios (loja_id, dia_semana, abre, fecha)
     values ('eeeeeeee-0000-4000-8000-000000000001', 1, '14:00', '16:00') $$,
  'P0001', 'horario_sobreposto', 'HOR-01: recusa intervalo sobreposto no mesmo dia'
);
select throws_ok(
  $$ insert into public.horarios (loja_id, dia_semana, abre, fecha)
     values ('eeeeeeee-0000-4000-8000-000000000001', 0, '00:00', '00:30') $$,
  'P0001', 'horario_sobreposto', 'HOR-01: recusa intervalo de domingo que cruza o de sábado à noite'
);
select lives_ok(
  $$ insert into public.horarios (loja_id, dia_semana, abre, fecha)
     values ('eeeeeeee-0000-4000-8000-000000000001', 2, '02:00', '03:00') $$,
  'HOR-01: aceita intervalo encostado, começando quando o outro termina'
);

select * from finish();
rollback;
