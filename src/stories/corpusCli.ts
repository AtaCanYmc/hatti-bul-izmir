import { writeFileSync } from "node:fs";
import { buildTransportGraph } from "../graph/index.js";
import { buildIzmirMultiModalBundle } from "../pipeline/index.js";
import { buildCorpus } from "./corpus.js";

// Developer tool: `make story-corpus` rewrites the STORY-07 corpus and the session links.
const [reportPath, markdownPath] = process.argv.slice(2);
if (!reportPath || !markdownPath) throw new Error("usage: corpusCli <report.json> <corpus.md>");
const graph = buildTransportGraph(buildIzmirMultiModalBundle().snapshot);
const { report, markdown } = buildCorpus(graph, { seeds: 1500, size: 40, sessions: 150 });
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
writeFileSync(markdownPath, markdown);
