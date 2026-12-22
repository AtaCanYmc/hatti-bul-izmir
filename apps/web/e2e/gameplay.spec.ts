import { expect, test } from "@playwright/test";
import {
  DAILY_KEY,
  challenges,
  openApp,
  playEdges,
  press,
  readProgress,
  stopName,
  trackErrors,
} from "./helpers.js";

test.describe("gameplay loops", () => {
  let errors: string[];
  test.beforeEach(async ({ page }) => {
    errors = trackErrors(page);
    await openApp(page);
  });
  test.afterEach(() => {
    expect(errors).toEqual([]);
  });

  test("daily: hint, undo, solve, mastery, share, replay, persistence after reload", async ({ page }, testInfo) => {
    const challenge = challenges.daily();
    await press(page, testInfo, page.getByRole("button", { name: /Günün Görevi/ }));
    await expect(page.locator(".task-title")).toContainText(stopName(challenge.destinationStopId));
    await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));

    // Premature finish (aria-disabled, still focusable) is rejected and announced.
    const finish = page.getByRole("button", { name: "Rotayı bitir" });
    await expect(finish).toHaveAttribute("aria-disabled", "true");
    await finish.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("[aria-live=polite]")).toHaveText("Henüz hedef durağa ulaşmadınız.");

    // Undo returns to the start.
    await playEdges(page, testInfo, challenge, 1);
    await press(page, testInfo, page.getByRole("button", { name: "Geri al" }));
    await expect(page.getByRole("button", { name: "Geri al" })).toBeDisabled();

    await playEdges(page, testInfo, challenge);
    await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));

    const stamps = page.locator(".mastery-stamps");
    await expect(stamps).toHaveAttribute("aria-label", "Ustalık (3/3)");
    // M14 F01: the tier comes with its reason.
    await expect(page.locator(".mastery-reason")).toHaveText(/^Ustalık: /);
    // F27 (D-021): the one undo above costs half the planning bonus, not the mastery.
    const planningRow = page.locator(".breakdown-row", { hasText: "Planlama" });
    await expect(planningRow).toContainText("Bir kez geri aldın.");
    await expect(planningRow.locator(".pts")).toHaveText("+10");

    await press(page, testInfo, page.getByRole("button", { name: /Sonucu Paylaş/ }));
    await expect(page.getByRole("button", { name: "Sonuç Kopyalandı" })).toBeVisible();
    const copied = await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied);
    expect(copied[0]).toContain(`HATTI BUL: İzmir (${DAILY_KEY})`);
    // Spoiler-free: no stop names in the share text.
    expect(copied[0]).not.toContain(stopName(challenge.destinationStopId));

    await press(page, testInfo, page.getByRole("button", { name: "Rotayı Tekrar İzle" }));
    await expect(page.locator(".mastery-stamps")).toBeVisible();

    const saved = await readProgress(page);
    expect(saved.dailyHistory[DAILY_KEY]).toMatchObject({ completed: true, bestMastery: 3 });

    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect((await readProgress(page)).dailyHistory[DAILY_KEY].completed).toBe(true);
    await expect(page.getByRole("button", { name: /Yolculuk Günlüğü \([1-9]\d*\/12\)/ })).toBeVisible();
  });

  test("hints cap mastery at tier 2", async ({ page }, testInfo) => {
    const routeChallenge = challenges.daily();
    await press(page, testInfo, page.getByRole("button", { name: /Günün Görevi/ }));
    await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
    for (let i = 1; i <= 3; i++) {
      await press(page, testInfo, page.getByRole("button", { name: /^İpucu/ }));
      await expect(page.getByRole("button", { name: `İpucu (${i}/3)` })).toBeVisible();
      await expect(page.locator(".panel-footer-actions .tutorial-strip")).not.toBeEmpty();
    }
    // M14 F05: no fourth hint.
    await expect(page.getByRole("button", { name: "İpucu (3/3)" })).toBeDisabled();
    await playEdges(page, testInfo, routeChallenge);
    await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));
    await expect(page.locator(".mastery-stamps")).toHaveAttribute("aria-label", "Verimli (2/3)");
    await expect(page.locator(".mastery-reason")).toHaveText("İpucu kullandın: bu görevde en fazla 2/3 alınabilir.");
  });

  test("hint is unavailable at the destination and a multi-click finish lands on the result", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.startsWith("mobile"), "clickCount bursts are a pointer-device check");
    const routeChallenge = challenges.daily();
    await press(page, testInfo, page.getByRole("button", { name: /Günün Görevi/ }));
    await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
    await playEdges(page, testInfo, routeChallenge);
    await expect(page.getByRole("button", { name: "İpucu (0/3)" })).toBeDisabled();
    // M14 F12: the 2nd and 3rd click of one burst must not hit the result screen's buttons.
    await page.getByRole("button", { name: "Rotayı bitir" }).click({ clickCount: 3 });
    await expect(page.locator(".mastery-stamps")).toHaveAttribute("aria-label", "Ustalık (3/3)");
    await expect(page.getByRole("button", { name: "Rotayı Tekrar İzle" })).toBeVisible();
  });

  test("campaign: solve level 1, unlock level 2, persist after reload", async ({ page }, testInfo) => {
    const routeChallenge = challenges.campaign(0);
    await press(page, testInfo, page.getByRole("button", { name: /Seferberlik/ }));
    const dialog = page.getByRole("dialog", { name: "Seferberlik" });
    await expect(dialog).toBeVisible();
    await press(page, testInfo, dialog.locator(".level-tile").first());
    const start = page.getByRole("button", { name: "Başla", exact: true });
    if (await start.isVisible()) await press(page, testInfo, start);
    await playEdges(page, testInfo, routeChallenge);
    await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));
    await expect(page.locator(".mastery-stamps")).toHaveAttribute("aria-label", /\(\d\/3\)/);
    await expect(page.getByRole("button", { name: /Sonraki Bölüm/ })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("button", { name: /Seferberlik/ })).toContainText("1/30");
    await press(page, testInfo, page.getByRole("button", { name: /Seferberlik/ }));
    const tiles = page.getByRole("dialog", { name: "Seferberlik" }).locator(".level-tile");
    await expect(tiles.nth(1)).toBeEnabled();
    await expect(tiles.nth(2)).toBeDisabled();
  });

  test("free journey: solve and start a new task", async ({ page }, testInfo) => {
    const routeChallenge = challenges.free();
    await press(page, testInfo, page.getByRole("button", { name: /Serbest Yolculuk/ }));
    await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
    await playEdges(page, testInfo, routeChallenge);
    await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));
    await expect(page.locator(".mastery-stamps")).toHaveAttribute("aria-label", /\(\d\/3\)/);
    await press(page, testInfo, page.getByRole("button", { name: "Yeni Görev" }));
    await expect(page.getByRole("button", { name: "Başla", exact: true })).toBeVisible();
  });

  test("disruption: solve around the simulated closure", async ({ page }, testInfo) => {
    const challenge = challenges.disruption();
    await press(page, testInfo, page.getByRole("button", { name: /Kesinti Görevleri/ }));
    await expect(page.locator(".task-title")).toContainText(stopName(challenge.destinationStopId));
    await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
    await playEdges(page, testInfo, challenge);
    await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));
    await expect(page.locator(".mastery-stamps")).toHaveAttribute("aria-label", /\(\d\/3\)/);
  });
});
