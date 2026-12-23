// Generates the documentation diagrams from one template.
// Run with `node design/build.mjs`; HTML sources stay in design/diagrams,
// standalone SVGs are written to docs/diagrams for Markdown embedding.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { token } from "../lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, "../../docs/diagrams");

const c = {
  paper: token.lime,
  ink: token.ink,
  muted: token["ink-soft"],
  soft: "#6b5570",
  accent: token.sea,
  link: token["mode-metro"],
  land: token.land,
  sea: token.sea,
  seaShallow: token["sea-shallow"],
};

const font = {
  sans: "'Atkinson Hyperlegible Next', 'Atkinson Hyperlegible', system-ui, sans-serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  serif: "'Instrument Serif', Georgia, 'Times New Roman', serif",
};

const esc = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const round4 = (value) => Math.ceil(value / 4) * 4;

const nodeStyles = {
  backend: { fill: c.paper, fillOpacity: 1, stroke: c.ink, strokeOpacity: 1, tagStroke: c.ink, tagOpacity: 0.4, tagText: c.soft },
  external: { fill: c.ink, fillOpacity: 0.03, stroke: c.ink, strokeOpacity: 0.3, tagStroke: c.ink, tagOpacity: 0.4, tagText: c.soft },
  store: { fill: c.ink, fillOpacity: 0.05, stroke: c.muted, strokeOpacity: 1, tagStroke: c.muted, tagOpacity: 0.4, tagText: c.muted },
  focal: { fill: c.accent, fillOpacity: 0.08, stroke: c.accent, strokeOpacity: 1, tagStroke: c.accent, tagOpacity: 0.5, tagText: c.accent },
  mapcontrol: { fill: c.paper, fillOpacity: 1, stroke: c.ink, strokeOpacity: 1, tagStroke: c.ink, tagOpacity: 0.4, tagText: c.soft },
};

function node({ x, y, w, h, tag, name, sub, kind = "backend" }) {
  const s = nodeStyles[kind];
  const tagW = Math.max(24, round4(tag.length * 4.34 + 8));
  const cx = x + w / 2;
  const nameY = y + (h <= 64 ? 38 : h <= 80 ? 44 : h <= 96 ? 48 : 56);
  const subY = nameY + 18;
  return [
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${c.paper}"/>`,
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${s.fill}" fill-opacity="${s.fillOpacity}" stroke="${s.stroke}" stroke-opacity="${s.strokeOpacity}" stroke-width="1"/>`,
    `<rect x="${x + 8}" y="${y + 6}" width="${tagW}" height="12" rx="2" fill="none" stroke="${s.tagStroke}" stroke-opacity="${s.tagOpacity}" stroke-width="0.8"/>`,
    `<text x="${x + 8 + tagW / 2}" y="${y + 15}" fill="${s.tagText}" font-size="7" font-family="${font.mono}" text-anchor="middle" letter-spacing="0.08em">${esc(tag)}</text>`,
    `<text x="${cx}" y="${nameY}" fill="${c.ink}" font-size="12" font-weight="600" font-family="${font.sans}" text-anchor="middle">${esc(name)}</text>`,
    `<text x="${cx}" y="${subY}" fill="${c.muted}" font-size="9" font-family="${font.mono}" text-anchor="middle">${esc(sub)}</text>`,
  ].join("\n");
}

function zone({ x, y, w, h, label }) {
  const labelW = Math.max(40, round4(label.length * 5.32 + 8));
  return [
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${c.ink}" fill-opacity="0.02" stroke="${c.ink}" stroke-opacity="0.10" stroke-width="0.8"/>`,
    `<rect x="${x + 12}" y="${y + 4}" width="${labelW}" height="12" rx="2" fill="${c.paper}"/>`,
    `<text x="${x + 12 + labelW / 2}" y="${y + 13}" fill="${c.soft}" font-size="7" font-family="${font.mono}" text-anchor="middle" letter-spacing="0.14em">${esc(label)}</text>`,
  ].join("\n");
}

