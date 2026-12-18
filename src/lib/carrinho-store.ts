"use client";

// Carrinho guardado no próprio celular, um por mesa (CARR-01, CARR-02, DT-12).
import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { gerarChave } from "./chave";
import {
  adicionarLinha,
  alterarQuantidade,
  aplicarPrecos,
  descartarVencidos,
  removerLinha,
  type Carrinho,
  type LinhaCarrinho,
  type NovaLinha,
  type ResultadoAdicao,
} from "./carrinho";
import type { PrecoAtual } from "./pedidos/tipos";

type EstadoCarrinho = {
  /** Carrinhos por código da mesa. */
  carrinhos: Record<string, Carrinho>;
  adicionar: (codigo: string, mesaNome: string, linha: NovaLinha) => ResultadoAdicao["tipo"];
  alterarQuantidade: (codigo: string, chave: string, quantidade: number) => void;
  remover: (codigo: string, chave: string) => void;
  esvaziar: (codigo: string) => void;
  /** Desfaz uma remoção, devolvendo a linha à mesma posição. */
  restaurar: (codigo: string, linha: LinhaCarrinho, posicao: number, mesaNome: string) => void;
  /** Chave do envio (PED-07): a mesma enquanto o carrinho não muda. */
  chaveDeEnvio: (codigo: string) => string;
  /** Troca os preços pelos atuais da loja, quando o envio foi recusado por mudança de preço (PED-03). */
  atualizarPrecos: (codigo: string, precos: PrecoAtual[]) => void;
};

const SEM_LINHAS: LinhaCarrinho[] = [];

export const useCarrinho = create<EstadoCarrinho>()(
  persist(
    (set, get) => {
      // Toda mudança nas linhas grava um carrinho novo, sem a chave de envio anterior.
      function gravar(codigo: string, linhas: LinhaCarrinho[], mesaNome?: string) {
        set((estado) => {
          const atual = estado.carrinhos[codigo];
          const carrinhos = { ...estado.carrinhos };
          if (linhas.length === 0) {
            delete carrinhos[codigo];
          } else {
            carrinhos[codigo] = {
              mesaNome: mesaNome ?? atual?.mesaNome ?? "",
              linhas,
              atualizadoEm: Date.now(),
            };
          }
          return { carrinhos };
        });
      }

      return {
        carrinhos: {},
        adicionar(codigo, mesaNome, linha) {
          const resultado = adicionarLinha(get().carrinhos[codigo]?.linhas ?? SEM_LINHAS, linha);
          if (resultado.tipo === "adicionada" || resultado.tipo === "somada") {
            gravar(codigo, resultado.linhas, mesaNome);
          }
          return resultado.tipo;
        },
        alterarQuantidade(codigo, chave, quantidade) {
          const linhas = get().carrinhos[codigo]?.linhas ?? SEM_LINHAS;
          gravar(codigo, alterarQuantidade(linhas, chave, quantidade));
        },
        remover(codigo, chave) {
          gravar(codigo, removerLinha(get().carrinhos[codigo]?.linhas ?? SEM_LINHAS, chave));
        },
        esvaziar(codigo) {
          gravar(codigo, SEM_LINHAS);
        },
        restaurar(codigo, linha, posicao, mesaNome) {
          const linhas = get().carrinhos[codigo]?.linhas ?? SEM_LINHAS;
          if (linhas.some((l) => l.chave === linha.chave)) return;
          gravar(codigo, linhas.toSpliced(posicao, 0, linha), mesaNome);
        },
        chaveDeEnvio(codigo) {
          const atual = get().carrinhos[codigo];
          if (!atual) return gerarChave();
          if (atual.chaveEnvio) return atual.chaveEnvio;
          const chaveEnvio = gerarChave();
          set((estado) => ({ carrinhos: { ...estado.carrinhos, [codigo]: { ...atual, chaveEnvio } } }));
          return chaveEnvio;
        },
        atualizarPrecos(codigo, precos) {
          gravar(codigo, aplicarPrecos(get().carrinhos[codigo]?.linhas ?? SEM_LINHAS, precos));
        },
      };
    },
    {
      name: "brasa-carrinho",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (estado) => ({ carrinhos: estado.carrinhos }),
      // O carrinho só existe no navegador: a página carrega vazia e lê o aparelho depois (DT-12).
      skipHydration: true,
      merge: (guardado, atual) => {
        const carrinhos = (guardado as Partial<EstadoCarrinho> | undefined)?.carrinhos ?? {};
        return { ...atual, carrinhos: descartarVencidos(carrinhos, Date.now()) };
      },
    },
  ),
);

/** Linhas do carrinho de uma mesa (referência estável quando vazio). */
export function useLinhas(codigo: string): LinhaCarrinho[] {
  return useCarrinho((estado) => estado.carrinhos[codigo]?.linhas ?? SEM_LINHAS);
}

function assinarHidratacao(aviso: () => void) {
  return useCarrinho.persist.onFinishHydration(aviso);
}

/** Verdadeiro depois que o carrinho foi lido do aparelho. */
export function useCarrinhoCarregado(): boolean {
  return useSyncExternalStore(
    assinarHidratacao,
    () => useCarrinho.persist.hasHydrated(),
    () => false,
  );
}
