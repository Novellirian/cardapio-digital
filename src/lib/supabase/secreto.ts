import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./tipos-banco";

/**
 * Cliente com a chave secreta (ignora o RLS). Só existe no servidor e só é usado pela rota de
 * limpeza da demonstração (regra técnica 7, DT-07).
 */
export function clienteSecreto() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!url || !chave) throw new Error("Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY (ver .env.example).");
  return createClient<Database>(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
