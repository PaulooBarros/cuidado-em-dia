import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  timeout: 20_000,
  // Usa o Chrome instalado, sem baixar outro navegador.
  use: { channel: "chrome", permissions: ["microphone"], launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] }, baseURL: process.env.BASE ?? "http://localhost:3210", locale: "pt-BR", timezoneId: "America/Maceio", trace: "retain-on-failure" },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"], viewport: { width: 360, height: 740 } } },
    { name: "computador", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: { command: "pnpm build && pnpm start -p 3210", env: { BETTER_AUTH_URL: "http://localhost:3210", DESLIGAR_LIMITE: "1" }, url: process.env.BASE ?? "http://localhost:3210", reuseExistingServer: !process.env.CI, timeout: 120_000 },
});
