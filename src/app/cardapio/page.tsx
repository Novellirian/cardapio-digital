import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { CardapioCarregando, TelaDeAviso } from "@/components/cardapio/estados";
import { PaginaCardapio } from "@/components/cardapio/pagina-cardapio";
import { cardapioPrincipal } from "@/lib/cardapio/carregar";

export const metadata: Metadata = {
  title: "Cardápio",
};

/** Cardápio pelo link geral, sem mesa: só consulta (CARD-10). */
export default function PaginaCardapioConsulta() {
  return (
    <Suspense fallback={<CardapioCarregando />}>
      <CardapioDeConsulta />
    </Suspense>
  );
}

async function CardapioDeConsulta() {
  // A situação da loja (aberta ou fechada) é sempre calculada na hora (DT-01).
  await connection();
  const resposta = await cardapioPrincipal();
  if (!resposta.ok) {
    return (
      <TelaDeAviso titulo="Cardápio indisponível">
        <p>Tente de novo em alguns instantes.</p>
      </TelaDeAviso>
    );
  }
  return <PaginaCardapio cardapio={resposta} codigoMesa={null} />;
}
