import { writeFileSync } from "node:fs";
import { buildIzmirMultiModalBundle } from "../pipeline/index.js";
import { proofreadingSheet, sampleStories } from "./sample.js";

// Developer tool: `make story-sample` refreshes the 1,000-seed report and the 100-story proofreading sheet.
const [reportPath, sheetPath] = process.argv.slice(2);
if (!reportPath || !sheetPath) throw new Error("usage: sampleCli <report.json> <sheet.md>");
const stops = buildIzmirMultiModalBundle().snapshot.stops;
writeFileSync(reportPath, `${JSON.stringify(sampleStories(1000, "story-03-sample", stops).report, null, 2)}\n`);
writeFileSync(sheetPath, proofreadingSheet(sampleStories(100, "story-03-read", stops).stories));
