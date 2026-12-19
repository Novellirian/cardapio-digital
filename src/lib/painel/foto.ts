// Foto do produto (PAIN-11): JPG, PNG ou WebP, reduzida no navegador para no máximo 1200 px
// no lado maior e convertida para WebP antes do envio (DT-17).
export const TIPOS_DE_FOTO = ["image/jpeg", "image/png", "image/webp"] as const;
export const LADO_MAXIMO = 1200;
export const TAMANHO_MAXIMO = 2 * 1024 * 1024;

/** Problema com o arquivo escolhido, ou null se ele pode ser reduzido. */
export function problemaDoArquivo(arquivo: { type: string; size: number }): string | null {
  if (!(TIPOS_DE_FOTO as readonly string[]).includes(arquivo.type)) {
    return "Escolha uma foto em JPG, PNG ou WebP.";
  }
  if (arquivo.size > 25 * 1024 * 1024) return "Esta foto é grande demais. Escolha uma de até 25 MB.";
  return null;
}

/** Medidas finais, mantendo a proporção e sem aumentar fotos pequenas. */
export function medidasReduzidas(largura: number, altura: number, maximo = LADO_MAXIMO) {
  const escala = Math.min(1, maximo / Math.max(largura, altura));
  return { largura: Math.round(largura * escala), altura: Math.round(altura * escala) };
}

/** Reduz e converte para WebP. Só funciona no navegador. */
export async function reduzirFoto(arquivo: File): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const { largura, altura } = medidasReduzidas(imagem.width, imagem.height);
  const tela = document.createElement("canvas");
  tela.width = largura;
  tela.height = altura;
  const contexto = tela.getContext("2d");
  if (!contexto) throw new Error("sem_canvas");
  contexto.imageSmoothingQuality = "high";
  contexto.drawImage(imagem, 0, 0, largura, altura);
  imagem.close();
  const foto = await new Promise<Blob | null>((resolver) => tela.toBlob(resolver, "image/webp", 0.82));
  if (!foto || foto.type !== "image/webp") throw new Error("sem_webp");
  return foto;
}
