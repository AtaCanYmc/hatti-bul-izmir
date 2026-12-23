import type { TransportGraph } from "../graph/index.js";
import { STORY_CATALOG } from "./catalog.js";
import { buildJourney, journeyKeys, KEYS_PER_JOURNEY, nextJourney, type StoryJourney } from "./journey.js";
import type { ObjectiveFamilyId } from "./types.js";

/**
 * The STORY-07 test corpus: a small, balanced set of real journeys to read and play, and the matched
 * journeys of the A/B session. Developer tool (`make story-corpus`); the game does not use it.
 */

const archetypeOf = (j: StoryJourney) => STORY_CATALOG.situations.find((s) => s.id === j.plan.situationId)!.archetypeId;
const modesOf = (j: StoryJourney) =>
  [...new Set(j.puzzle.paretoFront[0]!.edges.filter((e) => e.kind === "route").map((e) => e.mode as string))].sort();

/** What the corpus is balanced over. A journey can have several values of one facet (its modes). */
const FACETS: Record<string, (j: StoryJourney) => string[]> = {
  family: (j) => [j.plan.family],
  archetype: (j) => [archetypeOf(j)],
  timeBand: (j) => [j.plan.timeBandId],
  ageBand: (j) => [j.character.persona.ageBandId],
  difficulty: (j) => [j.puzzle.difficulty],
  mode: modesOf,
};

export type Mix = Record<string, Record<string, number>>;

export function mixOf(journeys: readonly StoryJourney[]): Mix {
  const mix: Mix = {};
  for (const [facet, values] of Object.entries(FACETS)) {
    const counts: Record<string, number> = {};
    for (const j of journeys) for (const v of values(j)) counts[v] = (counts[v] ?? 0) + 1;
    mix[facet] = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : 1)));
  }
  return mix;
}

/** Repeatedly takes the journey whose facet values the selection has least of; ties go to the earlier seed. */
export function balancedCorpus(pool: readonly StoryJourney[], size: number): StoryJourney[] {
  const chosen: StoryJourney[] = [];
  const left = [...pool];
  const kinds = Object.fromEntries(Object.entries(mixOf(pool)).map(([f, counts]) => [f, Object.keys(counts).length]));
  while (chosen.length < size && left.length > 0) {
    const mix = mixOf(chosen);
    const crowding = (j: StoryJourney) =>
      Object.entries(FACETS).reduce((sum, [facet, values]) => {
        const own = values(j);
        return sum + (kinds[facet]! * own.reduce((n, v) => n + (mix[facet]![v] ?? 0), 0)) / Math.max(1, own.length);
      }, 0);
    let best = 0;
    let bestCrowding = Infinity;
    left.forEach((j, i) => {
      const c = crowding(j);
      if (c < bestCrowding) [best, bestCrowding] = [i, c];
    });
    chosen.push(...left.splice(best, 1));
  }
  return chosen;
}

const STUDY_FAMILIES: readonly ObjectiveFamilyId[] = ["transfer-limit", "closed-stop", "visit-stop", "fewer-transfers"];

/**
 * One journey per rule for the A/B session, alike in size: medium difficulty, 15 to 35 minutes, three
 * to six choices, and no two about the same kind of errand, person's name or trip.
 */
export function studyJourneys(pool: readonly StoryJourney[]): StoryJourney[] {
  const chosen: StoryJourney[] = [];
  for (const family of STUDY_FAMILIES) {
    const minutes = (j: StoryJourney) => j.puzzle.challenge.baseline.totalCost / 60;
    const fits = pool.find(
      (j) =>
        j.plan.family === family &&
        j.puzzle.difficulty === "medium" &&
        minutes(j) >= 15 &&
        minutes(j) <= 35 &&
        j.puzzle.quality.choicePoints >= 3 &&
        j.puzzle.quality.choicePoints <= 6 &&
        chosen.every((c) => archetypeOf(c) !== archetypeOf(j) && !journeyKeys(c).some((k) => journeyKeys(j).includes(k))),
    );
    if (!fits) throw new Error(`no ${family} journey fits the study`);
    chosen.push(fits);
  }
  return chosen;
}

export interface Repetition {
  sessions: number;
  length: number;
  /** Share of later stories that repeat the previous one, or any earlier one in the session. */
  previous: Record<string, number>;
  session: Record<string, number>;
}

/** Plays sessions of `length` stories the way the game draws them, and counts what comes back. */
export function sessionRepetition(graph: TransportGraph, sessions: number, length: number): Repetition {
  const features = (j: StoryJourney): Record<string, string> => ({
    name: j.character.persona.nameId,
    situation: j.plan.situationId,
    reason: j.plan.reasonId,
    family: j.plan.family,
    destination: j.trip.destination.id,
  });
  const previous: Record<string, number> = {};
  const session: Record<string, number> = {};
  for (let s = 0; s < sessions; s++) {
    let recent: string[] = [];
    const seen: Record<string, string>[] = [];
    for (let i = 0; i < length; i++) {
      const j = nextJourney(graph, `story-07-session-${s}-${i}`, recent)!;
      recent = [...recent, ...journeyKeys(j)].slice(-6 * KEYS_PER_JOURNEY);
      const now = features(j);
      for (const k of Object.keys(now)) {
        previous[k] = (previous[k] ?? 0) + (seen.at(-1)?.[k] === now[k] ? 1 : 0);
        session[k] = (session[k] ?? 0) + (seen.some((x) => x[k] === now[k]) ? 1 : 0);
      }
      seen.push(now);
    }
  }
  const later = sessions * (length - 1);
  const share = (counts: Record<string, number>) => Object.fromEntries(Object.entries(counts).map(([k, n]) => [k, Math.round((n / later) * 1000) / 1000]));
  return { sessions, length, previous: share(previous), session: share(session) };
}

