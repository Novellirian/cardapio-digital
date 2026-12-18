"use client";

// Pedidos que este celular enviou, por mesa, com o código secreto de cada um (PED-10, STAT-05),
// e o último nome usado, para preencher o próximo envio.
import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { VALIDADE_MS } from "./carrinho";

export type MeuPedido = { numero: number; codigo: string };

type DaMesa = {
  pedidos: MeuPedido[];
  /** Último nome informado no envio (opcional, PED-02). */
  nome: string;
  atualizadoEm: number;
};

type EstadoPedidos = {
  /** Por código da mesa. */
  mesas: Record<string, DaMesa>;
  /** Pedido que acabou de ser enviado, para o aviso na página "Pedidos da mesa" (não fica guardado). */
  recemEnviado: number | null;
  /** Mesa cuja conta acabou de ser fechada, para o aviso "Conta fechada" continuar na tela (não fica guardado). */
  contaFechada: string | null;
  registrar: (codigoMesa: string, pedido: MeuPedido, nome: string) => void;
  /** Esquece os pedidos da mesa depois que a conta fecha (CONTA-06); o nome continua. */
  esquecerPedidos: (codigoMesa: string) => void;
  limparRecemEnviado: () => void;
};

const SEM_PEDIDOS: MeuPedido[] = [];

export const useMeusPedidos = create<EstadoPedidos>()(
  persist(
    (set) => ({
      mesas: {},
      recemEnviado: null,
      contaFechada: null,
      registrar(codigoMesa, pedido, nome) {
        set((estado) => {
          const atual = estado.mesas[codigoMesa];
          const pedidos = (atual?.pedidos ?? SEM_PEDIDOS).filter((p) => p.numero !== pedido.numero);
          return {
            recemEnviado: pedido.numero,
            contaFechada: estado.contaFechada === codigoMesa ? null : estado.contaFechada,
            mesas: {
              ...estado.mesas,
              [codigoMesa]: { pedidos: [...pedidos, pedido], nome, atualizadoEm: Date.now() },
            },
          };
        });
      },
      esquecerPedidos(codigoMesa) {
        set((estado) => {
          const atual = estado.mesas[codigoMesa];
          if (!atual || atual.pedidos.length === 0) return estado;
          return {
            contaFechada: codigoMesa,
            mesas: { ...estado.mesas, [codigoMesa]: { ...atual, pedidos: SEM_PEDIDOS } },
          };
        });
      },
      limparRecemEnviado() {
        set({ recemEnviado: null });
      },
    }),
    {
      name: "brasa-pedidos",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (estado) => ({ mesas: estado.mesas }),
      skipHydration: true,
      // Depois de 12 horas sem envio, a mesa já é outra visita (mesma validade do carrinho, CARR-02).
      merge: (guardado, atual) => {
        const mesas = (guardado as Partial<EstadoPedidos> | undefined)?.mesas ?? {};
        const agora = Date.now();
        return {
          ...atual,
          mesas: Object.fromEntries(Object.entries(mesas).filter(([, m]) => agora - m.atualizadoEm <= VALIDADE_MS)),
        };
      },
    },
  ),
);

/** Pedidos que este celular enviou para a mesa (referência estável quando vazio). */
export function usePedidosDaMesaNoAparelho(codigoMesa: string): MeuPedido[] {
  return useMeusPedidos((estado) => estado.mesas[codigoMesa]?.pedidos ?? SEM_PEDIDOS);
}

function assinarHidratacao(aviso: () => void) {
  return useMeusPedidos.persist.onFinishHydration(aviso);
}

/** Verdadeiro depois que os pedidos foram lidos do aparelho. */
export function useMeusPedidosCarregados(): boolean {
  return useSyncExternalStore(
    assinarHidratacao,
    () => useMeusPedidos.persist.hasHydrated(),
    () => false,
  );
}
