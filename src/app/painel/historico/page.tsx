import type { Metadata } from "next";
import { TelaHistorico } from "@/components/painel/tela-historico";

export const metadata: Metadata = { title: "Histórico" };

export default function PaginaHistorico() {
  return <TelaHistorico />;
}
