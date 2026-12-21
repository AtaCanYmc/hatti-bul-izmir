import { defineConfig, devices } from "@playwright/test";

// Smoke test the deployed site: PROD_URL=https://… npm run smoke:prod
const PROD_URL = process.env.PROD_URL ?? "https://atacanymc.com.tr/hatti-bul-izmir/";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "smoke.spec.ts",
  retries: 2,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: PROD_URL.endsWith("/") ? PROD_URL : `${PROD_URL}/`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
  ],
});
