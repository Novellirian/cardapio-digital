import { createClient } from "@supabase/supabase-js";
import type { Database } from "./tipos-banco";

/**
 * Cliente sem sessão, com a chave publicável, para as funções públicas do banco
 * (cardápio pela mesa, cardápio de consulta). O cliente anônimo não lê tabelas (DT-04).
 */
export function clientePublico() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chave) {
    throw new Error("Faltam NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (ver .env.example).");
  }
  return createClient<Database>(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
