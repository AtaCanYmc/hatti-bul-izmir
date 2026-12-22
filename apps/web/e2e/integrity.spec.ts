import { expect, test, type Page } from "@playwright/test";
import { challenges, openApp, playEdges, press, stopName, trackErrors } from "./helpers.js";

// M13 gameplay-integrity regressions (see docs/DECISIONS.md D-016).
test.describe("gameplay integrity", () => {
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || isMobile, "logic, not layout");
  let errors: string[] = [];
  test.beforeEach(({ page }) => {
    errors = trackErrors(page);
  });
  test.afterEach(() => expect(errors).toEqual([]));

  const title = (page: Page) => page.locator(".task-title").innerText();

  async function finish(page: Page, testInfo: Parameters<typeof playEdges>[1], n: number) {
    await page.getByRole("button", { name: "Başla", exact: true }).click();
    await playEdges(page, testInfo, challenges.free(n));
    await page.getByRole("button", { name: "Rotayı bitir" }).click();
    await expect(page.locator(".mastery-stamps")).toBeVisible();
  }

  test("free journey never repeats within the first eight tasks", async ({ page }, testInfo) => {
    await openApp(page);
    await page.getByRole("button", { name: /Serbest Yolculuk/ }).click();
    const seen: string[] = [];
    for (let n = 1; n <= 8; n++) {
      await expect(page.locator(".task-title")).toContainText(stopName(challenges.free(n).destinationStopId));
      seen.push(await title(page));
      await finish(page, testInfo, n);
      await page.getByRole("button", { name: "Yeni Görev" }).click();
    }
    expect(new Set(seen).size).toBe(8);
  });

  test("next task starts with fresh hints", async ({ page }, testInfo) => {
    await openApp(page);
    await page.getByRole("button", { name: /Serbest Yolculuk/ }).click();
    await page.getByRole("button", { name: "Başla", exact: true }).click();
    await page.getByRole("button", { name: /^İpucu/ }).click();
    await page.getByRole("button", { name: /^İpucu/ }).click();
    await playEdges(page, testInfo, challenges.free(1));
    await page.getByRole("button", { name: "Rotayı bitir" }).click();
    await page.getByRole("button", { name: "Yeni Görev" }).click();
    await page.getByRole("button", { name: "Başla", exact: true }).click();
    await expect(page.getByRole("button", { name: "İpucu (0/3)" })).toBeVisible();
    await expect(page.locator(".panel-footer-actions .tutorial-strip")).toHaveCount(0);
  });

  test("daily task is the same date puzzle for everyone: no difficulty override", async ({ page }) => {
    await openApp(page);
    // A difficulty picked in another mode must not leak into the daily task.
    await page.getByRole("button", { name: /Serbest Yolculuk/ }).click();
    await page.getByRole("group", { name: "Zorluk seçimi" }).getByRole("button", { name: "Zor" }).click();
    await page.getByRole("button", { name: "Ana Menüye Dön", exact: true }).click();
    await page.getByRole("button", { name: /Günün Görevi/ }).click();
    await expect(page.locator(".task-title")).toContainText(stopName(challenges.daily().destinationStopId));
    await expect(page.getByRole("group", { name: "Zorluk seçimi" })).toHaveCount(0);
  });

  test("daily date rolls over at Istanbul midnight without a reload", async ({ page }) => {
    // 23:59:00 in Istanbul (UTC+3).
    await openApp(page, { runningClock: "2026-12-21T20:59:00.000Z" });
    const daily = page.getByRole("button", { name: /Günün Görevi/ });
    await expect(daily).toContainText("2026-12-21");
    await page.clock.fastForward("02:00");
    await expect(daily).toContainText("2026-12-22");
  });
});

// M13 player experience: runs on every browser project, touch included.
test.describe("player experience", () => {
  let errors: string[];
  test.beforeEach(({ page }) => {
    errors = trackErrors(page);
  });
  test.afterEach(() => expect(errors).toEqual([]));

  test("first-time intro: offered, short, then replaced by a menu link after reload", async ({ page }, testInfo) => {
    await openApp(page);
    const cta = page.getByRole("button", { name: /İlk kez mi oynuyorsun\?/ });
    await press(page, testInfo, cta);
    const intro = challenges.intro();
    await expect(page.locator(".task-title")).toContainText(stopName(intro.destinationStopId));
    await expect(page.locator(".intro-steps li")).toHaveCount(4);
    await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
    const moves = await playEdges(page, testInfo, intro);
    expect(moves).toBeLessThanOrEqual(5);
    await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));
    await expect(page.locator(".mastery-stamps")).toBeVisible();
    await expect(page.getByRole("button", { name: "Günün Görevine Geç" })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(cta).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Tanıtım turu" })).toBeVisible();
  });

  test("disruption: closed stops are named before play and marked in the option list", async ({ page }, testInfo) => {
    await openApp(page);
    const challenge = challenges.disruption();
    const closed = challenge.constraints.forbiddenStopIds ?? [];
    expect(closed.length).toBeGreaterThan(0);
    await press(page, testInfo, page.getByRole("button", { name: /Kesinti Görevleri/ }));
    const rules = page.locator(".rule-list");
    for (const id of closed) await expect(rules).toContainText(stopName(id));
    await expect(page.locator(".panel-seed")).not.toContainText("senaryo");
    await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
    await playEdges(page, testInfo, challenge);
    await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));
    await expect(page.locator(".mastery-stamps")).toHaveAttribute("aria-label", /\(\d\/3\)/);
  });

  test("daily result shows a spoiler-free visual share card", async ({ page }, testInfo) => {
    await openApp(page);
    const daily = challenges.daily();
    await press(page, testInfo, page.getByRole("button", { name: /Günün Görevi/ }));
    await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
    await playEdges(page, testInfo, daily);
    await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));
    const card = page.locator(".share-preview");
    await expect(card).toContainText("◆");
    for (const id of [daily.startStopId, daily.destinationStopId]) await expect(card).not.toContainText(stopName(id));
    await press(page, testInfo, page.getByRole("button", { name: "Sonucu Paylaş" }));
    const copied = await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied);
    expect(copied.at(-1)).toBe(await card.innerText());
  });
});
