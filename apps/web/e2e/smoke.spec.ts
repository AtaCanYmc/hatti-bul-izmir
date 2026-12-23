import { expect, test } from "@playwright/test";
import { challenges, openApp, planMoves, stopName, trackErrors } from "./helpers.js";

// Deployment smoke: runs against the local production build in `make e2e` and
// against the live GitHub Pages site via `npm run smoke:prod` (PROD_URL).
test.describe("deployment smoke", () => {
  test("page, assets and metadata load; a daily move works", async ({ page, request, baseURL }) => {
    const errors = trackErrors(page);
    const failed: string[] = [];
    page.on("response", (res) => {
      if (res.url().startsWith(baseURL!) && res.status() >= 400) failed.push(`${res.status()} ${res.url()}`);
    });
    page.on("requestfailed", (req) => {
      if (req.url().startsWith(baseURL!)) failed.push(`failed ${req.url()}`);
    });

    await openApp(page);
    await expect(page).toHaveTitle("HATTI BUL: İzmir");
    await expect(page.locator(".map-canvas canvas")).toBeVisible();

    // Soft: report every missing tag/asset in one run instead of stopping at the first.
    const meta = (sel: string) =>
      page.evaluate((s) => document.querySelector(s)?.getAttribute("content") ?? null, sel);
    expect.soft(await meta('meta[name="description"]')).toBeTruthy();
    expect.soft(await meta('meta[property="og:image"]')).toMatch(/^https:\/\/.+\/og-image\.png$/);
    expect.soft(await meta('meta[name="twitter:card"]')).toBe("summary_large_image");
    const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
    expect.soft(JSON.parse(jsonLd ?? "{}").name).toBe("HATTI BUL: İzmir");

    for (const asset of ["favicon.svg", "apple-touch-icon.png", "og-image.png", "sitemap.xml", "manifest.webmanifest", "THIRD_PARTY_LICENSES.txt"]) {
      const res = await request.get(new URL(asset, baseURL).href);
      expect.soft(res.status(), asset).toBe(200);
    }

    const routeChallenge = challenges.daily();
    await page.getByRole("button", { name: /Günün Görevi/ }).click();
    await page.getByRole("button", { name: "Başla", exact: true }).click();
    const firstMove = planMoves(routeChallenge)[0]!;
    await page.locator(".next-row").nth(firstMove.index).click();
    await expect(page.getByRole("heading", { name: "Rotan (1 adım)" })).toBeVisible();
    await expect(page.locator(".route-track")).toContainText(stopName(firstMove.edges[firstMove.edges.length - 1]!.to));

    expect(failed).toEqual([]);
    expect(errors).toEqual([]);
  });

  // İzmir'in Bir Günü is a preview until its release decision (D-033): the live
  // home page must not offer it, and its address must work.
  test("the story preview opens only from its own address", async ({ page }) => {
    const errors = trackErrors(page);
    await openApp(page);
    await expect(page.getByRole("button", { name: /İzmir'in Bir Günü/ })).toHaveCount(0);

    // Firefox logs an error for a font still loading when the page is left.
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await openApp(page, { path: "./?hikaye" });
    await page.getByRole("button", { name: /İzmir'in Bir Günü/ }).click();
    await expect(page.locator(".story-pass svg").first()).toBeVisible();
    await page.getByRole("button", { name: "Başla", exact: true }).click();
    await page.locator(".next-row").first().click();
    await expect(page.getByRole("heading", { name: "Rotan (1 adım)" })).toBeVisible();
    expect(errors).toEqual([]);
  });
});
