import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { generateCharacter, PERSONA_CATALOG, type Persona } from "../src/characters/index.js";
import { buildTransportGraph } from "../src/graph/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { findShortestPath, validatePlayerRoute, type RouteConstraintSet } from "../src/routing/index.js";
import { sampleStories } from "../src/stories/sample.js";
import { AREA_NAMES, modeList, placePhrase, stopPhrase, transferPhrase, withSuffix } from "../src/stories/turkish.js";
import {
  freshPremise,
  MAX_BRIEF_LENGTH,
  planStory,
  premiseKey,
  STORY_CATALOG,
  storyOutcome,
  validateStory,
  validateStoryCatalog,
  writeOutcome,
  writeStory,
  type ObjectiveFamilyId,
  type StoryCatalog,
  type StoryObjective,
  type StoryPlan,
  type StoryStop,
  type StoryTrip,
} from "../src/stories/index.js";

const sha = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
const snapshot = buildIzmirMultiModalBundle().snapshot;
const stops: readonly StoryStop[] = snapshot.stops;
const stop = (name: string, mode: StoryStop["mode"]) => stops.find((s) => s.name === name && s.mode === mode)!;

/** The first seed whose story has this rule. */
function premiseWith(family: ObjectiveFamilyId, fits: (p: StoryPlan) => boolean = () => true): { persona: Persona; plan: StoryPlan } {
  for (let i = 0; i < 5000; i++) {
    const seed = `find-${i}`;
    const { persona } = generateCharacter(seed);
    const plan = planStory(seed, persona);
    if (plan.family === family && plan.situationId !== "seaside" && fits(plan)) return { persona, plan };
  }
  throw new Error(`no premise with ${family}`);
}

const edit = (change: (c: StoryCatalog) => void): StoryCatalog => {
  const copy = structuredClone(STORY_CATALOG) as StoryCatalog;
  change(copy);
  return copy;
};
type Mutable<T> = { -readonly [K in keyof T]: T[K] };
const mut = <T>(v: T | undefined) => v as Mutable<T>;

describe("story catalog", () => {
  it("passes its own linter and stays within the planned size", () => {
    expect(validateStoryCatalog(STORY_CATALOG)).toEqual([]);
    expect(STORY_CATALOG.archetypes.length).toBeGreaterThanOrEqual(8);
    expect(STORY_CATALOG.archetypes.length).toBeLessThanOrEqual(12);
    expect(STORY_CATALOG.situations.length).toBeGreaterThanOrEqual(12);
    expect(STORY_CATALOG.situations.length).toBeLessThanOrEqual(20);
    expect(STORY_CATALOG.timeBands).toHaveLength(4);
    expect(STORY_CATALOG.objectiveFamilies).toHaveLength(6);
  });

  it.each<[string, (c: StoryCatalog) => void, string]>([
    ["a missing text", (c) => (mut(c.situations[0]).brief = " "), "missing text"],
    ["an overlong text", (c) => (mut(c.situations[0]).arrived = `{name} ${"çok ".repeat(40)}yürüdü.`), "longer than"],
    ["a slot nothing fills", (c) => (mut(c.situations[0]).brief = "{name} {time} {dest:dat} gidiyor, önce {via:dat}."), "slot {via:dat}"],
    ["a rule text without its value", (c) => (mut(c.reasons.find((r) => r.family === "transfer-limit")).text = "Az aktarma yapacak."), "does not state the rule's value"],
    ["a hard rule the engine cannot check", (c) => (mut(c.objectiveFamilies.find((f) => f.id === "visit-stop")).constraint = null), "a hard rule needs a constraint"],
    ["a preference posing as a rule", (c) => (mut(c.objectiveFamilies.find((f) => f.id === "faster")).ruleLabel = "Kısa süre"), "not required"],
    ["a missing rule family", (c) => (c.objectiveFamilies as unknown[]).pop(), 'missing "visit-stop"'],
    ["a claim about lateness", (c) => (mut(c.situations[0]).arrived = "{name} randevusuna zamanında yetişti."), "lateness"],
    ["a clock time", (c) => (mut(c.situations[0]).brief = "{name} {time} saat 9.30 gibi {dest:dat} gidiyor."), "clock time"],
    ["a hint at the answer", (c) => (mut(c.reasons[0]).text = "En hızlı yol sahilden."), "hints at the best route"],
    ["a transport mode the rule does not mention", (c) => (mut(c.situations[0]).brief = "{name} {time} vapurla {dest:dat} gidiyor."), "transport mode"],
    ["minutes where an untimed route has no other sentence", (c) => (mut(c.situations[0]).arrived = "{name} {minutes} dakikada vardı."), "slot {minutes}"],
    ["a named institution", (c) => (mut(c.situations[0]).arrived = "{name} hastaneye vardı."), "institution"],
    ["two sentences where one fits", (c) => (mut(c.situations[0]).arrived = "{name} vardı. Mutlu oldu."), "exactly one sentence"],
    ["a name running into a stop", (c) => (mut(c.situations[0]).arrived = "{name} {dest:dat} vardı."), "needs a comma"],
    ["a context leading elsewhere", (c) => (mut(c.situations.find((s) => s.id === "class")).destination = "home"), "does not lead to"],
    ["work without a working person", (c) => (mut(c.situations.find((s) => s.id === "work-shift")).occupationKinds = []), 'occupation kind "work"'],
    ["an unknown reference", (c) => (mut(c.reasons[0]).excludesPreferenceIds = ["teleports"]), 'unknown id "teleports"'],
    ["a duplicate id", (c) => (mut(c.reasons[1]).id = c.reasons[0]!.id), "duplicate id"],
  ])("rejects %s", (_, change, message) => {
    expect(validateStoryCatalog(edit(change)).map((i) => i.message).join("\n")).toContain(message);
  });
});

