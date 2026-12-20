import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { CHAVE_DA_SESSAO } from "./sessao";
import type { Database } from "./tipos-banco";

let cliente: SupabaseClient<Database> | null = null;

/**
 * Cliente do painel, com a sessão da equipe guardada no navegador (DT-22).
 * Usa a chave publicável: o que a equipe lê e muda é decidido pelo RLS e pelas funções do banco (DT-04).
 * Só deve ser chamado no navegador (efeitos e eventos), nunca durante a renderização no servidor.
 */
export function clienteDoNavegador(): SupabaseClient<Database> {
  if (cliente) return cliente;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chave) {
    throw new Error("Faltam NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (ver .env.example).");
  }
  cliente = createClient<Database>(url, chave, {
    auth: { storageKey: CHAVE_DA_SESSAO, detectSessionInUrl: false },
  });
  return cliente;
}
