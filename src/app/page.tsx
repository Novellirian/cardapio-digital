import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Clock, QrCode, ScanLine, Smartphone, UtensilsCrossed } from "lucide-react";
import { SeloDemonstrativo } from "@/components/selo-demonstrativo";
import { Button } from "@/components/ui/button";
import { modoDemo } from "@/lib/ambiente";
import capa from "../../public/fotos/modelo/capa.webp";

const PASSOS = [
  {
    icone: ScanLine,
    titulo: "Lê o QR code da mesa",
    texto: "Cada mesa tem o seu. O cardápio abre no navegador, sem baixar aplicativo e sem cadastro.",
  },
  {
    icone: UtensilsCrossed,
    titulo: "Escolhe do jeito dele",
    texto: "Fotos, ponto da carne, adicionais e observações, com o valor atualizado a cada escolha.",
  },
  {
    icone: Clock,
    titulo: "A cozinha recebe na hora",
    texto: "O pedido chega no painel da loja com o nome da mesa, e o cliente acompanha pelo celular.",
  },
];

const DETALHES = [
  "Funciona em qualquer celular, direto no navegador",
  "Loja fechada ou pedidos pausados: o cardápio avisa",
  "Item esgotado aparece marcado e não entra no pedido",
  "Chamar o garçom e pedir a conta pelo celular",
];

/** Apresentação da demonstração (DEMO-01). Numa instalação real, leva ao cardápio (DEMO-12). */
export default function Inicio() {
  if (!modoDemo) redirect("/cardapio");

  return (
    <div className="relative isolate overflow-x-clip">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[38rem] w-[60rem] -translate-x-1/2 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--primary)_24%,transparent),transparent)] motion-safe:animate-[brilho-brasa_7s_ease-in-out_infinite]"
      />

      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <p translate="no" className="titulo-letreiro text-xl whitespace-nowrap text-creme sm:text-2xl">
          Brasa <span className="acento-serifa text-brasa">&amp;</span> Fumaça
        </p>
        <SeloDemonstrativo />
      </header>

      <main id="conteudo">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-8 pb-20 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pt-14">
          <div>
            <p className="entrada flex items-center gap-2 text-sm font-semibold tracking-wide text-ambar uppercase">
              <QrCode className="size-4" aria-hidden />
              Cardápio digital com pedidos na mesa
            </p>
            <h1 className="titulo-letreiro entrada mt-5 text-[clamp(3.4rem,13vw,7.25rem)] text-balance text-creme [animation-delay:60ms]">
              O cliente pede <span className="acento-serifa text-brasa">da mesa,</span> pelo celular
            </h1>
            <p className="entrada mt-6 max-w-xl text-lg text-pretty text-fumaca [animation-delay:120ms]">
              Um cardápio com fotos que abre pelo QR code da mesa. O cliente escolhe, personaliza e
              envia o pedido; a equipe recebe tudo num painel, na hora. Esta é a hamburgueria de
              exemplo: experimente como se estivesse sentado lá.
            </p>

            <div className="entrada mt-9 flex flex-col gap-3 sm:flex-row sm:items-center [animation-delay:180ms]">
              <Button asChild size="lg">
                {/* Rota que leva à primeira mesa da loja de exemplo (DEMO-01). */}
                <a href="/demonstracao/mesa">
                  Abrir o cardápio como cliente
                  <ArrowRight aria-hidden />
                </a>
              </Button>
              <Button asChild id="painel" size="lg" variant="outline">
                <Link href="/demonstracao/painel" prefetch={false} aria-describedby="painel-explicacao">
                  Testar o painel da loja
                </Link>
              </Button>
            </div>
            <p id="painel-explicacao" className="entrada mt-3 max-w-xl text-sm text-pretty text-fumaca [animation-delay:220ms]">
              Sem cadastro: você recebe uma cópia da loja só sua, por 24 horas, para ver os pedidos chegando e mexer no
              cardápio, nas mesas e nos horários.
            </p>
          </div>

          <Vitrine />
        </section>

        <section aria-labelledby="como-funciona" className="border-t border-border/70 bg-carvao-2/40">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <h2 id="como-funciona" className="titulo-letreiro text-5xl text-creme sm:text-6xl">
              Como <span className="acento-serifa text-brasa">funciona</span>
            </h2>
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {PASSOS.map(({ icone: Icone, titulo, texto }, i) => (
                <li key={titulo} className="relative overflow-hidden rounded-3xl border border-border bg-carvao-2 p-6">
                  <span
                    aria-hidden
                    className="acento-serifa pointer-events-none absolute -top-6 -right-1 text-[7.5rem] leading-none text-creme/[0.06]"
                  >
                    {i + 1}
                  </span>
                  <Icone className="size-7 text-brasa" aria-hidden />
                  <h3 className="mt-5 text-xl font-semibold text-creme">{titulo}</h3>
                  <p className="mt-2 text-pretty text-fumaca">{texto}</p>
                </li>
              ))}
            </ol>

            <ul className="mt-12 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {DETALHES.map((detalhe) => (
                <li key={detalhe} className="flex items-start gap-3 text-creme">
                  <span aria-hidden className="mt-2.5 h-px w-5 shrink-0 bg-brasa" />
                  {detalhe}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-10 text-sm text-fumaca sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="max-w-xl text-pretty">
          Projeto demonstrativo. A Brasa &amp; Fumaça Burger é uma loja fictícia: nomes, preços e
          pedidos são de exemplo. Fotos do Unsplash.
        </p>
        <Link href="/cardapio" className="inline-flex min-h-11 items-center gap-2 font-semibold text-creme hover:text-ambar">
          <Smartphone className="size-4" aria-hidden />
          Ver só o cardápio
        </Link>
      </footer>
    </div>
  );
}

