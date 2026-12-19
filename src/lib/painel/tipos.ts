// Dados que o painel da equipe lê das tabelas (protegidas pelo RLS, DT-04).
import type { FormaPagamento, TipoLoja } from "@/lib/cardapio/tipos";
import type { StatusPedido, TipoChamado } from "@/lib/pedidos/tipos";

export type LojaDoPainel = {
  id: string;
  nome: string;
  tipo: TipoLoja;
  fuso_horario: string;
  pedidos_pausados: boolean;
  /** Só nas lojas de teste da demonstração (DEMO-05). */
  expira_em: string | null;
};

export type ItemDoPainel = {
  nome: string;
  quantidade: number;
  observacao: string | null;
  total_centavos: number;
  opcoes: string[];
};

export type PedidoDoPainel = {
  id: string;
  numero: number;
  status: StatusPedido;
  mesa: string;
  comanda_id: string;
  cliente_nome: string | null;
  observacao: string | null;
  total_centavos: number;
  criado_em: string;
  cancelado_por: "cliente" | "equipe" | null;
  motivo_cancelamento: string | null;
  itens: ItemDoPainel[];
};

export type ChamadoDoPainel = {
  id: string;
  tipo: TipoChamado;
  mesa_id: string;
  mesa: string;
  forma_pagamento: FormaPagamento | null;
  troco_para_centavos: number | null;
  criado_em: string;
};

export type ContaAberta = {
  id: string;
  aberta_em: string;
  total_centavos: number;
  pedidos: { numero: number; status: StatusPedido; total_centavos: number }[];
};

export type MesaDoPainel = {
  id: string;
  nome: string;
  conta: ContaAberta | null;
};

/** Tudo o que está acontecendo agora: quadro de pedidos, chamados e mesas. */
export type DadosAtivos = {
  pedidos: PedidoDoPainel[];
  chamados: ChamadoDoPainel[];
  mesas: MesaDoPainel[];
};

export type EventoDoPedido = {
  status: StatusPedido;
  autor: "cliente" | "equipe";
  criado_em: string;
};

export type ContaFechada = {
  id: string;
  mesa: string;
  aberta_em: string;
  fechada_em: string;
  total_centavos: number;
  quantidade_pedidos: number;
};

export type ResultadoStatus =
  | { ok: true; status: StatusPedido }
  | { ok: false; erro: "ja_atualizado" | "transicao_invalida"; status: StatusPedido }
  | { ok: false; erro: "pedido_nao_encontrado" | "motivo_obrigatorio" | "falha" };

export type ResultadoFechamento =
  | { ok: true; total_centavos: number }
  | { ok: false; erro: "pedidos_em_andamento"; numeros: number[] }
  | { ok: false; erro: "conta_nao_encontrada" | "ja_fechada" | "falha" };
