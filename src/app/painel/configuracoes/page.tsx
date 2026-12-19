import type { Metadata } from "next";
import { TelaConfiguracoes } from "@/components/painel/tela-configuracoes";

export const metadata: Metadata = { title: "Configurações" };

export default function PaginaConfiguracoes() {
  return <TelaConfiguracoes />;
}
