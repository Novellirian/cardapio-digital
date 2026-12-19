import type { Metadata } from "next";
import { QuadroPedidos } from "@/components/painel/quadro-pedidos";

export const metadata: Metadata = { title: "Pedidos" };

export default function PaginaPedidos() {
  return <QuadroPedidos />;
}
