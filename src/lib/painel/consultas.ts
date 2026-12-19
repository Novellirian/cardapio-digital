// Leituras e ações do painel pelo cliente do navegador (DT-22).
// As leituras usam as tabelas, filtradas pelo RLS; as mudanças passam pelas funções do banco (DT-05).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/tipos-banco";
import type { FormaPagamento } from "@/lib/cardapio/tipos";
import type { StatusPedido, TipoChamado } from "@/lib/pedidos/tipos";
import type {
  ChamadoDoPainel,
  ContaFechada,
  DadosAtivos,
  EventoDoPedido,
  LojaDoPainel,
  MesaDoPainel,
  PedidoDoPainel,
  ResultadoFechamento,
  ResultadoStatus,
} from "./tipos";

type Cliente = SupabaseClient<Database>;

/** Limite de linhas por consulta do histórico (PAIN-07). */
export const LIMITE_DO_HISTORICO = 200;

const CAMPOS_DO_PEDIDO = `
  id, numero, status, cliente_nome, observacao, total_centavos, criado_em, comanda_id,
  cancelado_por, motivo_cancelamento,
  comandas ( mesas ( nome ) ),
  itens_pedido ( nome_produto, quantidade, observacao, total_centavos, posicao,
    itens_pedido_opcoes ( nome_opcao, posicao ) )
`;

type LinhaPedido = {
  id: string;
  numero: number;
  status: StatusPedido;
  cliente_nome: string | null;
  observacao: string | null;
  total_centavos: number;
  criado_em: string;
  comanda_id: string;
  cancelado_por: "cliente" | "equipe" | null;
  motivo_cancelamento: string | null;
  comandas: { mesas: { nome: string } | null } | null;
  itens_pedido: {
    nome_produto: string;
    quantidade: number;
    observacao: string | null;
    total_centavos: number;
    posicao: number;
    itens_pedido_opcoes: { nome_opcao: string; posicao: number }[];
  }[];
};

const porPosicao = (a: { posicao: number }, b: { posicao: number }) => a.posicao - b.posicao;

function paraPedido(linha: LinhaPedido): PedidoDoPainel {
  return {
    id: linha.id,
    numero: linha.numero,
    status: linha.status,
    mesa: linha.comandas?.mesas?.nome ?? "Mesa",
    comanda_id: linha.comanda_id,
    cliente_nome: linha.cliente_nome,
    observacao: linha.observacao,
    total_centavos: linha.total_centavos,
    criado_em: linha.criado_em,
    cancelado_por: linha.cancelado_por,
    motivo_cancelamento: linha.motivo_cancelamento,
    itens: [...linha.itens_pedido].sort(porPosicao).map((item) => ({
      nome: item.nome_produto,
      quantidade: item.quantidade,
      observacao: item.observacao,
      total_centavos: item.total_centavos,
      opcoes: [...item.itens_pedido_opcoes].sort(porPosicao).map((o) => o.nome_opcao),
    })),
  };
}

/** Loja de quem entrou, ou null se a conta não pertence a nenhuma loja. */
export async function carregarLoja(cliente: Cliente): Promise<LojaDoPainel | null> {
  const { data, error } = await cliente
    .from("membros_loja")
    .select("lojas ( id, nome, tipo, fuso_horario, pedidos_pausados, expira_em )")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data?.lojas as LojaDoPainel | null | undefined) ?? null;
}

/** Pedidos em andamento, chamados abertos e mesas com a conta aberta. */
export async function carregarAtivos(cliente: Cliente, lojaId: string): Promise<DadosAtivos> {
  const [pedidos, chamados, mesas] = await Promise.all([
    cliente
      .from("pedidos")
      .select(CAMPOS_DO_PEDIDO)
      .eq("loja_id", lojaId)
      .in("status", ["recebido", "em_preparo", "pronto"])
      .order("criado_em"),
    cliente
      .from("chamados")
      .select("id, tipo, mesa_id, forma_pagamento, troco_para_centavos, criado_em, mesas ( nome )")
      .eq("loja_id", lojaId)
      .eq("status", "aberto")
      .order("criado_em"),
    cliente
      .from("mesas")
      .select("id, nome, comandas ( id, aberta_em, pedidos ( numero, status, total_centavos ) )")
      .eq("loja_id", lojaId)
      .eq("ativa", true)
      .eq("comandas.status", "aberta")
      .order("ordem")
      .order("nome"),
  ]);
  if (pedidos.error) throw pedidos.error;
  if (chamados.error) throw chamados.error;
  if (mesas.error) throw mesas.error;

  return {
    pedidos: (pedidos.data as unknown as LinhaPedido[]).map(paraPedido),
    chamados: (
      chamados.data as unknown as {
        id: string;
        tipo: TipoChamado;
        mesa_id: string;
        forma_pagamento: FormaPagamento | null;
        troco_para_centavos: number | null;
        criado_em: string;
        mesas: { nome: string } | null;
      }[]
    ).map(({ mesas: mesa, ...chamado }): ChamadoDoPainel => ({ ...chamado, mesa: mesa?.nome ?? "Mesa" })),
    mesas: (
      mesas.data as unknown as {
        id: string;
        nome: string;
        comandas: {
          id: string;
          aberta_em: string;
          pedidos: { numero: number; status: StatusPedido; total_centavos: number }[];
        }[];
      }[]
    ).map(({ id, nome, comandas }): MesaDoPainel => {
      const conta = comandas[0];
      return {
        id,
        nome,
        conta: conta
          ? {
              id: conta.id,
              aberta_em: conta.aberta_em,
              pedidos: [...conta.pedidos].sort((a, b) => a.numero - b.numero),
              total_centavos: conta.pedidos
                .filter((p) => p.status !== "cancelado")
                .reduce((soma, p) => soma + p.total_centavos, 0),
            }
          : null,
      };
    }),
  };
}

