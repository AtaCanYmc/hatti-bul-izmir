import {
  findConstrainedSolutions,
  type Challenge,
  type ConstrainedSolution,
  type ScoreResult,
} from "../challenges/index.js";
import type { TransportGraph } from "../graph/index.js";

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

  if (hintsUsed === 0 && (isParetoOptimal || scoreResult.totalScore >= 145)) {
    return 3;
  }
  if (scoreResult.totalScore >= 130 || matchesTransferBudget || isParetoOptimal) {
    return 2;
  }
  return 1;
}

/**
 * Explains cost/transfer trade-offs against the Pareto-optimal solution front in natural Turkish.
 */
export function explainParetoTradeoffTr(
  scoreResult: ScoreResult,
  paretoFront: readonly ConstrainedSolution[],
): string {
  if (!scoreResult.valid) {
    return "Rota görev kısıtlarını sağlamadığı için karşılaştırma yapılamadı.";
  }
  if (paretoFront.length === 0) {
    return "Geçerli bir rota tamamladınız.";
  }

  const playerCost = scoreResult.validation.totalCost;
  const playerTransfers = scoreResult.validation.transferCount;
  const fastest = [...paretoFront].sort((a, b) => a.totalCost - b.totalCost)[0]!;
  const fewestTransfers = [...paretoFront].sort((a, b) => a.transferCount - b.transferCount)[0]!;

  if (playerCost <= fastest.totalCost && playerTransfers <= fewestTransfers.transferCount) {
    return "Hem en düşük tahmini maliyet hem de en az aktarma dengesine ulaştınız.";
  }
  if (playerCost <= fastest.totalCost) {
    return `En hızlı referans rotayla (~${fastest.totalCost} sn) eşleştiniz; daha az aktarmalı (${fewestTransfers.transferCount} aktarma) alternatif de mümkün.`;
  }
  if (playerTransfers <= fewestTransfers.transferCount) {
    return `En az aktarmalı (${fewestTransfers.transferCount} aktarma) stratejiyi seçtiniz; daha hızlı (~${fastest.totalCost} sn) bir alternatif mevcut.`;
  }
  return `Referans rotalar ~${fastest.totalCost} sn / ${fewestTransfers.transferCount} aktarma dengesine ulaşıyor; daha kısa veya daha az aktarmalı bir yol deneyebilirsiniz.`;
}

/**
 * Spoiler-safe progressive hint generator (Levels 1 -> 3).
 */
export function getProgressiveHint(
  graph: TransportGraph,
  challenge: Challenge,
  currentStopId: string,
  hintLevel: 1 | 2 | 3,
): string {
  const res = findConstrainedSolutions(
    graph,
    {
      ...challenge.constraints,
      startStopId: currentStopId,
      targetStopId: challenge.destinationStopId,
    },
    { maxSolutions: 1, maxExpansions: 2500 },
  );
  const sol = res.solutions[0];
  if (!sol) {
    return "Mevcut konumdan hedefe geçerli yol bulunamadı; son adımları geri almayı deneyin.";
  }

  if (hintLevel === 1) {
    if (sol.transferCount === 0) {
      return "İpucu 1: Hedefe aktarma yapmadan tek hat üzerinden ulaşabilirsiniz.";
    }
    return `İpucu 1: Hedefe ulaşmak için en az ${sol.transferCount} aktarma ve ${sol.usedModes.length} ulaşım türü gerekiyor.`;
  }

  if (hintLevel === 2) {
    const transferEdge = sol.edges.find((e) => e.kind === "transfer");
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
  const nextName = graph.nodes.get(nextEdge.to)?.stop.name ?? nextEdge.to;
  return `İpucu 3: Sıradaki önerilen durak ${nextName}.`;
}
