import { describe, expect, it } from "vitest";
import { urlDaFoto } from "./fotos";

describe("urlDaFoto", () => {
  it("fotos da loja modelo são arquivos estáticos do site", () => {
    expect(urlDaFoto("modelo/duplo-smash.webp")).toEqual({ src: "/fotos/modelo/duplo-smash.webp", local: true });
  });

  it("as demais fotos vêm do armazenamento do Supabase", () => {
    expect(urlDaFoto("abc/foto.webp").src).toMatch(/\/storage\/v1\/object\/public\/fotos\/abc\/foto\.webp$/);
    expect(urlDaFoto("abc/foto.webp").local).toBe(false);
  });
});
