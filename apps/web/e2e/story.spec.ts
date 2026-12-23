import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { findConstrainedSolutions } from "../../../src/challenges/index.js";
import { buildJourney, type ObjectiveFamilyId, type StoryJourney } from "../../../src/stories/index.js";
import { expectNoHorizontalOverflow, graph, openApp, playEdges, press, stopName, trackErrors } from "./helpers.js";

/** The app asks for two random numbers per story; the stub counts up from `first`, so the test knows the seeds. */
const seedOf = (n: number) => `${n.toString(36)}-0`;

function firstOf(family: ObjectiveFamilyId): { first: number; journey: StoryJourney } {
  for (let first = 1; first < 200; first++) {
    const { journey } = buildJourney(graph, seedOf(first));
    if (journey?.plan.family === family) return { first, journey };
  }
  throw new Error(`no ${family} story`);
}

const nameOf = (j: StoryJourney) => j.character.persona.displayName;
const storyRow = (page: Page) => page.getByRole("button", { name: /İzmir'in Bir Günü/ });
const begin = (page: Page) => page.getByRole("button", { name: "Başla", exact: true });
const finish = (page: Page) => page.getByRole("button", { name: "Rotayı bitir" });

async function openStories(page: Page, first: number) {
  await page.addInitScript((from) => {
    let next = from;
    const original = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = ((array: ArrayBufferView) => {
      if (array instanceof Uint32Array && array.length === 2) {
        array[0] = next++;
        array[1] = 0;
        return array;
      }
      return original(array as Uint8Array<ArrayBuffer>);
    }) as typeof crypto.getRandomValues;
  }, first);
  await openApp(page);
  await expect(storyRow(page)).toBeVisible();
}

/** The fastest route that ignores the rule, as a player who skipped the brief would ride it. */
function carelessRoute({ trip }: StoryJourney) {
  return findConstrainedSolutions(graph, { startStopId: trip.start.id, targetStopId: trip.destination.id }).solutions[0]!.edges;
}

async function toPlanning(page: Page, testInfo: TestInfo) {
  await press(page, testInfo, storyRow(page));
  await press(page, testInfo, begin(page));
}

const SHOTS = process.env.SCREENSHOT_DIR;

test.describe("İzmir'in Bir Günü", () => {
  let errors: string[];
  test.beforeEach(({ page }) => {
    errors = trackErrors(page);
  });
  test.afterEach(() => {
    expect(errors).toEqual([]);
  });

  test("is offered on the home page as a beta, and called fictional", async ({ page }) => {
    await openApp(page);
    await expect(storyRow(page)).toBeVisible();
    await expect(storyRow(page)).toContainText("Beta");
    await expect(storyRow(page)).toContainText("Kurgu yolcular");
  });

  test("brief, visit, arrive, play again, new story", async ({ page }, testInfo) => {
    const { first, journey } = firstOf("visit-stop");
    const { challenge } = journey.puzzle;
    const via = challenge.constraints.requiredStopIds![0]!;
    await openStories(page, first);
    await press(page, testInfo, storyRow(page));

    const pass = page.getByRole("article", { name: "Yolcu kartı" });
    await expect(pass.getByRole("heading", { name: nameOf(journey) })).toBeFocused();
    await expect(pass).toContainText(journey.copy.brief);
    await expect(pass.getByRole("listitem")).toHaveCount(3);
    await expect(pass.getByRole("listitem").nth(1)).toContainText(new RegExp(`^${stopName(via)}.+, uğramak zorunlu$`));
    // Hidden from assistive tech: the name is written beside it.
    await expect(pass.locator("svg.portrait")).toHaveAttribute("aria-hidden", "true");

    await press(page, testInfo, begin(page));
    await expect(page.locator(".story-progress")).toContainText(/önce .+ uğra$/);
    await playEdges(page, testInfo, challenge);
    await expect(page.locator(".story-progress")).toContainText(/ uğradın$/);
    await press(page, testInfo, finish(page));
    await expect(page.locator(".pass-stamp")).toHaveText(/BULUŞTU|VARDI/);
    await expect(page.locator(".mastery-stamps")).toBeVisible();

    await press(page, testInfo, page.getByRole("button", { name: "Tekrar oyna" }));
    await expect(page.locator(".story-progress")).toContainText(nameOf(journey));
    await expect(page.locator(".route-track li")).toHaveText([stopName(challenge.startStopId)]);
    await playEdges(page, testInfo, challenge);
    await press(page, testInfo, finish(page));

    await press(page, testInfo, page.getByRole("button", { name: "Yeni hikâye" }));
    await expect(begin(page)).toBeVisible();
    await expect(pass).not.toContainText(journey.copy.brief);
  });

  test("the map labels the stop to visit until the route has been there", async ({ page, browserName }, testInfo) => {
    test.skip(browserName === "firefox", "CI's headless Firefox has no WebGL, so no map to label");
    const { first, journey } = firstOf("visit-stop");
    const { challenge } = journey.puzzle;
    const label = page.locator(".map-stop-label.is-visit");
    await openStories(page, first);
    await press(page, testInfo, storyRow(page));
    await expect(label).toHaveText(stopName(challenge.constraints.requiredStopIds![0]!));
    await press(page, testInfo, begin(page));
    await expect(label).toHaveCount(1);
    await playEdges(page, testInfo, challenge);
    await expect(label).toHaveCount(0);
  });

  test("skipping the stop fails: no stamp, the rule is named", async ({ page }, testInfo) => {
    const { first, journey } = firstOf("visit-stop");
    await openStories(page, first);
    await toPlanning(page, testInfo);
    await playEdges(page, testInfo, journey.puzzle.challenge, Infinity, carelessRoute(journey));
    await expect(page.locator(".story-progress.is-missed")).toContainText(/ uğramadın$/);
    await expect(page.locator("[aria-live=polite]").first()).toContainText(/ uğramadın\.$/);
    await press(page, testInfo, finish(page));
    const pass = page.getByRole("article", { name: "Yolcu kartı" });
    await expect(pass).toContainText("Rota geçersiz");
    await expect(pass).toContainText(", uğramadı");
    await expect(page.locator(".pass-stamp")).toHaveCount(0);
  });

  test("Başka hikâye draws another person and moves focus to them", async ({ page }, testInfo) => {
    await openStories(page, 1);
    await press(page, testInfo, storyRow(page));
    const text = page.locator(".pass-text");
    const before = await text.innerText();
    await press(page, testInfo, page.getByRole("button", { name: "Başka hikâye" }));
    await expect(text).not.toHaveText(before);
    await expect(page.locator(".pass-name")).toBeFocused();
  });

  test("a reload keeps the story, its route and hints; undo and reset never redraw it", async ({ page }, testInfo) => {
    const { first, journey } = firstOf("closed-stop");
    await openStories(page, first);
    await toPlanning(page, testInfo);
    await press(page, testInfo, page.getByRole("button", { name: /^İpucu/ }));
    await playEdges(page, testInfo, journey.puzzle.challenge, 1);
    const route = await page.locator(".route-track li").allInnerTexts();
    await page.reload();
    await expect(page.locator(".route-track li")).toHaveText(route);
    await expect(page.getByRole("button", { name: /^İpucu/ })).toHaveText("İpucu (1/3)");
    await press(page, testInfo, page.getByRole("button", { name: "Geri al" }));
    await expect(page.locator(".story-progress")).toHaveText(`${nameOf(journey)} · ${journey.copy.ruleLabel}`);
  });

  test("a playtest link opens one journey, told with or without its person", async ({ page }, testInfo) => {
    const { first, journey } = firstOf("visit-stop");
    const { challenge } = journey.puzzle;
    const link = `./?hikaye&yolculuk=${seedOf(first)}`;
    const trip = page.locator(".pass-line");
    // Leaving while a font still loads aborts it, which Firefox logs as an error.
    const fontsLoaded = () => page.evaluate(() => document.fonts.ready.then(() => undefined));
    // Straight to the brief: `openApp` waits for the home screen.
    await page.goto(link);
    await expect(page.locator(".pass-text")).toHaveText(journey.copy.brief);
    const storyTrip = await trip.innerText();

    await fontsLoaded();
    await page.goto(`${link}&sade`);
    const pass = page.getByRole("article", { name: "Görev bileti" });
    expect(await trip.innerText()).toBe(storyTrip);
    await expect(pass.locator("svg.portrait")).toHaveCount(0);
    await expect(page.locator("#root")).not.toContainText(nameOf(journey));
    await press(page, testInfo, begin(page));
    await playEdges(page, testInfo, challenge, 1);
    const route = await page.locator(".route-track li").allInnerTexts();
    await fontsLoaded();
    await page.reload();
    await expect(page.locator(".route-track li")).toHaveText(route);
    await press(page, testInfo, page.getByRole("button", { name: "Geri al" }));
    await playEdges(page, testInfo, challenge);
    await expect(page.locator("#root")).not.toContainText(nameOf(journey));
    await press(page, testInfo, finish(page));
    await expect(pass).toContainText("Vardın.");
    await expect(page.locator(".pass-stamp")).toHaveText("VARDI");
    await expect(page.locator("#root")).not.toContainText(nameOf(journey));
    await press(page, testInfo, page.getByRole("button", { name: "Yeni görev" }));
    await expect(begin(page)).toBeVisible();
    await expect(pass.locator("svg.portrait")).toHaveCount(0);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${testInfo.project.name}-plain.png` });
  });

  test("a reload after leaving a linked journey resumes the new one, also after Back", async ({ page }, testInfo) => {
    const { first } = firstOf("closed-stop");
    await page.goto(`./?hikaye&yolculuk=${seedOf(first)}&sade`);
    const linkedTrip = await page.locator(".pass-line").innerText();
    // Play the linked journey first, so there is an older history entry that holds its address.
    await press(page, testInfo, begin(page));
    await press(page, testInfo, page.getByRole("button", { name: "Duraklat" }));
    await press(page, testInfo, page.getByRole("dialog").getByRole("button", { name: "Ana Menüye Çık" }));
    await press(page, testInfo, storyRow(page));
    expect(await page.locator(".pass-line").innerText()).not.toBe(linkedTrip);
    await press(page, testInfo, begin(page));

    const track = page.locator(".route-track li");
    const reloadKeepsRoute = async () => {
      const route = await track.allInnerTexts();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await page.reload();
      await expect(track).toHaveText(route);
      // Still the plain version, without the person.
      await expect(page.locator(".story-progress strong")).toHaveCount(0);
    };
    await press(page, testInfo, page.locator(".next-row:not(.is-closed)").first());
    await reloadKeepsRoute();
    await page.goBack();
    await expect(page.getByRole("dialog")).toBeVisible();
    await reloadKeepsRoute();
  });

  test("a finished story counts once in the journal, whatever is clicked or reloaded", async ({ page, browserName, isMobile }) => {
    test.skip(browserName !== "chromium" || isMobile, "progress logic runs once");
    const { first, journey } = firstOf("closed-stop");
    await openStories(page, first);
    await storyRow(page).click();
    await begin(page).click();
    await playEdges(page, test.info(), journey.puzzle.challenge);
    await finish(page).dblclick();
    await expect(page.locator(".pass-stamp")).toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: /Yolculuk Günlüğü/ }).click();
    const dialog = page.getByRole("dialog", { name: "Yolculuk Günlüğü" });
    await expect(dialog).toContainText("Kesinti Görevleri ve İzmir'in Bir Günü sayılır.");
    await expect(dialog.locator(".journal-stat strong").first()).toHaveText("1");
    await expect(dialog.locator(".level-tile", { hasText: "Kesinti Çözücü" })).toContainText("Kazanıldı");
  });

  test("a story from another version is not resumed: the player is told and offered a new one", async ({ page }, testInfo) => {
    await openStories(page, 1);
    await toPlanning(page, testInfo);
    // The app saves on every change, so the old save is put in place as the next page loads.
    await page.addInitScript(() => {
      const key = "hatti-bul:play-session";
      const raw = sessionStorage.getItem(key);
      if (!raw || sessionStorage.getItem("aged")) return;
      const saved = JSON.parse(raw);
      saved.task.identity = saved.task.identity.replace("storyCatalogVersion=", "storyCatalogVersion=0.");
      sessionStorage.setItem(key, JSON.stringify(saved));
      sessionStorage.setItem("aged", "1");
    });
    await page.reload();
    const note = page.locator(".story-lost");
    await expect(note).toContainText("Yarım kalan hikâyen geri getirilemedi");
    await expectNoHorizontalOverflow(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/lost-${testInfo.project.name}.png` });
    await press(page, testInfo, note.getByRole("button", { name: "Yeni hikâye" }));
    await expect(page.locator(".pass-name")).toBeFocused();
    await press(page, testInfo, page.getByRole("button", { name: "Ana menüye dön" }));
    await expect(note).toHaveCount(0);
  });

  test("plays without WebGL or storage", async ({ page }, testInfo) => {
    const { first, journey } = firstOf("transfer-limit");
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type.startsWith("webgl")) return null;
        return (original as (...a: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof original;
      for (const name of ["localStorage", "sessionStorage"]) {
        Object.defineProperty(window, name, {
          configurable: true,
          get() {
            throw new DOMException("denied", "SecurityError");
          },
        });
      }
    });
    await openStories(page, first);
    await expect(page.getByRole("status").filter({ hasText: "WebGL" })).toBeVisible();
    await toPlanning(page, testInfo);
    await playEdges(page, testInfo, journey.puzzle.challenge);
    await press(page, testInfo, finish(page));
    await expect(page.locator(".pass-stamp")).toBeVisible();
  });

  test("no serious axe violations; touch targets are 44 px", async ({ page, browserName, isMobile }, testInfo) => {
    test.skip(browserName !== "chromium", "axe audit runs on Chromium");
    const { first, journey } = firstOf("visit-stop");
    const audit = async () => {
      await page.waitForFunction(() =>
        document.getAnimations().every((a) => a.playState !== "running" || (a.effect?.getTiming().iterations ?? 1) === Infinity),
      );
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .exclude(".maplibregl-canvas")
        .analyze();
      const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      if (!isMobile) return;
      const small = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>(".home-gulf-menu button, .play-panel button")]
          .map((el) => ({ t: el.innerText, r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.width < 44 || r.height < 44)
          .map(({ t }) => t),
      );
      expect(small).toEqual([]);
    };
    await openStories(page, first);
    await audit();
    await press(page, testInfo, storyRow(page));
    await audit();
    await press(page, testInfo, begin(page));
    await audit();
    await playEdges(page, testInfo, journey.puzzle.challenge);
    await press(page, testInfo, finish(page));
    await audit();
  });

  for (const [width, height] of [[1440, 900], [1024, 768], [844, 390], [768, 1024], [390, 844], [360, 640], [320, 568]] as const) {
    test(`${width}x${height}: every story screen fits`, async ({ page, browserName, isMobile }, testInfo) => {
      test.skip(browserName !== "chromium" || isMobile, "layout matrix runs once");
      const { first, journey } = firstOf("visit-stop");
      await page.setViewportSize({ width, height });
      await openStories(page, first);
      const shot = async (name: string) => {
        await expectNoHorizontalOverflow(page);
        expect((await page.locator(".map-canvas canvas").boundingBox())!.height).toBeGreaterThanOrEqual(200);
        if (!SHOTS) return;
        await page.waitForTimeout(700);
        await page.screenshot({ path: `${SHOTS}/${width}x${height}-${name}.png` });
      };
      const { challenge } = journey.puzzle;
      await shot("1-home");
      await storyRow(page).click();
      await shot("2-brief");
      // The name and the story are on screen without scrolling.
      if (height >= 568) await expect(page.locator(".pass-text")).toBeInViewport({ ratio: 0.5 });
      await begin(page).click();
      await shot("3-planning");
      await playEdges(page, testInfo, challenge);
      await finish(page).click();
      await expect(page.locator(".pass-stamp")).toBeVisible();
      await shot("4-arrived");
      await page.getByRole("button", { name: "Tekrar oyna" }).click();
      await playEdges(page, testInfo, challenge, Infinity, carelessRoute(journey));
      await finish(page).click();
      await shot("5-failed");
    });
  }
});