/** Foto da casa com um pedido de exemplo por cima, para mostrar o resultado sem palavras. */
function Vitrine() {
  return (
    <div className="entrada relative mx-auto w-full max-w-md [animation-delay:140ms] lg:max-w-none">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-border shadow-[0_40px_80px_-40px_var(--primary)] lg:aspect-[5/6]">
        <Image
          src={capa}
          alt="Hambúrguer artesanal com batata frita numa tábua de madeira"
          fill
          preload
          fetchPriority="high"
          sizes="(min-width: 1024px) 520px, (min-width: 640px) 448px, 100vw"
          placeholder="blur"
          className="object-cover object-[45%_50%]"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-carvao/90 via-transparent to-transparent" />
      </div>

      <figure
        aria-label="Exemplo de pedido"
        className="absolute -bottom-8 -left-2 w-[17rem] -rotate-3 rounded-2xl bg-creme p-5 text-carvao shadow-2xl sm:-left-10 sm:w-72"
      >
        <div className="flex items-baseline justify-between border-b border-dashed border-carvao/25 pb-3">
          <span className="titulo-letreiro text-3xl">Mesa 4</span>
          <span className="text-sm font-semibold text-carvao/70">#0042</span>
        </div>
        <ul className="space-y-2 py-3 text-sm">
          <li className="flex justify-between gap-3">
            <span>
              1× Fumaça Bacon
              <span className="block text-xs text-carvao/65">Ao ponto · Cheddar extra</span>
            </span>
            <span className="tabular-nums">R$ 42,90</span>
          </li>
          <li className="flex justify-between gap-3">
            <span>
              1× Batata rústica
              <span className="block text-xs text-carvao/65">Grande</span>
            </span>
            <span className="tabular-nums">R$ 25,90</span>
          </li>
        </ul>
        <figcaption className="flex items-center justify-between border-t border-dashed border-carvao/25 pt-3">
          <span className="rounded-full bg-[#9a3412] px-2.5 py-1 text-xs font-bold text-creme">Em preparo</span>
          <span className="font-display text-2xl font-bold tabular-nums">R$ 68,80</span>
        </figcaption>
      </figure>
    </div>
  );
}
