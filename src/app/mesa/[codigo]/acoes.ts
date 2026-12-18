"use server";

// Ações do cliente na mesa: enviar pedido, cancelar o próprio pedido e chamar a equipe.
// Cada uma confere o formato (DT-14) e chama a função do banco, que valida tudo de novo (DT-05).
import { refresh } from "next/cache";
import { esquemaChamado, esquemaCodigo, esquemaEnvio } from "@/lib/pedidos/esquemas";
import type { ResultadoCancelamento, ResultadoChamado, ResultadoEnvio } from "@/lib/pedidos/tipos";
import { clientePublico } from "@/lib/supabase/publico";

function codigoValido(codigo: unknown): string | null {
  const resultado = esquemaCodigo.safeParse(codigo);
  if (!resultado.success) return null;
  try {
    return decodeURIComponent(resultado.data);
  } catch {
    return null;
  }
}

/** Envia o carrinho como pedido (PED-01 a PED-11). */
export async function enviarPedido(codigoMesa: string, envio: unknown): Promise<ResultadoEnvio> {
  const codigo = codigoValido(codigoMesa);
  const dados = esquemaEnvio.safeParse(envio);
  if (!codigo || !dados.success) return { ok: false, erro: "pedido_invalido" };

  const { data, error } = await clientePublico().rpc("criar_pedido", {
    p_codigo_mesa: codigo,
    p_chave: dados.data.chave,
    p_itens: dados.data.itens,
    p_total_esperado: dados.data.totalEsperado,
    p_nome: dados.data.nome || undefined,
    p_observacao: dados.data.observacao || undefined,
  });
  if (error) {
    console.error("criar_pedido falhou:", error.message);
    return { ok: false, erro: "falha" };
  }
  return data as unknown as ResultadoEnvio;
}

/** Cancela um pedido enviado por este celular, enquanto está "Recebido" (STAT-05). */
export async function cancelarPedido(codigoCliente: string): Promise<ResultadoCancelamento> {
  const codigo = esquemaCodigo.safeParse(codigoCliente);
  if (!codigo.success) return { ok: false, erro: "pedido_nao_encontrado" };

  const { data, error } = await clientePublico().rpc("cancelar_pedido_cliente", {
    p_codigo_cliente: codigo.data,
  });
  if (error) {
    console.error("cancelar_pedido_cliente falhou:", error.message);
    return { ok: false, erro: "falha" };
  }
  // A página "Pedidos da mesa" volta já atualizada na mesma resposta.
  refresh();
  return data as unknown as ResultadoCancelamento;
}

/** Chama o garçom ou pede a conta (CHAM-01 a CHAM-04). */
export async function chamarEquipe(codigoMesa: string, pedido: unknown): Promise<ResultadoChamado> {
  const codigo = codigoValido(codigoMesa);
  const dados = esquemaChamado.safeParse(pedido);
  if (!codigo || !dados.success) return { ok: false, erro: "pedido_invalido" };

  const { data, error } = await clientePublico().rpc("chamar", {
    p_codigo_mesa: codigo,
    p_tipo: dados.data.tipo,
    p_forma_pagamento: dados.data.forma ?? undefined,
    p_troco_para_centavos: dados.data.trocoPara ?? undefined,
  });
  if (error) {
    console.error("chamar falhou:", error.message);
    return { ok: false, erro: "falha" };
  }
  refresh();
  return data as unknown as ResultadoChamado;
}