describe("story premises", () => {
  it("finds a fitting premise for every kind of person the cast can produce", () => {
    const base = generateCharacter("any").persona;
    let checked = 0;
    for (const o of PERSONA_CATALOG.occupations) {
      for (const c of PERSONA_CATALOG.contexts) {
        if (c.occupationKinds.length > 0 && !c.occupationKinds.includes(o.kind)) continue;
        for (const pref of PERSONA_CATALOG.routePreferences) {
          for (const interest of PERSONA_CATALOG.interests) {
            const persona = { ...base, occupationId: o.id, contextId: c.id, routePreferenceId: pref.id, interestIds: [interest.id, "sea"] };
            for (let i = 0; i < 3; i++) {
              const plan = planStory(`cover-${checked}`, persona);
              const family = STORY_CATALOG.objectiveFamilies.find((f) => f.id === plan.family)!;
              if (family.kind === "soft") expect(plan.family).toBe(pref.id);
              checked++;
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(10_000);
  });

  it("is reproducible and pinned for catalog 1.0.0", () => {
    const { report, stories } = sampleStories(200, "story-03-golden", stops);
    expect(sampleStories(200, "story-03-golden", stops).stories).toEqual(stories);
    expect(report.versions).toEqual({ storyGenerator: "1.0.0", storyCatalog: "1.0.0" });
    // A changed plan would change a saved story: bump the generator or catalog version, then re-pin.
    expect(sha(stories.map((s) => s.plan))).toBe("899d09b1247a9aca");
  });

  it("does not depend on catalog order", () => {
    const shuffled = edit((c) => {
      (c.situations as unknown[]).reverse();
      (c.reasons as unknown[]).reverse();
      (c.objectiveFamilies as unknown[]).reverse();
    });
    for (let i = 0; i < 50; i++) {
      const { persona } = generateCharacter(`order-${i}`);
      expect(planStory(`order-${i}`, persona, shuffled)).toEqual(planStory(`order-${i}`, persona));
    }
  });

  it("uses every entry, and writes 1,000 readable, distinct briefs", () => {
    const { report, stories } = sampleStories(1000, "story-03-sample", stops);
    for (const [field, counts] of Object.entries(report.distribution)) {
      for (const [id, n] of Object.entries(counts)) expect(n, `${field}.${id}`).toBeGreaterThan(0);
    }
    expect(report.uniqueBriefs).toBeGreaterThan(990);
    expect(report.fallbacks).toBeLessThan(20);
    for (const s of stories) {
      const all = [s.copy.brief, s.copy.ruleLabel, s.arrived, s.broken ?? ""].join(" ");
      expect(all).not.toMatch(/[{}]|undefined|null|\s{2}\S/);
      expect(s.copy.brief.match(/[^.\d]\.(?:\s\p{Lu}|$)/gu)!.length).toBeLessThanOrEqual(2);
    }
  });

  it("avoids a recent premise, from the seed alone, within a bounded number of tries", () => {
    let recent: string[] = [];
    for (let i = 0; i < 300; i++) {
      const p = freshPremise(`fresh-${i}`, recent);
      const key = premiseKey(p.plan);
      expect(recent).not.toContain(key);
      expect(planStory(p.plan.seed, generateCharacter(p.plan.seed).persona)).toEqual(p.plan);
      recent = [key, ...recent].slice(0, 5);
    }
    const every = STORY_CATALOG.situations.flatMap((s) => STORY_CATALOG.objectiveFamilies.map((f) => `${s.id}|${f.id}`));
    expect(freshPremise("fresh-0", every).plan.seed).toBe("fresh-0");
  });
});

describe("Turkish copy", () => {
  it("adds the right suffix to every area name", () => {
    const forms = Object.fromEntries([...AREA_NAMES].map(([n, p]) => [n, `${withSuffix(n, "dat", p)} ${withSuffix(n, "loc", p)} ${withSuffix(n, "abl", p)}`]));
    expect(forms).toEqual({
      Alaybey: "Alaybey'e Alaybey'de Alaybey'den",
      Aliağa: "Aliağa'ya Aliağa'da Aliağa'dan",
      Alsancak: "Alsancak'a Alsancak'ta Alsancak'tan",
      Atakent: "Atakent'e Atakent'te Atakent'ten",
      Balçova: "Balçova'ya Balçova'da Balçova'dan",
      Basmane: "Basmane'ye Basmane'de Basmane'den",
      Bayraklı: "Bayraklı'ya Bayraklı'da Bayraklı'dan",
      Bornova: "Bornova'ya Bornova'da Bornova'dan",
      Bostanlı: "Bostanlı'ya Bostanlı'da Bostanlı'dan",
      Çiğli: "Çiğli'ye Çiğli'de Çiğli'den",
      Egekent: "Egekent'e Egekent'te Egekent'ten",
      Gaziemir: "Gaziemir'e Gaziemir'de Gaziemir'den",
      Göztepe: "Göztepe'ye Göztepe'de Göztepe'den",
      Güzelbahçe: "Güzelbahçe'ye Güzelbahçe'de Güzelbahçe'den",
      Güzelyalı: "Güzelyalı'ya Güzelyalı'da Güzelyalı'dan",
      Halkapınar: "Halkapınar'a Halkapınar'da Halkapınar'dan",
      Karabağlar: "Karabağlar'a Karabağlar'da Karabağlar'dan",
      Karşıyaka: "Karşıyaka'ya Karşıyaka'da Karşıyaka'dan",
      Konak: "Konak'a Konak'ta Konak'tan",
      Mavişehir: "Mavişehir'e Mavişehir'de Mavişehir'den",
      Menemen: "Menemen'e Menemen'de Menemen'den",
      Mordoğan: "Mordoğan'a Mordoğan'da Mordoğan'dan",
      Pasaport: "Pasaport'a Pasaport'ta Pasaport'tan",
      Şirinyer: "Şirinyer'e Şirinyer'de Şirinyer'den",
      Torbalı: "Torbalı'ya Torbalı'da Torbalı'dan",
      Urla: "Urla'ya Urla'da Urla'dan",
      Üçkuyular: "Üçkuyular'a Üçkuyular'da Üçkuyular'dan",
      Üçyol: "Üçyol'a Üçyol'da Üçyol'dan",
      Cumaovası: "Cumaovası'na Cumaovası'nda Cumaovası'ndan",
    });
  });

  it("only calls a stop an area when the network has it, in one place", () => {
    for (const name of AREA_NAMES.keys()) {
      const same = stops.filter((s) => s.name.replace(/ \((Deniz|Kara)\)$/, "") === name).map((s) => snapshot.stops.find((x) => x.id === s.id)!);
      expect(same.length, name).toBeGreaterThan(0);
      for (const a of same) {
        const km = Math.hypot((a.lat - same[0]!.lat) * 111, (a.lon - same[0]!.lon) * 87);
        expect(km, `${name} (${a.mode})`).toBeLessThan(3);
      }
    }
  });

  it("writes every other stop as a stop, and rules as the exact stop", () => {
    expect(placePhrase(stop("Dokuz Eylül Üniversitesi Hastanesi", "metro"), "loc")).toBe("Dokuz Eylül Üniversitesi Hastanesi metro istasyonunda");
    expect(placePhrase(stop("Hilal", "rail"), "abl")).toBe("Hilal İZBAN istasyonundan");
    expect(placePhrase(stop("Güzelyalı (Deniz)", "tram"), "dat")).toBe("Güzelyalı'ya");
    expect(stopPhrase(stop("Güzelyalı (Deniz)", "tram"))).toBe("Güzelyalı (Deniz) tramvay durağı");
    expect(stopPhrase(stop("Göztepe", "ferry"))).toBe("Göztepe vapur iskelesi");
    expect(modeList(["ferry", "rail", "metro"])).toBe("metro, İZBAN ve vapur");
    expect([0, 1, 2].map(transferPhrase)).toEqual(["aktarmasız", "tek aktarmayla", "iki aktarmayla"]);
    expect(() => withSuffix("Egekent 2", "dat")).toThrow(/suffix/);
  });

  it("falls back to plain copy when stop names are too long, and still states the rule", () => {
    const byLength = [...stops].sort((a, b) => stopPhrase(b).length - stopPhrase(a).length);
    const via = byLength.find((s) => s.name !== byLength[0]!.name)!;
    const { persona, plan } = premiseWith("visit-stop");
    const trip: StoryTrip = { start: stop("Konak", "metro"), destination: byLength[0]!, objective: { family: "visit-stop", stop: via } };
    const copy = writeStory(plan, persona, trip);
    expect(copy.fallback).toBe(true);
    expect(copy.brief).toContain("uğraması gerekiyor.");
    expect(copy.brief.length).toBeLessThanOrEqual(MAX_BRIEF_LENGTH);
    expect(copy.ruleLabel).toBe(`Uğra: ${stopPhrase(via)}`);
  });
});

describe("stories and the rules they explain", () => {
  const graph = buildTransportGraph(snapshot);
  // One real route with a bus, a transfer limit to break and stops along the way.
  const from = stop("Bornova", "metro");
  const route = (() => {
    for (const to of stops) {
      if (to.mode !== "bus") continue;
      const path = findShortestPath(graph, from.id, to.id);
      if (path.reachable && path.transferCount >= 2 && path.stopIds.length > 6) return { to, path };
    }
    throw new Error("no route to test with");
  })();
  const edgeIds = route.path.edges.map((e) => e.id);
  const at = (id: string) => stops.find((s) => s.id === id)!;
  const onRoute = at(route.path.stopIds[2]!);
  const offRoute = stop("Urla", "ferry");
  const constraintsFor = (o: StoryObjective): RouteConstraintSet => {
    const base = { startStopId: from.id, targetStopId: route.to.id };
    switch (o.family) {
      case "allowed-modes": return { ...base, allowedModes: o.modes };
      case "closed-stop": return { ...base, forbiddenStopIds: [o.stop.id] };
      case "transfer-limit": return { ...base, maxTransfers: o.maxTransfers };
      case "visit-stop": return { ...base, requiredStopIds: [o.stop.id] };
      default: return base;
    }
  };
  const count = route.path.transferCount;

  it.each<[ObjectiveFamilyId, StoryObjective | null, StoryObjective | null]>([
    ["closed-stop", { family: "closed-stop", stop: offRoute }, { family: "closed-stop", stop: onRoute }],
    ["visit-stop", { family: "visit-stop", stop: onRoute }, { family: "visit-stop", stop: offRoute }],
    ["transfer-limit", { family: "transfer-limit", maxTransfers: count }, { family: "transfer-limit", maxTransfers: count - 1 }],
    ["allowed-modes", null, { family: "allowed-modes", modes: ["metro", "tram", "rail"] }],
    ["faster", { family: "faster" }, null],
    ["fewer-transfers", { family: "fewer-transfers" }, null],
  ])("%s: the outcome follows the real validator", (family, kept, broken) => {
    const row = STORY_CATALOG.objectiveFamilies.find((f) => f.id === family)!;
    const railOnly = (p: StoryPlan) => family !== "allowed-modes" || p.reasonId === "rail-only";
    const { persona, plan } = premiseWith(family, railOnly);
    const play = (objective: StoryObjective) => {
      const constraints = constraintsFor(objective);
      if (row.constraint) expect(constraints[row.constraint]).toBeDefined();
      const trip: StoryTrip = { start: from, destination: route.to, objective };
      const result = validatePlayerRoute(graph, edgeIds, constraints);
      return { outcome: storyOutcome(plan, result), text: writeOutcome(plan, persona, trip, result), trip };
    };
    if (kept) {
      const { outcome, text } = play(kept);
      expect(outcome).toBe("arrived");
      expect(text).not.toMatch(/geçerli değil|uğramadı/);
    }
    if (broken) {
      const { outcome, text, trip } = play(broken);
      expect(outcome).toBe("rule-broken");
      expect(text).toMatch(/geçerli değil|uğramadı|sınır/);
      // Half a route is invalid too, but not because of this rule unless the rule is also broken.
      const short = validatePlayerRoute(graph, edgeIds.slice(0, 1), { startStopId: from.id, targetStopId: route.to.id });
      expect(storyOutcome(plan, short)).toBe("invalid-route");
      expect(writeOutcome(plan, persona, trip, short)).toContain("bu rotayla");
    }
  });

  it("tells minutes only when every step of the route has a time", () => {
    // The walk between these two has no timing data and costs one game point.
    const start = at("izban:34");
    const destination = at("tram:3");
    const walk = graph.outgoing.get(start.id)!.find((e) => e.kind === "transfer" && e.to === destination.id)!;
    expect(walk.cost.unit).toBe("game_points");
    const untimed = validatePlayerRoute(graph, [walk.id], { startStopId: start.id, targetStopId: destination.id });
    expect(untimed.valid).toBe(true);
    let told = 0;
    for (let i = 0; i < 3000; i++) {
      const { persona } = generateCharacter(`time-${i}`);
      const plan = planStory(`time-${i}`, persona);
      if (plan.family !== "faster" || plan.situationId === "seaside") continue;
      const trip: StoryTrip = { start, destination, objective: { family: "faster" } };
      expect(writeOutcome(plan, persona, trip, untimed)).not.toMatch(/dakika/);
      const timed = { ...untimed, edges: [], totalCost: 600 };
      if (/ 10 dakika/.test(writeOutcome(plan, persona, trip, timed))) told++;
    }
    expect(told).toBeGreaterThan(0);
  });

  it("refuses a trip that does not match the story", () => {
    const { persona, plan } = premiseWith("visit-stop");
    const start = stop("Konak", "metro");
    const destination = stop("Göztepe", "metro");
    const issues = (objective: StoryObjective, p = plan, who = persona) => validateStory(p, who, { start, destination, objective }).map((i) => i.message).join();
    expect(issues({ family: "visit-stop", stop: stop("Bornova", "metro") })).toBe("");
    expect(issues({ family: "faster" })).toContain('is "faster"');
    expect(issues({ family: "visit-stop", stop: start })).toContain("start or the destination");
    expect(issues({ family: "visit-stop", stop: stop("Göztepe", "ferry") })).toContain("reads like the destination");
    expect(() => writeStory(plan, persona, { start, destination, objective: { family: "faster" } })).toThrow(/explains "visit-stop"/);

    const limit = premiseWith("transfer-limit");
    expect(issues({ family: "transfer-limit", maxTransfers: 0 }, limit.plan, limit.persona)).toContain("1 to 9");
    const modes = premiseWith("allowed-modes", (p) => p.reasonId === "no-bus");
    expect(issues({ family: "allowed-modes", modes: ["bus"] }, modes.plan, modes.persona)).toContain("other modes");
    expect(issues({ family: "visit-stop", stop: stop("Bornova", "metro") }, { ...plan, storyCatalogVersion: "0.9.0" })).toContain("0.9.0");
  });
});
