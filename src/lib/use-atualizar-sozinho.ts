"use client";

import { startTransition, useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Busca a página de novo no servidor a cada `intervaloMs` enquanto ela está visível,
 * e logo que o cliente volta para a aba ou a internet volta (CONTA-03, DT-09).
 * Sem internet, não tenta: a tela continua mostrando os últimos dados.
 */
export function useAtualizarSozinho(intervaloMs = 10_000) {
  const router = useRouter();

  useEffect(() => {
    let relogio: number | undefined;
    const atualizar = () => {
      if (navigator.onLine === false) return;
      startTransition(() => router.refresh());
    };
    const parar = () => window.clearInterval(relogio);
    const iniciar = () => {
      parar();
      relogio = window.setInterval(atualizar, intervaloMs);
    };
    const aoMudarVisibilidade = () => {
      if (document.visibilityState === "visible") {
        atualizar();
        iniciar();
      } else {
        parar();
      }
    };

    if (document.visibilityState === "visible") iniciar();
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    window.addEventListener("online", atualizar);
    return () => {
      parar();
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
      window.removeEventListener("online", atualizar);
    };
  }, [router, intervaloMs]);
}
