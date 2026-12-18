import Image from "next/image";
import { urlDaFoto } from "@/lib/fotos";
import { cn } from "@/lib/utils";

type Props = {
  caminho: string;
  sizes: string;
  className?: string;
  preload?: boolean;
};

/** Foto de produto: estática (loja modelo) otimizada pelo Next; do Supabase, servida como está (DT-17). */
export function FotoProduto({ caminho, sizes, className, preload }: Props) {
  const { src, local } = urlDaFoto(caminho);
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      unoptimized={!local}
      preload={preload}
      className={cn("object-cover", className)}
    />
  );
}
