import { describe, expect, it, vi } from "vitest";
import { gerarChave } from "./chave";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("gerarChave", () => {
  it("PED-07: gera uma chave de envio diferente a cada vez", () => {
    const a = gerarChave();
    expect(a).toMatch(UUID_V4);
    expect(gerarChave()).not.toBe(a);
  });

  it("PED-07: funciona em página sem https (celular na rede local)", () => {
    vi.stubGlobal("isSecureContext", false);
    try {
      expect(gerarChave()).toMatch(UUID_V4);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
