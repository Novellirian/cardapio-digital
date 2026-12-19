import Link from "next/link";
import type { ReactNode } from "react";
import { SeloDemonstrativo } from "@/components/selo-demonstrativo";
import { Button } from "@/components/ui/button";

/** Tela de aviso em página inteira (mesa inválida, loja expirada, falha ao carregar). */
export function TelaDeAviso({
  titulo,
  children,
  acao,
}: {
  titulo: string;
  children: ReactNode;
  acao?: ReactNode;
}) {
  return (
    <main id="conteudo" className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-16 text-center">
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-[radial-gradient(60%_60%_at_50%_100%,color-mix(in_oklab,var(--primary)_22%,transparent),transparent_70%)]"
      />
      <SeloDemonstrativo className="absolute top-4 left-4" />
      <p translate="no" className="titulo-letreiro text-2xl text-fumaca">
        Brasa <span className="acento-serifa text-brasa">&amp;</span> Fumaça
      </p>
      <h1 className="titulo-letreiro mt-6 max-w-lg text-5xl text-balance text-creme sm:text-6xl">{titulo}</h1>
      <div className="mt-4 max-w-md text-pretty text-fumaca">{children}</div>
      {acao ? <div className="mt-8">{acao}</div> : null}
    </main>
  );
}

/** QR de mesa desativada ou código antigo (MESA-04). */
export function MesaInativa() {
  return (
    <TelaDeAviso titulo="Este QR code não está mais ativo">
      <p>Peça ajuda à equipe.</p>
    </TelaDeAviso>
  );
}

/** Loja de teste vencida, vista pelo QR de uma mesa dela (DEMO-05). */
export function LojaExpirada() {
  return (
    <TelaDeAviso
      titulo="Esta loja de teste expirou"
      acao={
        <div className="flex flex-col items-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/demonstracao/painel">Criar outra</Link>
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link href="/">Voltar ao início</Link>
          </Button>
        </div>
      }
    >
      <p>As lojas de teste ficam disponíveis por 24 horas.</p>
    </TelaDeAviso>
  );
}

/** Esqueleto exibido enquanto o cardápio carrega. */
export function CardapioCarregando() {
  return (
    <main id="conteudo" aria-busy="true" aria-label="Carregando o cardápio…">
      <div className="mx-auto max-w-5xl px-5 pt-4 pb-10 sm:px-8 sm:pt-6">
        <div className="h-7 w-44 rounded-full bg-carvao-2" />
        <div className="mt-12 h-24 w-4/5 max-w-lg animate-pulse rounded-2xl bg-carvao-2 sm:mt-16" />
        <div className="mt-4 h-5 w-3/5 max-w-md animate-pulse rounded-full bg-carvao-2" />
        <div className="mt-6 h-11 w-64 animate-pulse rounded-2xl bg-carvao-2" />
      </div>
      <div className="border-y border-border/70 py-2.5">
        <div className="mx-auto flex max-w-5xl gap-2 px-4 sm:px-7">
          {[96, 150, 84, 110].map((largura) => (
            <div key={largura} className="h-11 animate-pulse rounded-full bg-carvao-2" style={{ width: largura }} />
          ))}
        </div>
      </div>
      <div className="mx-auto grid max-w-5xl gap-3 px-4 pt-20 sm:px-7 md:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl bg-carvao-2" />
        ))}
      </div>
    </main>
  );
}

/** Esqueleto exibido enquanto os pedidos da mesa carregam (o título já está na página). */
export function PedidosCarregando() {
  return (
    <div aria-busy="true" aria-label="Carregando os pedidos da mesa…">
      <div className="mt-3 h-6 w-64 animate-pulse rounded-full bg-carvao-2" />
      <div className="mt-14 grid grid-cols-2 gap-3">
        <div className="h-32 animate-pulse rounded-2xl bg-carvao-2" />
        <div className="h-32 animate-pulse rounded-2xl bg-carvao-2" />
      </div>
      <div className="mt-16 h-20 animate-pulse rounded-2xl bg-carvao-2" />
      <div className="mt-5 h-64 animate-pulse rounded-2xl bg-carvao-2" />
    </div>
  );
}

/** Aviso dentro de uma página que já tem título (mesa inválida, loja expirada). */
export function AvisoNaPagina({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="mt-10 rounded-3xl border border-dashed border-border px-6 py-12 text-center">
      <h2 className="titulo-letreiro text-4xl text-balance text-creme">{titulo}</h2>
      <p className="mt-3 text-pretty text-fumaca">{children}</p>
    </div>
  );
}
