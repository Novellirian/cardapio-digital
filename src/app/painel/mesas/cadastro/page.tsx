import type { Metadata } from "next";
import { TelaCadastroMesas } from "@/components/painel/tela-cadastro-mesas";

export const metadata: Metadata = { title: "Cadastro de mesas" };

export default function PaginaCadastroMesas() {
  return <TelaCadastroMesas />;
}
