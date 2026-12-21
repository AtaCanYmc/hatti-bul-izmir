import { buildTransportGraph } from "../graph/index.js";
import { buildIzmirMultiModalBundle } from "../pipeline/index.js";
import { benchmarkPuzzleGeneration } from "./puzzleEngine.js";

const seedCount = Number(process.argv[2] ?? 1000);
const bundle = buildIzmirMultiModalBundle();
const graph = buildTransportGraph(bundle.snapshot);

const m6SeedsReport = benchmarkPuzzleGeneration(graph, seedCount, "izmir-m6-1000");
const unseenSeedsReport = benchmarkPuzzleGeneration(graph, seedCount, "izmir-m7-unseen");

console.log(
  JSON.stringify(
    {
      m6Seeds: m6SeedsReport,
      unseenSeeds: unseenSeedsReport,
    },
    null,
    2,
  ),
);
