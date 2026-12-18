// Formato das respostas das funções de pedido e chamado
// (`criar_pedido`, `pedidos_da_mesa`, `cancelar_pedido_cliente`, `chamar`; ver docs/modelo-de-dados.md).
import type { FormaPagamento, Situacao, TipoLoja } from "@/lib/cardapio/tipos";

export type StatusPedido = "recebido" | "em_preparo" | "pronto" | "entregue" | "cancelado";
export type TipoChamado = "garcom" | "conta";

/** Preços atuais de uma linha do carrinho, devolvidos quando algum preço mudou (PED-03). */
export type PrecoAtual = {
  /** Posição da linha no carrinho enviado. */
  indice: number;
  preco_produto_centavos: number;
  /** Preço de cada opção escolhida, pelo id da opção. */
  opcoes: Record<string, number>;
};

export type ResultadoEnvio =
  | { ok: true; numero: number; codigo_cliente: string; total_centavos: number; repetido: boolean }
  | { ok: false; erro: "loja_fechada" | "loja_pausada"; situacao: Situacao }
  | { ok: false; erro: "itens_indisponiveis" | "escolhas_invalidas"; indices: number[] }
  | { ok: false; erro: "preco_mudou"; total_centavos: number; precos: PrecoAtual[] }
  | {
      ok: false;
      erro:
        | "mesa_inativa"
        | "loja_expirada"
        | "limite_demonstracao"
        | "carrinho_vazio"
        | "carrinho_grande"
        | "pedido_invalido"
        /** Falha de rede ou do servidor: o envio pode ser repetido com a mesma chave (PED-07). */
        | "falha";
    };

export type ErroEnvio = Extract<ResultadoEnvio, { ok: false }>["erro"];

export type ItemDoPedido = {
  nome: string;
  quantidade: number;
  observacao: string | null;
  total_centavos: number;
  opcoes: string[];
};

export type PedidoDaMesa = {
  numero: number;
  status: StatusPedido;
  cliente_nome: string | null;
  observacao: string | null;
  total_centavos: number;
  /** ISO 8601 */
  criado_em: string;
  cancelado_por: "cliente" | "equipe" | "sistema" | null;
  motivo_cancelamento: string | null;
  itens: ItemDoPedido[];
};

export type ChamadosAbertos = {
  garcom: { criado_em: string } | null;
  conta: {
    criado_em: string;
    forma_pagamento: FormaPagamento;
    troco_para_centavos: number | null;
  } | null;
};

export type PedidosDaMesa = {
  ok: true;
  /** Hora do servidor, para calcular "há 2 min" sem depender do relógio do celular. */
  agora: string;
  loja: { nome: string; tipo: TipoLoja; formas_pagamento: FormaPagamento[] };
  mesa: { nome: string };
  conta: { aberta_em: string; total_centavos: number } | null;
  pedidos: PedidoDaMesa[];
  chamados: ChamadosAbertos;
};

export type RespostaPedidosDaMesa =
  | PedidosDaMesa
  | { ok: false; erro: "mesa_inativa" | "loja_expirada" };

export type ResultadoCancelamento =
  | { ok: true; numero: number }
  | { ok: false; erro: "pedido_nao_encontrado" | "ja_aceito" | "falha" };

export type ResultadoChamado =
  | { ok: true; tipo: TipoChamado; criado_em: string; ja_existia: boolean }
  | { ok: false; erro: "troco_invalido"; total_centavos: number }
  | {
      ok: false;
      erro: "mesa_inativa" | "loja_expirada" | "sem_conta" | "forma_invalida" | "pedido_invalido" | "falha";
    };
