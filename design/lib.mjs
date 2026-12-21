// Drawing primitives shared by every brand asset. No dependencies.
import fs from "node:fs";

export const token = Object.fromEntries(
  [...fs.readFileSync(new URL("tokens.css", import.meta.url), "utf8").matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]),
);
export const frame = JSON.parse(fs.readFileSync(new URL("data/izmir-frame.json", import.meta.url)));

const n = (v) => +v.toFixed(1);
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Polyline with every corner replaced by a track-like bend. */
export function bend(pts, r = 16) {
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, p, b] = [pts[i - 1], pts[i], pts[i + 1]];
    const k = Math.min(r, dist(a, p) / 2, dist(p, b) / 2);
    const s = lerp(p, a, k / dist(a, p)), e = lerp(p, b, k / dist(p, b));
    d += `L${n(s[0])} ${n(s[1])}Q${n(p[0])} ${n(p[1])} ${n(e[0])} ${n(e[1])}`;
  }
  return d + `L${n(pts.at(-1)[0])} ${n(pts.at(-1)[1])}`;
}

const cum = (path) => path.reduce((c, p, i) => (i ? [...c, c[i - 1] + dist(path[i - 1], p)] : [0]), []);
const at = (path, s) => {
  const c = cum(path);
  for (let i = 1; i < path.length; i++) if (s <= c[i]) return lerp(path[i - 1], path[i], (s - c[i - 1]) / (c[i] - c[i - 1]));
  return path.at(-1);
};
const project = (path, [x, y]) => {
  const c = cum(path);
  let best = [Infinity, 0];
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]], L = dist(a, b);
    const t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L ** 2));
    const q = lerp(a, b, t), d = dist(q, [x, y]);
    if (d < best[0]) best = [d, c[i - 1] + t * L];
  }
  return best[1];
};
/** Section of a path between two points that lie on it. */
export function section(path, a, b) {
  const [s, e] = [project(path, a), project(path, b)], c = cum(path);
  const mid = path.filter((_, i) => c[i] > s + 1 && c[i] < e - 1);
  return [at(path, s), ...mid, at(path, e)];
}
/** Put real stations on a schematic path: nearest point, then minimum spacing. */
function place(path, stations, gap) {
  const s = stations.map(([, x, y]) => project(path, [x, y]));
  for (let k = 0; k < 60; k++)
    for (let i = 1; i < s.length; i++) {
      const lack = gap - (s[i] - s[i - 1]);
      if (lack > 0) (s[i - 1] -= lack / 2), (s[i] += lack / 2);
    }
  const max = cum(path).at(-1);
  return Object.fromEntries(stations.map(([name, x, y], i) => {
    const p = at(path, Math.max(0, Math.min(max, s[i])));
    return [name, { p, shift: dist(p, [x, y]) }];
  }));
}

