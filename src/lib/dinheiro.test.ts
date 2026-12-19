import { describe, expect, it } from "vitest";
import { formatarPreco, precoParaCampo } from "./dinheiro";

// Intl usa espaço não separável entre "R$" e o número.
const normalizar = (texto: string) => texto.replace(/\u00a0/g, " ");

describe("formatarPreco", () => {
  it("formata centavos como reais", () => {
    expect(normalizar(formatarPreco(4290))).toBe("R$ 42,90");
  });

  it("formata zero e valores com milhar", () => {
    expect(normalizar(formatarPreco(0))).toBe("R$ 0,00");
    expect(normalizar(formatarPreco(123456))).toBe("R$ 1.234,56");
  });

  it("recusa valores que não são centavos inteiros", () => {
    expect(() => formatarPreco(42.9)).toThrow(TypeError);
  });
});

describe("precoParaCampo", () => {
  it("PAIN-08: mostra o preço no campo de edição com vírgula", () => {
    expect(precoParaCampo(4290)).toBe("42,90");
    expect(precoParaCampo(400)).toBe("4,00");
    expect(precoParaCampo(5)).toBe("0,05");
  });
});
