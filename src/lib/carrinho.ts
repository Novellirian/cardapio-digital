// Regras do carrinho, sem dependência de React (CARR-02 a CARR-05).
import type { OpcaoEscolhida } from "./cardapio/adicionais";
import type { PrecoAtual } from "./pedidos/tipos";

export const QUANTIDADE_MAXIMA = 20;
export const LINHAS_MAXIMAS = 30;
export const OBSERVACAO_MAXIMA = 140;
export const VALIDADE_MS = 12 * 60 * 60 * 1000;

export type LinhaCarrinho = {
  /** Produto + opções + observação: a mesma combinação soma a quantidade (CARR-03). */
  chave: string;
  produtoId: string;
  nome: string;
  fotoPath: string | null;
  /** Preço do produto no momento em que entrou no carrinho (prévia, CARR-08). */
  precoProdutoCentavos: number;
  opcoes: OpcaoEscolhida[];
  observacao: string;
  quantidade: number;
};

export type NovaLinha = Omit<LinhaCarrinho, "chave">;

export type Carrinho = {
  mesaNome: string;
  linhas: LinhaCarrinho[];
  /** Data da última alteração, em milissegundos. */
  atualizadoEm: number;
  /**
   * Chave do envio em andamento (PED-07): gerada no primeiro toque em "Enviar" e mantida
   * enquanto o carrinho não muda, para que um reenvio por falha de rede não duplique o pedido.
   */
  chaveEnvio?: string;
};

export type ResultadoAdicao =
  | { tipo: "adicionada" | "somada"; linhas: LinhaCarrinho[] }
  | { tipo: "limite_quantidade" | "limite_linhas"; linhas: LinhaCarrinho[] };

export function normalizarObservacao(texto: string): string {
  return texto.trim().replace(/\s+/g, " ").slice(0, OBSERVACAO_MAXIMA);
}

export function chaveDaLinha(produtoId: string, opcaoIds: string[], observacao: string): string {
  const opcoes = opcaoIds.toSorted().join(",");
  return `${produtoId}|${opcoes}|${normalizarObservacao(observacao).toLocaleLowerCase("pt-BR")}`;
}

/** Preço de uma unidade da linha: produto + opções. */
export function precoUnitarioDaLinha(linha: Pick<LinhaCarrinho, "precoProdutoCentavos" | "opcoes">): number {
  return linha.opcoes.reduce((total, o) => total + o.preco_centavos, linha.precoProdutoCentavos);
}

/** Preço da linha = (produto + opções) × quantidade (CARR-05). */
export function precoDaLinha(linha: Pick<LinhaCarrinho, "precoProdutoCentavos" | "opcoes" | "quantidade">): number {
  return precoUnitarioDaLinha(linha) * linha.quantidade;
}

export function totalDoCarrinho(linhas: LinhaCarrinho[]): number {
  return linhas.reduce((total, linha) => total + precoDaLinha(linha), 0);
}

export function quantidadeDeItens(linhas: LinhaCarrinho[]): number {
  return linhas.reduce((total, linha) => total + linha.quantidade, 0);
}

function limitarQuantidade(quantidade: number): number {
  return Math.min(QUANTIDADE_MAXIMA, Math.max(1, Math.trunc(quantidade)));
}

/** Adiciona uma linha, somando à existente quando a combinação é a mesma (CARR-03, CARR-04). */
export function adicionarLinha(linhas: LinhaCarrinho[], nova: NovaLinha): ResultadoAdicao {
  const observacao = normalizarObservacao(nova.observacao);
  const chave = chaveDaLinha(nova.produtoId, nova.opcoes.map((o) => o.id), observacao);
  const quantidade = limitarQuantidade(nova.quantidade);
  const existente = linhas.find((l) => l.chave === chave);

  if (existente) {
    if (existente.quantidade + quantidade > QUANTIDADE_MAXIMA) {
      return { tipo: "limite_quantidade", linhas };
    }
    return {
      tipo: "somada",
      linhas: linhas.map((l) => (l.chave === chave ? { ...l, quantidade: l.quantidade + quantidade } : l)),
    };
  }

  if (linhas.length >= LINHAS_MAXIMAS) return { tipo: "limite_linhas", linhas };
  return { tipo: "adicionada", linhas: [...linhas, { ...nova, chave, observacao, quantidade }] };
}

export function alterarQuantidade(linhas: LinhaCarrinho[], chave: string, quantidade: number): LinhaCarrinho[] {
  return linhas.map((l) => (l.chave === chave ? { ...l, quantidade: limitarQuantidade(quantidade) } : l));
}

export function removerLinha(linhas: LinhaCarrinho[], chave: string): LinhaCarrinho[] {
  return linhas.filter((l) => l.chave !== chave);
}

/** Descarta os carrinhos sem alteração há mais de 12 horas (CARR-02). */
export function descartarVencidos(carrinhos: Record<string, Carrinho>, agora: number): Record<string, Carrinho> {
  return Object.fromEntries(
    Object.entries(carrinhos).filter(
      ([, c]) => c.linhas.length > 0 && agora - c.atualizadoEm <= VALIDADE_MS,
    ),
  );
}

/** Atualiza os preços das linhas com os valores atuais da loja (PED-03, PED-05). */
export function aplicarPrecos(linhas: LinhaCarrinho[], precos: PrecoAtual[]): LinhaCarrinho[] {
  const porIndice = new Map(precos.map((p) => [p.indice, p]));
  return linhas.map((linha, indice) => {
    const atual = porIndice.get(indice);
    if (!atual) return linha;
    return {
      ...linha,
      precoProdutoCentavos: atual.preco_produto_centavos,
      opcoes: linha.opcoes.map((o) => ({ ...o, preco_centavos: atual.opcoes[o.id] ?? o.preco_centavos })),
    };
  });
}

export type ItemEnvio = {
  produto_id: string;
  quantidade: number;
  observacao: string | null;
  opcoes: string[];
};

/** Itens no formato que o banco recebe em `criar_pedido`. */
export function itensParaEnvio(linhas: LinhaCarrinho[]): ItemEnvio[] {
  return linhas.map((linha) => ({
    produto_id: linha.produtoId,
    quantidade: linha.quantidade,
    observacao: linha.observacao || null,
    opcoes: linha.opcoes.map((o) => o.id),
  }));
}
