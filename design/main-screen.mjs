// Reference for the main gameplay screen. A static picture of one state, not app code.
import fs from "node:fs";
import * as L from "./lib.mjs";

const t = L.token;
const css = fs.readFileSync(new URL("tokens.css", import.meta.url), "utf8");
export const fontLink = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;600;800&display=swap">`;

const letters = { metro: "M", izban: "İ", tram: "T", bus: "O", ferry: "V" };
const names = { metro: "Metro", izban: "İZBAN", tram: "Tramvay", bus: "Otobüs", ferry: "Vapur" };

/** Mode tag: letter, line pattern and stop shape in one mark, so colour is never alone. */
export function modeTag(mode, size = 28) {
  const [c, fg] = mode === "ferry" ? [t.gulf, t["mode-ferry"]] : [t[`mode-${mode}`], t.lime];
  const under = {
    metro: `<path d="M5 24.5H23" stroke="${fg}" stroke-width="4"/>`,
    izban: `<path d="M5 22.8H23M5 26H23" stroke="${fg}" stroke-width="1.6"/>`,
    tram: `<path d="M5 24.5H23" stroke="${fg}" stroke-width="2.4"/>`,
    bus: `<path d="M5 24.5H23" stroke="${fg}" stroke-width="1.2"/>`,
    ferry: `<path d="M5 24.5H23" stroke="${fg}" stroke-width="2.6" stroke-dasharray="4 3"/>`,
  }[mode];
  return `<svg class="tag" width="${size}" height="${size * 32 / 28}" viewBox="0 0 28 32" aria-hidden="true"><path d="M0 0H22L28 6V32H6L0 26Z" fill="${c}"/><text x="14" y="17.5" text-anchor="middle" font-size="17" font-weight="800" fill="${fg}">${letters[mode]}</text><g transform="translate(0 2)">${under}</g></svg>`;
}

const label = ([x, y], text, { dx = 14, dy = 5, a = "start", on = "land", size = 14, weight = 600 } = {}) => {
  const [fg, bg] = on === "gulf" ? [t.lime, t.gulf] : [t.ink, t.land];
  return `<text x="${x + dx}" y="${y + dy}" text-anchor="${a}" font-size="${size}" font-weight="${weight}" fill="${fg}" stroke="${bg}" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${text}</text>`;
};
const place = (x, y, text, gulf) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="19" font-weight="400" letter-spacing=".5" fill="${gulf ? "#b79fbd" : "#5f6a4b"}">${text}</text>`;

/** A valid next stop. The number is also its key on the keyboard and its row in the panel. */
const next = ([x, y], k, [dx, dy]) => `<circle cx="${x}" cy="${y}" r="13" fill="${t.lime}" stroke="${t.ink}" stroke-width="9"/><circle cx="${x}" cy="${y}" r="13" fill="none" stroke="${t.player}" stroke-width="4" stroke-dasharray="6.2 4"/><g transform="translate(${x + dx} ${y + dy})"><path d="M-11 -12H6L11 -7V12H-6L-11 7Z" fill="${t.ink}"/><text y="5.5" text-anchor="middle" font-size="16" font-weight="800" fill="${t.player}">${k}</text></g>`;