// Schematic geometry: only horizontal, vertical and 45-degree runs.
export const path = {
  metro: [[344, 816], [890, 816], [940, 766], [1040, 766], [1112, 694], [1112, 660], [1156, 616], [1256, 616], [1516, 356], [1660, 356], [1692, 324], [1692, 296]],
  izban: [[630, -20], [1002, 352], [1064, 352], [1124, 292], [1310, 292], [1368, 350], [1368, 504], [1347, 525], [1308, 486], [1230, 486], [1230, 536], [1283, 589], [1283, 770], [1226, 827], [1226, 960], [1166, 1020], [1166, 1260]],
  t1: [[1113, 342], [1037, 418], [988, 418], [885, 315], [885, 275], [850, 240], [776, 240], [731, 195], [731, 156]],
  t2: [[789, 816], [789, 776], [799, 766], [912, 766], [956, 722], [1036, 722], [1098, 660], [1098, 640], [1212, 526], [1230, 508], [1330, 508], [1347, 525]],
  t3: [[731, 156], [731, 130], [696, 95], [680, 95], [640, 55], [640, -20]],
};
const rev = (a) => a.slice().reverse();
export const stop = {
  metro: place(path.metro, rev(frame.metro), 34),
  izban: place(path.izban, frame.izban, 34),
  t1: place(path.t1, frame.t1, 24),
  t2: place(path.t2, frame.t2, 24),
  t3: place(path.t3, frame.t3, 24),
};
export const pier = { Bostanlı: [937, 418], Karşıyaka: [1076, 398], Konak: [1076, 640], Üçkuyular: [795, 726], Pasaport: [1136, 574], Alsancak: [1180, 498] };
export const ferry = {
  "Bostanlı–Konak": [[937, 418], [937, 501], [1076, 640]],
  "Bostanlı–Üçkuyular": [[937, 418], [937, 450], [795, 592], [795, 726]],
  "Karşıyaka–Konak": [[1076, 398], [1076, 640]],
  "Karşıyaka–Pasaport–Alsancak": [[1076, 398], [1120, 442], [1120, 558], [1136, 574], [1136, 542], [1180, 498]],
};
export const bus = {
  104: [[1526, 765], [1526, 795], [1440, 881], [1330, 881], [1276, 827], [1200, 827], [1130, 757], [1130, 678], [1112, 660]],
  302: [[1596, 566], [1566, 596], [1330, 596], [1290, 636], [1156, 636], [1132, 660], [1112, 660]],
};

const seaPath = frame.sea.map((r) => "M" + r.map((p) => p.join(" ")).join("L") + "Z").join("");

/** Gulf, shoreline bands and land fabric. */
export function geography({ id = "m", w = 1, fabric = true } = {}) {
  const t = token;
  return `<defs><clipPath id="${id}-sea"><path d="${seaPath}" clip-rule="evenodd"/></clipPath></defs>
<rect x="-200" y="-200" width="2400" height="1700" fill="${t.land}"/>
${fabric ? `<path d="${frame.busStops.map(([x, y]) => `M${x} ${y}h0`).join("")}" stroke="${t["land-fabric"]}" stroke-width="${3 * w}" stroke-linecap="round" fill="none"/>` : ""}
<path d="${seaPath}" fill="${t.sea}" fill-rule="evenodd"/>
<g clip-path="url(#${id}-sea)"><path d="${seaPath}" fill="none" stroke="${t["sea-shallow"]}" stroke-width="${26 * w}" stroke-linejoin="round"/></g>`;
}
export { seaPath };

export function line(mode, pts, w = 1, dim = false) {
  const t = token, d = bend(pts, 18);
  const s = (c, sw, x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n(sw * w)}" stroke-linejoin="round" ${x}/>`;
  const g = {
    metro: () => s(t.land, 12) + s(t["mode-metro"], 8),
    izban: () => s(t.land, 12) + s(t["mode-izban"], 8) + s(t.lime, 2.2),
    tram: () => s(t.land, 9) + s(t["mode-tram"], 5),
    bus: () => s(t.land, 6) + s(t["mode-bus"], 3),
    ferry: () => s(t["mode-ferry"], 4, `stroke-linecap="round" stroke-dasharray="${n(9 * w)} ${n(9 * w)}"`),
  }[mode]();
  return dim ? `<g opacity=".35">${g}</g>` : g;
}

export function stopMark(mode, [x, y], w = 1) {
  const t = token, k = { metro: 7, izban: 6.5, tram: 4.5, bus: 5, ferry: 7.5 }[mode] * w;
  const c = mode === "ferry" ? t.ink : t[`mode-${mode}`], sw = n((mode === "tram" ? 2.4 : 3) * w);
  if (mode === "izban") return `<rect x="${n(x - k)}" y="${n(y - k)}" width="${n(2 * k)}" height="${n(2 * k)}" fill="${t.lime}" stroke="${c}" stroke-width="${sw}"/>`;
  if (mode === "ferry") return `<path d="M${n(x)} ${n(y - k)}l${n(k)} ${n(k)}l${n(-k)} ${n(k)}l${n(-k)} ${n(-k)}Z" fill="${t["mode-ferry"]}" stroke="${c}" stroke-width="${sw}"/>`;
  if (mode === "bus") return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(k)}" fill="${c}" stroke="${t.lime}" stroke-width="${n(2 * w)}"/>`;
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(k)}" fill="${t.lime}" stroke="${c}" stroke-width="${sw}"/>`;
}

