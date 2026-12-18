"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CircleCheck, ReceiptText, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatarPreco } from "@/lib/dinheiro";
import { anuncioDeMudancas, contaFoiFechada, numeroDoPedido } from "@/lib/pedidos/mensagens";
import type { PedidosDaMesa } from "@/lib/pedidos/tipos";
import { useMeusPedidos, useMeusPedidosCarregados, usePedidosDaMesaNoAparelho } from "@/lib/pedidos-store";
import { useAtualizarSozinho } from "@/lib/use-atualizar-sozinho";
import { Atendimento } from "./atendimento";
import { AvisoDemonstracao } from "./cabecalho-loja";
import { CarregarDoAparelho } from "./carregar-do-aparelho";
import { CartaoPedido } from "./cartao-pedido";

/**
 * "Pedidos da mesa": pedidos da conta aberta de qualquer pessoa da mesa, total, chamar o garçom
 * e pedir a conta (CONTA-03, CONTA-06, CHAM-01). Atualiza sozinha a cada 10 segundos (DT-09).
 */
export function TelaPedidos({ dados, codigo }: { dados: PedidosDaMesa; codigo: string }) {
  useAtualizarSozinho();
  const carregado = useMeusPedidosCarregados();
  const meus = usePedidosDaMesaNoAparelho(codigo);
  const recemEnviado = useMeusPedidos((estado) => estado.recemEnviado);
  const limparRecemEnviado = useMeusPedidos((estado) => estado.limparRecemEnviado);
  const esquecerPedidos = useMeusPedidos((estado) => estado.esquecerPedidos);
  const contaFechadaGuardada = useMeusPedidos((estado) => estado.contaFechada === codigo);

  // Compara com a consulta anterior: mudanças de status são anunciadas ao leitor de tela,
  // e a conta que some com a página aberta foi fechada pela equipe (CONTA-06).
  const [anterior, setAnterior] = useState(dados);
  const [anuncio, setAnuncio] = useState("");
  const [contaFechouAgora, setContaFechouAgora] = useState(false);
  if (anterior !== dados) {
    const mudancas = anuncioDeMudancas(anterior.pedidos, dados.pedidos);
    if (mudancas) setAnuncio(mudancas);
    if (anterior.conta && !dados.conta) setContaFechouAgora(true);
    setAnterior(dados);
  }

  const fechadaPeloAparelho = carregado && contaFoiFechada(meus.map((m) => m.numero), dados.pedidos);
  useEffect(() => {
    if (fechadaPeloAparelho) esquecerPedidos(codigo);
  }, [fechadaPeloAparelho, esquecerPedidos, codigo]);
  // Confirmação do envio: anunciada logo que a página abre e escondida depois de alguns segundos.
  useEffect(() => {
    if (recemEnviado === null) return;
    const anunciar = window.setTimeout(() => setAnuncio(`Pedido ${numeroDoPedido(recemEnviado)} enviado para a cozinha.`), 400);
    const esconder = window.setTimeout(limparRecemEnviado, 15_000);
    return () => {
      window.clearTimeout(anunciar);
      window.clearTimeout(esconder);
    };
  }, [recemEnviado, limparRecemEnviado]);

  const contaFechada = !dados.conta && (contaFechouAgora || fechadaPeloAparelho || contaFechadaGuardada);
  const agora = Date.parse(dados.agora);
  const codigoDe = new Map(meus.map((m) => [m.numero, m.codigo]));
  const ativos = dados.pedidos.filter((p) => p.status !== "cancelado").length;
  const temCancelado = ativos < dados.pedidos.length;
  const enviadoAgora = recemEnviado !== null && dados.pedidos.some((p) => p.numero === recemEnviado) ? recemEnviado : null;

  return (
    <>
      <CarregarDoAparelho />
      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-fumaca">
        <span className="font-semibold text-creme">{dados.mesa.nome}</span>
        <span aria-hidden>·</span>
        <span className="inline-flex items-center gap-1.5 text-sm">
          <span aria-hidden className="size-1.5 rounded-full bg-aberto motion-safe:animate-pulse" />
          Atualiza sozinho a cada 10 segundos
        </span>
      </p>

      {dados.loja.tipo === "modelo" ? <AvisoDemonstracao className="mt-5" /> : null}

      <div role="status" className="empty:hidden">
        {enviadoAgora !== null ? (
          <p className="mt-5 flex items-center gap-3 rounded-2xl border border-aberto/40 bg-aberto/8 px-4 py-3 text-creme">
            <CircleCheck className="size-6 shrink-0 text-aberto" aria-hidden />
            <span>
              <strong className="font-semibold">Pedido {numeroDoPedido(enviadoAgora)} enviado!</strong>{" "}
              <span className="text-fumaca">Acompanhe aqui o andamento.</span>
            </span>
          </p>
        ) : contaFechada ? (
          <p className="mt-5 flex items-center gap-3 rounded-2xl border border-ambar/40 bg-ambar/8 px-4 py-3 text-creme">
            <ReceiptText className="size-6 shrink-0 text-ambar" aria-hidden />
            <strong className="font-semibold">Conta fechada. Obrigado pela visita!</strong>
          </p>
        ) : null}
      </div>

      <section aria-labelledby="atendimento" className="mt-8">
        <h2 id="atendimento" className="mb-3 text-sm font-semibold tracking-[0.18em] text-fumaca uppercase">
          Precisa de algo?
        </h2>
        <Atendimento
          codigo={codigo}
          chamados={dados.chamados}
          totalDaConta={dados.conta?.total_centavos ?? null}
          formas={dados.loja.formas_pagamento}
          agora={agora}
          onAnunciar={setAnuncio}
        />
      </section>

      <section aria-labelledby="conta" className="mt-10">
        <h2 id="conta" className="text-sm font-semibold tracking-[0.18em] text-fumaca uppercase">
          Conta da mesa
        </h2>
        {dados.conta ? (
          <>
            <div className="mt-3 flex items-end justify-between gap-4 rounded-2xl border border-border bg-carvao-2 px-5 py-4">
              <div>
                <p className="text-lg font-semibold text-creme">Total</p>
                <p className="text-sm text-fumaca">
                  {ativos === 1 ? "1 pedido" : `${ativos} pedidos`}
                  {temCancelado ? " · cancelados não entram" : null}
                </p>
              </div>
              <p className="font-display text-4xl font-bold text-creme tabular-nums">
                {formatarPreco(dados.conta.total_centavos)}
              </p>
            </div>
            <ul className="mt-5 space-y-5">
              {dados.pedidos.map((pedido) => (
                <li key={pedido.numero}>
                  <CartaoPedido
                    pedido={pedido}
                    agora={agora}
                    codigoCliente={codigoDe.get(pedido.numero) ?? null}
                    onAnunciar={setAnuncio}
                  />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="mt-3 flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border px-6 py-12 text-center">
            <UtensilsCrossed className="size-10 text-fumaca" aria-hidden />
            <p className="text-lg text-creme">Nenhum pedido nesta mesa ainda.</p>
            <Button asChild>
              <Link href={`/mesa/${codigo}`}>Ver o cardápio</Link>
            </Button>
          </div>
        )}
      </section>

      <p aria-live="polite" className="sr-only">
        {anuncio}
      </p>
    </>
  );
}
