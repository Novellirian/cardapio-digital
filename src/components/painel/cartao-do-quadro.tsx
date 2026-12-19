"use client";

import { memo } from "react";
import { ArrowRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { estaAtrasado, PROXIMO_PASSO, type StatusAtivo } from "@/lib/painel/mensagens";
import type { PedidoDoPainel } from "@/lib/painel/tipos";
import { numeroDoPedido, textoHaQuanto } from "@/lib/pedidos/mensagens";
import { cn } from "@/lib/utils";

type Props = {
  pedido: PedidoDoPainel & { status: StatusAtivo };
  agora: number;
  pendente: boolean;
  onAvancar: (pedido: PedidoDoPainel) => void;
  onAbrir: (pedidoId: string) => void;
};

/** Comanda no quadro: mesa, número, nome, tempo desde o envio e itens (PAIN-04, STAT-08). */
export const CartaoDoQuadro = memo(function CartaoDoQuadro({ pedido, agora, pendente, onAvancar, onAbrir }: Props) {
  const atrasado = agora > 0 && estaAtrasado(pedido, agora);
  const passo = PROXIMO_PASSO[pedido.status];
  const numero = numeroDoPedido(pedido.numero);
  const id = `cartao-${pedido.id}`;
  const desde = agora > 0 ? agora - Date.parse(pedido.criado_em) : 0;

  return (
    <article
      aria-labelledby={id}
      className={cn(
        "entrada relative rounded-2xl bg-creme px-4 pt-5 pb-4 text-carvao shadow-[0_20px_40px_-28px_rgb(0_0_0/0.9)]",
        "before:absolute before:inset-x-3 before:top-0 before:h-2 before:bg-[radial-gradient(circle_at_6px_0,var(--background)_4.5px,transparent_5px)] before:bg-[length:12px_8px] before:bg-repeat-x",
        atrasado && "outline-3 outline-offset-2 outline-brasa",
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <h3 id={id} className="titulo-letreiro text-[2rem] leading-none">
          {pedido.mesa}
          <span className="sr-only">, pedido {numero}</span>
        </h3>
        <span aria-hidden className="pt-1 font-display text-lg font-bold text-carvao/70 tabular-nums">
          {numero}
        </span>
      </header>
      <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-carvao/75">
        {pedido.cliente_nome ? <strong className="font-semibold text-carvao">{pedido.cliente_nome}</strong> : null}
        {pedido.cliente_nome ? <span aria-hidden>·</span> : null}
        <span>{textoHaQuanto(desde)}</span>
        {atrasado ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#9a3412] px-2 py-0.5 text-xs font-bold text-creme">
            <Clock aria-hidden className="size-3.5" />
            Esperando confirmação
          </span>
        ) : null}
      </p>

      <ul className="mt-3 space-y-2 border-t border-dashed border-carvao/25 pt-3">
        {pedido.itens.map((item, i) => (
          <li key={i} className="leading-snug">
            <span className="font-semibold">
              <span className="tabular-nums">{item.quantidade}×</span> {item.nome}
            </span>
            {item.opcoes.length > 0 ? <span className="block text-sm text-carvao/70">{item.opcoes.join(" · ")}</span> : null}
            {item.observacao ? (
              <span className="mt-0.5 block text-sm font-medium text-[#9a3412]">“{item.observacao}”</span>
            ) : null}
          </li>
        ))}
      </ul>
      {pedido.observacao ? (
        <p className="mt-3 rounded-lg bg-carvao/6 px-3 py-2 text-sm">
          <span className="font-semibold">Observação:</span> {pedido.observacao}
        </p>
      ) : null}

      <footer className="mt-4 flex flex-wrap items-center gap-2 border-t border-dashed border-carvao/25 pt-3">
        <Button
          size="sm"
          className={cn(
            "min-h-11 flex-1 shadow-none",
            pedido.status !== "recebido" && "bg-carvao text-creme hover:bg-carvao/85",
          )}
          aria-disabled={pendente}
          aria-describedby={id}
          onClick={() => !pendente && onAvancar(pedido)}
        >
          {pendente ? "Salvando…" : passo.acao}
          {pendente ? null : <ArrowRight aria-hidden className="size-4" />}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="min-h-11 text-carvao underline decoration-carvao/30 underline-offset-4 hover:bg-carvao/6"
          aria-describedby={id}
          onClick={() => onAbrir(pedido.id)}
        >
          Detalhes
        </Button>
      </footer>
    </article>
  );
});
