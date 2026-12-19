import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FormEntrar } from "@/components/painel/form-entrar";
import { SeloDemonstrativo } from "@/components/selo-demonstrativo";
import { modoDemo } from "@/lib/ambiente";

export const metadata: Metadata = {
  title: "Entrar no painel",
  robots: { index: false, follow: false },
};

/** Entrada da equipe (PAIN-01). */
export default function Entrar() {
  return (
    <main id="conteudo" className="relative isolate flex min-h-dvh flex-col items-center justify-center px-5 py-16">
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-[radial-gradient(60%_60%_at_50%_100%,color-mix(in_oklab,var(--primary)_18%,transparent),transparent_70%)]"
      />
      <div className="absolute top-4 left-4 flex items-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-fumaca hover:text-creme"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Início
        </Link>
      </div>
      <SeloDemonstrativo className="absolute top-6 right-4" />

      <div className="w-full max-w-sm">
        <p translate="no" className="titulo-letreiro text-2xl text-fumaca">
          Brasa <span className="acento-serifa text-brasa">&amp;</span> Fumaça
        </p>
        {/* Sem a serifa de acento no título: ela não é pré-carregada e atrasaria o maior texto da tela. */}
        <h1 className="titulo-letreiro mt-3 text-6xl text-creme">
          Painel da <span className="text-brasa">loja</span>
        </h1>
        <p className="mt-3 text-pretty text-fumaca">Entre com o e-mail e a senha da equipe para receber os pedidos.</p>
        <FormEntrar />
        {modoDemo ? (
          <p className="mt-8 border-t border-border pt-5 text-sm text-fumaca">
            Está só conhecendo o projeto?{" "}
            <Link href="/demonstracao/painel" prefetch={false} className="font-semibold text-ambar underline underline-offset-4">
              Teste o painel sem cadastro
            </Link>
            .
          </p>
        ) : null}
      </div>
    </main>
  );
}
