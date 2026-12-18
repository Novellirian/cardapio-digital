import { Suspense } from "react";
import type { Metadata } from "next";
import { CardapioCarregando, LojaExpirada, MesaInativa } from "@/components/cardapio/estados";
import { PaginaCardapio } from "@/components/cardapio/pagina-cardapio";
import { cardapioDaMesa } from "@/lib/cardapio/carregar";

export const metadata: Metadata = {
  title: "Cardápio da mesa",
  // O código da mesa nunca deve aparecer em buscadores (MESA-01, DEMO-11).
  robots: { index: false, follow: false },
};

/** Cardápio aberto pelo QR code da mesa: o cliente pode pedir (CARD-10). */
export default function PaginaMesa({ params }: PageProps<"/mesa/[codigo]">) {
  return (
    <Suspense fallback={<CardapioCarregando />}>
      {params.then(({ codigo }) => (
        <CardapioDaMesa codigo={codigo} />
      ))}
    </Suspense>
  );
}

async function CardapioDaMesa({ codigo }: { codigo: string }) {
  const resposta = await cardapioDaMesa(decodeURIComponent(codigo));
  if (!resposta.ok) {
    return resposta.erro === "loja_expirada" ? <LojaExpirada /> : <MesaInativa />;
  }
  return <PaginaCardapio cardapio={resposta} codigoMesa={codigo} />;
}
