import { encode } from "uqr";

/**
 * QR code como um caminho SVG só (cada módulo preto vira um quadrado de 1×1).
 * Correção de erros "M": o código continua legível com até 15% da etiqueta suja ou riscada.
 */
export function desenhoDoQr(texto: string): { tamanho: number; caminho: string } {
  const { data, size } = encode(texto, { ecc: "M", border: 2 });
  let caminho = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[y][x]) caminho += `M${x} ${y}h1v1h-1z`;
    }
  }
  return { tamanho: size, caminho };
}

/** SVG completo do QR, para a folha de impressão. */
export function svgDoQr(texto: string, rotulo: string): string {
  const { tamanho, caminho } = desenhoDoQr(texto);
  const rotuloSeguro = rotulo.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tamanho} ${tamanho}" shape-rendering="crispEdges" role="img" aria-label="${rotuloSeguro}"><rect width="${tamanho}" height="${tamanho}" fill="#fff"/><path d="${caminho}" fill="#000"/></svg>`;
}

/** Link que vai no QR da mesa (DT-10): sempre o código, nunca o nome da mesa. */
export function linkDaMesa(codigo: string, origem: string): string {
  const base = (process.env.NEXT_PUBLIC_URL_SITE || origem).replace(/\/+$/, "");
  return `${base}/mesa/${encodeURIComponent(codigo)}`;
}
