// Cadastro do cardápio, das mesas e da loja pelo painel (fase 5, DT-22).
// Leituras e gravações usam as tabelas, protegidas pelo RLS e pelas permissões por coluna (DT-04);
// o que precisa acontecer de uma vez só passa pelas funções do banco.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { FormaPagamento } from "@/lib/cardapio/tipos";
import type { Database } from "@/lib/supabase/tipos-banco";

type Cliente = SupabaseClient<Database>;

export type ProdutoDoCadastro = {
  id: string;
  categoria_id: string;
  nome: string;
  descricao: string | null;
  preco_centavos: number;
  foto_path: string | null;
  visivel: boolean;
  esgotado: boolean;
  /** Ids dos grupos de adicionais, na ordem do produto. */
  grupos: string[];
};

export type CategoriaDoCadastro = {
  id: string;
  nome: string;
  visivel: boolean;
  produtos: ProdutoDoCadastro[];
};

export type OpcaoDoCadastro = {
  id: string;
  grupo_id: string;
  nome: string;
  preco_centavos: number;
  esgotado: boolean;
};

export type GrupoDoCadastro = {
  id: string;
  nome: string;
  minimo: number;
  maximo: number;
  opcoes: OpcaoDoCadastro[];
  /** Quantos produtos usam o grupo (PAIN-10). */
  usos: number;
};

export type CardapioDoCadastro = { categorias: CategoriaDoCadastro[]; grupos: GrupoDoCadastro[] };

export type MesaDoCadastro = { id: string; nome: string; codigo: string; ativa: boolean };

export type LojaDoCadastro = {
  nome: string;
  descricao: string | null;
  formas_pagamento: FormaPagamento[];
  pedidos_pausados: boolean;
  horarios: { dia_semana: number; abre: string; fecha: string }[];
};

type ErroDoBanco = { code?: string; message?: string } | null | undefined;

/** Texto para um erro do banco no cadastro, em linguagem simples. */
export function mensagemDoErro(erro: ErroDoBanco, contexto: { repetido?: string; emUso?: string } = {}): string {
  switch (erro?.code) {
    case "23505":
      return contexto.repetido ?? "Já existe um item com esse nome.";
    case "23503":
      return contexto.emUso ?? "Este item está sendo usado e não pode ser excluído.";
    case "23514":
    case "22001":
      return "Confira os valores preenchidos.";
    case "42501":
      return "Esta conta não tem permissão para fazer isso.";
    case "P0001":
      if (erro.message?.includes("mesa_com_conta_aberta")) {
        return "Esta mesa está com a conta aberta. Feche a conta antes de desativar.";
      }
      break;
  }
  return "Não foi possível salvar agora. Confira a internet e tente de novo.";
}

/** Erro do supabase-js ou da rede, para a mensagem: null quando deu certo. */
export async function tentar(
  acao: PromiseLike<{ error: ErroDoBanco }>,
  contexto?: { repetido?: string; emUso?: string },
): Promise<string | null> {
  try {
    const { error } = await acao;
    return error ? mensagemDoErro(error, contexto) : null;
  } catch {
    return mensagemDoErro(null);
  }
}

/** Tira a coluna "ordem": a lista já vem ordenada. */
function semOrdem<T extends { ordem: number }>({ ordem, ...resto }: T): Omit<T, "ordem"> {
  void ordem;
  return resto;
}

const porOrdem = (a: { ordem: number; nome: string }, b: { ordem: number; nome: string }) =>
  a.ordem - b.ordem || a.nome.localeCompare(b.nome, "pt-BR");

/** Categorias com os produtos e os grupos de adicionais com as opções. */
export async function carregarCardapio(cliente: Cliente, lojaId: string): Promise<CardapioDoCadastro> {
  const [categorias, produtos, grupos] = await Promise.all([
    cliente.from("categorias").select("id, nome, visivel, ordem").eq("loja_id", lojaId),
    cliente
      .from("produtos")
      .select(
        "id, categoria_id, nome, descricao, preco_centavos, foto_path, visivel, esgotado, ordem, produto_grupos ( grupo_id, ordem )",
      )
      .eq("loja_id", lojaId),
    cliente
      .from("grupos_adicionais")
      .select("id, nome, minimo, maximo, opcoes_adicionais ( id, grupo_id, nome, preco_centavos, esgotado, ordem ), produto_grupos ( produto_id )")
      .eq("loja_id", lojaId),
  ]);
  if (categorias.error) throw categorias.error;
  if (produtos.error) throw produtos.error;
  if (grupos.error) throw grupos.error;

  const listaDeProdutos = [...produtos.data].sort(porOrdem).map(({ produto_grupos, ...produto }) => ({
    ...semOrdem(produto),
    grupos: [...produto_grupos].sort((a, b) => a.ordem - b.ordem).map((g) => g.grupo_id),
  }));

  return {
    categorias: [...categorias.data].sort(porOrdem).map(semOrdem).map((categoria) => ({
      ...categoria,
      produtos: listaDeProdutos.filter((p) => p.categoria_id === categoria.id),
    })),
    grupos: [...grupos.data]
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
      .map(({ opcoes_adicionais, produto_grupos, ...grupo }) => ({
        ...grupo,
        opcoes: [...opcoes_adicionais].sort(porOrdem).map(semOrdem),
        usos: produto_grupos.length,
      })),
  };
}

export async function carregarMesas(cliente: Cliente, lojaId: string): Promise<MesaDoCadastro[]> {
  const { data, error } = await cliente.from("mesas").select("id, nome, codigo, ativa, ordem").eq("loja_id", lojaId);
  if (error) throw error;
  return [...data].sort(porOrdem).map(semOrdem);
}

export async function carregarLojaDoCadastro(cliente: Cliente, lojaId: string): Promise<LojaDoCadastro> {
  const [loja, horarios] = await Promise.all([
    cliente.from("lojas").select("nome, descricao, formas_pagamento, pedidos_pausados").eq("id", lojaId).single(),
    cliente.from("horarios").select("dia_semana, abre, fecha").eq("loja_id", lojaId),
  ]);
  if (loja.error) throw loja.error;
  if (horarios.error) throw horarios.error;
  return { ...loja.data, horarios: horarios.data };
}

/** Grava a ordem de uma lista inteira (PAIN-09). */
export function reordenar(
  cliente: Cliente,
  tabela: "categorias" | "produtos" | "opcoes_adicionais" | "mesas",
  ids: string[],
) {
  return tentar(cliente.rpc("reordenar", { p_tabela: tabela, p_ids: ids }));
}
