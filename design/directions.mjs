// Three explored directions, one board each. Generated into directions.html.
import * as L from "./lib.mjs";
import { fontLink } from "./main-screen.mjs";

const t = L.token;
const W = 1600, H = 900;
const inside = (x, y) => { // even-odd test against the real coastline
  let c = false;
  for (const ring of L.frame.sea) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [ring[i], ring[j]];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const chips = (list) => `<div class="chips">${list.map(([c, n]) => `<div><i style="background:${c}"></i><b>${n}</b><span>${c}</span></div>`).join("")}</div>`;

function korfez({ stacked, put }) {
  const s = stacked(t.lime, t.player);
  return `<section class="board" id="a" style="background:${t.lime};color:${t.ink}">
<svg width="1130" height="900" viewBox="560 110 1130 900">${L.geography({ id: "a" })}${L.network({ w: 1.25, poster: true })}${L.playerRoute([...L.ferry["Bostanlı–Konak"], [1096, 660], ...L.section(L.path.metro, [1112, 660], [1283, 589]).slice(1)], 1.2)}${L.startMark(L.pier["Bostanlı"], 1.2)}${L.endMark([1283, 589], 1.2)}${put(s.svg, 590, 500, 0.56)}</svg>
<div class="side"><h2>A. Körfez</h2><p>The gulf is the board. İzmir bends around water, so every good route is a decision about the gulf: go around it or cross it.</p>
${chips([[t.gulf, "Gulf"], [t.land, "Olive leaf"], [t.lime, "Limewash"], [t.player, "Daffodil"]])}
<p class="type" style="font-weight:800">Konak, Çiğli, Üçyol</p><p>Atkinson Hyperlegible Next with a drawn wordmark</p></div></section>`;
}

function nokta() {
  const ink = "#10131c", red = "#f0402c", paper = "#ffffff";
  const pts = L.frame.busStops.filter(([x, y]) => y < 1060);
  const dot = (x, y, r, c = red) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  return `<section class="board" id="b" style="background:${paper};color:${ink}">
<svg width="1600" height="900" viewBox="300 40 1600 900"><path d="${pts.map(([x, y]) => `M${x} ${y}h0`).join("")}" stroke="${ink}" stroke-width="5.5" stroke-linecap="round"/>
${dot(937, 404, 24)}<path d="M1526 765m-18 0a18 18 0 1 0 36 0a18 18 0 1 0-36 0" fill="${paper}" stroke="${red}" stroke-width="12"/></svg>
<div class="title"><span>HATTI</span><span>BUL</span><span class="i">I<i></i></span><span class="rest">ZMİR</span></div>
<div class="side"><h2>B. Nokta</h2><p>Turkish has an I without a dot and an İ with one. HATTI has no dot: find it. The map is drawn from real bus stops and nothing else.</p>
${chips([[ink, "Ink"], [paper, "Paper"], [red, "The dot"]])}</div></section>`;
}

function makas() {
  const water = "#12483f", tile = "#dfe4d4", joint = "#b9c3ac", amber = "#ffb21a", lamp = "#e8452f", dark = "#0b2f29", S = 36;
  let o = "";
  for (let r = 0; r < 25; r++) for (let c = 0; c < 45; c++) {
    const x = 520 + (c + 0.5) * S * 0.72, y = 130 + (r + 0.5) * S * 0.72 * 1.35;
    o += `<rect x="${c * S + 1}" y="${r * S + 1}" width="${S - 2}" height="${S - 2}" fill="${inside(x, y) ? water : tile}"/>`;
  }
  const at = (c, r) => [c * S + S / 2, r * S + S / 2];
  const run = (cells, color, w = 12) => `<path d="${L.bend(cells.map(([c, r]) => at(c, r)), 1)}" fill="none" stroke="${dark}" stroke-width="${w + 8}"/><path d="${L.bend(cells.map(([c, r]) => at(c, r)), 1)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-dasharray="26 10"/>`;
  o += run([[5, 0], [5, 2], [14, 2], [14, 4], [19, 4], [19, 3], [29, 3], [31, 5], [31, 12], [28, 15], [28, 22], [26, 24]], "#8ea08f") + run([[6, 19], [17, 19], [21, 15], [28, 15], [36, 7], [44, 7]], "#8ea08f");
  o += run([[16, 8], [16, 10], [21, 15], [28, 15], [28, 20]], amber);
  for (const [c, r, k] of [[16, 8, amber], [21, 15, lamp], [28, 15, lamp], [28, 20, amber]]) { const [x, y] = at(c, r); o += `<rect x="${x - 16}" y="${y - 16}" width="32" height="32" fill="${dark}"/><circle cx="${x}" cy="${y}" r="10" fill="${k}"/>`; }
  const font = { H: "101101111101101", A: "111101111101101", T: "111010010010010", I: "1 1 1 1 1", B: "110101110101111", U: "101101101101111", L: "100100100100111" };
  const word = (text, x0, y0, u) => [...text].reduce(([s, x], ch) => {
    if (ch === "I") return [s + [0, 1, 2, 3, 4].map((r) => `<rect x="${x}" y="${y0 + r * u}" width="${u - 2}" height="${u - 2}" fill="${tile}"/>`).join(""), x + 2 * u];
    return [s + [...font[ch]].map((b, i) => (b === "1" ? `<rect x="${x + (i % 3) * u}" y="${y0 + ((i / 3) | 0) * u}" width="${u - 2}" height="${u - 2}" fill="${tile}"/>` : "")).join(""), x + 4 * u];
  }, ["", x0])[0];
  return `<section class="board" id="c" style="background:${dark};color:${tile}">
<svg width="1600" height="900" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="${joint}"/>${o}<path d="M0 630H830V900H0Z" fill="${dark}"/>${word("HATTI", 44, 676, 19)}${word("BUL", 44, 786, 15)}<circle cx="246" cy="804" r="9" fill="${amber}"/><circle cx="246" cy="840" r="9" fill="${lamp}"/></svg>
<div class="side"><h2>C. Makas</h2><p>The map as a signal-box panel. The city becomes enamel tiles, routes are lamps that light one by one.</p>
${chips([[water, "Enamel"], [tile, "Tile"], [amber, "Lamp"], [lamp, "Signal"]])}</div></section>`;
}

export function directions(h) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>HATTI BUL: explored directions</title>${fontLink}
<!-- Generated by design/build.mjs. Edit design/directions.mjs instead. -->
<style>*{box-sizing:border-box;margin:0}body{font:400 21px/1.42 "Atkinson Hyperlegible Next",system-ui,sans-serif}
.board{position:relative;width:${W}px;height:${H}px;overflow:hidden}.board>svg{display:block}
h2{font-size:44px;font-weight:800;line-height:1.1;margin-bottom:14px}
.chips{display:flex;gap:14px;margin:24px 0 0}.chips i{display:block;width:78px;height:78px;margin-bottom:8px;box-shadow:inset 0 0 0 1px #0003}.chips b,.chips span{display:block;font-size:15px;line-height:1.3}
#a{display:grid;grid-template-columns:1130px 1fr}#a .side{padding:56px 40px}#a .type{font-size:44px;line-height:1.1;margin:44px 0 10px}
#b .title{position:absolute;left:56px;top:44px;font-size:150px;font-weight:800;line-height:.86;letter-spacing:-.03em}#b .title span{display:block}
#b .title .i{display:inline-block;position:relative;margin-top:44px}#b .title .i i{position:absolute;left:50%;top:-20px;width:38px;height:38px;margin-left:-19px;border-radius:50%;background:#f0402c}#b .title .rest{display:inline-block}
#b .side{position:absolute;left:56px;bottom:40px;width:430px;background:#fff;padding:20px 20px 0 0}
#c .side{position:absolute;left:410px;bottom:22px;width:400px;font-size:18px}#c h2{margin-bottom:6px;font-size:36px}#c .chips{margin-top:12px}#c .chips i{height:36px}
</style></head><body>${korfez(h)}${nokta()}${makas()}</body></html>
`;
}
