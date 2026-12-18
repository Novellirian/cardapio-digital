import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AvisoNaPagina, PedidosCarregando } from "@/components/cardapio/estados";
import { TelaPedidos } from "@/components/cardapio/tela-pedidos";
import { SeloDemonstrativo } from "@/components/selo-demonstrativo";
import { Button } from "@/components/ui/button";
import { pedidosDaMesa } from "@/lib/pedidos/carregar";

export const metadata: Metadata = {
  title: "Pedidos da mesa",
  robots: { index: false, follow: false },
};

/**
 * Pedidos da conta aberta da mesa, chamar o garçom e pedir a conta (CONTA-03, CHAM-01).
 * O título fica fora da parte que espera o banco, para aparecer logo que a página abre.
 */
export default function PaginaPedidos({ params }: PageProps<"/mesa/[codigo]/pedidos">) {
  return (
    <main id="conteudo" className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 pt-4 pb-16 sm:px-6">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <Suspense>
          {params.then(({ codigo }) => (
            <Button asChild variant="ghost" size="sm" className="-ml-2">
              <Link href={`/mesa/${codigo}`}>
                <ArrowLeft aria-hidden />
                Cardápio
              </Link>
            </Button>
          ))}
        </Suspense>
        <SeloDemonstrativo className="ml-auto" />
      </div>

      <h1 className="titulo-letreiro mt-6 text-6xl text-creme">
        Pedidos da <span className="acento-serifa text-brasa">mesa</span>
      </h1>

      <Suspense fallback={<PedidosCarregando />}>
        {params.then(({ codigo }) => (
          <PedidosDaMesa codigo={codigo} />
        ))}
      </Suspense>
    </main>
  );
}

async function PedidosDaMesa({ codigo }: { codigo: string }) {
  const resposta = await pedidosDaMesa(decodeURIComponent(codigo));
  if (!resposta.ok) {
    return resposta.erro === "loja_expirada" ? (
      <AvisoNaPagina titulo="Esta loja de teste expirou">As lojas de teste ficam disponíveis por 24 horas.</AvisoNaPagina>
    ) : (
      <AvisoNaPagina titulo="Este QR code não está mais ativo">Peça ajuda à equipe.</AvisoNaPagina>
    );
  }
  return <TelaPedidos dados={resposta} codigo={codigo} />;
}
