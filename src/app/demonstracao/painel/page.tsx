import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EntradaNaDemonstracao } from "@/components/demonstracao/entrada";
import { modoDemo } from "@/lib/ambiente";

export const metadata: Metadata = {
  title: "Testar o painel",
  robots: { index: false, follow: false },
};

/** "Testar o painel" (DEMO-03): prepara a loja de teste do visitante e abre o painel. */
export default function TestarPainel() {
  // DEMO-12: numa instalação real não existem lojas de teste.
  if (!modoDemo) redirect("/entrar");
  return <EntradaNaDemonstracao />;
}
