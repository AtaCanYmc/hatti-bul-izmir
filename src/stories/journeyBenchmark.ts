import { createHash } from "node:crypto";
import { findConstrainedSolutions } from "../challenges/index.js";
import { generateCharacter } from "../characters/index.js";
import type { TransportGraph } from "../graph/index.js";
import { validatePlayerRoute } from "../routing/index.js";
import { STORY_CATALOG } from "./catalog.js";
import { planStory } from "./generate.js";
import { buildJourney, objectiveConstraints, viableOptions, type JourneyRejection, type StoryJourney } from "./journey.js";
import type { ObjectiveFamilyId } from "./types.js";

export interface FamilyReport {
  /** Seeds whose premise is in this family. */
  seeds: number;
  solved: number;
  /** Seeds with no trip for their premise. They are reported, never given another rule. */
  failed: number;
  /** Always 0: a journey is never built by falling back to another objective. */
  fallbacks: number;
  /** Best routes the game's own validator accepts under the story's rule. */
  validRoutes: number;
  /** Journeys whose premise, objective and engine constraints say the same thing. */
  objectiveMatches: number;
  /** Hard rules the unrestricted fastest route breaks, so the rule changes the answer. */
  ruleMatters: number | null;
  rejections: Partial<Record<JourneyRejection, number>>;
  avgAttempts: number;
  choicePoints: { min: number; mean: number; distribution: Record<string, number> };
  /** Choice points where at least two options can still finish the task. */
  viableChoicePoints: { min: number; mean: number; distribution: Record<string, number> };
  /** Share of the open options at choice points that can no longer finish the task. */
  deadEndOptionRate: number;
  /** Mean number of best routes (of at most four) that visit different stops. */
  avgStopDistinctRoutes: number;
  avgTransfers: number;
  avgMinutes: number;
  difficulty: Record<string, number>;
  /** Start, destination and rule with its parameters. */
  uniqueSignatures: number;
  uniqueSignatureRate: number;
  uniquePairs: number;
  startStopsUsed: number;
  destinationStopsUsed: number;
}

export interface JourneyBenchmark {
  prefix: string;
  perFamily: number;
  /** Fingerprint of every journey's signature: equal reports mean equal journeys. */
  fingerprint: string;
  /** Seeds 0 to `perFamily` - 1 in the mix of families players get, not split by family. */
  mixed: { solved: number; uniqueSignatures: number };
  families: Record<ObjectiveFamilyId, FamilyReport>;
}

