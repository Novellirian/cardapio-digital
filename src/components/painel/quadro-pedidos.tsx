"use client";

import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { COLUNAS, estaAtivo, PROXIMO_PASSO, type StatusAtivo } from "@/lib/painel/mensagens";
import type { PedidoDoPainel } from "@/lib/painel/tipos";
import { useRelogio } from "@/lib/use-relogio";
import { cn } from "@/lib/utils";
import { CartaoDoQuadro } from "./cartao-do-quadro";
import { DetalhePedido } from "./detalhe-pedido";
import { QuadroCarregando } from "./estados-painel";
import { GuiaDaLojaDeTeste } from "@/components/demonstracao/guia";
import { FaixaChamados } from "./faixa-chamados";
import { usePainel, usePainelAberto } from "./provedor-painel";
import { useMudarStatus } from "./use-mudar-status";

/**
 * Quadro de pedidos em tempo real com as colunas Recebidos, Em preparo e Prontos;
 * no celular, uma coluna por vez (PAIN-04). Chamados abertos ficam no alto.
 */
export function QuadroPedidos() {
  return usePainelAberto() ? <Quadro /> : <QuadroCarregando />;
}

function Quadro() {
  const { dados, falhou, recarregar, loja } = usePainel();
  const agora = useRelogio();
  const { mudar, pendente } = useMudarStatus();
  const [aba, setAba] = useState<StatusAtivo>("recebido");
  const [aberto, setAberto] = useState<PedidoDoPainel | null>(null);
  const titulos = useRef<Partial<Record<StatusAtivo, HTMLHeadingElement | null>>>({});
  const colunaAoFechar = useRef<StatusAtivo>("recebido");

  const avancar = useCallback(
    async (pedido: PedidoDoPainel) => {
      const status = pedido.status as StatusAtivo;
      const ok = await mudar(pedido, PROXIMO_PASSO[status].status);
      // O cartão sai da coluna: o foco fica no título dela, para continuar dali pelo teclado.
      if (ok) titulos.current[status]?.focus();
    },
    [mudar],
  );

  const abrir = useCallback(
    (pedidoId: string) => setAberto(dados?.pedidos.find((p) => p.id === pedidoId) ?? null),
    [dados],
  );

  if (!dados) {
    if (falhou) return <FalhaAoCarregar onTentarDeNovo={recarregar} />;
    return <QuadroCarregando />;
  }

  // Enquanto o detalhe está aberto, mostra a versão mais nova do pedido (ou a última conhecida).
  const pedidoAberto = aberto ? (dados.pedidos.find((p) => p.id === aberto.id) ?? aberto) : null;
  const porColuna = (status: StatusAtivo) => dados.pedidos.filter((p) => p.status === status);

  return (
    <>
      <h1 className="sr-only">Pedidos</h1>
      {loja.tipo === "teste" ? <GuiaDaLojaDeTeste /> : null}
      <FaixaChamados chamados={dados.chamados} agora={agora} />

      <div role="group" aria-label="Coluna exibida" className="mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-carvao-2 p-1 md:hidden">
        {COLUNAS.map((coluna) => {
          const quantidade = porColuna(coluna.status).length;
          return (
            <button
              key={coluna.status}
              type="button"
              aria-pressed={aba === coluna.status}
              onClick={() => setAba(coluna.status)}
              className={cn(
                "flex min-h-11 flex-col items-center justify-center rounded-xl px-1 text-sm leading-tight font-semibold",
                aba === coluna.status ? "bg-creme text-carvao" : "text-fumaca",
              )}
            >
              {coluna.titulo}
              <span className="text-xs font-bold tabular-nums">{quantidade}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 md:grid-cols-3 lg:gap-6">
        {COLUNAS.map((coluna) => {
          const pedidos = porColuna(coluna.status);
          return (
            <section
              key={coluna.status}
              aria-labelledby={`coluna-${coluna.status}`}
              className={cn("min-w-0", aba !== coluna.status && "max-md:hidden")}
            >
              <h2
                id={`coluna-${coluna.status}`}
                ref={(elemento) => {
                  titulos.current[coluna.status] = elemento;
                }}
                tabIndex={-1}
                className="mb-4 flex items-baseline gap-3 border-b border-border pb-2 outline-none max-md:sr-only"
              >
                <span className="titulo-letreiro text-3xl text-creme">{coluna.titulo}</span>
                <span className="font-display text-xl font-bold text-fumaca tabular-nums">{pedidos.length}</span>
              </h2>
              {pedidos.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-fumaca">
                  {coluna.vazio}
                </p>
              ) : (
                <ol className="space-y-4">
                  {pedidos.map((pedido) => (
                    <li key={pedido.id}>
                      <CartaoDoQuadro
                        pedido={pedido as PedidoDoPainel & { status: StatusAtivo }}
                        agora={agora}
                        pendente={pendente === pedido.id}
                        onAvancar={avancar}
                        onAbrir={abrir}
                      />
                    </li>
                  ))}
                </ol>
              )}
            </section>
          );
        })}
      </div>

      <DetalhePedido
        pedido={pedidoAberto}
        onFechar={() => {
          // Entregue sai da coluna "Prontos"; cancelado volta o foco para o começo do quadro.
          const status = pedidoAberto?.status;
          colunaAoFechar.current = status && estaAtivo(status) ? status : status === "entregue" ? "pronto" : "recebido";
          setAberto(null);
        }}
        focarAoFechar={() => titulos.current[colunaAoFechar.current]?.focus()}
      />
    </>
  );
}

export function FalhaAoCarregar({ onTentarDeNovo }: { onTentarDeNovo: () => void }) {
  return (
    <div className="rounded-2xl border border-border bg-carvao-2 px-6 py-12 text-center">
      <p className="text-lg font-semibold text-creme">Não foi possível carregar os pedidos.</p>
      <p className="mt-1 text-fumaca">Confira a internet e tente de novo.</p>
      <Button className="mt-5" onClick={onTentarDeNovo}>
        Tentar de novo
      </Button>
    </div>
  );
}
