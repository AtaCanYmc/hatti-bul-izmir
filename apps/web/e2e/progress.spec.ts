import { expect, test, type Page } from "@playwright/test";
import { challenges, openApp, playEdges, press, stopName, trackErrors } from "./helpers.js";

/** Opens Yolculuk Günlüğü from the home screen and returns the "Görev" count. */
async function journalMissions(page: Page) {
  await page.getByRole("button", { name: /Yolculuk Günlüğü/ }).click();
  const dialog = page.getByRole("dialog", { name: "Yolculuk Günlüğü" });
  await expect(dialog.getByText(/Tanıtım turu sayılmaz/)).toBeVisible();
  const count = Number(await dialog.locator(".journal-stat strong").first().innerText());
  return { dialog, count };
}

test.describe("progress integrity (M14 phase 4)", () => {
  let errors: string[];
  test.beforeEach(async ({ page }) => {
    errors = trackErrors(page);
    await openApp(page);
  });
  test.afterEach(() => {
    expect(errors).toEqual([]);
  });

  test.describe("journal counts every mode but the intro (D-018)", () => {
    test.skip(({ browserName, isMobile }) => browserName !== "chromium" || isMobile, "progress logic runs once");

    test("intro: counts nothing", async ({ page }, testInfo) => {
      await press(page, testInfo, page.getByRole("button", { name: /İlk kez mi oynuyorsun\?/ }));
      await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
      await playEdges(page, testInfo, challenges.intro());
      await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));
      await page.reload();
      expect((await journalMissions(page)).count).toBe(0);
    });

    test("free journey: counts as a mission", async ({ page }, testInfo) => {
      await press(page, testInfo, page.getByRole("button", { name: /Serbest Yolculuk/ }));
      await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
      await playEdges(page, testInfo, challenges.free());
      await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));
      await press(page, testInfo, page.getByRole("button", { name: "Ana Menü", exact: true }));
      const { dialog, count } = await journalMissions(page);
      expect(count).toBe(1);
      await expect(dialog.locator(".level-tile", { hasText: "İlk Yolculuk" })).toContainText("Kazanıldı");
    });

    test("disruption: counts and unlocks Kesinti Çözücü", async ({ page }, testInfo) => {
      await press(page, testInfo, page.getByRole("button", { name: /Kesinti Görevleri/ }));
      await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
      await playEdges(page, testInfo, challenges.disruption());
      await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));
      await press(page, testInfo, page.getByRole("button", { name: "Ana Menü", exact: true }));
      const { dialog, count } = await journalMissions(page);
      expect(count).toBe(1);
      await expect(dialog.locator(".level-tile", { hasText: "Kesinti Çözücü" })).toContainText("Kazanıldı");
    });
  });

  test("Back during play opens the pause menu instead of leaving", async ({ page }, testInfo) => {
    await press(page, testInfo, page.getByRole("button", { name: /Serbest Yolculuk/ }));
    await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
    await page.goBack();
    await expect(page.getByRole("dialog", { name: "Duraklatıldı" })).toBeVisible();
    await expect(page.locator(".task-inline")).toBeVisible();
    // Back again: still in the game, still paused.
    await page.goBack();
    await expect(page.getByRole("dialog", { name: "Duraklatıldı" })).toBeVisible();
    expect(page.url()).toContain("/hatti-bul-izmir/");
  });

  test("a reload mid-route restores the route and the hints used", async ({ page }, testInfo) => {
    const challenge = challenges.free();
    await press(page, testInfo, page.getByRole("button", { name: /Serbest Yolculuk/ }));
    await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
    await press(page, testInfo, page.getByRole("button", { name: /^İpucu/ }));
    const played = await playEdges(page, testInfo, challenge, 1);
    expect(played).toBe(1);
    const route = await page.locator(".route-track li").allInnerTexts();
    expect(route.length).toBeGreaterThan(1);
    await page.reload();
    await expect(page.locator(".route-track li")).toHaveText(route);
    await expect(page.getByRole("button", { name: /^İpucu/ })).toHaveText("İpucu (1/3)");
    await expect(page.locator(".task-inline")).toContainText(stopName(challenge.destinationStopId));
    // Undo back to the start: the task and the hint count still survive a reload.
    await press(page, testInfo, page.getByRole("button", { name: "Geri al" }));
    await page.reload();
    await expect(page.getByRole("button", { name: /^İpucu/ })).toHaveText("İpucu (1/3)");
    // Back on the home screen the saved route is forgotten.
    await page.getByRole("button", { name: "Duraklat" }).click();
    await page.getByRole("button", { name: /Ana Menü/ }).click();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".route-track")).toHaveCount(0);
  });

  test("daily share: copied note and the play URL at the end", async ({ page }, testInfo) => {
    await press(page, testInfo, page.getByRole("button", { name: /Günün Görevi/ }));
    await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
    await playEdges(page, testInfo, challenges.daily());
    await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));
    await press(page, testInfo, page.getByRole("button", { name: /Sonucu Paylaş/ }));
    await expect(page.getByRole("button", { name: "Sonuç Kopyalandı" })).toBeVisible();
    const copied = await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied);
    expect(copied[0]!.trimEnd().split("\n").at(-1)).toBe(new URL("./", page.url()).href);
    await expect(page.locator(".share-preview")).toContainText(new URL("./", page.url()).href);
  });

  test("a failed copy says so", async ({ page }, testInfo) => {
    await page.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error("denied")) },
      }),
    );
    await press(page, testInfo, page.getByRole("button", { name: /Günün Görevi/ }));
    await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
    await playEdges(page, testInfo, challenges.daily());
    await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));
    await press(page, testInfo, page.getByRole("button", { name: /Sonucu Paylaş/ }));
    await expect(page.getByText("Kopyalanamadı. Önizlemedeki metni seçip kendin kopyala.")).toBeVisible();
  });

  test("refused input shows a note: a number with no option, finishing early", async ({ page, isMobile }, testInfo) => {
    await press(page, testInfo, page.getByRole("button", { name: /Serbest Yolculuk/ }));
    await press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));
    const note = page.locator(".game-notice");
    if (!isMobile) {
      await page.keyboard.press("9");
      await expect(note).toHaveText("9 numaralı seçenek yok.");
    }
    // aria-disabled but focusable: Playwright will not click it, so press Enter on it.
    await page.getByRole("button", { name: "Rotayı bitir" }).focus();
    await page.keyboard.press("Enter");
    await expect(note).toHaveText("Henüz hedef durağa ulaşmadınız.");
    await expect(note).toBeHidden({ timeout: 5000 });
  });

  test("the briefing shows the difficulty that was chosen (F15)", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium", "generator check runs once");
    // Later seeds, where the generator used to fall back, are covered by the unit test.
    // Disruption offers only Karışık and Zor (D-020): a closed stop makes almost every task hard.
    for (const [mode, tiers] of [
      [/Serbest Yolculuk/, ["Kolay", "Orta", "Zor"]],
      [/Kesinti Görevleri/, ["Zor"]],
    ] as const) {
      await page.getByRole("button", { name: mode }).click();
      const picker = page.getByRole("group", { name: "Zorluk seçimi" });
      await expect(picker.getByRole("button")).toHaveText(["Karışık", ...tiers]);
      for (const tier of tiers) {
        await picker.getByRole("button", { name: tier }).click();
        await expect(page.locator(".rule-row", { hasText: /^Zorluk/ }).first().locator("strong")).toHaveText(tier);
      }
      await page.getByRole("button", { name: "Ana Menüye Dön", exact: true }).click();
    }
  });
});
