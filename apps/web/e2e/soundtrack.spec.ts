import { expect, test, type Page } from "@playwright/test";
import { openApp, trackErrors } from "./helpers.js";

/** Records every AudioBufferSourceNode the game starts: the soundtrack is the only one. */
async function recordMusic(page: Page) {
  await page.addInitScript(() => {
    const started: { loop: boolean; loopEnd: number; duration: number }[] = [];
    Object.assign(window, { __music: started });
    const original = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...args: Parameters<typeof original>) {
      started.push({ loop: this.loop, loopEnd: this.loopEnd, duration: this.buffer?.duration ?? 0 });
      return original.apply(this, args);
    } as typeof original;
  });
}

const musicStarts = (page: Page) =>
  page.evaluate(() => (window as unknown as { __music: { loop: boolean; loopEnd: number; duration: number }[] }).__music);

test.describe("soundtrack", () => {
  let errors: string[];
  let audioRequests: string[];
  test.beforeEach(async ({ page }) => {
    errors = trackErrors(page);
    audioRequests = [];
    page.on("request", (r) => {
      if (r.url().includes("/audio/")) audioRequests.push(r.url());
    });
    await recordMusic(page);
  });
  test.afterEach(() => {
    expect(errors).toEqual([]);
  });

  test("loads only after a gesture and loops the whole 120 s piece", async ({ page }) => {
    await openApp(page);
    await page.waitForTimeout(800);
    expect(audioRequests, "nothing is fetched before the player acts").toEqual([]);

    await page.getByRole("button", { name: /Günün Görevi/ }).click();
    await expect.poll(() => musicStarts(page).then((m) => m.length), { timeout: 15_000 }).toBe(1);
    const [music] = await musicStarts(page);
    expect(music!.loop).toBe(true);
    expect(music!.loopEnd).toBeCloseTo(120, 1);
    expect(music!.duration).toBeGreaterThan(119.9);
    expect(audioRequests[0]).toContain("/hatti-bul-izmir/audio/vapur.");

    // Starting play is another gesture: the soundtrack is not started twice.
    await page.getByRole("button", { name: "Başla", exact: true }).click();
    await page.waitForTimeout(500);
    expect(await musicStarts(page)).toHaveLength(1);
  });

  test("muting with the first click downloads nothing; unmuting starts the music", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: "Ses: Açık" }).click();
    await expect(page.getByRole("button", { name: "Ses: Kapalı" })).toBeVisible();
    await page.getByRole("button", { name: /Günün Görevi/ }).click();
    await page.waitForTimeout(1_000);
    expect(audioRequests).toEqual([]);
    expect(await musicStarts(page)).toHaveLength(0);

    await page.getByRole("button", { name: "Ana Menüye Dön", exact: true }).click();
    await page.getByRole("button", { name: "Ses: Kapalı" }).click();
    await expect.poll(() => musicStarts(page).then((m) => m.length), { timeout: 15_000 }).toBe(1);
  });
});
