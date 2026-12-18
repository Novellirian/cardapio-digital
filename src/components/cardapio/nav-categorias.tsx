"use client";

import { useEffect, useRef, useState } from "react";
import type { Categoria } from "@/lib/cardapio/tipos";
import { cn } from "@/lib/utils";

export function idDaCategoria(id: string) {
  return `categoria-${id}`;
}

/**
 * Menu de categorias fixo no topo (CARD-02): acompanha a rolagem e marca a categoria visível.
 * São links comuns para as seções, então funcionam no teclado e sem JavaScript.
 */
export function NavCategorias({ categorias }: { categorias: Pick<Categoria, "id" | "nome">[] }) {
  const [ativa, setAtiva] = useState(categorias[0]?.id ?? "");
  const lista = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const secoes = categorias
      .map((c) => document.getElementById(idDaCategoria(c.id)))
      .filter((s): s is HTMLElement => s !== null);

    const observador = new IntersectionObserver(
      (entradas) => {
        const visivel = entradas
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visivel) setAtiva(visivel.target.id.replace("categoria-", ""));
      },
      // Considera "atual" a seção que cruza a faixa logo abaixo do menu.
      { rootMargin: "-80px 0px -65% 0px" },
    );
    secoes.forEach((s) => observador.observe(s));
    return () => observador.disconnect();
  }, [categorias]);

  // Mantém o item ativo à vista quando o menu rola na horizontal.
  useEffect(() => {
    const item = lista.current?.querySelector<HTMLElement>(`[data-categoria="${ativa}"]`);
    if (!item || !lista.current) return;
    const { offsetLeft, offsetWidth } = item;
    const { scrollLeft, clientWidth } = lista.current;
    if (offsetLeft < scrollLeft || offsetLeft + offsetWidth > scrollLeft + clientWidth) {
      const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      lista.current.scrollTo({ left: offsetLeft - 20, behavior: reduzir ? "auto" : "smooth" });
    }
  }, [ativa]);

  return (
    <nav
      aria-label="Categorias do cardápio"
      className="sticky top-0 z-30 border-y border-border/70 bg-carvao/95"
    >
      <ul
        ref={lista}
        className="mx-auto flex max-w-5xl gap-1.5 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] sm:px-7 [&::-webkit-scrollbar]:hidden"
      >
        {categorias.map((categoria) => {
          const atual = categoria.id === ativa;
          return (
            <li key={categoria.id} className="shrink-0">
              <a
                href={`#${idDaCategoria(categoria.id)}`}
                data-categoria={categoria.id}
                aria-current={atual ? "location" : undefined}
                onClick={() => setAtiva(categoria.id)}
                className={cn(
                  "flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors duration-200",
                  atual ? "bg-creme text-carvao" : "text-fumaca hover:bg-creme/8 hover:text-creme",
                )}
              >
                {categoria.nome}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
