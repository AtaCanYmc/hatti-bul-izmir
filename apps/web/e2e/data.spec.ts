import { expect, test } from "@playwright/test";
import { openApp, STORAGE_KEY, trackErrors } from "./helpers.js";

test.describe("data credibility (M14 phase 5)", () => {
  test("Hakkında ve Veri lists a retrieval date for every source and explains İZBAN times", async ({ page }) => {
    const errors = trackErrors(page);
    await openApp(page);
    await page.getByRole("button", { name: "Hakkında ve Veri" }).click();
    const dialog = page.getByRole("dialog", { name: "Hakkında ve Veri" });
    const sources = dialog.locator(".source-list li");
    await expect(sources).toHaveCount(6);
    for (const text of await sources.allTextContents()) expect(text).toMatch(/Alındı: 21 Aralık 2026/);
    // The coastline is map artwork, not a transit source: its own line, with its own OSM date.
    await expect(dialog.locator(".map-source")).toContainText("© OpenStreetMap katkıcıları");
    await expect(dialog.locator(".map-source")).toContainText("ODbL-1.0");
    await expect(dialog.locator(".map-source")).toContainText("Alındı: 23 Aralık 2026");
    await expect(dialog.getByText(/İZBAN sürelerinin çoğu/)).toBeVisible();
    await expect(dialog.getByText(/2026\.12\.22-izmir-m14/)).toBeVisible();
    // The notices of the bundled libraries ship with the game.
    const notices = dialog.getByRole("link", { name: "Açık kaynak lisansları" });
    const file = await page.request.get(await notices.evaluate((a: HTMLAnchorElement) => a.href));
    expect(file.headers()["content-type"]).toContain("text/plain");
    expect(await file.text()).toContain("MapLibre contributors");
    expect(errors).toEqual([]);
  });
});

test.describe("campaign revision 2 (M14 phase 6, D-020)", () => {
  test("a save from before keeps Konak 1 completed, clears its score and leaves Konak 2 open", async ({ page }) => {
    const errors = trackErrors(page);
    const legacy = JSON.stringify({
      schemaVersion: 2,
      campaignLevels: {
        "konak-1": { completed: true, bestScore: 148, bestMastery: 3, attempts: 2 },
        "konak-4": { completed: true, bestScore: 131, bestMastery: 2, attempts: 1 },
      },
    });
    await page.addInitScript(({ key, value }) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem(key, value);
        sessionStorage.setItem("seeded", "1");
      }
    }, { key: STORAGE_KEY, value: legacy });
    await openApp(page);
    await page.getByRole("button", { name: /Seferberlik/ }).click();
    const tiles = page.getByRole("dialog", { name: "Seferberlik" }).locator(".level-tile");
    await expect(tiles.nth(0)).toContainText("Yeni bulmaca");
    await expect(tiles.nth(0)).not.toContainText("148");
    await expect(tiles.nth(1)).toBeEnabled();
    await expect(tiles.nth(3)).toContainText("131");
    expect(errors).toEqual([]);
  });
});
