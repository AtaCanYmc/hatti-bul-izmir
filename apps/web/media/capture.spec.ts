import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { challenges, openApp, planMoves, stopName } from "../e2e/helpers.js";

/**
 * Captures README screenshots, the gameplay GIF, Open Graph / GitHub social
 * artwork and the touch icon from the real production build. Nothing is
 * mocked except the clock (fixed daily puzzle) and clipboard.
 */
const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, "../../..");
const DOCS = join(ROOT, "docs/media");
const PUBLIC = join(here, "../public");
mkdirSync(DOCS, { recursive: true });

/** The share text ends with the page's own address, so the local build is served at the public one. */
const PUBLIC_URL = "https://atacanymc.com.tr/hatti-bul-izmir/";
async function openAtPublicAddress(page: Page, context: BrowserContext, baseURL: string) {
  await context.route(`${PUBLIC_URL}**`, async (route) => {
    const response = await context.request.get(route.request().url().replace(PUBLIC_URL, baseURL));
    await route.fulfill({ response });
  });
  await openApp(page, { path: PUBLIC_URL });
}

async function playDaily(page: Page, pauseMs: number) {
  const route = planMoves(challenges.daily());
  await page.getByRole("button", { name: /Günün Görevi/ }).click();
  await page.waitForTimeout(pauseMs * 2);
  await page.getByRole("button", { name: "Başla", exact: true }).click();
  await page.waitForTimeout(pauseMs * 2);
  for (const move of route) {
    const row = page.locator(".next-row").nth(move.index);
    await expect(row).toContainText(stopName(move.edges[move.edges.length - 1]!.to));
    await row.hover();
    await page.waitForTimeout(pauseMs / 2);
    await row.click();
    await page.waitForTimeout(pauseMs);
  }
  await page.getByRole("button", { name: "Rotayı bitir" }).click();
  await expect(page.locator(".mastery-stamps")).toBeVisible();
  await page.waitForTimeout(pauseMs * 3);
}

const settle = (page: Page) => page.waitForTimeout(900);
const jpg = (page: Page, name: string) =>
  page.screenshot({ path: join(DOCS, `${name}.jpg`), type: "jpeg", quality: 82 });

test("screenshots", async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openAtPublicAddress(page, context, baseURL!);
  await settle(page);
  await jpg(page, "home-desktop");

  const route = planMoves(challenges.daily());
  await page.getByRole("button", { name: /Günün Görevi/ }).click();
  await page.getByRole("button", { name: "Başla", exact: true }).click();
  await page.getByRole("button", { name: "Kapat" }).click();
  for (const move of route.slice(0, Math.ceil(route.length / 2))) {
    await page.locator(".next-row").nth(move.index).click();
  }
  await settle(page);
  await jpg(page, "planning-desktop");
  for (const move of route.slice(Math.ceil(route.length / 2))) {
    await page.locator(".next-row").nth(move.index).click();
  }
  await page.getByRole("button", { name: "Rotayı bitir" }).click();
  await settle(page);
  await jpg(page, "results-desktop");

  await page.getByRole("button", { name: "Ana Menü", exact: true }).click();
  await page.getByRole("button", { name: /Seferberlik/ }).click();
  await settle(page);
  await jpg(page, "campaign-desktop");

  // One fixed journey, so the picture stays the same from run to run.
  await page.goto(`${PUBLIC_URL}?hikaye&yolculuk=story-07-508`);
  await expect(page.locator(".story-pass svg").first()).toBeVisible();
  await settle(page);
  await jpg(page, "story-desktop");
});

test("mobile screenshots", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await openApp(page);
  await settle(page);
  await jpg(page, "home-mobile");
  await page.getByRole("button", { name: /Günün Görevi/ }).tap();
  await page.getByRole("button", { name: "Başla", exact: true }).tap();
  const route = planMoves(challenges.daily());
  await page.locator(".next-row").nth(route[0]!.index).tap();
  await page.locator(".play-panel").evaluate((el) => el.scrollTo(0, 0));
  await settle(page);
  await jpg(page, "planning-mobile");
  await context.close();
});

test("gameplay gif", async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const videoDir = join(here, "../test-results/media-video");
  rmSync(videoDir, { recursive: true, force: true });
  const size = { width: 1280, height: 720 };
  const context = await browser.newContext({ viewport: size, recordVideo: { dir: videoDir, size } });
  const page = await context.newPage();
  await openAtPublicAddress(page, context, baseURL!);
  await page.waitForTimeout(1200);
  await playDaily(page, 700);
  await context.close();

  const webm = join(videoDir, readdirSync(videoDir).find((f) => f.endsWith(".webm"))!);
  const gif = join(DOCS, "gameplay.gif");
  const filters = "fps=6,scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=48:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle";
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "0.8", "-i", webm, "-vf", filters, "-loop", "0", gif]);
});

test("social artwork and icons", async ({ page }) => {
  const logo = readFileSync(join(ROOT, "design/logo/horizontal-on-gulf.svg"), "utf8");
  const appIcon = readFileSync(join(ROOT, "design/logo/app-icon.svg"), "utf8");
  const shot = readFileSync(join(DOCS, "planning-desktop.jpg")).toString("base64");
  const tokens = readFileSync(join(ROOT, "design/tokens.css"), "utf8");

  const card = (w: number, h: number) => `<!doctype html><html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;600;800&display=block"><style>${tokens}
    html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:var(--gulf);font-family:var(--font),sans-serif;color:var(--lime)}
    .wrap{display:grid;grid-template-columns:${Math.round(w * 0.42)}px 1fr;height:100%}
    .copy{padding:${Math.round(h * 0.11)}px 0 0 ${Math.round(w * 0.05)}px;display:flex;flex-direction:column;gap:28px}
    .copy svg{width:${Math.round(w * 0.36)}px;height:auto}
    .tag{font-size:${Math.round(h * 0.052)}px;line-height:1.3;font-weight:600;max-width:${Math.round(w * 0.36)}px}
    .modes{font-size:${Math.round(h * 0.032)}px;opacity:.85;letter-spacing:.04em}
    .shot{margin:${Math.round(h * 0.09)}px 0 0 0;border:4px solid var(--ink);border-right:0;border-bottom:0;
      background:url(data:image/jpeg;base64,${shot}) left top/auto ${Math.round(h * 1.15)}px no-repeat}
    </style></head><body><div class="wrap"><div class="copy">${logo}
    <div class="tag">Gerçek İzmir ağında rota bulmacası. Aktar, kısalt, ustalaş.</div>
    <div class="modes">METRO · İZBAN · TRAMVAY · VAPUR · OTOBÜS</div></div><div class="shot"></div></div></body></html>`;

  for (const [w, h, file] of [
    [1200, 630, join(PUBLIC, "og-image.png")],
    [1280, 640, join(DOCS, "social-preview-1280x640.png")],
  ] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(card(w, h), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file });
  }

  await page.setViewportSize({ width: 180, height: 180 });
  await page.setContent(
    `<html><body style="margin:0;background:#35173d">${appIcon.replace('width="512" height="512"', 'width="180" height="180"')}</body></html>`,
  );
  await page.screenshot({ path: join(PUBLIC, "apple-touch-icon.png") });
});
