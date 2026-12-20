import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Confere a página com o axe (WCAG 2.1 A e AA) e lista os problemas, se houver. */
export async function conferirAcessibilidade(pagina: Page) {
  // Espera as animações de entrada terminarem: no meio do esmaecimento o axe vê contraste baixo.
  await pagina.evaluate(async () => {
    const finitas = document
      .getAnimations()
      .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity);
    await Promise.all(finitas.map((a) => a.finished.catch(() => undefined)));
  });
  const resultado = await new AxeBuilder({ page: pagina })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const problemas = resultado.violations.map(
    (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
  );
  expect(problemas, `Problemas de acessibilidade em ${pagina.url()}`).toEqual([]);
}

/** Nome do cliente único por execução, para achar o pedido no painel. */
export function nomeDeTeste(prefixo: string) {
  return `${prefixo} ${Date.now().toString().slice(-5)}`;
}

/**
 * Adiciona um produto sem adicionais obrigatórios e envia o pedido com o nome dado.
 * Termina na página "Pedidos da mesa".
 */
export async function fazerPedido(pagina: Page, caminhoDaMesa: string, produto: string, nome: string) {
  await pagina.goto(caminhoDaMesa);
  // O Next 16 mantém páginas anteriores escondidas no DOM: só o que está visível conta.
  await pagina.getByRole("button", { name: produto, exact: true }).filter({ visible: true }).click();
  await pagina.getByRole("dialog").getByRole("button", { name: /^Adicionar/ }).click();
  await pagina.getByRole("link", { name: /Ver carrinho/ }).filter({ visible: true }).click();
  await expect(pagina).toHaveURL(/\/carrinho$/);
  await pagina.getByLabel("Seu nome").filter({ visible: true }).fill(nome);
  await pagina.getByRole("button", { name: /^Enviar pedido/ }).filter({ visible: true }).click();
  await expect(pagina).toHaveURL(/\/pedidos$/);
}

/** Cartão do pedido na página "Pedidos da mesa" ou no quadro do painel. */
export function cartaoDoPedido(pagina: Page, nome: string) {
  return pagina.getByRole("article").filter({ hasText: nome }).filter({ visible: true });
}