/** Places where lines meet. Artwork only: playable transfers need evidence (D-006). */
export const interchange = [[1347, 525], [1283, 589], [1112, 660], [1230, 497], [789, 816], [1226, 827]];

export function network({ w = 1, stops = true, poster = false } = {}) {
  // Poster crops drop what would run behind the name; the game map never does.
  const ferries = Object.entries(ferry).filter(([k]) => !poster || !k.includes("Üçkuyular"));
  const izban = poster ? section(path.izban, [630, -20], [1226, 827]) : path.izban;
  let o = ferries.map(([, p]) => line("ferry", p, w)).join("");
  o += Object.entries(bus).filter(([k]) => !poster || k !== "104").map(([, p]) => line("bus", p, w)).join("");
  o += ["t1", "t2", "t3"].map((k) => line("tram", path[k], w)).join("");
  o += line("izban", izban, w) + line("metro", path.metro, w);
  if (!stops) return o;
  for (const k of ["t1", "t2", "t3"]) o += Object.values(stop[k]).map((s) => stopMark("tram", s.p, w)).join("");
  o += Object.values(stop.izban).filter((s) => !poster || s.p[1] < 830).map((s) => stopMark("izban", s.p, w)).join("");
  o += Object.values(stop.metro).map((s) => stopMark("metro", s.p, w)).join("");
  o += Object.entries(pier).filter(([k]) => !poster || k !== "Üçkuyular").map(([, p]) => stopMark("ferry", p, w)).join("");
  o += interchange.map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(10 * w)}" fill="${token.lime}" stroke="${token.ink}" stroke-width="${n(4 * w)}"/>`).join("");
  return o + (poster ? "" : stopMark("bus", bus[104][0], w)) + stopMark("bus", bus[302][0], w);
}

/** The player's route: ink casing, daffodil core. Readable on land and gulf alike. */
export function playerRoute(pts, w = 1) {
  const d = bend(pts, 20);
  return [[token.ink, 20], [token.player, 12]].map(([c, sw]) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n(sw * w)}" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
}
export const startMark = ([x, y], w = 1) => `<circle cx="${x}" cy="${y}" r="${n(15 * w)}" fill="${token.player}" stroke="${token.ink}" stroke-width="${n(5 * w)}"/>`;
export const endMark = ([x, y], w = 1) => `<circle cx="${x}" cy="${y}" r="${n(13 * w)}" fill="${token.lime}" stroke="${token.ink}" stroke-width="${n(16 * w)}"/><circle cx="${x}" cy="${y}" r="${n(13 * w)}" fill="none" stroke="${token.player}" stroke-width="${n(7 * w)}"/>`;

// ---- Wordmark. Letters are built like track: straight runs, 45-degree bends, flat ends.
const CAP = 100;
const glyph = {
  H: [58, (o, r, b) => [[[o, 0], [o, b]], [[r, 0], [r, b]], [[o, 50], [r, 50]]]],
  A: [62, (o, r, b) => [[[o, b], [o, o + 17], [o + 17, o], [r - 17, o], [r, o + 17], [r, b]], [[o, 64], [r, 64]]]],
  // Two Ts share one bar: a single line serving two stems.
  TT: [112, (o, r, b) => [[[0, o], [r + o, o]], [[30, o], [30, b]], [[82, o], [82, b]]]],
  I: [0, (o, r, b) => [[[o, 0], [o, b]]]],
  B: [56, (o, r, b) => [[[o, 49], [r - 18, 49], [r - 4, 37], [r - 4, 23], [r - 18, o], [o, o], [o, b - o], [r - 16, b - o], [r, b - o - 14], [r, 63], [r - 16, 49]]]],
  U: [58, (o, r, b) => [[[o, 0], [o, b - o - 17], [o + 17, b - o], [r - 17, b - o], [r, b - o - 17], [r, 0]]]],
  L: [46, (o, r, b) => [[[o, 0], [o, b - o], [r + o, b - o]]]],
};
const strokes = (w, color) => (pts, x) => `<path d="${bend(pts.map(([a, b]) => [a + x, b]), 7)}" fill="none" stroke="${color}" stroke-width="${w}"/>`;

