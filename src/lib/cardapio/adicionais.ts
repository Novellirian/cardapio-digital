// Regras dos grupos de adicionais ao montar um item (CARD-06 a CARD-09, CARR-05 a CARR-07).
import type { Grupo, Opcao, Produto } from "./tipos";

/** Opções escolhidas, por id do grupo. */
export type Escolhas = Record<string, string[]>;

export type SituacaoGrupo = {
  grupo: Grupo;
  escolhidas: number;
  /** Quantas escolhas ainda faltam para atingir o mínimo. */
  faltam: number;
  /** Chegou ao máximo: as outras opções ficam desabilitadas (CARR-06). */
  noMaximo: boolean;
};

export function ehObrigatorio(grupo: Grupo): boolean {
  return grupo.minimo >= 1;
}

export function ehEscolhaUnica(grupo: Grupo): boolean {
  return grupo.maximo === 1;
}

/** Texto curto da regra do grupo, exibido ao lado do nome (CARD-06). */
export function textoDaRegra(grupo: Pick<Grupo, "minimo" | "maximo">): string {
  const { minimo, maximo } = grupo;
  if (maximo === 1) return "Escolha 1";
  if (minimo === 0) return `Escolha até ${maximo}`;
  if (minimo === maximo) return `Escolha ${maximo}`;
  return `Escolha de ${minimo} a ${maximo}`;
}

export function situacaoDosGrupos(grupos: Grupo[], escolhas: Escolhas): SituacaoGrupo[] {
  return grupos.map((grupo) => {
    const escolhidas = escolhas[grupo.id]?.length ?? 0;
    return {
      grupo,
      escolhidas,
      faltam: Math.max(0, grupo.minimo - escolhidas),
      noMaximo: escolhidas >= grupo.maximo,
    };
  });
}

/** Primeiro grupo obrigatório que ainda não foi preenchido, ou `null`. */
export function primeiroGrupoPendente(grupos: Grupo[], escolhas: Escolhas): Grupo | null {
  return situacaoDosGrupos(grupos, escolhas).find((s) => s.faltam > 0)?.grupo ?? null;
}

/** Mensagem que explica o que falta no grupo pendente (CARR-06). */
export function textoDoQueFalta(grupo: Grupo, escolhidas: number): string {
  const faltam = grupo.minimo - escolhidas;
  if (grupo.minimo === 1) return `Escolha uma opção em “${grupo.nome}”.`;
  return `Escolha mais ${faltam} ${faltam === 1 ? "opção" : "opções"} em “${grupo.nome}”.`;
}

/**
 * Nova lista de escolhas depois de marcar ou desmarcar uma opção.
 * Escolha única troca a opção; várias escolhas respeitam o máximo; opção esgotada é ignorada.
 */
export function alternarOpcao(escolhas: Escolhas, grupo: Grupo, opcao: Opcao): Escolhas {
  if (opcao.esgotado) return escolhas;
  const atuais = escolhas[grupo.id] ?? [];

  if (ehEscolhaUnica(grupo)) {
    if (atuais[0] === opcao.id && !ehObrigatorio(grupo)) {
      return { ...escolhas, [grupo.id]: [] };
    }
    return { ...escolhas, [grupo.id]: [opcao.id] };
  }

  if (atuais.includes(opcao.id)) {
    return { ...escolhas, [grupo.id]: atuais.filter((id) => id !== opcao.id) };
  }
  if (atuais.length >= grupo.maximo) return escolhas;
  // Mantém a ordem do cardápio, para a mesma combinação gerar a mesma linha (CARR-03).
  const ordem = grupo.opcoes.map((o) => o.id);
  const novas = [...atuais, opcao.id].sort((a, b) => ordem.indexOf(a) - ordem.indexOf(b));
  return { ...escolhas, [grupo.id]: novas };
}

export type OpcaoEscolhida = {
  id: string;
  nome: string;
  preco_centavos: number;
  grupo: string;
};

/** Opções escolhidas na ordem dos grupos do produto, com o nome do grupo. */
export function opcoesEscolhidas(produto: Produto, escolhas: Escolhas): OpcaoEscolhida[] {
  return produto.grupos.flatMap((grupo) => {
    const ids = new Set(escolhas[grupo.id] ?? []);
    return grupo.opcoes
      .filter((o) => ids.has(o.id))
      .map((o) => ({ id: o.id, nome: o.nome, preco_centavos: o.preco_centavos, grupo: grupo.nome }));
  });
}

/** Preço de uma unidade: produto + soma das opções (CARR-05). */
export function precoUnitario(produto: Produto, escolhas: Escolhas): number {
  return opcoesEscolhidas(produto, escolhas).reduce(
    (total, opcao) => total + opcao.preco_centavos,
    produto.preco_centavos,
  );
}
