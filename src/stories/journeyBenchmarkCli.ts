import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { buildTransportGraph } from "../graph/index.js";
import { buildIzmirMultiModalBundle } from "../pipeline/index.js";
import { benchmarkJourneys, journeyBenchmarkMarkdown } from "./journeyBenchmark.js";

// Developer tool: `make story-benchmark`. Each corpus runs in its own process, so they run side by side.
const PER_FAMILY = 1000;
const CORPORA = ["story-04-fixed", "story-04-unseen"];
const [first, second] = process.argv.slice(2);

if (first === "--corpus" && second) {
  const graph = buildTransportGraph(buildIzmirMultiModalBundle().snapshot);
  process.stdout.write(JSON.stringify(benchmarkJourneys(graph, PER_FAMILY, second)));
} else if (first && second) {
  const run = promisify(execFile);
  const results = await Promise.all(
    CORPORA.map(async (prefix) => {
      const { stdout } = await run(process.execPath, [fileURLToPath(import.meta.url), "--corpus", prefix], { maxBuffer: 1 << 24 });
      return JSON.parse(stdout) as ReturnType<typeof benchmarkJourneys>;
    }),
  );
  writeFileSync(first, `${JSON.stringify(results.map((r) => r.report), null, 2)}\n`);
  writeFileSync(second, journeyBenchmarkMarkdown(results));
} else {
  throw new Error("usage: journeyBenchmarkCli <report.json> <summary.md>");
}
