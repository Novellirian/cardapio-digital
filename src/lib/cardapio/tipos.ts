// Formato das respostas das funções públicas do cardápio
// (`cardapio_da_mesa` e `cardapio_principal`, ver docs/modelo-de-dados.md).

export type FormaPagamento = "cartao" | "pix" | "dinheiro";
export type TipoLoja = "real" | "modelo" | "teste";

export type Horario = {
  /** 0 = domingo … 6 = sábado */
  dia_semana: number;
  /** "HH:MM" */
  abre: string;
  /** "HH:MM"; "24:00" no dia inteiro */
  fecha: string;
};

export type LojaPublica = {
  nome: string;
  descricao: string | null;
  logo_path: string | null;
  capa_path: string | null;
  formas_pagamento: FormaPagamento[];
  tipo: TipoLoja;
  horarios: Horario[];
};

export type Situacao = {
  aberta: boolean;
  pausada: boolean;
  aceita_pedidos: boolean;
  /** ISO 8601; só com a loja fechada e com horário cadastrado */
  proxima_abertura: string | null;
  fuso_horario: string;
};

export type Opcao = {
  id: string;
  nome: string;
  preco_centavos: number;
  esgotado: boolean;
};

export type Grupo = {
  id: string;
  nome: string;
  minimo: number;
  maximo: number;
  opcoes: Opcao[];
};

export type Produto = {
  id: string;
  nome: string;
  descricao: string | null;
  preco_centavos: number;
  foto_path: string | null;
  esgotado: boolean;
  grupos: Grupo[];
};

export type Categoria = {
  id: string;
  nome: string;
  produtos: Produto[];
};

export type Cardapio = {
  ok: true;
  loja: LojaPublica;
  mesa: { nome: string } | null;
  situacao: Situacao;
  categorias: Categoria[];
};

export type ErroCardapio = {
  ok: false;
  erro: "mesa_inativa" | "loja_expirada" | "loja_nao_encontrada";
};

export type RespostaCardapio = Cardapio | ErroCardapio;
