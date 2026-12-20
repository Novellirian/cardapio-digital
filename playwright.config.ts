import { defineConfig, devices } from "@playwright/test";

/**
 * Testes de ponta a ponta (DT-15): o build de produção na porta 3100, com o Supabase local
 * e os dados dos seeds. Rodar com `npm run build` e depois `npm run test:e2e`.
 */
const PORTA = 3100;

export default defineConfig({
  testDir: "e2e",
  // Os testes mexem no mesmo banco (pedidos da Mesa 1): um de cada vez.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORTA}`,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "celular", use: { ...devices["Pixel 7"] } }],
  webServer: {
    command: `npx next start -p ${PORTA}`,
    url: `http://localhost:${PORTA}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
