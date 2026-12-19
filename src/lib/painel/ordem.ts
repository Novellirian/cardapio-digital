/** Ids da lista depois de subir ou descer um item (PAIN-09). Na ponta, a lista não muda. */
export function mover<T extends { id: string }>(lista: T[], id: string, direcao: "subir" | "descer"): string[] {
  const ids = lista.map((item) => item.id);
  const de = ids.indexOf(id);
  const para = direcao === "subir" ? de - 1 : de + 1;
  if (de < 0 || para < 0 || para >= ids.length) return ids;
  [ids[de], ids[para]] = [ids[para], ids[de]];
  return ids;
}
