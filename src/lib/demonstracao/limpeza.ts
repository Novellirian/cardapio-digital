// Limpeza diária da demonstração (DEMO-09, DT-07): o banco apaga as lojas de teste vencidas,
// os visitantes delas e os pedidos antigos da loja modelo; aqui saem as fotos dessas lojas.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/tipos-banco";

export type ResultadoDaLimpeza = {
  lojas: number;
  fotos: number;
  usuarios: number;
  contasDaLojaModelo: number;
  chamadosDaLojaModelo: number;
};

type RespostaDoBanco = {
  ok: boolean;
  lojas: string[];
  usuarios: number;
  contas_modelo: number;
  chamados_modelo: number;
};

const POR_VEZ = 1000;

/** Confere o cabeçalho que a Vercel envia no cron: "Authorization: Bearer <CRON_SECRET>". */
export function autorizado(cabecalho: string | null, segredo: string | undefined): boolean {
  if (!segredo || !cabecalho) return false;
  const esperado = `Bearer ${segredo}`;
  if (cabecalho.length !== esperado.length) return false;
  // Comparação sem atalho, para o tempo de resposta não revelar o segredo.
  let diferenca = 0;
  for (let i = 0; i < esperado.length; i++) diferenca |= cabecalho.charCodeAt(i) ^ esperado.charCodeAt(i);
  return diferenca === 0;
}

/** Remove todas as fotos da pasta de uma loja no bucket "fotos". Devolve quantas saíram. */
export async function removerFotosDaLoja(cliente: SupabaseClient<Database>, lojaId: string): Promise<number> {
  const bucket = cliente.storage.from("fotos");
  let removidas = 0;
  for (;;) {
    const { data, error } = await bucket.list(lojaId, { limit: POR_VEZ });
    if (error) throw error;
    const caminhos = data.filter((arquivo) => arquivo.id).map((arquivo) => `${lojaId}/${arquivo.name}`);
    if (caminhos.length === 0) return removidas;
    const remocao = await bucket.remove(caminhos);
    if (remocao.error) throw remocao.error;
    removidas += caminhos.length;
    if (caminhos.length < POR_VEZ) return removidas;
  }
}

export async function limparDemonstracao(cliente: SupabaseClient<Database>): Promise<ResultadoDaLimpeza> {
  const { data, error } = await cliente.rpc("limpar_demo");
  if (error) throw error;
  const resposta = data as unknown as RespostaDoBanco;
  let fotos = 0;
  for (const lojaId of resposta.lojas) fotos += await removerFotosDaLoja(cliente, lojaId);
  return {
    lojas: resposta.lojas.length,
    fotos,
    usuarios: resposta.usuarios,
    contasDaLojaModelo: resposta.contas_modelo,
    chamadosDaLojaModelo: resposta.chamados_modelo,
  };
}
