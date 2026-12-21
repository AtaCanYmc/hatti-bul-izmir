import { expect, test, type Page } from "@playwright/test";
import { challenges, openApp, playEdges, readProgress, solve, STORAGE_KEY, trackErrors } from "./helpers.js";

async function solveDaily(page: Page, testInfo: Parameters<typeof playEdges>[1]) {
  await page.getByRole("button", { name: /Günün Görevi/ }).click();
  await page.getByRole("button", { name: "Başla", exact: true }).click();
  await playEdges(page, testInfo, solve(challenges.daily()));
  await page.getByRole("button", { name: "Rotayı bitir" }).click();
  await expect(page.locator(".mastery-stamps")).toBeVisible();
}

test.describe("failure resilience", () => {
  let errors: string[];
  test.beforeEach(({ page }) => {
    errors = trackErrors(page);
  });
  test.afterEach(() => {
    expect(errors).toEqual([]);
  });

  for (const [label, raw] of [
    ["truncated JSON", "{\"schemaVersion\":2,"],
    ["wrong shape", "[1,2,3]"],
    ["invalid records", '{"schemaVersion":2,"campaignLevels":{"konak-1":{"bestScore":"x"}},"dailyHistory":7}'],
  ] as const) {
    test(`corrupted storage (${label}) falls back to a fresh profile`, async ({ page }, testInfo) => {
      await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: STORAGE_KEY, value: raw });
      await openApp(page);
      await expect(page.getByRole("button", { name: /Seferberlik/ })).toContainText("0/30");
      await solveDaily(page, testInfo);
      expect((await readProgress(page)).schemaVersion).toBe(2);
    });
  }

  test("unavailable storage (SecurityError) keeps the game playable", async ({ page }, testInfo) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          throw new DOMException("denied", "SecurityError");
        },
      });
    });
    await openApp(page);
    await solveDaily(page, testInfo);
  });

  test("quota-exceeded writes keep the session result", async ({ page }, testInfo) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException("full", "QuotaExceededError");
      };
    });
    await openApp(page);
    await solveDaily(page, testInfo);
    await expect(page.getByRole("button", { name: "Rotayı Tekrar İzle" })).toBeVisible();
  });

  test("WebGL failure shows a notice and the panel stays playable", async ({ page }, testInfo) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type.startsWith("webgl")) return null;
        return (original as (...a: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof original;
    });
    await openApp(page);
    await expect(page.getByRole("status").filter({ hasText: "WebGL" })).toBeVisible();
    await solveDaily(page, testInfo);
  });

  test("audio initialization failure is silent", async ({ page }, testInfo) => {
    await page.addInitScript(() => {
      class Broken {
        constructor() {
          throw new Error("AudioContext blocked");
        }
      }
      Object.assign(window, { AudioContext: Broken, webkitAudioContext: Broken });
    });
    await openApp(page);
    await solveDaily(page, testInfo);
  });
});
