import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  APPEARANCE_CATALOG,
  PERSONA_CATALOG,
  generateCharacter,
  sampleCharacters,
  validateAppearanceCatalog,
  validateCharacter,
  validatePersonaCatalog,
} from "../src/characters/index.js";
import type { AppearanceCatalog, Character, PersonaCatalog } from "../src/characters/index.js";

const sha = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
const seeds = (n: number, prefix = "story-01-test") => Array.from({ length: n }, (_, i) => `${prefix}-${i}`);

/**
 * Golden output of CHARACTER_GENERATOR_VERSION 1.0.0 with catalogs 1.0.0. If one of these changes,
 * a saved story would show a different person: bump the matching version instead of re-pinning.
 */
const GOLDEN_ONE: Character = {
  identity: { seed: "story-01-golden", characterGeneratorVersion: "1.0.0", personaCatalogVersion: "1.0.0", appearanceCatalogVersion: "1.0.0" },
  persona: {
    personId: "p-156f668360d94196",
    nameId: "safak",
    displayName: "Şafak",
    ageBandId: "50-64",
    occupationId: "architect",
    contextId: "weekend-outing",
    dispositionIds: ["curious", "talkative"],
    interestIds: ["football", "music"],
    routePreferenceId: "explores",
  },
  appearance: {
    faceId: "heart",
    skinToneId: "skin-7",
    hairId: "crop",
    hairColorId: "black",
    eyesId: "hooded",
    eyeColorId: "hazel",
    browsId: "straight",
    mouthId: "wide",
    outfitId: "shirt",
    outfitColorId: "plum",
    accessoryIds: ["cap"],
  },
};
const GOLDEN_1000 = "5d2554da2a5c51a2";

describe("character catalogs", () => {
  it("the shipped catalogs validate with no issues", () => {
    expect(validatePersonaCatalog(PERSONA_CATALOG)).toEqual([]);
    expect(validateAppearanceCatalog(APPEARANCE_CATALOG)).toEqual([]);
  });

  it("the validator reports duplicates, empty pools, unknown references, bad colours and minors", () => {
    const persona: PersonaCatalog = {
      ...PERSONA_CATALOG,
      givenNames: [...PERSONA_CATALOG.givenNames, { id: "deniz", label: "Deniz" }],
      interests: [],
      ageBands: [...PERSONA_CATALOG.ageBands, { id: "16-17", label: "16–17", minAge: 16, maxAge: 17 }],
      occupations: [...PERSONA_CATALOG.occupations, { id: "pilot", label: "Pilot", kind: "work", ageBandIds: ["nope"] }],
    };
    const issues = validatePersonaCatalog(persona).map((i) => `${i.path}: ${i.message}`);
    expect(issues).toEqual(
      expect.arrayContaining([
        "givenNames.deniz: duplicate id",
        "interests: pool is empty",
        "ageBands.16-17: the cast is adults only",
        'occupations.pilot.ageBandIds: unknown id "nope"',
      ]),
    );

    const appearance: AppearanceCatalog = {
      ...APPEARANCE_CATALOG,
      skinTones: [...APPEARANCE_CATALOG.skinTones, { id: "skin-x", label: "X", hex: "brown" }],
      accessories: [
        ...APPEARANCE_CATALOG.accessories,
        { id: "scarf", label: "Atkı", group: "ears", excludes: ["cap"], excludesHair: ["mohawk"] },
      ],
    };
    const aIssues = validateAppearanceCatalog(appearance).map((i) => `${i.path}: ${i.message}`);
    expect(aIssues).toEqual(
      expect.arrayContaining([
        "skinTones.skin-x: not a #rrggbb colour: brown",
        'accessories.scarf.excludesHair: unknown id "mohawk"',
        'accessories.scarf.excludes: "cap" does not exclude "scarf" back',
      ]),
    );
  });

  it("an occupation with no fitting travel context is caught before it can dead-end sampling", () => {
    const persona: PersonaCatalog = {
      ...PERSONA_CATALOG,
      contexts: PERSONA_CATALOG.contexts.filter((c) => c.occupationKinds.length > 0 && !c.occupationKinds.includes("retired")),
    };
    expect(validatePersonaCatalog(persona).map((i) => i.path)).toContain("occupations.retired");
  });
});

