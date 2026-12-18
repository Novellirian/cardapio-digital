"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Categoria, Produto } from "@/lib/cardapio/tipos";
import type { NovaLinha } from "@/lib/carrinho";
import { useCarrinho } from "@/lib/carrinho-store";
import { BarraCarrinho } from "./barra-carrinho";
import { CarregarDoAparelho } from "./carregar-do-aparelho";
import { CartaoProduto } from "./cartao-produto";
import type { ModoCardapio } from "./dialogo-produto";
import { NavCategorias, idDaCategoria } from "./nav-categorias";

// A janela do produto só é baixada quando o navegador fica livre (ou no primeiro toque),
// para não pesar na abertura do cardápio.
const carregarDialogo = () => import("./dialogo-produto");
const DialogoProduto = dynamic(() => carregarDialogo().then((m) => m.DialogoProduto));

type Props = {
  categorias: Categoria[];
  modo: ModoCardapio;
  /** Código e nome da mesa, quando o cardápio foi aberto pelo QR code. */
  mesa: { codigo: string; nome: string } | null;
};

/** Parte interativa do cardápio: menu de categorias, produtos, janela do produto e carrinho. */
export function CardapioCliente({ categorias, modo, mesa }: Props) {
  const [produto, setProduto] = useState<Produto | null>(null);
  const [aberto, setAberto] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const adicionarAoCarrinho = useCarrinho((estado) => estado.adicionar);
  const gatilho = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const ocioso = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 1500));
    ocioso(() => void carregarDialogo());
  }, []);

  const abrir = useCallback((p: Produto) => {
    gatilho.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setProduto(p);
    setAberto(true);
  }, []);

  function adicionar(linha: NovaLinha) {
    if (!mesa) return "limite_linhas" as const;
    const resultado = adicionarAoCarrinho(mesa.codigo, mesa.nome, linha);
    if (resultado === "adicionada" || resultado === "somada") {
      setAberto(false);
      setAnuncio(`${linha.quantidade} × ${linha.nome} no carrinho.`);
    }
    return resultado;
  }

  return (
    <>
      {mesa ? <CarregarDoAparelho /> : null}
      <NavCategorias categorias={categorias} />

      <div className="mx-auto max-w-5xl px-4 pt-8 pb-32 sm:px-7">
        {categorias.map((categoria, indice) => (
          <section
            key={categoria.id}
            id={idDaCategoria(categoria.id)}
            aria-labelledby={`titulo-${categoria.id}`}
            className="scroll-mt-20 pb-10"
          >
            <div className="mb-4 flex items-end gap-3 px-1">
              <span className="acento-serifa pb-1 text-2xl text-ambar" aria-hidden>
                {String(indice + 1).padStart(2, "0")}
              </span>
              <h2 id={`titulo-${categoria.id}`} className="titulo-letreiro min-w-0 text-[clamp(2rem,9.5vw,3.75rem)] break-words text-creme">
                {categoria.nome}
              </h2>
              <span aria-hidden className="mb-3 h-px flex-1 bg-gradient-to-r from-border to-transparent" />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {categoria.produtos.map((p) => (
                <CartaoProduto key={p.id} produto={p} onAbrir={abrir} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {produto ? (
        <DialogoProduto
          produto={produto}
          aberto={aberto}
          modo={modo}
          onFechar={() => setAberto(false)}
          gatilho={gatilho}
          onAdicionar={adicionar}
        />
      ) : null}

      {mesa ? <BarraCarrinho codigo={mesa.codigo} /> : null}
      <p className="sr-only" aria-live="polite">
        {anuncio}
      </p>
    </>
  );
}
