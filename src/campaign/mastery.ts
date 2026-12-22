import {
  findConstrainedSolutions,
  routeScore,
  type Challenge,
  type ConstrainedSolution,
  type ScoreResult,
} from "../challenges/index.js";
import type { TransportGraph } from "../graph/index.js";
import { extendRide } from "../routing/index.js";

export type MasteryTier = 0 | 1 | 2 | 3;

export const MASTERY_LABELS_TR: Record<MasteryTier, string> = {
  0: "Tamamlanamadı",
  1: "Tamamlandı (1/3)",
  2: "Verimli (2/3)",
  3: "Ustalık (3/3)",
};

/**
 * Evaluates 3-tier route mastery supporting multiple equally valid Pareto-optimal strategies.
 * Never assumes fastest cost alone is the only mastery solution.
 * Using hints caps mastery at Tier 2.
 */
export function evaluateMasteryTier(
  scoreResult: ScoreResult,
  paretoFront: readonly ConstrainedSolution[],
  hintsUsed = 0,
): MasteryTier {
  if (!scoreResult.valid) return 0;

  const playerCost = scoreResult.validation.totalCost;
  const playerTransfers = scoreResult.validation.transferCount;

  const isParetoOptimal =
    paretoFront.length > 0 &&
    !paretoFront.some(
      (opt) =>
        opt.totalCost <= playerCost &&
        opt.transferCount <= playerTransfers &&
        (opt.totalCost < playerCost || opt.transferCount < playerTransfers),
    );

  const matchesTransferBudget = paretoFront.some(
    (opt) => playerTransfers <= opt.transferCount && playerCost <= opt.totalCost * 1.25,
  );

  // Route score without the planning bonus: undo changes the score, not the mastery (D-021).
  const routePoints = routeScore(scoreResult);
  if (hintsUsed === 0 && (isParetoOptimal || routePoints >= 145)) {
    return 3;
  }
  if (routePoints >= 130 || matchesTransferBudget || isParetoOptimal) {
    return 2;
  }
  return 1;
}

/** Gap in time as the player reads it: rounding to whole minutes must never hide or invent a gap. */
function formatGapTr(seconds: number): string {
  return seconds < 60 ? "1 dakikadan az" : `~${Math.round(seconds / 60)} dk`;
}

/** The fastest front route that is at least as good on transfers and strictly faster, if any. */
function findFasterRoute(
  playerCost: number,
  playerTransfers: number,
  paretoFront: readonly ConstrainedSolution[],
): ConstrainedSolution | undefined {
  return [...paretoFront]
    .filter((opt) => opt.transferCount <= playerTransfers && opt.totalCost < playerCost)
    .sort((a, b) => a.totalCost - b.totalCost)[0];
}

function describeFasterRouteTr(playerCost: number, playerTransfers: number, faster: ConstrainedSolution): string {
  const how = faster.transferCount === playerTransfers ? "aynı aktarmayla" : `${faster.transferCount} aktarmayla`;
  return `${how} ${formatGapTr(playerCost - faster.totalCost)} daha hızlı bir yol var`;
}

/**
 * Explains cost/transfer trade-offs against the Pareto-optimal solution front in natural Turkish.
 */
export function explainParetoTradeoffTr(
  scoreResult: ScoreResult,
  paretoFront: readonly ConstrainedSolution[],
): string {
  if (!scoreResult.valid) {
    return "Rota görevin kurallarına uymadığı için karşılaştırma yapılamadı.";
  }
  if (paretoFront.length === 0) {
    return "Hedefe ulaştın.";
  }

  const playerCost = scoreResult.validation.totalCost;
  const playerTransfers = scoreResult.validation.transferCount;
  const fastest = [...paretoFront].sort((a, b) => a.totalCost - b.totalCost)[0]!;
  const fewestTransfers = [...paretoFront].sort((a, b) => a.transferCount - b.transferCount)[0]!;

  if (playerCost <= fastest.totalCost && playerTransfers <= fewestTransfers.transferCount) {
    return "Hem en kısa süreyi hem en az aktarmayı yakaladın.";
  }
  if (playerCost <= fastest.totalCost) {
    return `En hızlı rotayı yakaladın; ${fewestTransfers.transferCount} aktarmayla giden daha sakin bir yol da var.`;
  }
  const faster = findFasterRoute(playerCost, playerTransfers, paretoFront);
  if (faster) {
    const text = describeFasterRouteTr(playerCost, playerTransfers, faster);
    return `${text.charAt(0).toLocaleUpperCase("tr-TR")}${text.slice(1)}.`;
  }
  if (playerTransfers <= fewestTransfers.transferCount) {
    return `En az aktarmalı yolu seçtin (${playerTransfers} aktarma); ${fastest.transferCount} aktarmayla ${formatGapTr(playerCost - fastest.totalCost)} daha hızlı gidilebiliyor.`;
  }
  return "Süre ile aktarma arasında dengeli bir yol seçtin; ikisinde birden seni geçen rota yok.";
}

/**
 * One line telling the player why they got this mastery tier (M14 F01).
 * Mirrors evaluateMasteryTier: Pareto on time x transfers, hints cap the tier at 2.
 */