describe("character generator", () => {
  afterEach(() => vi.restoreAllMocks());

  it("is deterministic and matches the pinned golden output", () => {
    expect(generateCharacter("story-01-golden")).toEqual(GOLDEN_ONE);
    expect(JSON.stringify(generateCharacter("story-01-golden"))).toBe(JSON.stringify(GOLDEN_ONE));
    expect(sha(seeds(1000, "story-01-golden").map((s) => generateCharacter(s)))).toBe(GOLDEN_1000);
  });

  it("never touches Math.random", () => {
    vi.spyOn(Math, "random").mockImplementation(() => {
      throw new Error("Math.random used");
    });
    expect(() => seeds(50).forEach((s) => generateCharacter(s))).not.toThrow();
  });

  it("1,000 seeds: no invalid combinations, a distinct person id each, every catalog entry used", () => {
    const report = sampleCharacters(1000, "story-01-test");
    expect(report.invalid).toBe(0);
    expect(report.firstIssues).toEqual([]);
    expect(report.uniquePersonIds).toBe(1000);
    // Every pool of both catalogs is in the report, with every one of its ids.
    const fieldOf: Record<string, string> = {
      givenNames: "name", ageBands: "ageBand", occupations: "occupation", contexts: "context",
      dispositions: "disposition", interests: "interest", routePreferences: "routePreference",
      faces: "face", skinTones: "skinTone", hairStyles: "hair", hairColors: "hairColor", eyes: "eyes",
      eyeColors: "eyeColor", brows: "brows", mouths: "mouth", outfits: "outfit", outfitColors: "outfitColor",
      accessories: "accessory",
    };
    for (const cat of [PERSONA_CATALOG, APPEARANCE_CATALOG] as const) {
      for (const [pool, entries] of Object.entries(cat)) {
        if (pool === "version") continue;
        const field = fieldOf[pool];
        expect(field, `catalog pool ${pool} has no report field`).toBeDefined();
        for (const e of entries as readonly { id: string }[]) expect(report.distribution[field!]?.[e.id], `${pool}.${e.id}`).toBeDefined();
      }
    }
    for (const [field, counts] of Object.entries(report.distribution)) {
      for (const [id, n] of Object.entries(counts)) expect(n, `${field}.${id} never drawn`).toBeGreaterThan(0);
    }
  });

  it("plausibility rules hold: retirees are 65+, classes are for students, no hair colour without hair", () => {
    for (const s of seeds(1000)) {
      const { persona, appearance } = generateCharacter(s);
      if (persona.occupationId === "retired") expect(persona.ageBandId).toBe("65+");
      if (persona.contextId === "going-to-class") expect(["university-student", "graduate-student"]).toContain(persona.occupationId);
      if (appearance.hairId === "bald") expect(appearance.hairColorId).toBeNull();
      expect(appearance.accessoryIds.includes("headscarf") && appearance.accessoryIds.includes("small-earrings")).toBe(false);
    }
  });

  it("a new appearance part changes no persona, and a new persona entry changes no appearance", () => {
    const moreHair: AppearanceCatalog = {
      ...APPEARANCE_CATALOG,
      version: "test",
      hairStyles: [...APPEARANCE_CATALOG.hairStyles, { id: "afro", label: "Afro", hasHair: true }],
      accessories: [...APPEARANCE_CATALOG.accessories, { id: "beret", label: "Bere (fötr)", group: "head", excludes: [], excludesHair: [] }],
    };
    const morePersona: PersonaCatalog = {
      ...PERSONA_CATALOG,
      version: "test",
      givenNames: [...PERSONA_CATALOG.givenNames, { id: "ada", label: "Ada" }],
      occupations: [...PERSONA_CATALOG.occupations, { id: "fisher", label: "Balıkçı", kind: "work", ageBandIds: ["35-49", "50-64"] }],
    };
    let appearanceChanged = 0;
    let personaChanged = 0;
    for (const s of seeds(1000)) {
      const base = generateCharacter(s);
      const a = generateCharacter(s, PERSONA_CATALOG, moreHair);
      expect(a.persona).toEqual(base.persona);
      if (JSON.stringify(a.appearance) !== JSON.stringify(base.appearance)) appearanceChanged++;
      const p = generateCharacter(s, morePersona, APPEARANCE_CATALOG);
      expect(p.appearance).toEqual(base.appearance);
      if (JSON.stringify(p.persona) !== JSON.stringify(base.persona)) personaChanged++;
    }
    // The fixture really did change the catalog it targets.
    expect(appearanceChanged).toBeGreaterThan(0);
    expect(personaChanged).toBeGreaterThan(0);
  });

  it("appearance is statistically independent of who the person is", () => {
    // Cramér's V between persona fields and appearance parts over 3,000 seeds. Independent draws
    // give about 0.05; any coupling of the streams (even two streams seeded alike) gives near 1.
    const rows = seeds(3000, "story-01-independence").map((s) => generateCharacter(s));
    const cramersV = (a: string[], b: string[]) => {
      const ka = [...new Set(a)];
      const kb = [...new Set(b)];
      const n = a.length;
      const count = new Map<string, number>();
      a.forEach((x, i) => count.set(`${x}|${b[i]}`, (count.get(`${x}|${b[i]}`) ?? 0) + 1));
      const ca = new Map(ka.map((x) => [x, a.filter((y) => y === x).length]));
      const cb = new Map(kb.map((x) => [x, b.filter((y) => y === x).length]));
      let chi2 = 0;
      for (const x of ka) for (const y of kb) {
        const e = (ca.get(x)! * cb.get(y)!) / n;
        chi2 += ((count.get(`${x}|${y}`) ?? 0) - e) ** 2 / e;
      }
      return Math.sqrt(chi2 / (n * (Math.min(ka.length, kb.length) - 1)));
    };
    const persona = {
      name: rows.map((r) => r.persona.nameId),
      occupation: rows.map((r) => r.persona.occupationId),
      ageBand: rows.map((r) => r.persona.ageBandId),
      context: rows.map((r) => r.persona.contextId),
    };
    const look = {
      face: rows.map((r) => r.appearance.faceId),
      skinTone: rows.map((r) => r.appearance.skinToneId),
      hair: rows.map((r) => r.appearance.hairId),
      outfit: rows.map((r) => r.appearance.outfitId),
    };
    for (const [pk, pv] of Object.entries(persona)) {
      for (const [ak, av] of Object.entries(look)) expect(cramersV(pv, av), `${pk} × ${ak}`).toBeLessThan(0.15);
    }
  });

  it("validateCharacter rejects implausible or impossible combinations", () => {
    const base = generateCharacter("story-01-golden");
    const bad: Character = {
      ...base,
      persona: { ...base.persona, occupationId: "retired", ageBandId: "25-34", displayName: "Başka" },
      appearance: { ...base.appearance, hairId: "bun", hairColorId: "black", accessoryIds: ["beanie", "small-earrings", "headscarf"] },
    };
    const issues = validateCharacter(bad, PERSONA_CATALOG, APPEARANCE_CATALOG).map((i) => `${i.path}: ${i.message}`);
    expect(issues).toEqual(
      expect.arrayContaining([
        "persona.ageBandId: does not fit the occupation",
        "persona.displayName: does not match the name's label",
        "appearance.accessoryIds: two accessories in group head",
        "appearance.accessoryIds: beanie cannot be drawn over bun",
        "appearance.accessoryIds: headscarf cannot be worn with small-earrings",
      ]),
    );
    const bald: Character = { ...base, appearance: { ...base.appearance, hairId: "bald", hairColorId: "black" } };
    expect(validateCharacter(bald, PERSONA_CATALOG, APPEARANCE_CATALOG).map((i) => i.path)).toContain("appearance.hairColorId");
  });
});
