import type { Metadata } from "next";
import { TelaCardapio } from "@/components/painel/tela-cardapio";

export const metadata: Metadata = { title: "Cardápio" };

export default function PaginaCardapio() {
  return <TelaCardapio />;
}
