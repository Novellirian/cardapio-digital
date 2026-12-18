// Leitura do cardápio no servidor, sempre na hora da requisição:
// a situação da loja (aberta, pausada) não pode vir de cache (DT-01).
import { clientePublico } from "@/lib/supabase/publico";
import type { RespostaCardapio } from "./tipos";

export async function cardapioDaMesa(codigo: string): Promise<RespostaCardapio> {
  const { data, error } = await clientePublico().rpc("cardapio_da_mesa", { p_codigo: codigo });
  if (error) throw new Error(`Falha ao carregar o cardápio da mesa: ${error.message}`);
  return data as unknown as RespostaCardapio;
}

export async function cardapioPrincipal(): Promise<RespostaCardapio> {
  const { data, error } = await clientePublico().rpc("cardapio_principal");
  if (error) throw new Error(`Falha ao carregar o cardápio: ${error.message}`);
  return data as unknown as RespostaCardapio;
}

export async function mesaDeDemonstracao(): Promise<string | null> {
  const { data, error } = await clientePublico().rpc("mesa_de_demonstracao");
  if (error) throw new Error(`Falha ao buscar a mesa de demonstração: ${error.message}`);
  return data;
}
