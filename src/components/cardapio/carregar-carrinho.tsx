"use client";

import { useEffect } from "react";
import { useCarrinho } from "@/lib/carrinho-store";

/**
 * Lê o carrinho guardado no aparelho depois que a página carrega (DT-12)
 * e acompanha mudanças feitas em outra aba.
 */
export function CarregarCarrinho() {
  useEffect(() => {
    void useCarrinho.persist.rehydrate();
    const aoMudarEmOutraAba = (evento: StorageEvent) => {
      if (evento.key === useCarrinho.persist.getOptions().name) void useCarrinho.persist.rehydrate();
    };
    window.addEventListener("storage", aoMudarEmOutraAba);
    return () => window.removeEventListener("storage", aoMudarEmOutraAba);
  }, []);
  return null;
}
