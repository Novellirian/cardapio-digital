"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CircleCheck, Minus, Plus, ReceiptText, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SeloDemonstrativo } from "@/components/selo-demonstrativo";
import {
  QUANTIDADE_MAXIMA,
  precoDaLinha,
  precoUnitarioDaLinha,
  quantidadeDeItens,
  totalDoCarrinho,
  type LinhaCarrinho,
} from "@/lib/carrinho";
import { useCarrinho, useCarrinhoCarregado, useLinhas } from "@/lib/carrinho-store";
import { formatarPreco } from "@/lib/dinheiro";
import { numeroDoPedido } from "@/lib/pedidos/mensagens";
import { useMeusPedidosCarregados } from "@/lib/pedidos-store";
import { cn } from "@/lib/utils";
import { CarregarDoAparelho } from "./carregar-do-aparelho";
import { EnvioPedido, type ProblemaDaLinha } from "./envio-pedido";
import { FotoProduto } from "./foto-produto";

/** Carrinho da mesa: revisar itens, mudar quantidades, remover e enviar (CARR-03 a CARR-08, PED-02, PED-03). */
export function TelaCarrinho({ codigo }: { codigo: string }) {
  const carrinhoCarregado = useCarrinhoCarregado();
  const pedidosCarregados = useMeusPedidosCarregados();
  const carregado = carrinhoCarregado && pedidosCarregados;
  const linhas = useLinhas(codigo);
  const mesaNome = useCarrinho((estado) => estado.carrinhos[codigo]?.mesaNome);
  const restaurar = useCarrinho((estado) => estado.restaurar);
  const esvaziar = useCarrinho((estado) => estado.esvaziar);
  const [problemas, setProblemas] = useState<Record<string, ProblemaDaLinha>>({});
  const [enviado, setEnviado] = useState<number | null>(null);
  const [removida, setRemovida] = useState<{ linha: LinhaCarrinho; posicao: number; mesaNome: string } | null>(null);
  const voltar = `/mesa/${codigo}`;

  // O aviso de "Desfazer" some sozinho depois de alguns segundos.
  useEffect(() => {
    if (!removida) return;
    const tempo = window.setTimeout(() => setRemovida(null), 6000);
    return () => window.clearTimeout(tempo);
  }, [removida]);

  return (
    <main id="conteudo" className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 pt-4 pb-10 sm:px-6">
      <CarregarDoAparelho />
      <div className="flex items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href={voltar}>
            <ArrowLeft aria-hidden />
            Cardápio
          </Link>
        </Button>
        <SeloDemonstrativo />
      </div>

      <h1 className="titulo-letreiro mt-6 text-6xl text-creme">
        Seu <span className="acento-serifa text-brasa">pedido</span>
      </h1>
      {mesaNome ? <p className="mt-2 text-fumaca">Para a {mesaNome}</p> : null}

      {enviado !== null ? (
        <PedidoEnviado numero={enviado} pedidos={`/mesa/${codigo}/pedidos`} />
      ) : !carregado ? (
        <div className="mt-8 space-y-3" aria-busy="true" aria-label="Carregando o carrinho…">
          {[1, 2].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-carvao-2" />
          ))}
        </div>
      ) : linhas.length === 0 ? (
        <CarrinhoVazio voltar={voltar} />
      ) : (
        <>
          <ul className="mt-8 space-y-3">
            {linhas.map((linha, posicao) => (
              <LinhaDoCarrinho
                key={linha.chave}
                codigo={codigo}
                linha={linha}
                problema={problemas[linha.chave]}
                onRemovida={() => setRemovida({ linha, posicao, mesaNome: mesaNome ?? "" })}
              />
            ))}
          </ul>

          <section aria-label="Resumo e envio" className="mt-6 rounded-2xl border border-border bg-carvao-2 p-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-fumaca">
                {quantidadeDeItens(linhas) === 1 ? "1 item" : `${quantidadeDeItens(linhas)} itens`}
              </span>
              <span className="flex items-baseline gap-3">
                <span className="text-lg font-semibold text-creme">Total</span>
                <span className="font-display text-4xl font-bold text-creme tabular-nums">
                  {formatarPreco(totalDoCarrinho(linhas))}
                </span>
              </span>
            </div>
            <p className="mt-3 text-sm text-fumaca">
              Os valores são uma prévia: o valor final é conferido pela loja no envio.
            </p>
            <EnvioPedido
              codigo={codigo}
              linhas={linhas}
              onProblemas={setProblemas}
              onEnviado={(numero) => {
                setEnviado(numero);
                esvaziar(codigo);
              }}
            />
          </section>

          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Button asChild variant="outline">
              <Link href={voltar}>Adicionar mais itens</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href={`/mesa/${codigo}/pedidos`}>
                <ReceiptText aria-hidden />
                Pedidos da mesa
              </Link>
            </Button>
          </div>
        </>
      )}

      <div aria-live="polite" className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {removida ? (
          <div className="mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-border bg-carvao-3 py-2 pr-2 pl-4 shadow-2xl">
            <p className="min-w-0 flex-1 truncate text-sm text-creme">{removida.linha.nome} saiu do carrinho.</p>
            <Button
              variant="ghost"
              size="sm"
              className="text-ambar"
              onClick={() => {
                restaurar(codigo, removida.linha, removida.posicao, removida.mesaNome);
                setRemovida(null);
              }}
            >
              Desfazer
            </Button>
          </div>
        ) : null}
      </div>
    </main>
  );
}

