import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  challenges,
  expectNoHorizontalOverflow,
  openApp,
  playEdges,
  planMoves,
  trackErrors,
} from "./helpers.js";

const VIEWPORTS = [
  [1920, 1080],
  [1440, 900],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [360, 640],
] as const;

const SHOTS = process.env.SCREENSHOT_DIR;

async function expectMapPlayable(page: Page) {
  const canvas = page.locator(".map-canvas canvas");
  await expect(canvas).toBeVisible();
  const box = (await canvas.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + Math.min(box.height, 200)).toBeLessThanOrEqual(vp.height);
  expect(box.height).toBeGreaterThanOrEqual(200);
}

/** Every framed stop marker (start, destination, next) lies inside the visible canvas. */
async function expectKeyStopsInView(page: Page) {
  const canvasBox = (await page.locator(".map-canvas canvas").boundingBox())!;
  const labels = page.locator(".map-stop-label.is-key, .map-stop-label.is-dest");
  const count = await labels.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const b = (await labels.nth(i).boundingBox())!;
    const cx = b.x + b.width / 2;
    const bottom = b.y + b.height; // anchor point sits just below the label
    expect(cx).toBeGreaterThanOrEqual(canvasBox.x);
    expect(cx).toBeLessThanOrEqual(canvasBox.x + canvasBox.width);
    expect(bottom).toBeGreaterThanOrEqual(canvasBox.y);
    expect(bottom).toBeLessThanOrEqual(canvasBox.y + canvasBox.height);
  }
}

test.describe("responsive matrix", () => {
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || isMobile, "layout matrix runs once");

  for (const [width, height] of VIEWPORTS) {
    test(`${width}x${height}: every screen fits and the network stays visible`, async ({ page }, testInfo) => {
      const errors = trackErrors(page);
      await page.setViewportSize({ width, height });
      await openApp(page);
      const shot = async (name: string) => {
        await page.waitForTimeout(600); // camera easing (450ms)
        if (SHOTS) await page.screenshot({ path: `${SHOTS}/${width}x${height}-${name}.png` });
      };

      await expectNoHorizontalOverflow(page);
      await expectMapPlayable(page);
      // Scrolled to its top, the home menu shows the wordmark (no clipped overflow).
      const menu = page.getByRole("complementary", { name: "Ana menü" });
      await menu.evaluate((el) => el.scrollTo(0, 0));
      const menuTop = (await menu.boundingBox())!.y;
      expect((await page.getByRole("heading", { level: 1 }).boundingBox())!.y).toBeGreaterThanOrEqual(menuTop);
      await shot("home");

      await page.getByRole("button", { name: /Günün Görevi/ }).click();
      await page.getByRole("button", { name: "Başla", exact: true }).click();
      await expectNoHorizontalOverflow(page);
      await expectMapPlayable(page);
      await page.waitForTimeout(600);
      await expectKeyStopsInView(page);
      if (width > 900 && height >= 900) {
        // Tall desktop panel: next-stop options are not hidden behind an inner scroll.
        // After 3 daily moves the player faces 3 distinct options (rides and duplicates collapsed).
        const played = await playEdges(page, testInfo, challenges.daily(), 3);
        expect(await page.locator(".next-row").count()).toBeGreaterThanOrEqual(3);
        const clipped = await page
          .getByRole("region", { name: "Sıradaki durak" })
          .evaluate((el) => el.scrollHeight - el.clientHeight);
        expect(clipped).toBeLessThanOrEqual(1);
        for (let i = 0; i < played; i++) await page.getByRole("button", { name: "Geri al" }).click();
      }
      await shot("planning");

      await playEdges(page, testInfo, challenges.daily());
      await page.getByRole("button", { name: "Rotayı bitir" }).click();
      await expect(page.locator(".mastery-stamps")).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await expectMapPlayable(page);
      await shot("results");

      await page.getByRole("button", { name: "Ana Menü", exact: true }).click();
      await page.getByRole("button", { name: /Seferberlik/ }).click();
      await expectNoHorizontalOverflow(page);
      await shot("campaign");
      expect(errors).toEqual([]);
    });
  }
});

