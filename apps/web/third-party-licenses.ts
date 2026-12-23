import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

export const NOTICES_FILE = "THIRD_PARTY_LICENSES.txt";

const WEB_ROOT = fileURLToPath(new URL(".", import.meta.url));

interface LockedPackage {
  version?: string;
  license?: string;
  dev?: boolean;
}

/** The licence text a package ships: its licence and notice files, or the licence section of its README. */
function licenseText(dir: string): string | null {
  if (!existsSync(dir)) return null;
  const names = readdirSync(dir).sort();
  const files = names.filter((n) => /^(licen[cs]e|notice|copying)/i.test(n));
  if (files.length > 0) return files.map((n) => readFileSync(join(dir, n), "utf8").trim()).join("\n\n");
  const readme = names.find((n) => /^readme/i.test(n));
  return (readme && /^#+ *licen[cs]e[^\n]*\n([\s\S]*?Copyright[\s\S]*)/im.exec(readFileSync(join(dir, readme), "utf8"))?.[1]?.trim()) || null;
}

/**
 * Notices for every runtime package in the lock file. The lock file is used
 * instead of the bundle's modules because MapLibre ships its own dependencies
 * already bundled. A package without a licence text fails the build, so a
 * dependency update cannot drop a notice unseen.
 */
export function thirdPartyNotices(root = WEB_ROOT): string {
  const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")) as {
    packages: Record<string, LockedPackage>;
  };
  const sections = Object.entries(lock.packages)
    .filter(([path, pkg]) => path !== "" && !pkg.dev)
    .map(([path, pkg]) => {
      const name = path.slice(path.lastIndexOf("node_modules/") + "node_modules/".length);
      const text = licenseText(join(root, path));
      if (!text) throw new Error(`No licence text found for runtime package ${name} (${path})`);
      return `${name} ${pkg.version} (${pkg.license})\n\n${text.replace(/\r\n/g, "\n")}\n`;
    });
  const rule = `\n${"=".repeat(80)}\n\n`;
  // The byte order mark makes browsers read UTF-8 even when a server sends no charset.
  const intro =
    "\uFEFFHATTI BUL: İzmir is distributed with the open-source packages below.\n" +
    "Each keeps its own licence, reproduced here. The game's own code is MIT licensed:\n" +
    "https://github.com/AtaCanYmc/hatti-bul-izmir/blob/main/LICENSE\n";
  return [intro, ...sections].join(rule);
}

/** Writes the notices next to index.html in every production build. */
export function thirdPartyLicenses(): Plugin {
  return {
    name: "third-party-licenses",
    apply: "build",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: NOTICES_FILE, source: thirdPartyNotices() });
    },
  };
}
