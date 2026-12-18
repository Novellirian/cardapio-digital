"use client";

import { useRef, useState, useTransition, type MouseEvent, type RefObject } from "react";
import { AlertDialog } from "radix-ui";
import { cancelarPedido } from "@/app/mesa/[codigo]/acoes";
import { Button } from "@/components/ui/button";
import { formatarPreco } from "@/lib/dinheiro";
import {
  ETAPAS,
  mensagemDoCancelamento,
  numeroDoPedido,
  textoDoStatusDoPedido,
  textoHaQuanto,
} from "@/lib/pedidos/mensagens";
import type { PedidoDaMesa, ResultadoCancelamento, StatusPedido } from "@/lib/pedidos/tipos";
import { cn } from "@/lib/utils";

type Props = {
  pedido: PedidoDaMesa;
  /** Hora do servidor, em milissegundos. */
  agora: number;
  /** Código secreto, quando o pedido foi enviado por este celular (STAT-05). */
  codigoCliente: string | null;
  onAnunciar: (texto: string) => void;
};

// Cores do selo de status sobre o papel creme (contraste AA com o texto creme).
const COR_DO_STATUS: Record<StatusPedido, string> = {
  recebido: "bg-carvao text-creme",
  em_preparo: "bg-[#9a3412] text-creme",
  pronto: "bg-[#3f6212] text-creme",
  entregue: "border border-carvao/30 text-carvao",
  cancelado: "bg-[#7f1d1d] text-creme",
};

/**
 * Pedido da mesa como uma comanda de papel: número, status com as etapas, itens e total
 * (CONTA-03, STAT-07). Quem enviou pode cancelar enquanto está "Recebido" (STAT-05).
 */
