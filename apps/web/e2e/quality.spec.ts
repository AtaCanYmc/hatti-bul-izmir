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
  [320, 480],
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
  const filters = (await page.locator(".map-filters").boundingBox())!;
  const labels = page.locator(".map-stop-label.is-key, .map-stop-label.is-dest");
  const count = await labels.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const b = (await labels.nth(i).boundingBox())!;
    const name = await labels.nth(i).innerText();
    // The whole label is on the map and not under the mode legend (F07).
    expect(b.x, name).toBeGreaterThanOrEqual(canvasBox.x - 1);
    expect(b.x + b.width, name).toBeLessThanOrEqual(canvasBox.x + canvasBox.width + 1);
    expect(b.y, name).toBeGreaterThanOrEqual(canvasBox.y - 1);
    expect(b.y + b.height, name).toBeLessThanOrEqual(canvasBox.y + canvasBox.height + 1);
    const underFilters =
      b.x < filters.x + filters.width && b.x + b.width > filters.x && b.y < filters.y + filters.height && b.y + b.height > filters.y;
    expect(underFilters, `${name} under the mode legend`).toBe(false);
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
      // F19: on arrival "Rotayı bitir" is on screen; the result opens at its top with the score showing.
      // 0.95, not 1: scrollIntoView can stop half a CSS pixel short on fractional layouts.
      await expect(page.getByRole("button", { name: "Rotayı bitir" })).toBeInViewport({ ratio: 0.95 });
      await page.getByRole("button", { name: "Rotayı bitir" }).click();
      await expect(page.locator(".mastery-stamps")).toBeInViewport();
      expect(await page.locator(".play-panel").evaluate((el) => el.scrollTop)).toBe(0);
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
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /Seferberlik/ }).click();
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
    await page.getByRole("button", { name: "Duraklat" }).click();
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

  test("touch targets on touch screens are at least 44x44 CSS px", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile only");
    await openApp(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const small = () =>
      page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLElement>("button, a[href]"))
          .filter((el) => el.offsetParent !== null || el.closest(".maplibregl-ctrl"))
          .map((el) => ({ t: el.innerText || el.getAttribute("aria-label"), r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 0 && (r.width < 44 || r.height < 44))
          .map(({ t, r }) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`),
      );
    expect(await small(), "home").toEqual([]);
    await page.getByRole("button", { name: /Seferberlik/ }).tap();
    expect(await small(), "campaign").toEqual([]);
    await page.getByRole("dialog").getByRole("button", { name: "Kapat" }).tap();
    await page.getByRole("button", { name: /Serbest Yolculuk/ }).tap();
    expect(await small(), "briefing").toEqual([]);
    await page.getByRole("button", { name: "Başla", exact: true }).tap();
    expect(await small(), "planning").toEqual([]);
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

test.describe("screen reader and keyboard (M14 phase 2)", () => {
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || isMobile);

  const live = (page: Page) => page.locator("[aria-live=polite]");
  const focusIsLost = (page: Page) =>
    page.evaluate(() => document.activeElement === null || document.activeElement === document.body);

  test("focus follows the view; results and hints are announced; leaving play clears the live region", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await openApp(page);
    await page.getByRole("button", { name: /Günün Görevi/ }).click();
    await expect(page.getByRole("button", { name: "Başla", exact: true })).toBeVisible();
    expect(await focusIsLost(page), "after opening the briefing").toBe(false);

    await page.getByRole("button", { name: "Başla", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Sıradaki durak" })).toBeFocused();

    await page.getByRole("button", { name: /^İpucu/ }).click();
    await expect(live(page)).toHaveText(/^İpucu 1:/);

    const [firstMove, ...rest] = planMoves(challenges.daily());
    await page.locator(".next-row").nth(firstMove!.index).click();
    await expect(page.getByRole("heading", { name: "Sıradaki durak" })).toBeFocused();
    for (const move of rest) await page.locator(".next-row").nth(move.index).click();
    await page.getByRole("button", { name: "Rotayı bitir" }).click();
    await expect(page.getByRole("heading", { name: "Sonuç" })).toBeFocused();
    await expect(live(page)).toHaveText(/^Sonuç: \d+ puan\. .+/);

    await page.getByRole("button", { name: "Ana Menü", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await expect(live(page)).toHaveText("");
    expect(errors).toEqual([]);
  });

  test("pause dialog: Escape and Tab work even when focus was lost; the background is inert", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: /Günün Görevi/ }).click();
    await page.getByRole("button", { name: "Başla", exact: true }).click();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Escape");
    const pause = page.getByRole("dialog", { name: "Duraklatıldı" });
    await expect(pause.getByRole("button", { name: "Devam Et" })).toBeFocused();
    await expect(page.locator(".play-panel")).toHaveAttribute("inert", "");

    // Focus dropped to <body>: Tab pulls it back into the dialog; Enter cannot reach the panel.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Tab");
    expect(await pause.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Escape");
    await expect(pause).toBeHidden();
    await expect(page.locator(".play-panel")).not.toHaveAttribute("inert", "");
    await expect(page.getByRole("heading", { name: "Rotan (0 adım)" })).toBeVisible();
  });

  test("accessible names: options say mode and line, difficulty is pressed, controls are Turkish", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: /Serbest Yolculuk/ }).click();
    await expect(page.getByRole("button", { name: "Karışık", pressed: true })).toBeVisible();
    await page.getByRole("button", { name: "Zor", exact: true }).click();
    await expect(page.getByRole("button", { name: "Zor", pressed: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Karışık", pressed: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Ana menüye dön", exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Başla", exact: true }).click();
    const names = await page.locator(".next-row").evaluateAll((rows) =>
      rows.map((r) => r.querySelector(".sr-only")?.textContent ?? ""),
    );
    expect(names.length).toBeGreaterThan(0);
    for (const n of names) expect(n).toMatch(/^((Metro|İZBAN|Tramvay|Vapur|Otobüs), Hat .+|Yürüyerek aktarma): $/);
    await expect(page.getByRole("button", { name: "Duraklat" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Yakınlaştır" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Uzaklaştır" })).toBeVisible();
  });

  test("campaign: arrow keys move between chapter tabs; locked stages stay readable", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: /Seferberlik/ }).click();
    const tab = (name: RegExp) => page.getByRole("tab", { name });
    await tab(/^Konak/).focus();
    await page.keyboard.press("ArrowRight");
    await expect(tab(/^Karşıyaka/)).toBeFocused();
    await expect(tab(/^Karşıyaka/)).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("End");
    await expect(tab(/^Körfez/)).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(tab(/^Konak/)).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(tab(/^Körfez/)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(tab(/^Konak/)).toHaveAttribute("aria-selected", "true");
    expect(await page.getByRole("tab").evaluateAll((t) => t.filter((el) => el.tabIndex === 0).length)).toBe(1);

    const ratio = await page.locator(".level-tile:disabled .muted-note").first().evaluate((el) => {
      const rgb = (c: string) => c.match(/\d+/g)!.slice(0, 3).map(Number);
      const lum = (c: string) => {
        const [r, g, b] = rgb(c).map((v) => {
          const x = v / 255;
          return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const fg = lum(getComputedStyle(el).color);
      const bg = lum(getComputedStyle(el.closest(".level-tile")!).backgroundColor);
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe("phone layout (M14 phase 3)", () => {
  test.skip(({ isMobile }) => !isMobile, "phones only");

  test("legend folds, the panel opens at the top, touch copy", async ({ page }) => {
    // The camera settles before the legend opens, so only the legend's resize can move the labels.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openApp(page);
    await page.getByRole("button", { name: /Serbest Yolculuk/ }).tap();
    await page.getByRole("button", { name: "Başla", exact: true }).tap();
    const panel = page.locator(".play-panel");
    await expect.poll(() => panel.evaluate((el) => el.scrollTop)).toBe(0);
    await expect(page.getByText("1–9")).toHaveCount(0);
    await expect(page.getByText(/haritadaki sarı durağa dokunarak/)).toBeVisible();

    const toggle = page.getByRole("button", { name: /^Hatlar/ });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("button", { name: "Metro", exact: true })).toBeHidden();
    await toggle.tap();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    // The opened legend is bigger: option and destination labels move out from under it without the map moving.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const buttons = [...document.querySelectorAll(".map-filters button")].map((b) => b.getBoundingClientRect());
          return [...document.querySelectorAll(".map-stop-label.is-next, .map-stop-label.is-dest")].filter((el) => {
            const r = el.getBoundingClientRect();
            return buttons.some((b) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top);
          }).length;
        }),
      )
      .toBe(0);
    // Bus starts hidden unless the task's start or destination is a bus stop, so check the flip itself.
    const bus = page.getByRole("button", { name: "Otobüs", exact: true });
    const wasShown = (await bus.getAttribute("aria-pressed")) === "true";
    await bus.tap();
    await expect(bus).toHaveAttribute("aria-pressed", wasShown ? "false" : "true");
    await expect(toggle).toHaveText(wasShown ? "Hatlar (4/5)" : "Hatlar (5/5)");
  });

  test("tapping an option's map label picks it", async ({ page }) => {
    // The camera jumps instead of easing, so labels are still when the finger lands.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openApp(page);
    await page.getByRole("button", { name: /Serbest Yolculuk/ }).tap();
    await page.getByRole("button", { name: "Başla", exact: true }).tap();
    // The label drawn on top at its own centre: that is the one a finger reaches.
    const labels = page.locator(".map-stop-label.is-next");
    await expect(labels.first()).toBeVisible();
    const index = await labels.evaluateAll((els) =>
      els.findIndex((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      }),
    );
    expect(index).toBeGreaterThanOrEqual(0);
    const option = labels.nth(index);
    const name = (await option.locator("span").last().innerText()).trim();
    await option.tap();
    await expect(page.locator(".route-track")).toContainText(name);
  });

  test("no label from the previous task survives Yeni Görev", async ({ page }, testInfo) => {
    await openApp(page);
    await page.getByRole("button", { name: /Serbest Yolculuk/ }).tap();
    await page.getByRole("button", { name: "Başla", exact: true }).tap();
    await playEdges(page, testInfo, challenges.free());
    await page.getByRole("button", { name: "Rotayı bitir" }).tap();
    await page.getByRole("button", { name: "Yeni Görev" }).tap();
    await page.getByRole("button", { name: "Başla", exact: true }).tap();
    const allowed = [
      await page.locator(".task-inline").innerText(),
      ...(await page.locator(".next-name").allInnerTexts()),
    ].join(" | ");
    const labels = await page.locator(".map-stop-label span:last-child").allInnerTexts();
    expect(labels.length).toBeGreaterThan(0);
    for (const name of labels) expect(allowed, `stale label ${name}`).toContain(name.trim());
  });

  test("reaching the destination brings Rotayı bitir on screen", async ({ page }, testInfo) => {
    await openApp(page);
    await page.getByRole("button", { name: /Günün Görevi/ }).tap();
    await page.getByRole("button", { name: "Başla", exact: true }).tap();
    await playEdges(page, testInfo, challenges.daily());
    // 0.95, not 1: scrollIntoView can stop half a CSS pixel short on fractional layouts.
    await expect(page.getByRole("button", { name: "Rotayı bitir" })).toBeInViewport({ ratio: 0.95 });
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
