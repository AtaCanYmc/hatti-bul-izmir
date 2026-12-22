import { expect, test } from "@playwright/test";
import { openApp, trackErrors } from "./helpers.js";

test.describe("data credibility (M14 phase 5)", () => {
  test("Hakkında ve Veri lists a retrieval date for every source and explains İZBAN times", async ({ page }) => {
    const errors = trackErrors(page);
    await openApp(page);
    await page.getByRole("button", { name: "Hakkında ve Veri" }).click();
    const dialog = page.getByRole("dialog", { name: "Hakkında ve Veri" });
    const sources = dialog.locator(".source-list li");
    await expect(sources).toHaveCount(6);
    for (const text of await sources.allTextContents()) expect(text).toMatch(/Alındı: 21 Aralık 2026/);
    await expect(dialog.getByText(/İZBAN sürelerinin çoğu/)).toBeVisible();
    await expect(dialog.getByText(/2026\.12\.22-izmir-m14/)).toBeVisible();
    expect(errors).toEqual([]);
  });
});
