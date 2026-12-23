import { sampleCharacters } from "./sample.js";

// Developer tool: `make character-sample` prints a JSON report for 1,000 seeds (or the count given).
const count = Number(process.argv[2] ?? 1000);
console.log(JSON.stringify(sampleCharacters(count, "story-01-sample"), null, 2));
