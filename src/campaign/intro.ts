import { generatePuzzle, type GeneratedPuzzle } from "../challenges/index.js";
import type { TransportGraph } from "../graph/index.js";

/**
 * First-time introduction: Fahrettin Altay to Karataş along the gulf shore, one metro
 * leg and one tram leg (one transfer), a few real choices, no closures, no bus.
 * The seed was picked by searching generator output for those properties; the
 * M13 tests pin them, so a generator change that breaks them fails loudly.
 */
export const INTRO_SEED = "tanitim-173" as const;

export function buildIntroPuzzle(graph: TransportGraph): GeneratedPuzzle | null {
  return generatePuzzle(graph, { seed: INTRO_SEED, mode: "free_journey", templateId: "direct_commute", minEdges: 3 })
    .puzzle;
}
