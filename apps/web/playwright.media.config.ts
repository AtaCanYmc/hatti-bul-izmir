import { defineConfig } from "@playwright/test";
import base from "./playwright.config.js";

// Regenerates README/social media from the real production build: `npm run media`.
export default defineConfig({
  ...base,
  testDir: "./media",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  projects: [{ name: "media", use: { browserName: "chromium" } }],
});
