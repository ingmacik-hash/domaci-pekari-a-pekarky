import { defineConfig, devices } from "@playwright/test";
import { APP, APP_PSEUDO, ORIGINAL } from "./e2e/servers";

// Bežne sa testuje produkčný build. E2E_DEV=1 pustí tie isté testy proti `next dev`.
const mode = process.env.E2E_DEV ? "dev" : "start";
const server = (command: string, origin: string, env: Record<string, string> = {}) => ({
  command: `${command} -p ${new URL(origin).port}`,
  url: origin,
  env: { APP_ENV: "local", APP_ORIGIN: origin, APP_LOCALE: "sk", ...env },
});

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  timeout: 15_000,
  // Nainštalovaný Chrome sa pri viacerých súbežných štartoch občas zasekne.
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: APP, channel: "chrome", serviceWorkers: "block", locale: "sk-SK" },
  projects: [
    { name: "pocitac", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1280, height: 900 } } },
    { name: "mobil", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: [
    server(`npx next ${mode}`, APP),
    server("npx next start", APP_PSEUDO, { APP_LOCALE: "en-XA" }),
    server("npx --yes http-server povodny-web -s -c-1", ORIGINAL),
  ],
});
