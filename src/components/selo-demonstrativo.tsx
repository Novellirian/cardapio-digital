import { modoDemo } from "@/lib/ambiente";
import { cn } from "@/lib/utils";

/** Selo exibido em todas as telas da demonstração (DEMO-02). Some numa instalação real. */
export function SeloDemonstrativo({ className }: { className?: string }) {
  if (!modoDemo) return null;
  return (
    <p
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-ambar/35 bg-carvao/80 px-3 py-1 text-xs font-semibold tracking-wide text-ambar",
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-ambar" />
      Projeto demonstrativo
    </p>
  );
}
