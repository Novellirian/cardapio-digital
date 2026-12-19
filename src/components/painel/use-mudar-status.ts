"use client";

import { useCallback, useState } from "react";
import { atualizarStatus } from "@/lib/painel/consultas";
import { mensagemDoStatus, STATUS_NO_PAINEL } from "@/lib/painel/mensagens";
import type { PedidoDoPainel } from "@/lib/painel/tipos";
import { numeroDoPedido } from "@/lib/pedidos/mensagens";
import type { StatusPedido } from "@/lib/pedidos/tipos";
import { usePainel } from "./provedor-painel";

/**
 * Muda o status de um pedido pela função do banco (STAT-01 a STAT-04).
 * Se o pedido mudou em outra tela, avisa e recarrega (STAT-02).
 */
export function useMudarStatus() {
  const { cliente, aplicarStatus, recarregar, anunciar, avisar } = usePainel();
  const [pendente, setPendente] = useState<string | null>(null);

  const mudar = useCallback(
    async (pedido: Pick<PedidoDoPainel, "id" | "numero" | "status">, novo: StatusPedido, motivo?: string) => {
      if (pendente) return false;
      setPendente(pedido.id);
      const resultado = await atualizarStatus(cliente, pedido, novo, motivo);
      setPendente(null);
      if (resultado.ok) {
        aplicarStatus(pedido.id, resultado.status);
        anunciar(`Pedido ${numeroDoPedido(pedido.numero)}: ${STATUS_NO_PAINEL[resultado.status]}.`);
        void recarregar();
        return true;
      }
      avisar(mensagemDoStatus(resultado), resultado.erro === "ja_atualizado" ? "atencao" : "erro");
      void recarregar();
      return false;
    },
    [anunciar, aplicarStatus, avisar, cliente, pendente, recarregar],
  );

  return { mudar, pendente };
}
