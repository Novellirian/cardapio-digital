"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/tipos-banco";
import { usePainel } from "./provedor-painel";

type Leitor<T> = (cliente: SupabaseClient<Database>, lojaId: string) => Promise<T>;

/**
 * Lê dados da loja ao abrir a tela e de novo a cada recarregar().
 * Enquanto relê, continua mostrando os dados anteriores (sem piscar a tela).
 * `ler` precisa ser estável (uma função do módulo, não criada a cada renderização).
 */
export function useLeitura<T>(ler: Leitor<T>) {
  const { cliente, loja } = usePainel();
  const [versao, setVersao] = useState(0);
  const [estado, setEstado] = useState<{ versao: number; dados: T | null; falhou: boolean }>({
    versao: -1,
    dados: null,
    falhou: false,
  });

  useEffect(() => {
    let atual = true;
    ler(cliente, loja.id)
      .then((dados) => atual && setEstado({ versao, dados, falhou: false }))
      .catch(() => atual && setEstado((anterior) => ({ versao, dados: anterior.dados, falhou: true })));
    return () => {
      atual = false;
    };
  }, [cliente, ler, loja.id, versao]);

  // Depois de reordenar ou excluir, o foco vai para um elemento da lista nova (seletor CSS).
  const focoPendente = useRef<string | null>(null);
  useEffect(() => {
    if (!focoPendente.current || estado.versao !== versao) return;
    const alvo = document.querySelector<HTMLElement>(focoPendente.current);
    focoPendente.current = null;
    alvo?.focus();
  }, [estado, versao]);

  const recarregar = useCallback((focarDepois?: string) => {
    focoPendente.current = focarDepois ?? null;
    setVersao((v) => v + 1);
  }, []);
  return { dados: estado.dados, falhou: estado.falhou && estado.dados === null, recarregar };
}
