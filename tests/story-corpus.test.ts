import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildTransportGraph } from "../src/graph/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { balancedCorpus, mixOf, sessionRepetition, type CorpusReport } from "../src/stories/corpus.js";
import { buildJourney, validateStory, type StoryJourney } from "../src/stories/index.js";

const graph = buildTransportGraph(buildIzmirMultiModalBundle().snapshot);
const committed = JSON.parse(readFileSync("docs/playtests/story-corpus.json", "utf8")) as CorpusReport;
const rebuild = (seed: string) => buildJourney(graph, seed).journey!;
const biggestShare = (journeys: readonly StoryJourney[], facet: string) =>
  Math.max(...Object.values(mixOf(journeys)[facet]!)) / journeys.length;

describe("STORY-07 test corpus", () => {
  it("is more even than the natural mix", () => {
    const pool = Array.from({ length: 200 }, (_, i) => rebuild(`corpus-${i}`)).filter((j) => j !== null);
    const corpus = balancedCorpus(pool, 20);
    expect(new Set(corpus).size).toBe(20);
    expect(balancedCorpus(pool, 20)).toEqual(corpus);
    for (const facet of ["family", "ageBand", "difficulty"]) {
      expect(biggestShare(corpus, facet)).toBeLessThan(biggestShare(pool, facet));
    }
    // Ten settings, twenty stories: every setting the pool has is read at least once.
    expect(Object.keys(mixOf(corpus).archetype!)).toEqual(Object.keys(mixOf(pool).archetype!));
  });

  it("still matches this build: the session links open the journeys the sheet describes", () => {
    const { identity } = rebuild(committed.study[0]!);
    expect({ seed: identity.seed, ...committed.versions }, "run `make story-corpus`").toEqual(identity);
    expect(mixOf(committed.corpus.seeds.map(rebuild)), "run `make story-corpus`").toEqual(committed.corpus.mix);
    const study = committed.study.map(rebuild);
    expect(new Set(study.map((j) => j.plan.family)).size).toBe(4);
    for (const j of study) expect(j.puzzle.difficulty).toBe("medium");
  });

  it("repeats no name and no reason within a session", () => {
    const { session } = sessionRepetition(graph, 10, 6);
    expect(session.name).toBe(0);
    expect(session.reason).toBe(0);
  });

  it("never starts and ends at places with the same name", () => {
    const j = rebuild(committed.study[0]!);
    const twin = { ...j.trip.start, id: "twin", mode: "ferry" as const };
    expect(validateStory(j.plan, j.character.persona, { ...j.trip, destination: twin }).map((i) => i.path)).toContain("trip");
  });
});
