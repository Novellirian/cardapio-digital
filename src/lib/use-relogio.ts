import { useSyncExternalStore } from "react";

// Um relógio só para a página toda: um intervalo, não um por cartão.
const PASSO = 15_000;
let agora = Date.now();
let intervalo: ReturnType<typeof setInterval> | undefined;
const ouvintes = new Set<() => void>();

function avisar() {
  agora = Date.now();
  for (const ouvinte of ouvintes) ouvinte();
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  if (ouvintes.size === 1) {
    agora = Date.now();
    intervalo = setInterval(avisar, PASSO);
    document.addEventListener("visibilitychange", avisar);
  }
  return () => {
    ouvintes.delete(ouvinte);
    if (ouvintes.size === 0) {
      clearInterval(intervalo);
      document.removeEventListener("visibilitychange", avisar);
    }
  };
}

/** Hora atual em milissegundos, atualizada a cada 15 segundos (tempo desde o pedido, STAT-08, CONTA-08). */
export function useRelogio(): number {
  return useSyncExternalStore(
    assinar,
    () => agora,
    () => 0,
  );
}
