// Regenerates every brand asset: node design/build.mjs
import fs from "node:fs";
import * as L from "./lib.mjs";
import { directions } from "./directions.mjs";
import { mainScreen } from "./main-screen.mjs";
import { buildDiagrams } from "./diagrams/build.mjs";

const t = L.token;
const write = (file, text) => fs.writeFileSync(new URL(file, import.meta.url), text);

// Contrast rules. 4.5 for text, 3 for lines and marks.
for (const [a, b, min] of [
  ["ink", "lime", 7], ["ink-soft", "lime", 4.5], ["ink", "land", 7], ["lime", "gulf", 7], ["land", "sea", 7], ["lime", "sea", 7], ["ink", "player", 7],
  ["mode-metro", "land", 3], ["mode-izban", "land", 3], ["mode-tram", "land", 3], ["mode-bus", "land", 3],
  ["mode-ferry", "sea", 3], ["mode-ferry", "sea-shallow", 3], ["player", "sea", 3], ["player", "gulf", 3], ["player", "ink", 3],
  ["status-ok", "lime", 4.5], ["status-fail", "lime", 4.5],
  // Peron game UI (D-022)
  ["type-ink", "paper", 7], ["type-ink", "paper-warm", 7], ["type-soft", "paper", 4.5], ["type-soft", "paper-warm", 4.5],
  ["paper", "sign", 7], ["sign-text", "sign", 4.5], ["paper", "olive", 4.5], ["paper", "terra", 4.5], ["type-ink", "player", 7],
  ["type-ink", "map-land", 7], ["map-district", "map-land", 3], ["sign", "map-land", 3], ["terra", "map-land", 3], ["olive", "paper", 4.5],
  ["line-metro", "map-land", 3], ["line-izban", "map-land", 3], ["line-tram", "map-land", 3], ["line-bus", "map-land", 3],
  ["line-ferry", "map-sea", 3], ["line-metro", "paper", 4.5], ["line-izban", "paper", 4.5], ["line-tram", "paper", 4.5], ["line-ferry", "paper", 4.5],
  ["player", "type-ink", 3],
]) {
  const c = L.contrast(t[a], t[b]);
  if (c < min) throw new Error(`Contrast ${a} on ${b} is ${c.toFixed(2)}, needs ${min}`);
}

// Logo
const put = (g, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${g}</g>`;
const fill = (w, h, c) => `<rect width="${w}" height="${h}" fill="${c}"/>`;
const lockup = (color, player, casing, line) => {
  const w = L.wordmark({ color, player }), c = L.city({ color });
  const sym = L.symbol({ line, cross: player === color ? color : player, casing });
  return {
    horizontal: [put(sym, -8, -16, 1.38) + put(w.svg, 142, 0) + put(c.svg, 142 + w.width + 22, 0), 142 + w.width + 22 + c.width, 100],
    wordmark: [w.svg + put(c.svg, w.width + 22, 0), w.width + 22 + c.width, 100],
  };
};
// Two justified rows. HATTI is larger but keeps nearly the same stroke, as a longer run of track.
const stacked = (color, player) => {
  const b = L.wordmark({ text: "BUL", color, player }), c = L.city({ color }), width = b.width + 20 + c.width;
  const a = L.wordmark({ text: "HATTI", color, colon: false, w: 17 }), k = width / a.width, y = 100 * k + 34;
  return { svg: put(a.svg, 0, 0, k) + put(b.svg, 0, y) + put(c.svg, b.width + 20, y), width, height: y + 100 };
};
const styles = {
  "on-gulf": [t.lime, t.player, t.gulf, t.land],
  "on-light": [t.gulf, t.gulf, t.lime, t.gulf],
};
const pad = 24;
for (const [name, args] of Object.entries(styles)) {
  for (const [kind, [body, w, h]] of Object.entries(lockup(...args)))
    write(`logo/${kind}-${name}.svg`, L.svg(Math.ceil(w + 2 * pad), h + 2 * pad, body, { box: `${-pad} ${-pad} ${Math.ceil(w + 2 * pad)} ${h + 2 * pad}` }));
  const s = stacked(args[0], args[1]);
  write(`logo/stacked-${name}.svg`, L.svg(s.width + 2 * pad, s.height + 2 * pad, s.svg, { box: `${-pad} ${-pad} ${s.width + 2 * pad} ${s.height + 2 * pad}` }));
  write(`logo/symbol-${name}.svg`, L.svg(96, 96, L.symbol({ line: args[3], cross: args[1], casing: args[2] })));
}
const tile = `<path d="M0 0H104L128 24V128H24L0 104Z" fill="${t.gulf}"/>`;
write("logo/app-icon.svg", L.svg(512, 512, tile + put(L.symbol(), 14, 13, 1.06), { box: "0 0 128 128" }));
write("logo/favicon.svg", L.svg(32, 32, tile + put(L.symbol({ small: true }), 8, 7, 1.18), { box: "0 0 128 128" }));

// Steam capsules. One scene, four crops: the gulf is the space that holds the name.
const route = [...L.ferry["Bostanlı–Konak"], [1096, 660], ...L.section(L.path.metro, [1112, 660], [1283, 589]).slice(1), ...L.section(L.path.izban, [1283, 589], [1226, 827]).slice(1)];
const scene = (id, w, r = route) => L.geography({ id, w: w * 1.2 }) + L.network({ w, poster: true }) + L.playerRoute(r, w * 1.15) + L.startMark(L.pier["Bostanlı"], w * 1.1) + L.endMark([1226, 827], w * 1.1);
const capsule = (file, w, h, box, weight, mark) =>
  write(`capsule/${file}.svg`, L.svg(w, h, `<svg width="${w}" height="${h}" viewBox="${box}" preserveAspectRatio="xMidYMid slice">${scene("s", weight)}</svg>${mark}`));
const st = stacked(t.lime, t.player), dark = stacked(t.gulf, t.gulf);
capsule("header-920x430", 920, 430, "410 392 1000 467", 1.45, put(st.svg, 36, 36, 0.73));
capsule("main-1232x706", 1232, 706, "430 354 880 504", 1.35, put(st.svg, 52, 84, 1.06));
capsule("small-462x174", 462, 174, "480 424 690 260", 2.2, put(st.svg, 16, 15, 0.45));
// Portrait: the route takes the upper half, the name sits on the quiet southern land.
capsule("vertical-748x896", 748, 896, "690 370 720 862", 1.5, put(dark.svg, 60, 748 - 220, (748 - 120) / st.width));
capsule("library-600x900", 600, 900, "760 350 580 870", 1.4, put(dark.svg, 48, 572, (600 - 96) / st.width));
write("capsule/library-hero-3840x1240.svg", L.svg(3840, 1240, scene("h", 1.1), { box: "430 330 1330 429" }));
write("capsule/library-logo-1280x720.svg", L.svg(1280, 720, put(st.svg, (1280 - st.width * 2.2) / 2, (720 - st.height * 2.2) / 2, 2.2)));

write("directions.html", directions({ stacked, put }));
write("reference/main-screen.html", mainScreen({ route }));
buildDiagrams();
console.log("Built. All contrast rules pass.");
