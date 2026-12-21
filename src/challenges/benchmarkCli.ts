import { buildTransportGraph } from "../graph/index.js";
import { buildIzmirMultiModalBundle } from "../pipeline/index.js";
import { benchmarkPuzzleGeneration } from "./puzzleEngine.js";

const seedCount = Number(process.argv[2] ?? 1000);
const bundle = buildIzmirMultiModalBundle();
const graph = buildTransportGraph(bundle.snapshot);
const report = benchmarkPuzzleGeneration(graph, seedCount, "izmir-m6-1000");

console.log(JSON.stringify(report, null, 2));
