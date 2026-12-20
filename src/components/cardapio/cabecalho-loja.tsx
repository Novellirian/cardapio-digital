import Image from "next/image";
import Link from "next/link";
import { BellRing, QrCode } from "lucide-react";
import { NomeDaLoja } from "@/components/nome-da-loja";
import { SeloDemonstrativo } from "@/components/selo-demonstrativo";
import { urlDaFoto } from "@/lib/fotos";
import type { AvisoSituacao } from "@/lib/horario";
import type { LojaPublica } from "@/lib/cardapio/tipos";
import { cn } from "@/lib/utils";

type Props = {
  loja: LojaPublica;
  mesaNome: string | null;
  aviso: AvisoSituacao;
  /** Endereço de "Pedidos da mesa", só no cardápio aberto pelo QR (CHAM-01, CONTA-03). */
  pedidosHref?: string;
};

const COR_DO_ESTADO: Record<AvisoSituacao["estado"], string> = {
  aberta: "bg-aberto",
  pausada: "bg-ambar",
  fechada: "bg-fumaca",
};

/** Topo do cardápio: nome, descrição, situação da loja e a mesa (CARD-01, CARD-10). */
export function CabecalhoLoja({ loja, mesaNome, aviso, pedidosHref }: Props) {
  const capa = loja.capa_path ? urlDaFoto(loja.capa_path) : null;

  return (
    <header className="relative isolate overflow-hidden">
      {capa ? (
        <Image
          src={capa.src}
          alt=""
          fill
          preload
          fetchPriority="high"
          sizes="100vw"
          // Aparece com 40% de opacidade sob o degradê: qualidade menor, arquivo bem menor.
          quality={50}
          unoptimized={!capa.local}
          className="-z-20 object-cover object-[50%_35%] opacity-40"
        />
      ) : null}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_15%_110%,color-mix(in_oklab,var(--primary)_32%,transparent),transparent_60%),linear-gradient(to_bottom,color-mix(in_oklab,var(--background)_35%,transparent),var(--background)_92%)]"
      />

      <div className="mx-auto max-w-5xl px-5 pt-4 pb-8 sm:px-8 sm:pt-6 sm:pb-12">
        <div className="flex items-center justify-between gap-3">
          <SeloDemonstrativo />
          {mesaNome ? (
            <p className="ml-auto flex shrink-0 items-baseline gap-2 rounded-full whitespace-nowrap border border-dashed border-brasa/60 bg-carvao/80 px-4 py-1.5">
              <span className="text-xs text-fumaca">Você está na</span>
              <span className="titulo-letreiro text-xl leading-none text-creme">{mesaNome}</span>
            </p>
          ) : null}
        </div>

        <h1 translate="no" className="titulo-letreiro entrada mt-10 text-[clamp(3.1rem,15vw,6.75rem)] text-creme sm:mt-16">
          <NomeDaLoja nome={loja.nome} />
        </h1>
        {loja.descricao ? (
          <p className="entrada mt-4 max-w-xl text-base text-pretty text-fumaca [animation-delay:80ms] sm:text-lg">
            {loja.descricao}
          </p>
        ) : null}

        <div className="entrada mt-6 flex flex-wrap items-center gap-2 [animation-delay:160ms]">
          <div className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-border bg-carvao-2/90 px-4 py-2.5 text-sm">
            <span className="relative flex size-2.5" aria-hidden>
              {aviso.estado === "aberta" ? (
                <span className="absolute inset-0 animate-ping rounded-full bg-aberto/70 [animation-duration:2.4s]" />
              ) : null}
              <span className={cn("relative size-2.5 rounded-full", COR_DO_ESTADO[aviso.estado])} />
            </span>
            <strong className="font-semibold text-creme">{aviso.titulo}</strong>
            {aviso.detalhe ? <span className="text-fumaca">· {aviso.detalhe}</span> : null}
          </div>
          {pedidosHref ? (
            <Link
              href={pedidosHref}
              className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-brasa/50 bg-carvao/80 px-4 py-2 text-sm font-semibold text-creme transition-colors hover:border-brasa hover:bg-carvao-2"
            >
              <BellRing className="size-4 text-brasa" aria-hidden />
              Garçom, pedidos e conta
            </Link>
          ) : null}
        </div>
      </div>
    </header>
  );
}

/** Aviso do cardápio aberto sem mesa: só consulta (CARD-10). */
export function AvisoSoConsulta() {
  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-8">
      <p className="flex items-center gap-3 rounded-2xl border border-ambar/30 bg-ambar/8 px-4 py-3 text-sm text-creme">
        <QrCode className="size-6 shrink-0 text-ambar" aria-hidden />
        <span>
          <strong className="font-semibold">Para pedir, leia o QR code da sua mesa.</strong>{" "}
          <span className="text-fumaca">Este cardápio é só para consulta.</span>
        </span>
      </p>
    </div>
  );
}

/** Aviso da mesa da loja modelo: ninguém prepara o pedido (DEMO-08). */
export function AvisoDemonstracao({ className = "mx-auto max-w-5xl px-5 sm:px-8" }: { className?: string }) {
  return (
    <div className={className}>
      <p className="rounded-2xl border border-dashed border-border px-4 py-3 text-sm text-fumaca">
        Este é um cardápio de demonstração: ninguém vai preparar este pedido. Quer ver como a loja
        recebe?{" "}
        <Link href="/demonstracao/painel" prefetch={false} className="font-semibold text-ambar underline underline-offset-4">
          Teste o painel
        </Link>
        .
      </p>
    </div>
  );
}