test.describe("accessibility", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "axe audit runs on Chromium");

  async function audit(page: Page) {
    // Audit the settled frame, not an entrance animation's partial opacity.
    await page.waitForFunction(() =>
      document.getAnimations().every((a) => a.playState !== "running" || (a.effect?.getTiming().iterations ?? 1) === Infinity),
    );
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .exclude(".maplibregl-canvas")
      .analyze();
    const serious = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }

  test("home, planning, results and dialogs have no serious axe violations", async ({ page }, testInfo) => {
    await openApp(page);
    await audit(page);
    await page.getByRole("button", { name: /Günün Görevi/ }).click();
    await audit(page);
    await page.getByRole("button", { name: "Başla", exact: true }).click();
    await audit(page);
    await playEdges(page, testInfo, challenges.daily());
    await page.getByRole("button", { name: "Rotayı bitir" }).click();
    await audit(page);
    await page.getByRole("button", { name: "Ana Menü", exact: true }).click();
    await page.getByRole("button", { name: "Hakkında ve Veri" }).click();
    await audit(page);
  });

  test("keyboard: number keys, undo shortcut, dialog focus trap and Escape", async ({ page }) => {
    const errors = trackErrors(page);
    await openApp(page);
    const routeChallenge = challenges.daily();

    // Reach and start the daily task with the keyboard only.
    const daily = page.getByRole("button", { name: /Günün Görevi/ });
    await daily.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Başla", exact: true }).focus();
    await page.keyboard.press("Enter");

    const first = planMoves(routeChallenge)[0]!.index;
    test.skip(first > 8, "first move is not on a number key");
    await page.keyboard.press(String(first + 1));
    await expect(page.getByRole("heading", { name: "Rotan (1 adım)" })).toBeVisible();
    await page.keyboard.press("Control+z");
    await expect(page.getByRole("heading", { name: "Rotan (0 adım)" })).toBeVisible();

    await page.keyboard.press("Escape");
    const pause = page.getByRole("dialog", { name: "Duraklatıldı" });
    await expect(pause).toBeVisible();
    await expect(pause.getByRole("button", { name: "Devam Et" })).toBeFocused();
    for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
    expect(await pause.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(pause).toBeHidden();

    // About dialog returns focus to its opener.
    await page.getByRole("button", { name: "Menü" }).click();
    await page.getByRole("dialog", { name: "Duraklatıldı" }).getByRole("button", { name: "Ana Menüye Çık" }).click();
    const about = page.getByRole("button", { name: "Hakkında ve Veri" });
    await about.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "Hakkında ve Veri" })).toBeVisible();
    await expect(page.getByRole("dialog").getByRole("link").first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(about).toBeFocused();
    expect(errors).toEqual([]);
  });

  test("touch targets on mobile are at least 24x24 CSS px", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile only");
    await openApp(page);
    await page.getByRole("button", { name: /Günün Görevi/ }).tap();
    await page.getByRole("button", { name: "Başla", exact: true }).tap();
    const small = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>("button, a[href]"))
        .filter((el) => el.offsetParent !== null)
        .map((el) => ({ t: el.innerText || el.getAttribute("aria-label"), r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width < 24 || r.height < 24)
        .map(({ t, r }) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`),
    );
    expect(small).toEqual([]);
  });

  test("reduced motion: camera jumps without easing", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openApp(page);
    const animations = await page.evaluate(() =>
      document.getAnimations().filter((a) => a.playState === "running" && Number(a.effect?.getTiming().duration ?? 0) > 1).length,
    );
    expect(animations).toBe(0);
  });
});

test.describe("map lifecycle", () => {
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || isMobile);

  test("repeated play/undo/screen cycles do not leak markers, canvases or heap", async ({ page }, testInfo) => {
    test.setTimeout(process.env.CI ? 240_000 : 120_000);
    const errors = trackErrors(page);
    await openApp(page);
    const routeChallenge = challenges.daily();
    const client = await page.context().newCDPSession(page);
    const heap = async () => {
      await client.send("HeapProfiler.collectGarbage");
      return (await client.send("Runtime.getHeapUsage")).usedSize;
    };
    const listeners = async () =>
      (await client.send("DOMDebugger.getEventListeners", {
        objectId: (await client.send("Runtime.evaluate", { expression: "window" })).result.objectId!,
      })).listeners.length;

    const cycle = async () => {
      await page.getByRole("button", { name: /Günün Görevi/ }).click();
      await page.getByRole("button", { name: "Başla", exact: true }).click();
      const played = await playEdges(page, testInfo, routeChallenge);
      for (let i = 0; i < played; i++) await page.getByRole("button", { name: "Geri al" }).click();
      await playEdges(page, testInfo, routeChallenge);
      await page.getByRole("button", { name: "Rotayı bitir" }).click();
      await page.getByRole("button", { name: "Ana Menü", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    };

    await cycle();
    const baseHeap = await heap();
    const baseListeners = await listeners();
    const baseMarkers = await page.locator(".maplibregl-marker").count();
    for (let i = 0; i < 8; i++) await cycle();

    expect(await page.locator(".map-canvas canvas").count()).toBe(1);
    expect(await page.locator(".maplibregl-marker").count()).toBe(baseMarkers);
    expect(await listeners()).toBe(baseListeners);
    const grown = (await heap()) - baseHeap;
    expect(grown).toBeLessThan(5 * 1024 * 1024);
    expect(errors).toEqual([]);
  });

  test("hovering and moving keep unchanged map labels instead of rebuilding them", async ({ page }) => {
    const errors = trackErrors(page);
    await openApp(page);
    await page.getByRole("button", { name: /Günün Görevi/ }).click();
    await page.getByRole("button", { name: "Başla", exact: true }).click();
    const destination = page.locator(".map-stop-label.is-dest");
    await expect(destination).toHaveCount(1);
    await destination.evaluate((el) => el.setAttribute("data-probe", "kept"));

    const firstOption = page.locator(".next-row").first();
    await firstOption.hover();
    await page.mouse.move(0, 0);
    await expect(page.locator('.map-stop-label[data-probe="kept"]')).toHaveCount(1);

    await firstOption.click();
    await expect(page.locator('.map-stop-label[data-probe="kept"]')).toHaveCount(1);
    expect(errors).toEqual([]);
  });
});
