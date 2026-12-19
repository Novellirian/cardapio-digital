import type { Metadata } from "next";
import { ProvedorPainel } from "@/components/painel/provedor-painel";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Painel da equipe. A sessão fica no navegador e é conferida lá (DT-22):
 * o servidor entrega só o contorno da página, e os dados vêm do banco protegidos pelo RLS.
 */
export default function LayoutDoPainel({ children }: LayoutProps<"/painel">) {
  return <ProvedorPainel>{children}</ProvedorPainel>;
}
