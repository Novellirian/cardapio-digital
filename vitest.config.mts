import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    // Os testes são de funções puras; um teste de tela pode pedir o jsdom com o comentário @vitest-environment jsdom.
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