/** Pedidos de um dia (PAIN-07). */
export async function carregarPedidosDoDia(
  cliente: Cliente,
  lojaId: string,
  intervalo: { inicio: string; fim: string },
  status: StatusPedido[] | null,
): Promise<PedidoDoPainel[]> {
  let consulta = cliente
    .from("pedidos")
    .select(CAMPOS_DO_PEDIDO)
    .eq("loja_id", lojaId)
    .gte("criado_em", intervalo.inicio)
    .lt("criado_em", intervalo.fim);
  if (status) consulta = consulta.in("status", status);
  const { data, error } = await consulta.order("criado_em", { ascending: false }).limit(LIMITE_DO_HISTORICO);
  if (error) throw error;
  return (data as unknown as LinhaPedido[]).map(paraPedido);
}

/** Contas fechadas num dia (PAIN-07). */
export async function carregarContasDoDia(
  cliente: Cliente,
  lojaId: string,
  intervalo: { inicio: string; fim: string },
): Promise<ContaFechada[]> {
  const { data, error } = await cliente
    .from("comandas")
    .select("id, aberta_em, fechada_em, mesas ( nome ), pedidos ( status, total_centavos )")
    .eq("loja_id", lojaId)
    .eq("status", "fechada")
    .gte("fechada_em", intervalo.inicio)
    .lt("fechada_em", intervalo.fim)
    .order("fechada_em", { ascending: false })
    .limit(LIMITE_DO_HISTORICO);
  if (error) throw error;
  return (
    data as unknown as {
      id: string;
      aberta_em: string;
      fechada_em: string;
      mesas: { nome: string } | null;
      pedidos: { status: StatusPedido; total_centavos: number }[];
    }[]
  ).map((conta) => {
    const validos = conta.pedidos.filter((p) => p.status !== "cancelado");
    return {
      id: conta.id,
      mesa: conta.mesas?.nome ?? "Mesa",
      aberta_em: conta.aberta_em,
      fechada_em: conta.fechada_em,
      total_centavos: validos.reduce((soma, p) => soma + p.total_centavos, 0),
      quantidade_pedidos: validos.length,
    };
  });
}

/** Linha do tempo do pedido (STAT-06). */
export async function carregarEventos(cliente: Cliente, pedidoId: string): Promise<EventoDoPedido[]> {
  const { data, error } = await cliente
    .from("pedido_eventos")
    .select("status, autor, criado_em")
    .eq("pedido_id", pedidoId)
    .order("id");
  if (error) throw error;
  return data as EventoDoPedido[];
}

/** Avança ou cancela o pedido (STAT-01 a STAT-04). */
export async function atualizarStatus(
  cliente: Cliente,
  pedido: Pick<PedidoDoPainel, "id" | "status">,
  novo: StatusPedido,
  motivo?: string,
): Promise<ResultadoStatus> {
  try {
    const { data, error } = await cliente.rpc("atualizar_status_pedido", {
      p_pedido_id: pedido.id,
      p_status_atual: pedido.status,
      p_novo_status: novo,
      p_motivo: motivo,
    });
    if (error) return { ok: false, erro: "falha" };
    return data as ResultadoStatus;
  } catch {
    return { ok: false, erro: "falha" };
  }
}

/** Fecha a conta da mesa (CONTA-05, CONTA-06). */
export async function fecharConta(cliente: Cliente, comandaId: string): Promise<ResultadoFechamento> {
  try {
    const { data, error } = await cliente.rpc("fechar_conta", { p_comanda_id: comandaId });
    if (error) return { ok: false, erro: "falha" };
    return data as ResultadoFechamento;
  } catch {
    return { ok: false, erro: "falha" };
  }
}

/** Marca o chamado como atendido (CHAM-05). */
export async function atenderChamado(cliente: Cliente, chamadoId: string): Promise<boolean> {
  try {
    const { data, error } = await cliente.rpc("atender_chamado", { p_chamado_id: chamadoId });
    return !error && (data as { ok: boolean } | null)?.ok === true;
  } catch {
    return false;
  }
}
