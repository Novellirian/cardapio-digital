/**
 * Endereço de uma foto a partir do caminho guardado no banco.
 * Fotos da loja modelo ("modelo/...") são arquivos estáticos em public/fotos/modelo (DT-21);
 * as demais ficam no bucket público "fotos" do Supabase.
 */
export function urlDaFoto(caminho: string): { src: string; local: boolean } {
  if (caminho.startsWith("modelo/")) {
    return { src: `/fotos/${caminho}`, local: true };
  }
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  return { src: `${base}/storage/v1/object/public/fotos/${caminho}`, local: false };
}
