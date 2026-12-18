import { SeloDemonstrativo } from "@/components/selo-demonstrativo";

// Página provisória da fase 0. A apresentação definitiva entra na fase 2.
export default function Inicio() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <SeloDemonstrativo />
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Brasa &amp; Fumaça Burger
      </h1>
      <p className="max-w-prose text-base text-muted-foreground">
        Cardápio digital com pedidos na mesa. Esta página ainda está em
        construção.
      </p>
    </main>
  );
}
