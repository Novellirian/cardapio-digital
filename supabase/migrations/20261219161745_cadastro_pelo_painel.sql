-- Cadastro pelo painel: cardápio, mesas e horários (fase 5).
-- Regras: MESA-03, PAIN-09, CARD-05, HOR-01, PAIN-12.
-- O cadastro usa as tabelas direto, protegido pelo RLS (DT-04). Estas funções cobrem o que precisa
-- acontecer de uma vez só (ordem, grupos do produto, horários) ou mexer numa coluna fechada (código da mesa).

-- ---------------------------------------------------------------------------
-- gerar_novo_codigo_mesa (MESA-03)
-- ---------------------------------------------------------------------------
-- A coluna codigo não pode ser alterada pela equipe; o novo código é sempre aleatório.
create function public.gerar_novo_codigo_mesa(p_mesa_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_mesa public.mesas;
  v_codigo text;
begin
  select * into v_mesa from public.mesas where id = p_mesa_id for update;
  if not found or not privado.pode_acessar(v_mesa.loja_id) then
    return jsonb_build_object('ok', false, 'erro', 'mesa_nao_encontrada');
  end if;

  update public.mesas set codigo = privado.gerar_codigo() where id = v_mesa.id
  returning codigo into v_codigo;

  return jsonb_build_object('ok', true, 'codigo', v_codigo);
end;
$$;

-- ---------------------------------------------------------------------------
-- reordenar (PAIN-09)
-- ---------------------------------------------------------------------------
-- Grava a ordem de uma lista inteira (categorias, produtos de uma categoria, opções de um grupo
-- ou mesas) num comando só. Roda com as permissões de quem chama: o RLS limita às linhas da loja.
create function public.reordenar(p_tabela text, p_ids uuid[])
returns integer
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_linhas integer;
begin
  if p_tabela not in ('categorias', 'produtos', 'opcoes_adicionais', 'mesas') then
    raise exception 'tabela_invalida' using errcode = '22023';
  end if;
  execute format(
    'update public.%I set ordem = array_position($1, id) - 1 where id = any($1)', p_tabela
  ) using p_ids;
  get diagnostics v_linhas = row_count;
  return v_linhas;
end;
$$;

-- ---------------------------------------------------------------------------
-- definir_grupos_do_produto (CARD-05)
-- ---------------------------------------------------------------------------
-- Troca os grupos de adicionais do produto, na ordem recebida. Grupo de outra loja é recusado
-- pela chave composta; produto de outra loja não é encontrado (RLS).
create function public.definir_grupos_do_produto(p_produto_id uuid, p_grupos uuid[])
returns boolean
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_loja_id uuid;
begin
  select loja_id into v_loja_id from public.produtos where id = p_produto_id;
  if not found then
    return false;
  end if;

  delete from public.produto_grupos where produto_id = p_produto_id;
  insert into public.produto_grupos (loja_id, produto_id, grupo_id, ordem)
  select v_loja_id, p_produto_id, g.grupo_id, g.posicao - 1
  from unnest(coalesce(p_grupos, '{}')) with ordinality as g (grupo_id, posicao);
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- definir_horarios (HOR-01, HOR-02, PAIN-12)
-- ---------------------------------------------------------------------------
-- Troca todos os intervalos da loja de uma vez: [{ dia_semana, abre, fecha }].
-- Intervalos sobrepostos (gatilho validar_horario) ou inválidos desfazem tudo.
create function public.definir_horarios(p_loja_id uuid, p_horarios jsonb)
returns jsonb
language plpgsql
volatile
security invoker
set search_path = ''
as $$
begin
  if not privado.pode_acessar(p_loja_id) then
    return jsonb_build_object('ok', false, 'erro', 'loja_nao_encontrada');
  end if;
  if jsonb_typeof(p_horarios) is distinct from 'array' or jsonb_array_length(p_horarios) > 28 then
    return jsonb_build_object('ok', false, 'erro', 'horario_invalido');
  end if;

  begin
    delete from public.horarios where loja_id = p_loja_id;
    insert into public.horarios (loja_id, dia_semana, abre, fecha)
    select p_loja_id, h.dia_semana, h.abre, h.fecha
    from jsonb_to_recordset(p_horarios) as h (dia_semana smallint, abre time, fecha time);
  exception
    when raise_exception then
      if sqlerrm = 'horario_sobreposto' then
        return jsonb_build_object('ok', false, 'erro', 'horario_sobreposto');
      end if;
      raise;
    when check_violation or not_null_violation or invalid_datetime_format or datetime_field_overflow then
      return jsonb_build_object('ok', false, 'erro', 'horario_invalido');
  end;

  return jsonb_build_object('ok', true);
end;
$$;

revoke execute on function public.gerar_novo_codigo_mesa(uuid) from public;
revoke execute on function public.reordenar(text, uuid[]) from public;
revoke execute on function public.definir_grupos_do_produto(uuid, uuid[]) from public;
revoke execute on function public.definir_horarios(uuid, jsonb) from public;

grant execute on function public.gerar_novo_codigo_mesa(uuid) to authenticated;
grant execute on function public.reordenar(text, uuid[]) to authenticated;
grant execute on function public.definir_grupos_do_produto(uuid, uuid[]) to authenticated;
grant execute on function public.definir_horarios(uuid, jsonb) to authenticated;
