import { Suspense } from "react";
import type { Metadata } from "next";
import { TelaCarrinho } from "@/components/cardapio/tela-carrinho";

export const metadata: Metadata = {
  title: "Seu pedido",
  robots: { index: false, follow: false },
};

/** Carrinho da mesa. O carrinho fica no aparelho (CARR-01); o envio entra na fase 3. */
export default function PaginaCarrinho({ params }: PageProps<"/mesa/[codigo]/carrinho">) {
  return (
    <Suspense>
      {params.then(({ codigo }) => (
        <TelaCarrinho codigo={codigo} />
      ))}
    </Suspense>
  );
}
