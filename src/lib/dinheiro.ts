const formatoReal = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** Formata um valor em centavos como moeda brasileira, ex.: 4290 → "R$ 42,90". */
export function formatarPreco(centavos: number): string {
  if (!Number.isInteger(centavos)) {
    throw new TypeError("O valor deve ser um número inteiro de centavos.");
  }
  return formatoReal.format(centavos / 100);
}

/** Valor em centavos para preencher um campo de preço: 4290 → "42,90". */
export function precoParaCampo(centavos: number): string {
  return (centavos / 100).toFixed(2).replace(".", ",");
}
