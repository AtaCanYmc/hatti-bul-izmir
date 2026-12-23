import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import lock from "../apps/web/package-lock.json" with { type: "json" };
import { thirdPartyNotices } from "../apps/web/third-party-licenses.js";

describe("third-party notices", () => {
  it("cover every runtime package, and no development tool", () => {
    const text = thirdPartyNotices();
    const packages = Object.entries(lock.packages as Record<string, { version: string; license?: string; dev?: boolean }>);
    const title = ([path, p]: (typeof packages)[number]) => `\n${path.split("node_modules/").pop()} ${p.version} (${p.license})\n`;
    const shipped = packages.filter(([path, p]) => path !== "" && !p.dev);
    expect(shipped.length).toBeGreaterThan(0);
    for (const entry of shipped) expect(text).toContain(title(entry));
    expect(text.split("=".repeat(80))).toHaveLength(shipped.length + 1);
    expect(text).not.toContain("\nvite ");
    // Names stay readable on servers that send no charset.
    expect(text.startsWith("\uFEFF")).toBe(true);
  });

  it("include MapLibre's and Mapbox's copyright, and a licence kept in a README", () => {
    const text = thirdPartyNotices();
    expect(text).toContain("Copyright (c) 2023, MapLibre contributors");
    expect(text).toContain("Copyright (c) 2020, Mapbox");
    expect(text).toContain("Copyright (c) 2011 Gary Court");
  });

  it("fail when a runtime package has no licence text", () => {
    const root = mkdtempSync(join(tmpdir(), "notices-"));
    try {
      mkdirSync(join(root, "node_modules/bare"), { recursive: true });
      writeFileSync(join(root, "node_modules/bare/README.md"), "# bare\n");
      writeFileSync(
        join(root, "package-lock.json"),
        JSON.stringify({ packages: { "": {}, "node_modules/bare": { version: "1.0.0", license: "MIT" } } }),
      );
      expect(() => thirdPartyNotices(root)).toThrow(/bare/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
