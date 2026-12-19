import type { Metadata } from "next";
import { TelaMesas } from "@/components/painel/tela-mesas";

export const metadata: Metadata = { title: "Mesas" };

export default function PaginaMesas() {
  return <TelaMesas />;
}