export function CartaoPedido({ pedido, agora, codigoCliente, onAnunciar }: Props) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const cancelado = pedido.status === "cancelado";
  const etapa = ETAPAS.findIndex((e) => e.status === pedido.status);
  const numero = numeroDoPedido(pedido.numero);

  return (
    <article
      aria-labelledby={`pedido-${pedido.numero}`}
      className={cn(
        "relative rounded-2xl bg-creme px-5 pt-6 pb-5 text-carvao shadow-[0_24px_50px_-30px_rgb(0_0_0/0.9)]",
        // Picote de comanda na borda de cima.
        "before:absolute before:inset-x-3 before:top-0 before:h-2 before:bg-[radial-gradient(circle_at_6px_0,var(--background)_4.5px,transparent_5px)] before:bg-[length:12px_8px] before:bg-repeat-x",
        cancelado && "bg-creme/75",
      )}
    >
      <header>
        <h3 id={`pedido-${pedido.numero}`} ref={titulo} tabIndex={-1} className="titulo-letreiro text-3xl leading-none outline-none">
          Pedido {numero}
        </h3>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-carvao/70">
          <span>
            {textoHaQuanto(agora - Date.parse(pedido.criado_em))}
            {pedido.cliente_nome ? (
              <>
                {" · "}para <strong className="font-semibold text-carvao">{pedido.cliente_nome}</strong>
              </>
            ) : null}
          </span>
          {codigoCliente ? (
            <span className="rounded-full border border-dashed border-carvao/40 px-2 py-0.5 text-xs font-semibold text-carvao/80">
              Enviado por você
            </span>
          ) : null}
        </p>
      </header>

      <div className="mt-4">
        <p className={cn("inline-block rounded-full px-3 py-1 text-sm font-bold", COR_DO_STATUS[pedido.status])}>
          {textoDoStatusDoPedido(pedido)}
        </p>
        {cancelado ? null : (
          <ol className="mt-3 grid grid-cols-4 gap-1.5" aria-label={`Etapa ${etapa + 1} de ${ETAPAS.length}`}>
            {ETAPAS.map((e, i) => (
              <li key={e.status} className="min-w-0">
                <span
                  aria-hidden
                  className={cn(
                    "block h-1.5 rounded-full",
                    i <= etapa ? "bg-[#c2410c]" : "bg-carvao/15",
                    i === etapa && pedido.status === "pronto" && "motion-safe:animate-pulse",
                  )}
                />
                <span className={cn("mt-1 block truncate text-[0.7rem] font-medium", i <= etapa ? "text-carvao" : "text-carvao/55")}>
                  {e.nome}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <ul className="mt-4 space-y-2.5 border-t border-dashed border-carvao/25 pt-4">
        {pedido.itens.map((item, i) => (
          <li key={i} className="flex justify-between gap-3">
            <span className="min-w-0">
              <span className="font-semibold">
                {item.quantidade}× {item.nome}
              </span>
              {item.opcoes.length > 0 ? (
                <span className="block text-sm text-carvao/70">{item.opcoes.join(" · ")}</span>
              ) : null}
              {item.observacao ? <span className="block text-sm text-carvao/70 italic">“{item.observacao}”</span> : null}
            </span>
            <span className="shrink-0 tabular-nums">{formatarPreco(item.total_centavos)}</span>
          </li>
        ))}
      </ul>
      {pedido.observacao ? (
        <p className="mt-3 rounded-lg bg-carvao/6 px-3 py-2 text-sm">
          <span className="font-semibold">Observação:</span> {pedido.observacao}
        </p>
      ) : null}

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-carvao/25 pt-4">
        {codigoCliente && pedido.status === "recebido" ? (
          <CancelarPedido numero={numero} codigoCliente={codigoCliente} titulo={titulo} onAnunciar={onAnunciar} />
        ) : (
          <span />
        )}
        <span className={cn("font-display text-3xl font-bold tabular-nums", cancelado && "text-carvao/55 line-through")}>
          {formatarPreco(pedido.total_centavos)}
        </span>
      </footer>
    </article>
  );
}

function CancelarPedido({
  numero,
  codigoCliente,
  titulo,
  onAnunciar,
}: {
  numero: string;
  codigoCliente: string;
  titulo: RefObject<HTMLHeadingElement | null>;
  onAnunciar: (texto: string) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [cancelando, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const cancelou = useRef(false);

  function confirmar(evento: MouseEvent) {
    evento.preventDefault();
    if (cancelando) return;
    iniciar(async () => {
      let resultado: ResultadoCancelamento;
      try {
        resultado = await cancelarPedido(codigoCliente);
      } catch {
        resultado = { ok: false, erro: "falha" };
      }
      cancelou.current = resultado.ok;
      setAberto(false);
      if (resultado.ok) {
        setErro(null);
        onAnunciar(`Pedido ${numero} cancelado.`);
        // O botão de cancelar some com o pedido cancelado: o foco vai para o título do pedido.
        window.setTimeout(() => titulo.current?.focus(), 0);
      } else {
        setErro(mensagemDoCancelamento(resultado.erro));
      }
    });
  }

  return (
    <div className="min-w-0">
      <AlertDialog.Root open={aberto} onOpenChange={(abrir) => !cancelando && setAberto(abrir)}>
        <AlertDialog.Trigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 text-[#9a3412] underline decoration-[#9a3412]/40 underline-offset-4 hover:bg-carvao/6 hover:decoration-[#9a3412]"
          >
            Cancelar pedido
          </Button>
        </AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/70 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <AlertDialog.Content
            className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-md -translate-y-1/2 rounded-3xl border border-border bg-carvao-2 p-6 shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
            onCloseAutoFocus={(evento) => {
              if (cancelou.current) {
                evento.preventDefault();
                titulo.current?.focus();
              }
            }}
          >
            <AlertDialog.Title className="titulo-letreiro text-4xl text-creme">Cancelar o pedido {numero}?</AlertDialog.Title>
            <AlertDialog.Description className="mt-3 text-pretty text-fumaca">
              A cozinha ainda não começou a preparar. Depois de cancelado, o pedido não volta: se mudar de ideia,
              faça um novo pedido.
            </AlertDialog.Description>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <AlertDialog.Cancel asChild>
                <Button variant="outline" aria-disabled={cancelando}>
                  Voltar
                </Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <Button onClick={confirmar} aria-disabled={cancelando}>
                  {cancelando ? "Cancelando…" : "Sim, cancelar"}
                </Button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
      <p role="alert" className="text-sm font-medium text-[#9a3412] empty:hidden">
        {erro}
      </p>
    </div>
  );
}
