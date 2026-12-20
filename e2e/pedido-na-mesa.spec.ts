import { expect, test } from "@playwright/test";
import { cartaoDoPedido, conferirAcessibilidade, fazerPedido, nomeDeTeste } from "./ajuda";

// Dados de supabase/seeds/02_somente_local.sql: Mesa 1 da loja modelo e a conta da equipe.
const MESA = "/mesa/mesa-1-local";
const EQUIPE = { email: "equipe@example.com", senha: "senha-local-123" };

test("PED-01, PAIN-02, STAT-03, CONTA-03: o pedido da mesa chega ao painel e o cliente vê o novo status", async ({
  page: cliente,
  browser,
  baseURL,
}) => {
  const nome = nomeDeTeste("Mesa E2E");

  await test.step("o cliente abre o cardápio da mesa", async () => {
    await cliente.goto(MESA);
    await expect(cliente.getByRole("heading", { level: 1 }).filter({ visible: true })).toBeVisible();
    await conferirAcessibilidade(cliente);
  });

  // A equipe entra antes do pedido, para receber o pedido em tempo real.
  const contexto = await browser.newContext({ baseURL, viewport: { width: 1280, height: 800 }, locale: "pt-BR" });
  const painel = await contexto.newPage();

  await test.step("a equipe entra no painel", async () => {
    await painel.goto("/entrar");
    await conferirAcessibilidade(painel);
    await painel.getByLabel("E-mail").fill(EQUIPE.email);
    await painel.getByLabel("Senha").fill(EQUIPE.senha);
    await painel.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(painel).toHaveURL(/\/painel$/);
    await expect(painel.getByRole("heading", { name: "Pedidos", exact: true }).filter({ visible: true })).toBeVisible();
  });

  await test.step("o cliente envia o pedido", async () => {
    await fazerPedido(cliente, MESA, "Limonada da casa", nome);
    await expect(cartaoDoPedido(cliente, nome)).toContainText("Aguardando a cozinha confirmar");
    await conferirAcessibilidade(cliente);
  });

  await test.step("o pedido aparece no painel sem recarregar", async () => {
    const cartao = cartaoDoPedido(painel, nome);
    await expect(cartao).toBeVisible();
    await expect(cartao).toContainText("Limonada da casa");
    await conferirAcessibilidade(painel);
    await cartao.getByRole("button", { name: /Começar o preparo/ }).click();
    await expect(cartao).toContainText("Marcar como pronto");
  });

  await test.step("o cliente vê \"Em preparo\" na atualização automática", async () => {
    // A página "Pedidos da mesa" consulta de novo a cada 10 segundos (CONTA-03).
    await expect(cartaoDoPedido(cliente, nome)).toContainText("Em preparo", { timeout: 20_000 });
  });

  await test.step("quem já entrou e volta para /entrar vai direto ao painel", async () => {
    await painel.goto("/entrar");
    await expect(painel).toHaveURL(/\/painel$/);
  });

  await contexto.close();
});
