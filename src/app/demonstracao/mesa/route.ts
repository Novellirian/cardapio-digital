import { NextResponse } from "next/server";
import { mesaDeDemonstracao } from "@/lib/cardapio/carregar";

/**
 * "Abrir o cardápio como cliente" (DEMO-01): leva à primeira mesa da loja modelo.
 * Sem loja modelo (instalação real), leva ao cardápio de consulta.
 */
export async function GET(request: Request) {
  const codigo = await mesaDeDemonstracao();
  const destino = codigo ? `/mesa/${encodeURIComponent(codigo)}` : "/cardapio";
  return NextResponse.redirect(new URL(destino, request.url), 307);
}