function arrow(slug, d, { accent = false, link = false } = {}) {
  const id = accent ? "arrow-accent" : link ? "arrow-link" : "arrow";
  const stroke = accent ? c.accent : link ? c.link : c.muted;
  const width = accent ? 1.4 : 1.2;
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" marker-end="url(#${slug}-${id})"/>`;
}

function legend(items) {
  const y = 540;
  const out = [
    `<line x1="40" y1="${y - 8}" x2="920" y2="${y - 8}" stroke="${c.ink}" stroke-opacity="0.10" stroke-width="0.8"/>`,
    `<text x="40" y="${y + 18}" fill="${c.muted}" font-size="8" font-family="${font.mono}" letter-spacing="0.14em">LEGEND</text>`,
  ];
  items.forEach((item, index) => {
    const x = 140 + index * 190;
    out.push(
      `<rect x="${x}" y="${y + 6}" width="16" height="12" rx="2" fill="${item.fill}" fill-opacity="${item.fillOpacity ?? 1}" stroke="${item.stroke}" stroke-opacity="${item.strokeOpacity ?? 1}" stroke-width="0.8"/>`,
    );
    out.push(
      `<text x="${x + 24}" y="${y + 16}" fill="${c.muted}" font-size="7" font-family="${font.mono}" letter-spacing="0.06em">${esc(item.label)}</text>`,
    );
  });
  return out.join("\n");
}

function svgDoc({ slug, title, desc, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" width="960" height="600" role="img" aria-labelledby="${slug}-title ${slug}-desc">
  <title id="${slug}-title">${esc(title)}</title>
  <desc id="${slug}-desc">${esc(desc)}</desc>
  <defs>
    <marker id="${slug}-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><polygon points="0 0, 8 3, 0 6" fill="${c.muted}"/></marker>
    <marker id="${slug}-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><polygon points="0 0, 8 3, 0 6" fill="${c.accent}"/></marker>
    <marker id="${slug}-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><polygon points="0 0, 8 3, 0 6" fill="${c.link}"/></marker>
  </defs>
  <rect x="0" y="0" width="960" height="600" fill="${c.paper}"/>
${body}
</svg>`;
}

function htmlDoc({ slug, title, eyebrow, desc, body, lang = "en" }) {
  const svg = svgDoc({ slug, title, desc, body });
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)} · HATTI BUL: İzmir</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --color-paper: ${c.paper};
      --color-ink: ${c.ink};
      --color-muted: ${c.muted};
      --font-sans: ${font.sans};
      --font-serif: ${font.serif};
      --font-mono: ${font.mono};
    }
    body {
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 3rem 2rem;
    }
    .frame { max-width: 1200px; width: 100%; }
    .eyebrow {
      font-family: var(--font-mono);
      font-size: 0.66rem;
      font-weight: 500;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: var(--color-muted);
      margin-bottom: 0.5rem;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.5rem, 2.4vw + 0.75rem, 2rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.15;
      color: var(--color-ink);
      margin-bottom: 1.5rem;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    svg { width: 100%; min-width: 960px; display: block; }
    @media print {
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">${esc(eyebrow)}</p>
    <h1>${esc(title)}</h1>
    <div class="diagram-container">
${svg}
    </div>
  </div>
</body>
</html>
`;
}

function pipeline() {
  const slug = "pipeline";
  const body = [
    zone({ x: 40, y: 96, w: 240, h: 424, label: "KAYNAK" }),
    zone({ x: 320, y: 96, w: 280, h: 424, label: "ÜRETİM" }),
    zone({ x: 640, y: 96, w: 280, h: 424, label: "ÇALIŞMA ZAMANI" }),
    arrow(slug, "M 160,232 V 304"),
    arrow(slug, "M 260,344 H 360"),
    arrow(slug, "M 460,304 V 232"),
    arrow(slug, "M 560,192 H 680"),
    arrow(slug, "M 780,232 V 264"),
    arrow(slug, "M 780,344 V 376"),
    node({ x: 60, y: 152, w: 200, h: 80, tag: "SRC", name: "Kaynak anlık görüntü", sub: "data/sources/izmir/", kind: "external" }),
    node({ x: 60, y: 304, w: 200, h: 80, tag: "ADP", name: "5 modlu adaptörler", sub: "src/adapters/", kind: "backend" }),
    node({ x: 360, y: 304, w: 200, h: 80, tag: "BLD", name: "Doğrula + normalize et", sub: "src/pipeline/ · transfers", kind: "backend" }),
    node({ x: 360, y: 152, w: 200, h: 80, tag: "DATA", name: "Sürümlü İzmir paketi", sub: "SHA-256 · datasetVersion", kind: "focal" }),
    node({ x: 680, y: 152, w: 200, h: 80, tag: "RUN", name: "Graf + yönlendirme", sub: "yönlü kenarlar · Dijkstra", kind: "backend" }),
    node({ x: 680, y: 264, w: 200, h: 80, tag: "RUN", name: "Bulmaca motoru", sub: "tohumlu üretim · puanlama", kind: "backend" }),
    node({ x: 680, y: 376, w: 200, h: 80, tag: "UI", name: "React + MapLibre", sub: "apps/web/ · çevrimdışı", kind: "external" }),
    legend([
      { label: "KAYNAK", fill: c.ink, fillOpacity: 0.03, stroke: c.ink, strokeOpacity: 0.3 },
      { label: "HAT", fill: c.paper, stroke: c.ink, strokeOpacity: 1 },
      { label: "SÜRÜMLÜ VERİ", fill: c.accent, fillOpacity: 0.08, stroke: c.accent, strokeOpacity: 1 },
      { label: "ÇALIŞMA / ARAYÜZ", fill: c.ink, fillOpacity: 0.03, stroke: c.ink, strokeOpacity: 0.3 },
    ]),
  ].join("\n");
  return {
    slug,
    lang: "tr",
    title: "İzmir veri ve uygulama hattı",
    eyebrow: "Mimari · HATTI BUL: İzmir",
    desc: "Çevrimdışı İzmir kaynak anlık görüntüsü beş modlu adaptörlerden ve doğrulama hattından geçerek sürümlü veri paketine dönüşür; paket graf yönlendirmesi, bulmaca motoru ve React MapLibre istemcisini besler.",
    body,
  };
}

function logicalArchitecture() {
  const slug = "logical-architecture";
  const body = [
    zone({ x: 40, y: 64, w: 320, h: 456, label: "DATA BUILD" }),
    zone({ x: 360, y: 64, w: 320, h: 456, label: "RUNTIME ENGINES" }),
    zone({ x: 680, y: 216, w: 240, h: 144, label: "CLIENT" }),
    arrow(slug, "M 200,160 V 184"),
    arrow(slug, "M 200,248 V 272"),
    arrow(slug, "M 200,336 V 360"),
    arrow(slug, "M 200,424 V 448"),
    arrow(slug, "M 320,480 H 372 Q 380,480 380,472 V 296 Q 380,288 388,288 H 400"),
    arrow(slug, "M 320,464 H 344 Q 352,464 352,456 V 152 Q 352,144 360,144 H 400"),
    arrow(slug, "M 640,288 H 720"),
    arrow(slug, "M 640,144 H 752 Q 760,144 760,152 V 256"),
    node({ x: 80, y: 96, w: 240, h: 64, tag: "SRC", name: "Official / open sources", sub: "İzmir open data portal", kind: "external" }),
    node({ x: 80, y: 184, w: 240, h: 64, tag: "ADP", name: "Source adapters", sub: "src/adapters · 5 modes", kind: "backend" }),
    node({ x: 80, y: 272, w: 240, h: 64, tag: "VAL", name: "Validate + normalize", sub: "schema · coordinates · IDs", kind: "backend" }),
    node({ x: 80, y: 360, w: 240, h: 64, tag: "GRF", name: "Graph construction", sub: "directed route edges", kind: "backend" }),
    node({ x: 80, y: 448, w: 240, h: 64, tag: "DATA", name: "Versioned İzmir dataset", sub: "SHA-256 · datasetVersion", kind: "focal" }),
    node({ x: 400, y: 256, w: 240, h: 64, tag: "RUN", name: "Graph + routing", sub: "BFS · Dijkstra · validation", kind: "backend" }),
    node({ x: 400, y: 112, w: 240, h: 64, tag: "RUN", name: "Challenge + scoring", sub: "seeded · deterministic", kind: "backend" }),
    node({ x: 720, y: 256, w: 200, h: 64, tag: "UI", name: "React UI + MapLibre", sub: "offline runtime · no live API", kind: "external" }),
    legend([
      { label: "DATA SOURCE", fill: c.ink, fillOpacity: 0.03, stroke: c.ink, strokeOpacity: 0.3 },
      { label: "PIPELINE", fill: c.paper, stroke: c.ink, strokeOpacity: 1 },
      { label: "VERSIONED DATA", fill: c.accent, fillOpacity: 0.08, stroke: c.accent, strokeOpacity: 1 },
      { label: "RUNTIME / CLIENT", fill: c.ink, fillOpacity: 0.03, stroke: c.ink, strokeOpacity: 0.3 },
    ]),
  ].join("\n");
  return {
    slug,
    title: "Logical architecture of HATTI BUL: İzmir",
    eyebrow: "Architecture · HATTI BUL: İzmir",
    desc: "Official open transport sources pass through one adapter per mode, validation and graph construction into a versioned dataset, which feeds the graph routing and challenge scoring engines before the React and MapLibre client.",
    body,
  };
}

export function buildDiagrams() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const diagram of [pipeline(), logicalArchitecture()]) {
    const html = htmlDoc(diagram);
    const svg = svgDoc(diagram);
    fs.writeFileSync(path.join(HERE, `${diagram.slug}.html`), html);
    fs.writeFileSync(path.join(OUT, `${diagram.slug}.svg`), svg);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) buildDiagrams();
