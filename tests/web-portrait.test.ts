import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { APPEARANCE_CATALOG, generateCharacter } from "../src/characters/index.js";
import type { Appearance } from "../src/characters/index.js";
import { buildPortrait, canRender, EXPRESSIONS, fallbackPortrait } from "../apps/web/src/portrait/buildPortrait.js";
import { SVG_ATTRS, SVG_TAGS, type SvgNode } from "../apps/web/src/portrait/svg.js";

const seeds = (n: number, prefix = "story-02-test") => Array.from({ length: n }, (_, i) => `${prefix}-${i}`);
const walk = (node: SvgNode, visit: (n: SvgNode) => void) => {
  visit(node);
  node.children?.forEach((c) => walk(c, visit));
};
const parts = (node: SvgNode) => (node.children ?? []).map((c) => String(c.attrs["data-part"]));
const part = (node: SvgNode, name: string) => node.children?.find((c) => c.attrs["data-part"] === name);
const sha = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);

/** Back to front; a layer may be missing when it has nothing to draw, but never out of order. */
const Z_ORDER = [
  "back-hair", "body", "neck", "neckline", "ears", "headscarf-drape", "face", "eyes", "brows", "nose",
  "mouth", "front-hair", "earrings", "glasses", "headwear", "headphones",
];

describe("portrait renderer", () => {
  it("draws every catalog entry: 1,000 characters render without the fallback", () => {
    for (const s of seeds(1000)) {
      const { appearance } = generateCharacter(s);
      expect(canRender(appearance), s).toBe(true);
      expect(buildPortrait(appearance).attrs["data-part"], s).toBeUndefined();
    }
  });

  it("emits only trusted SVG: known tags and attributes, finite numbers, no links or scripts", () => {
    for (const s of seeds(300)) {
      for (const e of EXPRESSIONS) {
        walk(buildPortrait(generateCharacter(s).appearance, e), (nd) => {
          expect(SVG_TAGS.has(nd.tag), nd.tag).toBe(true);
          for (const [k, v] of Object.entries(nd.attrs)) {
            expect(SVG_ATTRS.has(k), `${s}: ${k}`).toBe(true);
            expect(String(v)).not.toMatch(/NaN|Infinity|undefined|url\(|javascript:|</);
          }
        });
      }
    }
  });

  it("keeps the z-order fixed for every combination", () => {
    for (const s of seeds(1000)) {
      const order = parts(buildPortrait(generateCharacter(s).appearance)).map((p) => Z_ORDER.indexOf(p));
      expect(order.every((i) => i >= 0)).toBe(true);
      expect([...order].sort((a, b) => a - b)).toEqual(order);
    }
  });

  it("is reproducible: same appearance, same SVG; pinned over 200 characters and four expressions", () => {
    const a = generateCharacter("story-02-golden").appearance;
    expect(buildPortrait(a)).toEqual(buildPortrait(a));
    const all = seeds(200, "story-02-golden").flatMap((s) => EXPRESSIONS.map((e) => buildPortrait(generateCharacter(s).appearance, e)));
    expect(sha(all)).toBe("3c3ca35ec55889cf");
  });

  it("expressions change only eyes, brows and mouth", () => {
    for (const s of seeds(100)) {
      const a = generateCharacter(s).appearance;
      const base = buildPortrait(a, "positive");
      for (const e of EXPRESSIONS) {
        const other = buildPortrait(a, e);
        for (const name of parts(base)) {
          if (!["eyes", "brows", "mouth"].includes(name)) expect(part(other, name), `${s} ${e} ${name}`).toEqual(part(base, name));
        }
      }
      expect(new Set(EXPRESSIONS.map((e) => JSON.stringify(part(buildPortrait(a, e), "mouth")))).size).toBe(4);
    }
  });

  it("layers respect occlusion: a headscarf hides hair and ears, no hair is drawn for bald, glasses sit over front hair", () => {
    const base: Appearance = generateCharacter("story-02-base").appearance;
    const scarf = buildPortrait({ ...base, hairId: "long-straight", hairColorId: "black", accessoryIds: ["headscarf"] });
    expect(part(scarf, "back-hair")).toBeUndefined();
    expect(part(scarf, "ears")).toBeUndefined();
    expect(part(scarf, "headscarf-drape")).toBeDefined();

    const bald = buildPortrait({ ...base, hairId: "bald", hairColorId: null, accessoryIds: [] });
    expect(part(bald, "back-hair")).toBeUndefined();
    expect(part(bald, "front-hair")).toBeUndefined();

    const specs = parts(buildPortrait({ ...base, hairId: "wavy-medium", hairColorId: "brown", accessoryIds: ["glasses-round"] }));
    expect(specs.indexOf("glasses")).toBeGreaterThan(specs.indexOf("front-hair"));

    // Curls never rise above a cap or beanie.
    for (const hat of ["cap", "beanie"]) {
      const node = buildPortrait({ ...base, hairId: "curly-short", hairColorId: "black", accessoryIds: [hat] });
      walk(part(node, "front-hair")!, (nd) => {
        if (nd.tag === "circle") expect(Number(nd.attrs.cy)).toBeGreaterThanOrEqual(50);
      });
    }
  });

  it("unknown or retired part ids get the neutral fallback, never a half-drawn face", () => {
    const a = generateCharacter("story-02-base").appearance;
    for (const broken of [
      { ...a, faceId: "triangle" },
      { ...a, skinToneId: "skin-99" },
      { ...a, hairId: "mohawk" },
      { ...a, hairId: "crop", hairColorId: null },
      { ...a, eyesId: "laser" },
      { ...a, accessoryIds: ["monocle"] },
    ]) {
      expect(canRender(broken)).toBe(false);
      expect(buildPortrait(broken)).toEqual(fallbackPortrait());
    }
  });

  it("every catalog part id has a drawing", () => {
    const a = generateCharacter("story-02-base").appearance;
    const cat = APPEARANCE_CATALOG;
    for (const f of cat.faces) expect(canRender({ ...a, faceId: f.id }), f.id).toBe(true);
    for (const e of cat.eyes) expect(canRender({ ...a, eyesId: e.id }), e.id).toBe(true);
    for (const b of cat.brows) expect(canRender({ ...a, browsId: b.id }), b.id).toBe(true);
    for (const m of cat.mouths) expect(canRender({ ...a, mouthId: m.id }), m.id).toBe(true);
    for (const o of cat.outfits) expect(canRender({ ...a, outfitId: o.id }), o.id).toBe(true);
    for (const h of cat.hairStyles) expect(canRender({ ...a, hairId: h.id, hairColorId: h.hasHair ? "black" : null }), h.id).toBe(true);
    for (const x of cat.accessories) expect(canRender({ ...a, accessoryIds: [x.id] }), x.id).toBe(true);
  });
});
