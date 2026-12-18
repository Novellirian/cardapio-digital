-- Ações da equipe no painel: mudar o status do pedido, fechar a conta e atender chamados.
-- Regras: STAT-01 a STAT-06, CONTA-05 a CONTA-07, CHAM-05.
-- As tabelas de pedidos são só de leitura para a equipe (DT-05): toda mudança passa por estas funções,
-- que conferem o pertencimento à loja com privado.pode_acessar (DT-04).

-- Transições permitidas (STAT-01). "Entregue" e "Cancelado" são finais; não há volta nem salto.
create function privado.transicao_permitida(p_de public.status_pedido, p_para public.status_pedido)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (p_de, p_para) in (
    ('recebido'::public.status_pedido, 'em_preparo'::public.status_pedido),
    ('recebido', 'cancelado'),
    ('em_preparo', 'pronto'),
    ('em_preparo', 'cancelado'),
    ('pronto', 'entregue'),
    ('pronto', 'cancelado')
  );
$$;

revoke execute on function privado.transicao_permitida(public.status_pedido, public.status_pedido) from public;

-- ---------------------------------------------------------------------------
-- atualizar_status_pedido (STAT-01 a STAT-04, STAT-06)
-- ---------------------------------------------------------------------------
-- p_status_atual é o status que a tela mostrava: se mudou desde então (outra aba, o cliente cancelou),
-- a ação é recusada com 'ja_atualizado' e o status de agora (STAT-02).
-- Cancelar exige o motivo, que o cliente vê (STAT-04).
create function public.atualizar_status_pedido(
  p_pedido_id uuid,
  p_status_atual public.status_pedido,
  p_novo_status public.status_pedido,
  p_motivo text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_pedido public.pedidos;
  v_motivo text := nullif(btrim(regexp_replace(coalesce(p_motivo, ''), '\s+', ' ', 'g')), '');
begin
  select * into v_pedido from public.pedidos where id = p_pedido_id for update;
  if not found or not privado.pode_acessar(v_pedido.loja_id) then
    return jsonb_build_object('ok', false, 'erro', 'pedido_nao_encontrado');
  end if;

  if v_pedido.status is distinct from p_status_atual then
    return jsonb_build_object('ok', false, 'erro', 'ja_atualizado', 'status', v_pedido.status);
  end if;

  if not privado.transicao_permitida(v_pedido.status, p_novo_status) then
    return jsonb_build_object('ok', false, 'erro', 'transicao_invalida', 'status', v_pedido.status);
  end if;

  if p_novo_status = 'cancelado' and (v_motivo is null or char_length(v_motivo) > 140) then
    return jsonb_build_object('ok', false, 'erro', 'motivo_obrigatorio');
  end if;

  update public.pedidos
  set status = p_novo_status,
      cancelado_por = case when p_novo_status = 'cancelado' then 'equipe'::public.autor_evento end,
      motivo_cancelamento = case when p_novo_status = 'cancelado' then v_motivo end
  where id = v_pedido.id;

  insert into public.pedido_eventos (loja_id, pedido_id, status, autor, user_id)
  values (v_pedido.loja_id, v_pedido.id, p_novo_status, 'equipe', (select auth.uid()));

  return jsonb_build_object('ok', true, 'status', p_novo_status);
end;
$$;

-- ---------------------------------------------------------------------------
-- fechar_conta (CONTA-05 a CONTA-07)
-- ---------------------------------------------------------------------------
-- Trava a conta antes de conferir os pedidos: um pedido enviado no mesmo instante espera
-- e, como a conta já fechou, abre uma nova (criar_pedido também trava a conta, CONTA-07).
create function public.fechar_conta(p_comanda_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_comanda public.comandas;
  v_em_andamento integer[];
  v_total integer;
begin
  select * into v_comanda from public.comandas where id = p_comanda_id for update;
  if not found or not privado.pode_acessar(v_comanda.loja_id) then
    return jsonb_build_object('ok', false, 'erro', 'conta_nao_encontrada');
  end if;

  if v_comanda.status = 'fechada' then
    return jsonb_build_object('ok', false, 'erro', 'ja_fechada');
  end if;

  -- CONTA-05: não fecha com pedido "Recebido", "Em preparo" ou "Pronto"; mostra quais impedem.
  select coalesce(array_agg(numero order by numero), '{}') into v_em_andamento
  from public.pedidos
  where comanda_id = v_comanda.id and status in ('recebido', 'em_preparo', 'pronto');
  if cardinality(v_em_andamento) > 0 then
    return jsonb_build_object('ok', false, 'erro', 'pedidos_em_andamento', 'numeros', to_jsonb(v_em_andamento));
  end if;

  select coalesce(sum(total_centavos), 0) into v_total
  from public.pedidos
  where comanda_id = v_comanda.id and status <> 'cancelado';

  update public.comandas
  set status = 'fechada', fechada_em = now(), fechada_por = (select auth.uid())
  where id = v_comanda.id;

  -- CONTA-06: os chamados abertos da mesa são encerrados.
  update public.chamados
  set status = 'atendido', atendido_em = now()
  where mesa_id = v_comanda.mesa_id and status = 'aberto';

  return jsonb_build_object('ok', true, 'total_centavos', v_total);
end;
$$;

-- ---------------------------------------------------------------------------
-- atender_chamado (CHAM-05)
-- ---------------------------------------------------------------------------
-- Atender de novo um chamado já atendido não dá erro (duas pessoas da equipe no mesmo instante).
create function public.atender_chamado(p_chamado_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_chamado public.chamados;
begin
  select * into v_chamado from public.chamados where id = p_chamado_id for update;
  if not found or not privado.pode_acessar(v_chamado.loja_id) then
    return jsonb_build_object('ok', false, 'erro', 'chamado_nao_encontrado');
  end if;

  if v_chamado.status = 'aberto' then
    update public.chamados set status = 'atendido', atendido_em = now() where id = v_chamado.id;
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

revoke execute on function public.atualizar_status_pedido(uuid, public.status_pedido, public.status_pedido, text) from public;
revoke execute on function public.fechar_conta(uuid) from public;
revoke execute on function public.atender_chamado(uuid) from public;

grant execute on function public.atualizar_status_pedido(uuid, public.status_pedido, public.status_pedido, text) to authenticated;
grant execute on function public.fechar_conta(uuid) to authenticated;
grant execute on function public.atender_chamado(uuid) to authenticated;
