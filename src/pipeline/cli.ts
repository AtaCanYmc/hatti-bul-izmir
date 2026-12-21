import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { buildIzmirMultiModalBundle } from "./buildIzmirDataset.js";

const bundle = buildIzmirMultiModalBundle();
const serialized = `${JSON.stringify(bundle, null, 2)}\n`;

const outPaths = [
  resolve(process.cwd(), "data/generated/izmir-dataset-bundle.json"),
  resolve(process.cwd(), "apps/web/src/data/izmirBundle.json"),
];

for (const outPath of outPaths) {
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, serialized, "utf8");
}

console.log(
  JSON.stringify(
    {
      datasetVersion: bundle.manifest.datasetVersion,
      activeModes: bundle.manifest.activeModes,
      counts: bundle.manifest.counts,
      snapshotValid: bundle.manifest.snapshotValid,
      graphValid: bundle.manifest.graphValid,
      snapshotSha256: bundle.manifest.snapshotSha256,
    },
    null,
    2,
  ),
);
