import { Plus } from "lucide-react";
import { formatarPreco } from "@/lib/dinheiro";
import type { Produto } from "@/lib/cardapio/tipos";
import { cn } from "@/lib/utils";
import { FotoProduto } from "./foto-produto";

type Props = {
  produto: Produto;
  onAbrir: (produto: Produto) => void;
};

/** Selo "Esgotado" em forma de carimbo (CARD-04, CARD-07). */
export function SeloEsgotado({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "titulo-letreiro inline-block -rotate-6 rounded-md border-2 border-brasa px-2 pt-1 pb-0.5 text-base tracking-wider text-brasa",
        className,
      )}
    >
      Esgotado
    </span>
  );
}

/**
 * Produto na lista (CARD-03, CARD-04). O nome é o botão que abre o produto;
 * o botão se estende pelo cartão inteiro, para o toque funcionar em qualquer ponto.
 * Sem foto, o texto ocupa a largura toda e o alinhamento se mantém.
 */
export function CartaoProduto({ produto, onAbrir }: Props) {
  const { esgotado, foto_path: foto } = produto;

  return (
    <article
      className={cn(
        "group relative flex min-h-32 gap-4 rounded-2xl border border-border/70 bg-carvao-2 p-3 transition-[border-color,background-color] duration-300",
        esgotado
          ? "bg-carvao-2/60"
          : "hover:border-brasa/45 hover:bg-carvao-3 has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-offset-3 has-[button:focus-visible]:outline-ambar",
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col py-1 pl-1">
        <h3 className="text-lg leading-snug font-semibold text-creme">
          {esgotado ? (
            produto.nome
          ) : (
            <button
              type="button"
              onClick={() => onAbrir(produto)}
              className="text-left outline-none after:absolute after:inset-0 after:rounded-2xl after:content-['']"
            >
              {produto.nome}
            </button>
          )}
        </h3>
        {produto.descricao ? (
          <p className="mt-1 line-clamp-2 text-sm text-pretty text-fumaca">{produto.descricao}</p>
        ) : null}
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <p
            className={cn(
              "font-display text-[1.6rem] leading-none font-bold tracking-tight",
              esgotado ? "text-fumaca line-through decoration-1" : "text-creme",
            )}
          >
            {formatarPreco(produto.preco_centavos)}
          </p>
          {esgotado && !foto ? <SeloEsgotado className="mr-1" /> : null}
        </div>
      </div>

      {foto ? (
        <div className="relative aspect-square w-28 shrink-0 self-center overflow-hidden rounded-xl bg-carvao-3 sm:w-32">
          <FotoProduto
            caminho={foto}
            sizes="128px"
            className={cn(
              "transition-transform duration-700 ease-brasa",
              esgotado ? "opacity-35 grayscale" : "group-hover:scale-[1.06]",
            )}
          />
          {esgotado ? (
            <span className="absolute inset-0 grid place-items-center">
              <SeloEsgotado className="bg-carvao/80" />
            </span>
          ) : null}
        </div>
      ) : null}

      {esgotado ? null : (
        <span
          aria-hidden
          className="pointer-events-none absolute right-2 bottom-2 grid size-9 place-items-center rounded-full bg-brasa text-primary-foreground shadow-[0_6px_18px_-6px_var(--primary)] transition-transform duration-300 ease-brasa group-hover:scale-110"
        >
          <Plus className="size-5" strokeWidth={2.75} />
        </span>
      )}
    </article>
  );
}