export interface Latency {
  mean: number;
  p50: number;
  p95: number;
  max: number;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

function signature(j: StoryJourney): string {
  return `${j.trip.start.id}|${j.trip.destination.id}|${j.plan.family}|${JSON.stringify(objectiveConstraints(j.trip.objective))}`;
}

function counts(values: readonly number[]): FamilyReport["choicePoints"] {
  const distribution: Record<string, number> = {};
  for (const v of [...values].sort((a, b) => a - b)) distribution[v] = (distribution[v] ?? 0) + 1;
  return {
    min: values.length ? Math.min(...values) : 0,
    mean: round(values.reduce((a, b) => a + b, 0) / Math.max(1, values.length)),
    distribution,
  };
}

function reportFamily(graph: TransportGraph, seeds: readonly string[], signatures: Map<string, string>, times: number[]): FamilyReport {
  const journeys: StoryJourney[] = [];
  const rejections: FamilyReport["rejections"] = {};
  let attempts = 0;
  for (const seed of seeds) {
    const t0 = performance.now();
    const out = buildJourney(graph, seed);
    times.push(performance.now() - t0);
    attempts += out.attempts;
    for (const [reason, n] of Object.entries(out.rejections) as [JourneyRejection, number][]) {
      rejections[reason] = (rejections[reason] ?? 0) + n;
    }
    if (out.journey) journeys.push(out.journey);
  }
  const mean = (f: (j: StoryJourney) => number) => round(journeys.reduce((n, j) => n + f(j), 0) / Math.max(1, journeys.length));
  const count = (f: (j: StoryJourney) => boolean) => journeys.filter(f).length;
  const best = (j: StoryJourney) => j.puzzle.paretoFront[0]!.edges.map((e) => e.id);
  const ends = (j: StoryJourney) => ({ startStopId: j.trip.start.id, targetStopId: j.trip.destination.id });
  const options = journeys.map((j) => viableOptions(graph, j.puzzle));
  const flat = options.flat();
  const open = flat.reduce((n, o) => n + o.open, 0);
  const own = journeys.map(signature);
  journeys.forEach((j, i) => signatures.set(j.plan.seed, own[i]!));
  const difficulty: Record<string, number> = { easy: 0, medium: 0, hard: 0 };
  for (const j of journeys) difficulty[j.puzzle.difficulty]! += 1;
  const hard = journeys.length > 0 && STORY_CATALOG.objectiveFamilies.find((f) => f.id === journeys[0]!.plan.family)!.kind === "hard";

  return {
    seeds: seeds.length,
    solved: journeys.length,
    failed: seeds.length - journeys.length,
    fallbacks: count((j) => j.puzzle.fallbackUsed),
    validRoutes: count((j) => validatePlayerRoute(graph, best(j), { ...j.puzzle.challenge.constraints, ...ends(j) }).valid),
    objectiveMatches: count(
      (j) =>
        j.plan.family === j.trip.objective.family &&
        JSON.stringify(j.puzzle.challenge.constraints) === JSON.stringify(objectiveConstraints(j.trip.objective)),
    ),
    ruleMatters: hard
      ? count((j) => {
          const free = findConstrainedSolutions(graph, ends(j), { maxSolutions: 1, maxExpansions: 3000 }).solutions[0]!;
          return !validatePlayerRoute(graph, free.edges.map((e) => e.id), { ...j.puzzle.challenge.constraints, ...ends(j) }).valid;
        })
      : null,
    rejections,
    avgAttempts: round(attempts / Math.max(1, seeds.length)),
    choicePoints: counts(journeys.map((j) => j.puzzle.quality.choicePoints)),
    viableChoicePoints: counts(options.map((o) => o.filter((m) => m.viable >= 2).length)),
    deadEndOptionRate: open ? round(1 - flat.reduce((n, o) => n + o.viable, 0) / open) : 0,
    avgStopDistinctRoutes: mean((j) => {
      const { solutions } = findConstrainedSolutions(graph, { ...j.puzzle.challenge.constraints, ...ends(j) }, { maxSolutions: 4, maxExpansions: 3000 });
      return new Set(solutions.map((s) => s.stopIds.join(">"))).size;
    }),
    avgTransfers: mean((j) => j.puzzle.challenge.baseline.transferCount),
    avgMinutes: mean((j) => j.puzzle.challenge.baseline.totalCost / 60),
    difficulty,
    uniqueSignatures: new Set(own).size,
    uniqueSignatureRate: round(new Set(own).size / Math.max(1, own.length)),
    uniquePairs: new Set(journeys.map((j) => `${j.trip.start.id}>${j.trip.destination.id}`)).size,
    startStopsUsed: new Set(journeys.map((j) => j.trip.start.id)).size,
    destinationStopsUsed: new Set(journeys.map((j) => j.trip.destination.id)).size,
  };
}

/** Generates `perFamily` journeys for every rule family. The report is deterministic; the timings are not. */
export function benchmarkJourneys(
  graph: TransportGraph,
  perFamily: number,
  prefix: string,
): { report: JourneyBenchmark; latencyMs: Record<ObjectiveFamilyId, Latency> } {
  const ids = STORY_CATALOG.objectiveFamilies.map((f) => f.id);
  const seeds = new Map(ids.map((id) => [id, [] as string[]]));
  for (let i = 0; ids.some((id) => seeds.get(id)!.length < perFamily); i++) {
    const seed = `${prefix}-${i}`;
    const own = seeds.get(planStory(seed, generateCharacter(seed).persona).family)!;
    if (own.length < perFamily) own.push(seed);
  }
  const signatures = new Map<string, string>();
  const families = {} as Record<ObjectiveFamilyId, FamilyReport>;
  const latencyMs = {} as Record<ObjectiveFamilyId, Latency>;
  for (const id of ids) {
    const times: number[] = [];
    families[id] = reportFamily(graph, seeds.get(id)!, signatures, times);
    times.sort((a, b) => a - b);
    const at = (p: number) => round(times[Math.min(times.length - 1, Math.floor(times.length * p))] ?? 0);
    latencyMs[id] = { mean: round(times.reduce((a, b) => a + b, 0) / Math.max(1, times.length)), p50: at(0.5), p95: at(0.95), max: at(1) };
  }
  const fingerprint = createHash("sha256").update([...signatures.values()].join("\n")).digest("hex").slice(0, 16);
  // The first `perFamily` seeds are all in some family's list, so they need no second run.
  const mix = Array.from({ length: perFamily }, (_, i) => signatures.get(`${prefix}-${i}`)).filter((x) => x !== undefined);
  const mixed = { solved: mix.length, uniqueSignatures: new Set(mix).size };
  return { report: { prefix, perFamily, fingerprint, mixed, families }, latencyMs };
}

/** The summary people read. Timings appear only here, so the JSON stays reproducible. */
export function journeyBenchmarkMarkdown(results: readonly ReturnType<typeof benchmarkJourneys>[]): string {
  const lines = ["# STORY-04 journey benchmark", "", "Written by `make story-benchmark`; do not edit. Full numbers are in the JSON next to this file.", ""];
  for (const { report, latencyMs } of results) {
    lines.push(
      `## Seeds \`${report.prefix}-*\`, ${report.perFamily} per rule family`,
      "",
      `Fingerprint \`${report.fingerprint}\`. In the mix players get, seeds 0 to ${report.perFamily - 1} give ${report.mixed.solved} journeys, ${report.mixed.uniqueSignatures} of them distinct.`,
      "",
      "| Family | Solved | Valid | Rule agrees | Rule matters | Choice points (min / mean) | Viable (min / mean) | Dead-end options | Stop-distinct routes | Transfers | Minutes | Unique | p95 ms |",
      "|---|---|---|---|---|---|---|---|---|---|---|---|---|",
    );
    for (const [id, f] of Object.entries(report.families) as [ObjectiveFamilyId, FamilyReport][]) {
      lines.push(
        `| ${[
          id,
          `${f.solved}/${f.seeds}`,
          f.validRoutes,
          f.objectiveMatches,
          f.ruleMatters ?? "soft",
          `${f.choicePoints.min} / ${f.choicePoints.mean.toFixed(1)}`,
          `${f.viableChoicePoints.min} / ${f.viableChoicePoints.mean.toFixed(1)}`,
          `${Math.round(f.deadEndOptionRate * 100)}%`,
          f.avgStopDistinctRoutes.toFixed(1),
          f.avgTransfers.toFixed(1),
          f.avgMinutes.toFixed(0),
          `${(f.uniqueSignatureRate * 100).toFixed(1)}%`,
          latencyMs[id].p95.toFixed(1),
        ].join(" | ")} |`,
      );
    }
    lines.push("");
  }
  return lines.join("\n");
}
