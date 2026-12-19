import { desenhoDoQr } from "@/lib/painel/qr";
import { cn } from "@/lib/utils";

/** QR code desenhado na tela (fundo branco, para a câmera ler). Decorativo: o link vai em texto ao lado. */
export function DesenhoDoQr({ link, className }: { link: string; className?: string }) {
  const { tamanho, caminho } = desenhoDoQr(link);
  return (
    <svg
      viewBox={`0 0 ${tamanho} ${tamanho}`}
      shapeRendering="crispEdges"
      aria-hidden
      className={cn("shrink-0 rounded-xl bg-white p-1", className)}
    >
      <path d={caminho} fill="#000" />
    </svg>
  );
}