const TEXTO_DO_PROBLEMA: Record<ProblemaDaLinha, string> = {
  indisponivel: "Indisponível",
  refazer: "Monte de novo",
};

function LinhaDoCarrinho({
  codigo,
  linha,
  problema,
  onRemovida,
}: {
  codigo: string;
  linha: LinhaCarrinho;
  problema?: ProblemaDaLinha;
  onRemovida: () => void;
}) {
  const alterar = useCarrinho((estado) => estado.alterarQuantidade);
  const remover = useCarrinho((estado) => estado.remover);

  return (
    <li className={cn("flex gap-4 rounded-2xl border bg-carvao-2 p-3", problema ? "border-destructive/70" : "border-border/70")}>
      {linha.fotoPath ? (
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-carvao-3">
          <FotoProduto caminho={linha.fotoPath} sizes="80px" />
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg leading-snug font-semibold text-creme">
            {linha.nome}
            {problema ? (
              <span className="ml-2 inline-block rounded-full bg-destructive/15 px-2 py-0.5 align-middle text-xs font-bold text-destructive">
                {TEXTO_DO_PROBLEMA[problema]}
              </span>
            ) : null}
          </h2>
          <p className="font-display text-2xl leading-none font-bold text-creme tabular-nums">
            {formatarPreco(precoDaLinha(linha))}
          </p>
        </div>
        {linha.opcoes.length > 0 ? (
          <ul className="mt-1 text-sm text-fumaca">
            {linha.opcoes.map((opcao) => (
              <li key={opcao.id}>
                {opcao.nome}
                {opcao.preco_centavos > 0 ? ` (+ ${formatarPreco(opcao.preco_centavos)})` : null}
              </li>
            ))}
          </ul>
        ) : null}
        {linha.observacao ? (
          <p className="mt-1 text-sm text-creme/85 italic">“{linha.observacao}”</p>
        ) : null}
        {linha.quantidade > 1 ? (
          <p className="mt-1 text-xs text-fumaca">{formatarPreco(precoUnitarioDaLinha(linha))} cada</p>
        ) : null}

        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex items-center rounded-full border border-border bg-carvao" role="group" aria-label={`Quantidade de ${linha.nome}`}>
            <button
              type="button"
              className="grid size-11 place-items-center rounded-full text-creme hover:bg-creme/8 disabled:opacity-35"
              onClick={() => alterar(codigo, linha.chave, linha.quantidade - 1)}
              disabled={linha.quantidade <= 1}
              aria-label="Diminuir quantidade"
            >
              <Minus className="size-4" strokeWidth={2.5} />
            </button>
            <output className="w-6 text-center font-display text-lg font-bold tabular-nums" aria-live="polite">
              {linha.quantidade}
            </output>
            <button
              type="button"
              className="grid size-11 place-items-center rounded-full text-creme hover:bg-creme/8 disabled:opacity-35"
              onClick={() => alterar(codigo, linha.chave, linha.quantidade + 1)}
              disabled={linha.quantidade >= QUANTIDADE_MAXIMA}
              aria-label="Aumentar quantidade"
            >
              <Plus className="size-4" strokeWidth={2.5} />
            </button>
          </div>
          <Button variant="ghost" size="sm" onClick={() => {
              remover(codigo, linha.chave);
              onRemovida();
            }} className="text-fumaca hover:text-creme">
            <Trash2 className="size-4" aria-hidden />
            Remover<span className="sr-only"> {linha.nome}</span>
          </Button>
        </div>
      </div>
    </li>
  );
}

function CarrinhoVazio({ voltar }: { voltar: string }) {
  return (
    <div className="mt-12 flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border px-6 py-14 text-center">
      <ShoppingBag className="size-10 text-fumaca" aria-hidden />
      <p className="text-lg text-creme">Seu carrinho está vazio.</p>
      <Button asChild>
        <Link href={voltar}>Ver o cardápio</Link>
      </Button>
    </div>
  );
}

/** Confirmação do envio, enquanto a página "Pedidos da mesa" abre (PED-10). */
function PedidoEnviado({ numero, pedidos }: { numero: number; pedidos: string }) {
  return (
    <div role="status" className="mt-12 flex flex-col items-center gap-4 rounded-3xl border border-aberto/40 bg-aberto/8 px-6 py-14 text-center">
      <CircleCheck className="size-12 text-aberto" aria-hidden />
      <p className="titulo-letreiro text-4xl text-creme">Pedido {numeroDoPedido(numero)} enviado</p>
      <p className="text-fumaca">Abrindo os pedidos da mesa…</p>
      <Button asChild variant="outline">
        <Link href={pedidos}>Ver pedidos da mesa</Link>
      </Button>
    </div>
  );
}
