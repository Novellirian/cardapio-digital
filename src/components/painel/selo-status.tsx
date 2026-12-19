import { STATUS_NO_PAINEL } from "@/lib/painel/mensagens";
import type { StatusPedido } from "@/lib/pedidos/tipos";
import { cn } from "@/lib/utils";

// Mesmas cores das comandas do cliente; o "Entregue" muda conforme o fundo.
const COR: Record<StatusPedido, string> = {
  recebido: "bg-carvao text-creme",
  em_preparo: "bg-[#9a3412] text-creme",
  pronto: "bg-[#3f6212] text-creme",
  entregue: "",
  cancelado: "bg-[#7f1d1d] text-creme",
};

export function SeloStatus({
  status,
  fundo = "papel",
  className,
}: {
  status: StatusPedido;
  fundo?: "papel" | "carvao";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap",
        COR[status],
        status === "recebido" && fundo === "carvao" && "bg-carvao-3",
        status === "entregue" && (fundo === "papel" ? "border border-carvao/35 text-carvao" : "border border-creme/30 text-creme"),
        className,
      )}
    >
      {STATUS_NO_PAINEL[status]}
    </span>
  );
}