/** Returns { svg, width }. The colon is the puzzle: a solid start above an open destination. */
export function wordmark({ text = "HATTI BUL", color = token.lime, player = token.player, colon = true, w = 20 } = {}) {
  const draw = strokes(w, color), o = w / 2, gap = 15;
  let x = 0, svg = "";
  for (const key of text.match(/TT|./g)) {
    if (key === " ") { x += 30; continue; }
    const [width, f] = glyph[key];
    const full = key === "I" ? w : key === "TT" ? 112 : key === "L" ? width + o : width + o + 4;
    const r = key === "TT" ? 112 - o : key === "L" ? width : full - o;
    svg += f(o, r, CAP).map((p) => draw(p, x)).join("");
    x += full + gap;
  }
  if (colon) {
    x += 2;
    svg += `<circle cx="${x + 16}" cy="36" r="16" fill="${player}"/><circle cx="${x + 16}" cy="84" r="11.5" fill="none" stroke="${player}" stroke-width="9"/>`;
    x += 32 + gap;
  }
  return { svg, width: x - gap };
}
/** "İzmir" on the same construction, lighter. The dot is part of the letter and is never dropped. */
export function city({ color = token.lime, w = 11 } = {}) {
  const draw = strokes(w, color), o = w / 2, X = 34, b = CAP - o, g = 13;
  let x = 0, s = "";
  s += draw([[o, 14], [o, CAP]], x) + `<circle cx="${x + o}" cy="-4" r="7.5" fill="${color}"/>`; x += w + g;
  s += draw([[0, X + o], [40, X + o], [40, X + o + 4], [o + 1, b - 4], [o + 1, b], [46, b]], x); x += 46 + g;
  s += draw([[o, X], [o, CAP]], x) + draw([[o, 52], [o + 12, X + o], [28, X + o], [38, 52], [38, CAP]], x) + draw([[38, 52], [50, X + o], [61, X + o], [71, 52], [71, CAP]], x); x += 71 + o + g;
  s += draw([[o, X], [o, CAP]], x) + `<circle cx="${x + o}" cy="17" r="7" fill="${color}"/>`; x += w + g;
  s += draw([[o, X], [o, CAP]], x) + draw([[o, 54], [o + 14, X + o], [32, X + o]], x); x += 32;
  return { svg: s, width: x };
}

/** Symbol on a 96 grid: the city bends around the gulf, the player's line crosses it.
    `small` drops the station rings for 32px and below. */
export function symbol({ line: c = token.land, cross = token.player, casing = token.gulf, small = false } = {}) {
  const hook = bend([[5, 26], [69, 26], [88, 45], [88, 51], [69, 70], [5, 70]], 10);
  const k = small ? 14 : 11;
  const x = `<path d="M24 26L68 70" fill="none" stroke="${casing}" stroke-width="${k + 10}"/><path d="M24 26L68 70" fill="none" stroke="${cross}" stroke-width="${k}" stroke-linecap="round"/>`;
  return `<path d="${hook}" fill="none" stroke="${c}" stroke-width="${k}"/>${x}${small ? "" : `
<circle cx="24" cy="26" r="11" fill="${cross}" stroke="${casing}" stroke-width="4"/><circle cx="68" cy="70" r="9" fill="${casing}" stroke="${cross}" stroke-width="7"/>`}`;
}

export const svg = (w, h, body, { box = `0 0 ${w} ${h}`, title = "HATTI BUL: İzmir" } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${w}" height="${h}" role="img"><title>${title}</title>${body}</svg>\n`;

// ---- Contrast
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