export interface CorpusReport {
  versions: Record<string, string>;
  pool: { prefix: string; seeds: number; mix: Mix };
  corpus: { mix: Mix; seeds: string[] };
  study: string[];
  repetition: Repetition;
}

const SITE = "https://atacanymc.com.tr/hatti-bul-izmir/";
const link = (seed: string, plain = false) => `${SITE}?hikaye&yolculuk=${seed}${plain ? "&sade" : ""}`;

export function buildCorpus(graph: TransportGraph, options: { seeds: number; size: number; sessions: number }): { report: CorpusReport; markdown: string } {
  const prefix = "story-07";
  const pool: StoryJourney[] = [];
  for (let i = 0; i < options.seeds; i++) {
    const { journey } = buildJourney(graph, `${prefix}-${i}`);
    if (journey) pool.push(journey);
  }
  const corpus = balancedCorpus(pool, options.size);
  const study = studyJourneys(pool);
  const versions = Object.fromEntries(Object.entries(pool[0]!.identity).filter(([k]) => k !== "seed"));
  const report: CorpusReport = {
    versions,
    pool: { prefix, seeds: options.seeds, mix: mixOf(pool) },
    corpus: { mix: mixOf(corpus), seeds: corpus.map((j) => j.plan.seed) },
    study: study.map((j) => j.plan.seed),
    repetition: sessionRepetition(graph, options.sessions, 6),
  };
  return { report, markdown: corpusMarkdown(report, corpus, study) };
}

function corpusMarkdown(report: CorpusReport, corpus: readonly StoryJourney[], study: readonly StoryJourney[]): string {
  const percent = (n: number) => `${Math.round(n * 1000) / 10}%`;
  const facts = (j: StoryJourney) => {
    const { baseline } = j.puzzle.challenge;
    return `${Math.round(baseline.totalCost / 60)} min, ${baseline.transferCount} transfers, ${j.puzzle.difficulty}, ${j.puzzle.quality.choicePoints} choices`;
  };
  const lines = [
    "# STORY-07 test corpus",
    "",
    "Written by `make story-corpus`; do not edit. The links work on a build with these versions, once it is deployed:",
    `${Object.entries(report.versions).map(([k, v]) => `\`${k} ${v}\``).join(", ")}.`,
    "",
    "## What players get, and the balanced corpus",
    "",
    `Share of ${report.pool.seeds} natural seeds against ${corpus.length} chosen ones. A trip can use several modes.`,
    "",
    "| Facet | Value | Natural | Corpus |",
    "|---|---|---|---|",
  ];
  for (const [facet, counts] of Object.entries(report.pool.mix)) {
    for (const [value, n] of Object.entries(counts)) {
      lines.push(`| ${facet} | ${value} | ${percent(n / report.pool.seeds)} | ${report.corpus.mix[facet]?.[value] ?? 0} |`);
    }
  }
  const { repetition } = report;
  lines.push(
    "",
    "## Repetition in a session",
    "",
    `${repetition.sessions} sessions of ${repetition.length} stories, drawn as the game draws them. Share of later stories that repeat:`,
    "",
    "| | The story before | Any earlier story |",
    "|---|---|---|",
    ...Object.keys(repetition.previous).map((k) => `| ${k} | ${percent(repetition.previous[k]!)} | ${percent(repetition.session[k]!)} |`),
    "",
    "## Session journeys",
    "",
    "For the A/B session in [STORY_PLAYTEST_PROTOCOL.md](STORY_PLAYTEST_PROTOCOL.md). Both links open the same trip and rule.",
    "",
    "| Id | Rule | Trip | Links |",
    "|---|---|---|---|",
    ...study.map(
      (j, i) =>
        `| J${i + 1} | ${j.copy.ruleLabel} | ${j.trip.start.name} → ${j.trip.destination.name}; ${facts(j)} | [story](${link(j.plan.seed)}) · [plain](${link(j.plan.seed, true)}) |`,
    ),
    "",
    "## Corpus",
  );
  corpus.forEach((j, i) => {
    lines.push(
      "",
      `**${i + 1}.** ${j.copy.brief}`,
      "",
      `- ${j.copy.ruleLabel}`,
      `- ${j.trip.start.name} → ${j.trip.destination.name}; ${facts(j)}; ${modesOf(j).join(", ")}; ${j.copy.timeLabel}; ${j.character.persona.ageBandId}; [open](${link(j.plan.seed)})`,
    );
  });
  return `${lines.join("\n")}\n`;
}