export function mainScreen() {
  const m = L.stop.metro, z = L.stop.izban, hilal = [1283, 589];
  const route = [...L.ferry["Bostanlı–Konak"], [1096, 660], ...L.section(L.path.metro, [1112, 660], hilal).slice(1)];
  const map = L.geography() + place(1010, 190, "Karşıyaka") + place(1235, 262, "Bayraklı") + place(1610, 250, "Bornova") + place(1372, 820, "Buca") + place(760, 880, "Balçova") + place(1120, 830, "Karabağlar") + place(800, 520, "İzmir Körfezi", true)
    + L.network() + L.playerRoute(route)
    + [m["Çankaya"].p, m["Basmane"].p].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${t.ink}"/>`).join("")
    + `<circle cx="1112" cy="660" r="9" fill="${t.lime}" stroke="${t.ink}" stroke-width="4"/>`
    + next(z["Kemer"].p, 1, [30, 14]) + next([1347, 525], 2, [26, 20]) + next([1230, 497], 3, [0, -33])
    + L.startMark(L.pier["Bostanlı"]) + L.endMark(L.bus[104][0])
    + `<circle cx="${hilal[0]}" cy="${hilal[1]}" r="13" fill="${t.player}" stroke="${t.ink}" stroke-width="6"/>`
    + label(L.pier["Bostanlı"], "Bostanlı", { dx: -24, a: "end", on: "gulf", size: 20, weight: 800 })
    + label(L.bus[104][0], "Buca Toplu Konutları", { dx: 0, dy: -32, a: "middle", size: 20, weight: 800 })
    + label(L.pier["Karşıyaka"], "Karşıyaka", { dx: 14, dy: 4, on: "gulf" })
    + label([1112, 660], "Konak", { dx: 18, dy: 20 }) + label(m["Çankaya"].p, "Çankaya", { dx: -14, dy: -18, a: "middle" }) + label(m["Basmane"].p, "Basmane", { dx: 10, dy: -18, a: "middle" })
    + label(hilal, "Hilal", { dx: 24, dy: 6, size: 18, weight: 800 }) + label(z["Kemer"].p, "Kemer", { dx: 48, dy: 20 })
    + label([1347, 525], "Halkapınar", { dx: 44, dy: 26 }) + label([1230, 497], "Alsancak Gar", { dx: 17, dy: -28 })
    + label([1226, 827], "Şirinyer", { dx: -18, dy: 22, a: "end" }) + label(m["Üçyol"].p, "Üçyol", { dx: 14, dy: 14 })
    + label([789, 816], "Fahrettin Altay", { dx: 0, dy: 30, a: "middle" }) + label(L.pier["Üçkuyular"], "Üçkuyular", { dx: 16, dy: -6, on: "gulf" })
    + label(m["Evka 3"].p, "Evka 3", { dx: -14, dy: 4, a: "end" }) + label(L.bus[302][0], "Otogar", { dx: 12 })
    + label(z["Mavişehir"].p, "Mavişehir", { dx: 14, dy: -4 });
  const lock = L.wordmark(), city = L.city();

  const leg = (mode, title, line, stops) => `<li class="leg ${mode}"><div class="head">${modeTag(mode)}<b>${title}</b><span>${line}</span></div>${stops ? `<p>${stops}</p>` : ""}</li>`;
  const option = (k, mode, stop, via, change) => `<li><button class="next"><kbd>${k}</kbd>${modeTag(mode, 24)}<b>${stop}</b><span>${via}${change ? ", aktarma" : ""}</span></button></li>`;

  return `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>HATTI BUL: İzmir, ana oyun ekranı (referans)</title>${fontLink}
<!-- Generated by design/build.mjs. Edit design/main-screen.mjs instead. -->
<style>
${css}
*{box-sizing:border-box;margin:0}
body{font:var(--weight-text) var(--text-sm)/1.4 var(--font);color:var(--ink);background:var(--gulf);display:grid;grid-template-columns:372px 1fr;height:100vh;min-height:860px;overflow:hidden}
ul,ol{list-style:none;padding:0}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;min-height:var(--target)}
:focus-visible{outline:3px solid var(--ink);outline-offset:2px;box-shadow:0 0 0 2px var(--player)}
.panel{background:var(--lime);display:flex;flex-direction:column;z-index:1;min-height:0}
.brand{background:var(--gulf);padding:20px var(--space-6) 18px;display:flex;align-items:end;justify-content:space-between;color:var(--lime)}
.brand svg{height:27px;width:auto;display:block;overflow:visible}
.task{padding:var(--space-6) var(--space-6) var(--space-4)}
h1{font-size:var(--text-xl);font-weight:var(--weight-title);line-height:1.12;letter-spacing:-.01em}
.rules{margin-top:var(--space-3);display:grid;gap:6px;font-size:var(--text-md)}
.rules li{display:grid;grid-template-columns:22px 1fr auto;gap:var(--space-2);align-items:center}
.rules b{font-weight:var(--weight-title)}
h2{font-size:var(--text-md);font-weight:var(--weight-title);margin-bottom:var(--space-2)}
.route{padding:var(--space-4) var(--space-6);flex:1;min-height:0;overflow:auto;border-top:2px solid var(--ink)}
.leg{position:relative;padding:0 0 14px 40px}
.leg::before{content:"";position:absolute;left:8px;top:14px;bottom:-14px;width:12px;background:var(--player);border:solid var(--ink);border-width:0 3px}
.leg>.head{display:flex;align-items:center;gap:var(--space-2)}
.leg b{font-size:var(--text-md)}.leg span,.next span{color:var(--ink-soft)}
.leg p{padding-left:36px;color:var(--ink-soft)}
.node{position:relative;padding:0 0 12px 40px;font-size:var(--text-md);font-weight:var(--weight-title);z-index:1}
.node::before{content:"";position:absolute;left:2px;top:0;width:24px;height:24px;border-radius:50%;background:var(--player);border:4px solid var(--ink)}
.node small{font-size:var(--text-sm);font-weight:400;color:var(--ink-soft)}
.node.via::before{left:5px;top:3px;width:18px;height:18px;background:var(--lime)}
.node.start::after,.node.via::after{content:"";position:absolute;left:8px;top:20px;bottom:-14px;width:12px;background:var(--player);border:solid var(--ink);border-width:0 3px;z-index:-1}
.options{padding:var(--space-4) var(--space-6);background:var(--land)}
.next{width:100%;display:grid;grid-template-columns:24px 24px auto 1fr;gap:var(--space-3);align-items:center;text-align:left;padding:0 var(--space-3);background:var(--lime);margin-top:6px}
.next:hover{background:var(--player)}.next:hover span{color:var(--ink)}
.next b{font-size:var(--text-md)}.next span{text-align:right}
kbd{font:var(--weight-title) var(--text-sm)/24px var(--font);height:24px;text-align:center;background:var(--ink);color:var(--player);clip-path:polygon(0 0,75% 0,100% 25%,100% 100%,25% 100%,0 75%)}
.actions{display:grid;grid-template-columns:auto auto 1fr;gap:var(--space-2);padding:var(--space-4) var(--space-6);background:var(--land)}
.actions button{font-weight:var(--weight-label);font-size:var(--text-md);padding:0 var(--space-3)}
.actions .plain{box-shadow:inset 0 0 0 2px var(--ink)}
.actions .go{background:var(--ink);color:var(--lime);font-weight:var(--weight-title);clip-path:polygon(0 0,calc(100% - var(--bend)) 0,100% var(--bend),100% 100%,var(--bend) 100%,0 calc(100% - var(--bend)))}
.actions .go[aria-disabled=true]{background:var(--land-fabric);color:var(--ink)}
.actions p{grid-column:1/-1;font-size:var(--text-sm)}
.map{position:relative;min-width:0}
.map>svg{width:100%;height:100%;display:block}
.modes{position:absolute;top:20px;right:20px;display:flex;background:var(--lime);padding:0 6px;clip-path:polygon(0 0,calc(100% - var(--bend)) 0,100% var(--bend),100% 100%,var(--bend) 100%,0 calc(100% - var(--bend)))}
.modes button{display:flex;align-items:center;gap:var(--space-2);padding:6px 10px;font-weight:var(--weight-label)}
.credit{position:absolute;right:20px;bottom:12px;font-size:var(--text-xs);color:var(--ink);background:var(--land);padding:2px 6px}
@media(max-width:900px){body{grid-template-columns:1fr;grid-template-rows:56vh auto;height:auto;overflow:visible}.map{order:-1}.modes{left:12px;right:12px;overflow:auto}.modes button span{display:none}}
</style></head><body>
<main class="panel">
<header class="brand"><svg viewBox="0 -12 ${lock.width + 22 + city.width} 112" role="img" aria-label="HATTI BUL: İzmir">${lock.svg}<g transform="translate(${lock.width + 22} 0)">${city.svg}</g></svg></header>
<section class="task"><h1>Bostanlı’dan Buca Toplu Konutları’na git</h1>
<ul class="rules">
<li><svg width="22" height="22" viewBox="0 0 22 22" aria-label="Tamam"><circle cx="11" cy="11" r="11" fill="${t["status-ok"]}"/><path d="M6 11.5l3.5 3.5L16 8" fill="none" stroke="${t.lime}" stroke-width="2.6"/></svg>Vapur kullan<span>tamam</span></li>
<li><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9.5" fill="none" stroke="${t.ink}" stroke-width="2.6"/></svg>En çok 3 aktarma<span><b>1</b> / 3</span></li>
</ul></section>
<section class="route" aria-label="Rotan"><h2>Rotan</h2><ol>
<li class="node start">Bostanlı</li>
${leg("ferry", "Vapur", "Bostanlı – Konak")}
<li class="node via">Konak <small>1. aktarma</small></li>
${leg("metro", "Metro", "3 durak", "Çankaya, Basmane")}
<li class="node">Hilal <small>buradasın</small></li>
</ol></section>
<section class="options"><h2>Sıradaki durak</h2><ol>
${option(1, "izban", "Kemer", "İZBAN", true)}${option(2, "metro", "Halkapınar", "Metro", false)}${option(3, "izban", "Alsancak Gar", "İZBAN", true)}
</ol></section>
<div class="actions"><button class="plain">Geri al</button><button class="plain">Sıfırla</button><button class="go" aria-disabled="true" aria-describedby="why">Rotayı bitir</button><p id="why">Bitirmek için Buca Toplu Konutları’na ulaş.</p></div>
</main>
<section class="map" aria-label="Harita"><svg viewBox="640 120 1130 900" preserveAspectRatio="xMidYMid slice">${map}</svg>
<div class="modes" role="group" aria-label="Hatlar">${Object.keys(letters).map((k) => `<button aria-pressed="true">${modeTag(k)}<span>${names[k]}</span></button>`).join("")}</div>
<p class="credit">Temsilî ağ. Kıyı: © OpenStreetMap katkıcıları. Duraklar: İzmir açık verisi.</p></section>
</body></html>
`;
}
