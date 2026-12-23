import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { findConstrainedSolutions } from "../../../src/challenges/index.js";
import { LABEL_GAP } from "../src/map/camera.js";
import { campaign, challenges, graph, openApp, playEdges, press, STORAGE_KEY, stopName, trackErrors } from "./helpers.js";

// The daily for this date must pass through Şelale Parkı on the way from Mezarlıkbaşı to Gül.
const DATE = "2026-12-29";
const challenge = challenges.daily(DATE);
const required = challenge.constraints.requiredStopIds![0]!;
const ruleLine = (page: Page) => page.locator(".visit-progress");

async function openBriefing(page: Page, testInfo: TestInfo) {
  await openApp(page, { runningClock: `${DATE}T09:00:00.000Z` });
  await press(page, testInfo, page.getByRole("button", { name: /Günün Görevi/ }));
}
const begin = (page: Page, testInfo: TestInfo) =>
  press(page, testInfo, page.getByRole("button", { name: "Başla", exact: true }));

test.describe("a stop the task requires", () => {
  let errors: string[];
  test.beforeEach(({ page }) => {
    errors = trackErrors(page);
  });
  test.afterEach(() => expect(errors).toEqual([]));

  test("is named before the first move and ticked off once passed", async ({ page }, testInfo) => {
    await openBriefing(page, testInfo);
    const rule = page.locator(".rule-row", { hasText: "Zorunlu durak" });
    await expect(rule).toContainText(stopName(required));
    await expect(rule).toBeInViewport({ ratio: 0.95 });

    await begin(page, testInfo);
    await expect(ruleLine(page)).toHaveText(new RegExp(`^Önce ${stopName(required)}.* uğra$`));
    await expect(ruleLine(page)).toBeInViewport({ ratio: 0.95 });
    await playEdges(page, testInfo, challenge);
    await expect(ruleLine(page)).toHaveText(new RegExp(`^${stopName(required)}.* uğradın$`));
    await press(page, testInfo, page.getByRole("button", { name: "Rotayı bitir" }));
    await expect(page.locator(".mastery-stamps")).toBeVisible();
  });

  // Bornova 1 can be ridden without its required stop; the daily above cannot.
  test("campaign: skipping it is reported on arrival, before finishing", async ({ page }, testInfo) => {
    const levels = campaign.chapters.flatMap((c) => c.levels);
    const index = levels.findIndex((l) => l.id === "bornova-1");
    const level = levels[index]!.challenge;
    const skipped = level.constraints.requiredStopIds!;
    const careless = findConstrainedSolutions(graph, {
      forbiddenStopIds: skipped,
      startStopId: level.startStopId,
      targetStopId: level.destinationStopId,
    }).solutions[0]!.edges;

    const done = { completed: true, bestScore: 100, bestMastery: 1, attempts: 1 };
    const save = JSON.stringify({
      schemaVersion: 2,
      campaignLevels: Object.fromEntries(levels.slice(0, index).map((l) => [l.id, done])),
    });
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: STORAGE_KEY, value: save });
    await openApp(page);
    await press(page, testInfo, page.getByRole("button", { name: /Seferberlik/ }));
    const dialog = page.getByRole("dialog", { name: "Seferberlik" });
    await press(page, testInfo, dialog.getByRole("tab", { name: /Bornova/ }));
    await press(page, testInfo, dialog.locator(".level-tile").first());
    await expect(page.locator(".rule-row", { hasText: "Zorunlu durak" })).toContainText(stopName(skipped[0]!));
    await begin(page, testInfo);
    await playEdges(page, testInfo, level, Infinity, careless);
    await expect(ruleLine(page)).toHaveText(/ uğramadın$/);
    await expect(page.locator("[aria-live=polite]").first()).toContainText(/ uğramadın\.$/);
  });

  test("is marked on the map until the route has been there", async ({ page, browserName }, testInfo) => {
    test.skip(browserName === "firefox", "CI's headless Firefox has no WebGL, so no map to label");
    const label = page.locator(".map-stop-label.is-visit");
    await openBriefing(page, testInfo);
    await expect(label).toHaveText(stopName(required));
    await begin(page, testInfo);
    await expect(label).toHaveCount(1);
    await playEdges(page, testInfo, challenge);
    await expect(label).toHaveCount(0);
  });

  test("phones: the credit line covers neither the stop's ring nor the destination", async ({ page, browserName, isMobile }, testInfo) => {
    test.skip(browserName === "firefox" || !isMobile, "phone layout, needs WebGL");
    await openBriefing(page, testInfo);
    await begin(page, testInfo);
    await page.waitForTimeout(600); // camera easing (450ms)
    const credits = (await page.locator(".map-credits").boundingBox())!;
    for (const kind of ["is-visit", "is-dest"]) {
      const label = page.locator(`.map-stop-label.${kind}`);
      // A label sits LABEL_GAP above its stop, and the dot reaches about as far below the stop's centre.
      await expect
        .poll(async () => {
          const box = (await label.boundingBox())!;
          return box.y + box.height + 2 * LABEL_GAP;
        }, { message: `${kind} dot above the credit line` })
        .toBeLessThanOrEqual(credits.y);
    }
  });
});
