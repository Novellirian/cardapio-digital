// Leitura dos pedidos da mesa no servidor, sempre na hora da requisição (CONTA-03, DT-09).
import { clientePublico } from "@/lib/supabase/publico";
import type { RespostaPedidosDaMesa } from "./tipos";

export async function pedidosDaMesa(codigo: string): Promise<RespostaPedidosDaMesa> {
  const { data, error } = await clientePublico().rpc("pedidos_da_mesa", { p_codigo: codigo });
  if (error) throw new Error(`Falha ao carregar os pedidos da mesa: ${error.message}`);
  return data as unknown as RespostaPedidosDaMesa;
}
