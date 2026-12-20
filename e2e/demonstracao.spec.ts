import { expect, test } from "@playwright/test";
import { cartaoDoPedido, conferirAcessibilidade, fazerPedido, nomeDeTeste } from "./ajuda";

test("DEMO-03, DEMO-06, DEMO-07: \"Testar o painel\" cria a loja de teste e recebe o pedido da Mesa 1", async ({
  page: painel,
  context,
}) => {
  const nome = nomeDeTeste("Visita E2E");

  await test.step("a página inicial leva ao painel de teste", async () => {
    await painel.goto("/");
    await conferirAcessibilidade(painel);
    await painel.getByRole("link", { name: /Testar o painel/ }).filter({ visible: true }).first().click();
    await expect(painel).toHaveURL(/\/demonstracao\/painel$|\/painel$/);
  });

  const guia = painel.getByRole("region", { name: "Faça um pedido e veja ele chegar aqui" });

  await test.step("a loja de teste abre com o guia e os pedidos de exemplo", async () => {
    await expect(guia).toBeVisible({ timeout: 20_000 });
    // No celular o quadro mostra uma coluna por vez (Recebidos): basta um exemplo visível.
    await expect(cartaoDoPedido(painel, "Exemplo").first()).toBeVisible();
    await conferirAcessibilidade(painel);
  });

  await test.step("um pedido pela Mesa 1 da loja de teste chega ao painel", async () => {
    // O link do guia usa o endereço público (NEXT_PUBLIC_URL_SITE); aqui vale só o caminho.
    const link = await guia.getByRole("link", { name: /Abrir a Mesa 1/ }).getAttribute("href");
    expect(link).toBeTruthy();
    const mesa = await context.newPage();
    await fazerPedido(mesa, new URL(link!).pathname, "Limonada da casa", nome);
    await mesa.close();

    await painel.bringToFront();
    await expect(cartaoDoPedido(painel, nome)).toBeVisible();
  });
});
