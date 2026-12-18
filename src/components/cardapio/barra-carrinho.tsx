"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { quantidadeDeItens, totalDoCarrinho } from "@/lib/carrinho";
import { useCarrinhoCarregado, useLinhas } from "@/lib/carrinho-store";
import { formatarPreco } from "@/lib/dinheiro";

/** Barra fixa com o resumo do carrinho, que leva à tela do carrinho. */
export function BarraCarrinho({ codigo }: { codigo: string }) {
  const carregado = useCarrinhoCarregado();
  const linhas = useLinhas(codigo);
  const itens = quantidadeDeItens(linhas);

  if (!carregado || itens === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-carvao via-carvao/80 to-transparent px-4 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <Link
        key={itens}
        href={`/mesa/${codigo}/carrinho`}
        className="pointer-events-auto mx-auto flex min-h-15 max-w-xl animate-[pulsar_0.45s_var(--ease-brasa)] items-center gap-3 rounded-full bg-brasa py-2 pr-6 pl-2 text-primary-foreground shadow-[0_18px_40px_-14px_var(--primary)] transition-colors hover:bg-[#ff7d45]"
      >
        <span className="relative grid size-11 place-items-center rounded-full bg-carvao text-creme">
          <ShoppingBag className="size-5" aria-hidden />
          <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-ambar px-1 text-xs font-bold text-carvao tabular-nums">
            {itens}
          </span>
        </span>
        <span className="flex-1 text-base font-bold">
          Ver carrinho
          <span className="sr-only">, {itens === 1 ? "1 item" : `${itens} itens`}</span>
        </span>
        <span className="font-display text-2xl font-bold tabular-nums">{formatarPreco(totalDoCarrinho(linhas))}</span>
      </Link>
    </div>
  );
}
