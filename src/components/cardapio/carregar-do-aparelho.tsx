"use client";

import { useEffect } from "react";
import { useCarrinho } from "@/lib/carrinho-store";
import { useMeusPedidos } from "@/lib/pedidos-store";

const LOJAS = [useCarrinho, useMeusPedidos] as const;

/**
 * Lê o carrinho e os pedidos guardados no aparelho depois que a página carrega (DT-12)
 * e acompanha mudanças feitas em outra aba.
 */
export function CarregarDoAparelho() {
  useEffect(() => {
    for (const loja of LOJAS) void loja.persist.rehydrate();
    const aoMudarEmOutraAba = (evento: StorageEvent) => {
      for (const loja of LOJAS) {
        if (evento.key === loja.persist.getOptions().name) void loja.persist.rehydrate();
      }
    };
    window.addEventListener("storage", aoMudarEmOutraAba);
    return () => window.removeEventListener("storage", aoMudarEmOutraAba);
  }, []);
  return null;
}