export function explainMasteryTr(
  tier: MasteryTier,
  scoreResult: ScoreResult,
  paretoFront: readonly ConstrainedSolution[],
  hintsUsed = 0,
): string {
  if (!scoreResult.valid || paretoFront.length === 0) return "";
  const playerCost = scoreResult.validation.totalCost;
  const playerTransfers = scoreResult.validation.transferCount;
  const faster = findFasterRoute(playerCost, playerTransfers, paretoFront);

  if (hintsUsed > 0 && evaluateMasteryTier(scoreResult, paretoFront, 0) === 3) {
    return "İpucu kullandın: bu görevde en fazla 2/3 alınabilir.";
  }
  if (tier === 3) {
    if (faster) return "Ustalık: rota puanın ustalık sınırının (145) üzerinde.";
    const fastest = [...paretoFront].sort((a, b) => a.totalCost - b.totalCost)[0]!;
    if (playerTransfers < fastest.transferCount) {
      return "Ustalık: daha az aktarmalı rotalar içinde en hızlısı.";
    }
    return "Ustalık: süre ve aktarmada seni geçen rota yok.";
  }
  if (faster) return `Ustalık için: ${describeFasterRouteTr(playerCost, playerTransfers, faster)}.`;
  return "";
}

export interface HintContext {
  /** Line the player is riding now; switching from it costs a transfer the fresh search does not see. */
  lastRouteId?: string | null;
  /** Player-facing line name, e.g. "Hat 72", so hint 3 can tell apart rides that end at the same stop. */
  routeLabel?: (routeId: string) => string | undefined;
}

/**
 * Spoiler-safe progressive hint generator (Levels 1 -> 3).
 */
export function getProgressiveHint(
  graph: TransportGraph,
  challenge: Challenge,
  currentStopId: string,
  hintLevel: 1 | 2 | 3,
  visitedStopIds: readonly string[] = [],
  context: HintContext = {},
): string {
  // Hints never steer back through stops already on the route (that would cost a revisit penalty).
  const avoid = visitedStopIds.filter((id) => id !== currentStopId);
  // Waypoints already reached (including the current stop) are done, not still required.
  const reached = new Set([...visitedStopIds, currentStopId]);
  const remainingRequired = (challenge.constraints.requiredStopIds ?? []).filter((id) => !reached.has(id));
  const res = findConstrainedSolutions(
    graph,
    {
      ...challenge.constraints,
      requiredStopIds: remainingRequired,
      forbiddenStopIds: [...(challenge.constraints.forbiddenStopIds ?? []), ...avoid],
      startStopId: currentStopId,
      targetStopId: challenge.destinationStopId,
    },
    { maxSolutions: 1, maxExpansions: 2500 },
  );
  const sol = res.solutions[0];
  if (!sol) {
    return "Mevcut konumdan hedefe geçerli yol bulunamadı; son adımları geri almayı deneyin.";
  }

  const firstRide = sol.edges.find((e) => e.kind === "route");
  const switchesLine =
    context.lastRouteId != null && firstRide?.kind === "route" && firstRide.routeId !== context.lastRouteId;
  const remainingTransfers = sol.transferCount + (switchesLine ? 1 : 0);

  if (hintLevel === 1) {
    if (remainingTransfers === 0) {
      return "İpucu 1: Buradan hedefe aktarma yapmadan, bu hatla ulaşabilirsiniz.";
    }
    return `İpucu 1: Buradan hedefe kadar ${remainingTransfers} aktarma daha gerekiyor; rota ${sol.usedModes.length} ulaşım türü kullanıyor.`;
  }

  if (hintLevel === 2) {
    // Walks at the place the player stands on (possibly chained, e.g. pier -> metro -> bus at Konak)
    // are no news: point to the next transfer after the first ride instead.
    const firstRideIndex = sol.edges.findIndex((e) => e.kind === "route");
    const transferEdge =
      firstRideIndex < 0 ? undefined : sol.edges.slice(firstRideIndex).find((e) => e.kind === "transfer");
    if (!transferEdge && sol.edges[0]?.kind === "transfer") {
      return "İpucu 2: Bu durakta aktarma yapın.";
    }
    if (transferEdge) {
      const hubName = graph.nodes.get(transferEdge.from)?.stop.name ?? transferEdge.from;
      return `İpucu 2: ${hubName} aktarma noktasını kullanmayı düşünün.`;
    }
    const midStopId = sol.stopIds[Math.floor(sol.stopIds.length / 2)] ?? sol.stopIds[0]!;
    const midName = graph.nodes.get(midStopId)?.stop.name ?? midStopId;
    return `İpucu 2: Rotanız ${midName} üzerinden geçebilir.`;
  }

  const nextEdge = sol.edges[0];
  if (!nextEdge) {
    return "İpucu 3: Zaten hedef duraktasınız, rotayı bitirebilirsiniz.";
  }
  // Name the stop the player can select: the end of the ride the suggested step starts.
  const ride = extendRide(graph, nextEdge, {
    visitedStopIds: reached,
    haltStopIds: new Set([challenge.destinationStopId, ...remainingRequired]),
    closedStopIds: new Set(challenge.constraints.forbiddenStopIds ?? []),
  });
  const rideEnd = ride[ride.length - 1]!.to;
  const nextName = graph.nodes.get(rideEnd)?.stop.name ?? rideEnd;
  const line = nextEdge.kind === "route" ? context.routeLabel?.(nextEdge.routeId) : undefined;
  if (nextEdge.kind === "transfer") return `İpucu 3: Yürüyerek aktarma yapın, sıradaki önerilen durak ${nextName}.`;
  return line ? `İpucu 3: ${line} ile sıradaki önerilen durak ${nextName}.` : `İpucu 3: Sıradaki önerilen durak ${nextName}.`;
}
