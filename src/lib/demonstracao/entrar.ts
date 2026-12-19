// "Testar o painel" (DEMO-03 a DEMO-05, DEMO-10, DT-06): login anônimo e loja de teste do visitante.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/tipos-banco";

type Cliente = SupabaseClient<Database>;

export type FalhaNaEntrada =
  | "loja_expirada"
  | "demonstracao_cheia"
  | "muitas_tentativas"
  | "sem_demonstracao"
  | "falha";

/** "equipe": já há uma conta da equipe neste navegador; o painel abre com ela. */
export type ResultadoDaEntrada = { ok: true; equipe: boolean } | { ok: false; erro: FalhaNaEntrada };

type RespostaDoBanco = { ok: boolean; loja_id?: string; criada?: boolean; erro?: string };

const ERROS_CONHECIDOS: FalhaNaEntrada[] = ["loja_expirada", "demonstracao_cheia", "sem_demonstracao"];

export const MENSAGEM_DA_FALHA: Record<FalhaNaEntrada, { titulo: string; texto: string }> = {
  loja_expirada: {
    titulo: "Esta loja de teste expirou",
    texto: "As lojas de teste ficam disponíveis por 24 horas. Crie outra para continuar testando.",
  },
  demonstracao_cheia: {
    titulo: "A demonstração está cheia agora",
    texto: "Muitas pessoas estão testando ao mesmo tempo. Tente de novo mais tarde.",
  },
  muitas_tentativas: {
    titulo: "Muitas tentativas seguidas",
    texto: "Este aparelho abriu várias lojas de teste em pouco tempo. Espere alguns minutos e tente de novo.",
  },
  sem_demonstracao: {
    titulo: "Demonstração indisponível",
    texto: "Esta instalação não tem loja de demonstração.",
  },
  falha: {
    titulo: "Não foi possível abrir a demonstração",
    texto: "Confira a internet e tente de novo.",
  },
};

async function sessaoValida(cliente: Cliente) {
  const { data } = await cliente.auth.getSession();
  if (!data.session) return null;
  // A sessão guardada pode ser de um visitante que a limpeza já apagou (DEMO-09).
  const { error } = await cliente.auth.getUser();
  if (error) {
    await cliente.auth.signOut({ scope: "local" });
    return null;
  }
  return data.session;
}

async function entrar(cliente: Cliente, criarOutra: boolean): Promise<ResultadoDaEntrada> {
  const sessao = await sessaoValida(cliente);
  if (sessao && !sessao.user.is_anonymous) return { ok: true, equipe: true };

  if (!sessao) {
    const { data, error } = await cliente.auth.signInAnonymously();
    if (error || !data.session) {
      return { ok: false, erro: error?.status === 429 ? "muitas_tentativas" : "falha" };
    }
  }

  const { data, error } = await cliente.rpc("criar_loja_teste", { p_criar_outra: criarOutra });
  if (error) return { ok: false, erro: "falha" };
  const resposta = data as unknown as RespostaDoBanco;
  if (resposta.ok) return { ok: true, equipe: false };
  const erro = ERROS_CONHECIDOS.find((e) => e === resposta.erro);
  return { ok: false, erro: erro ?? "falha" };
}

// Um pedido de cada vez: o efeito pode rodar duas vezes e o visitante pode tocar de novo,
// e cada login anônimo novo criaria outro visitante.
let emAndamento: Promise<ResultadoDaEntrada> | null = null;

/** Faz o login anônimo, se preciso, e abre (ou cria) a loja de teste deste navegador. */
export function entrarNaDemonstracao(cliente: Cliente, criarOutra = false): Promise<ResultadoDaEntrada> {
  emAndamento ??= entrar(cliente, criarOutra)
    .catch((): ResultadoDaEntrada => ({ ok: false, erro: "falha" }))
    .finally(() => {
      emAndamento = null;
    });
  return emAndamento;
}
