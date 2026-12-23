import { APPEARANCE_CATALOG } from "../domain";
import type { Appearance, AppearanceCatalog } from "../domain";
import { el, mix, n, shade, type SvgNode } from "./svg";

/**
 * Original layered portraits for the travel pass (STORY-02, D-027). Flat shapes in a 120 × 136
 * bust, drawn for a photo frame 84–112 px wide. Every part is local code; the renderer never loads
 * anything. Layers, back to front:
 *
 *   back hair · body · neck · neckline · ears · headscarf drape · face · eyes · brows · nose ·
 *   mouth · front hair or headscarf band · earrings · glasses · cap or beanie · headphones
 *
 * The expression is not part of the appearance: it follows the journey's real outcome (STORY-05).
 */
export const PORTRAIT_VIEWBOX = { width: 120, height: 136 } as const;

export type Expression = "positive" | "thoughtful" | "concerned" | "relieved";
export const EXPRESSIONS: readonly Expression[] = ["positive", "thoughtful", "concerned", "relieved"];

const CX = 60;
const EYE_Y = 60;

interface Face {
  /** Half width at the eye line. */
  rx: number;
  /** Crown and chin. */
  top: number;
  chin: number;
  shape: (fill: string) => SvgNode;
}

const FACES: Record<string, Face> = {
  oval: { rx: 25, top: 27, chin: 89, shape: (fill) => el("ellipse", { cx: CX, cy: 58, rx: 25, ry: 31, fill }) },
  round: { rx: 28, top: 30, chin: 86, shape: (fill) => el("ellipse", { cx: CX, cy: 58, rx: 28, ry: 28, fill }) },
  long: { rx: 23, top: 25, chin: 91, shape: (fill) => el("ellipse", { cx: CX, cy: 58, rx: 23, ry: 33, fill }) },
  square: {
    rx: 26,
    top: 28,
    chin: 88,
    shape: (fill) =>
      el("path", { fill, d: "M 52 28 L 68 28 Q 86 28 86 50 L 86 70 Q 86 88 66 88 L 54 88 Q 34 88 34 70 L 34 50 Q 34 28 52 28 Z" }),
  },
  heart: {
    rx: 26,
    top: 27,
    chin: 89,
    shape: (fill) => el("path", { fill, d: "M 60 89 C 44 86 33 72 34 52 C 35 36 46 27 60 27 C 74 27 85 36 86 52 C 87 72 76 86 60 89 Z" }),
  },
};

/** A hair or hat cap over the crown: its sides end at sideY, its lower edge dips to edgeY in the middle. */
function cap(face: Face, sideY: number, edgeY: number, fill: string, grow = 2): SvgNode {
  const L = CX - face.rx - grow;
  const R = CX + face.rx + grow;
  const peak = face.top - grow - 1;
  // A cubic's apex sits at a quarter of the ends plus three quarters of the controls.
  const ctrl = (peak - 0.25 * sideY) / 0.75;
  return el("path", {
    fill,
    d: `M ${n(L)} ${n(sideY)} C ${n(L)} ${n(ctrl)} ${n(R)} ${n(ctrl)} ${n(R)} ${n(sideY)} C ${n(R - 6)} ${n(edgeY)} ${n(L + 6)} ${n(edgeY)} ${n(L)} ${n(sideY)} Z`,
  });
}

/** Circles along the top of the head, for curls. */
function curls(face: Face, fill: string, spread: number, r: number, from: number, to: number, cy = 58): SvgNode[] {
  const ry = cy - face.top + spread;
  const out: SvgNode[] = [];
  for (let a = from; a <= to; a += 18) {
    const t = (a * Math.PI) / 180;
    out.push(el("circle", { cx: n(CX + (face.rx + spread) * Math.cos(t)), cy: n(cy + ry * Math.sin(t)), r, fill }));
  }
  return out;
}

interface HairLayers {
  back: SvgNode[];
  front: SvgNode[];
}

function hairLayers(id: string, face: Face, color: string): HairLayers {
  const L = CX - face.rx;
  const R = CX + face.rx;
  const T = face.top;
  const dark = shade(color, -0.25);
  switch (id) {
    case "buzz":
      return { back: [], front: [el("g", { opacity: 0.9 }, [cap(face, 50, T + 7, color, 1)])] };
    case "crop":
      return { back: [], front: [cap(face, 55, T + 12, color)] };
    case "bob":
      return {
        back: [el("path", { fill: color, d: `M ${L - 7} 60 C ${L - 9} ${T - 6} ${R + 9} ${T - 6} ${R + 7} 60 L ${R + 6} 86 Q ${CX} 92 ${L - 6} 86 Z` })],
        front: [cap(face, 60, T + 17, color, 4)],
      };
    case "bun":
      return {
        back: [el("circle", { cx: CX, cy: T - 5, r: 10, fill: color }), el("circle", { cx: CX, cy: T - 5, r: 10, fill: "none", stroke: dark, strokeWidth: 1.2 })],
        front: [cap(face, 52, T + 10, color)],
      };
    case "curly-short":
      return { back: [], front: [cap(face, 52, T + 10, color), ...curls(face, color, 1, 6.5, 198, 342)] };
    case "curly-long":
      return {
        back: [
          el("path", { fill: color, d: `M ${L - 10} 62 C ${L - 12} ${T - 8} ${R + 12} ${T - 8} ${R + 10} 62 L ${R + 12} 106 Q ${CX} 112 ${L - 12} 106 Z` }),
          ...curls(face, color, 9, 8, 162, 378, 70),
        ],
        front: [cap(face, 54, T + 11, color), ...curls(face, color, 1, 6.5, 198, 342)],
      };
    case "long-straight":
      return {
        back: [el("path", { fill: color, d: `M ${L - 6} ${T + 22} C ${L - 7} ${T - 8} ${R + 7} ${T - 8} ${R + 6} ${T + 22} L ${R + 8} 116 Q ${CX} 121 ${L - 8} 116 Z` })],
        front: [
          cap(face, 62, T + 15, color, 3),
          el("path", { fill: "none", stroke: dark, strokeWidth: 1.4, strokeLinecap: "round", d: `M ${CX} ${T - 2} L ${CX + 1} ${T + 11}` }),
        ],
      };
    case "ponytail":
      return {
        back: [el("path", { fill: color, d: `M ${R - 4} ${T + 8} C ${R + 16} ${T + 10} ${R + 18} 80 ${R + 8} 100 C ${R + 4} 86 ${R} 70 ${R - 6} ${T + 18} Z` })],
        front: [cap(face, 54, T + 11, color)],
      };
    case "wavy-medium":
      return {
        back: [
          el("path", {
            fill: color,
            d: `M ${L - 7} 62 C ${L - 9} ${T - 7} ${R + 9} ${T - 7} ${R + 7} 62 C ${R + 10} 72 ${R + 4} 80 ${R + 8} 92 Q ${CX} 98 ${L - 8} 92 C ${L - 4} 80 ${L - 10} 72 ${L - 7} 62 Z`,
          }),
        ],
        front: [
          cap(face, 56, T + 13, color, 3),
          el("path", { fill: color, d: `M ${L - 1} 50 C ${L + 6} ${T + 8} ${CX + 4} ${T + 6} ${R - 2} ${T + 12} C ${CX + 2} ${T + 16} ${L + 8} ${T + 20} ${L - 1} 50 Z` }),
        ],
      };
    default:
      // "bald" and any style without visible hair.
      return { back: [], front: [] };
  }
}

function outfitLayers(id: string, color: string): { body: SvgNode; details: SvgNode[] } {
  const dark = shade(color, -0.3);
  const light = shade(color, 0.55);
  const body = el("path", { fill: color, d: "M 12 136 C 14 116 32 105 49 102 L 71 102 C 88 105 106 116 108 136 Z" });
  const line = (d: string, stroke = dark, w = 1.6) => el("path", { d, fill: "none", stroke, strokeWidth: w, strokeLinecap: "round", strokeLinejoin: "round" });
  switch (id) {
    case "t-shirt":
      return { body, details: [line("M 49 103 Q 60 113 71 103", dark, 2.2)] };
    case "sweater":
      return { body, details: [line("M 48 103 Q 60 114 72 103", dark, 4.2), line("M 30 120 L 30 136 M 90 120 L 90 136", dark, 1.2)] };
    case "shirt":
      return {
        body,
        details: [
          el("path", { fill: light, d: "M 49 101 L 60 112 L 54 117 L 45 106 Z" }),
          el("path", { fill: light, d: "M 71 101 L 60 112 L 66 117 L 75 106 Z" }),
          line("M 60 112 L 60 136", dark, 1.2),
          el("circle", { cx: 60, cy: 122, r: 1.1, fill: dark }),
          el("circle", { cx: 60, cy: 131, r: 1.1, fill: dark }),
        ],
      };
    case "jacket":
      return {
        body,
        details: [
          el("path", { fill: "#efe9dc", d: "M 50 102 L 60 121 L 70 102 Z" }),
          el("path", { fill: dark, d: "M 50 102 L 60 121 L 55 126 L 43 106 Z" }),
          el("path", { fill: dark, d: "M 70 102 L 60 121 L 65 126 L 77 106 Z" }),
        ],
      };
    case "denim-jacket":
      return {
        body,
        details: [
          el("path", { fill: dark, d: "M 48 101 L 58 110 L 52 116 L 43 106 Z" }),
          el("path", { fill: dark, d: "M 72 101 L 62 110 L 68 116 L 77 106 Z" }),
          line("M 60 110 L 60 136", light, 1.2),
          line("M 36 122 L 50 122 M 70 122 L 84 122", light, 1.2),
        ],
      };
    case "hoodie":
      return {
        body,
        details: [
          el("path", { fill: dark, d: "M 42 104 Q 60 94 78 104 Q 74 112 60 112 Q 46 112 42 104 Z" }),
          line("M 55 111 L 54 124 M 65 111 L 66 124", light, 1.4),
        ],
      };
    case "cardigan":
      return {
        body,
        details: [
          el("path", { fill: "#efe9dc", d: "M 49 102 L 60 127 L 71 102 Z" }),
          line("M 49 102 L 60 127 L 71 102", dark, 1.6),
          line("M 60 127 L 60 136", dark, 1.4),
          el("circle", { cx: 63, cy: 130, r: 1.1, fill: dark }),
        ],
      };
    case "raincoat":
      return {
        body,
        details: [
          el("path", { fill: dark, d: "M 44 103 Q 50 96 52 103 L 60 110 L 68 103 Q 70 96 76 103 L 72 112 L 60 116 L 48 112 Z" }),
          el("circle", { cx: 56, cy: 124, r: 1.3, fill: dark }),
          el("circle", { cx: 56, cy: 132, r: 1.3, fill: dark }),
          el("circle", { cx: 64, cy: 124, r: 1.3, fill: dark }),
          el("circle", { cx: 64, cy: 132, r: 1.3, fill: dark }),
        ],
      };
    default:
      return { body, details: [] };
  }
}

const EYES: Record<string, { rx: number; ry: number; lid?: boolean }> = {
  almond: { rx: 3.6, ry: 2.1 },
  hooded: { rx: 3.6, ry: 2.1, lid: true },
  narrow: { rx: 3.6, ry: 1.5 },
  round: { rx: 3, ry: 3 },
  wide: { rx: 3.8, ry: 3 },
};

function eyes(id: string, irisHex: string, skin: string, expression: Expression): SvgNode[] {
  const e = EYES[id] ?? EYES.almond!;
  const lidColor = shade(skin, -0.28);
  const out: SvgNode[] = [];
  for (const x of [CX - 11, CX + 11]) {
    if (expression === "relieved") {
      // Smiling, half-closed eyes: an arc in place of the open eye.
      out.push(el("path", { d: `M ${x - e.rx} ${EYE_Y + 0.6} Q ${x} ${EYE_Y - 2.6} ${x + e.rx} ${EYE_Y + 0.6}`, fill: "none", stroke: "#17202b", strokeWidth: 1.5, strokeLinecap: "round" }));
      continue;
    }
    const iris = Math.min(2.1, e.ry);
    out.push(el("ellipse", { cx: x, cy: EYE_Y, rx: e.rx, ry: e.ry, fill: "#fbfaf5" }));
    out.push(el("circle", { cx: x, cy: EYE_Y, r: iris, fill: irisHex }));
    out.push(el("circle", { cx: x, cy: EYE_Y, r: Math.min(0.95, iris * 0.5), fill: "#17202b" }));
    if (e.lid) out.push(el("path", { d: `M ${x - e.rx - 0.6} ${EYE_Y - 0.4} Q ${x} ${EYE_Y - e.ry - 1.6} ${x + e.rx + 0.6} ${EYE_Y - 0.4}`, fill: lidColor }));
  }
  return out;
}

const BROWS: Record<string, { w: number; arch: number; thick: number }> = {
  arched: { w: 9, arch: 2.6, thick: 1.8 },
  soft: { w: 8, arch: 1.2, thick: 1.6 },
  straight: { w: 9, arch: 0.3, thick: 1.9 },
  thick: { w: 9.5, arch: 1, thick: 3 },
  thin: { w: 8.5, arch: 1.4, thick: 1.1 },
};

function brows(id: string, color: string, expression: Expression): SvgNode[] {
  const b = BROWS[id] ?? BROWS.soft!;
  const y = 51;
  return [-1, 1].map((side) => {
    const x = CX + side * 11;
    // Inner end towards the nose; concern lifts it, thought lifts one brow.
    let inner = 0;
    let outer = 0;
    if (expression === "concerned") inner = -2.2;
    if (expression === "relieved") {
      inner = -0.8;
      outer = -0.8;
    }
    if (expression === "thoughtful" && side === 1) {
      inner = -1.4;
      outer = -1.4;
    }
    const xi = x - side * (b.w / 2);
    const xo = x + side * (b.w / 2);
    return el("path", {
      d: `M ${n(xi)} ${n(y + inner)} Q ${x} ${n(y - b.arch + (inner + outer) / 2)} ${n(xo)} ${n(y + 0.8 + outer)}`,
      fill: "none",
      stroke: color,
      strokeWidth: b.thick,
      strokeLinecap: "round",
    });
  });
}

const MOUTHS: Record<string, { w: number; thick: number }> = {
  full: { w: 11, thick: 2.8 },
  small: { w: 8, thick: 2 },
  thin: { w: 11, thick: 1.6 },
  wide: { w: 14, thick: 2.2 },
};

function mouth(id: string, skin: string, face: Face, expression: Expression): SvgNode {
  const m = MOUTHS[id] ?? MOUTHS.small!;
  const y = face.chin - 11;
  const a = CX - m.w / 2;
  const b = CX + m.w / 2;
  const lip = mix(shade(skin, -0.35), "#8a2f25", 0.45);
  switch (expression) {
    case "relieved":
      return el("path", { d: `M ${a} ${y} Q ${CX} ${y + 7} ${b} ${y} Q ${CX} ${y + 2} ${a} ${y} Z`, fill: lip });
    case "thoughtful":
      return el("path", { d: `M ${a + 1} ${y + 1.2} Q ${CX} ${y + 1.8} ${b - 1} ${y - 0.8}`, fill: "none", stroke: lip, strokeWidth: m.thick, strokeLinecap: "round" });
    case "concerned":
      return el("path", { d: `M ${a + 1} ${y + 2} Q ${CX} ${y - 1.6} ${b - 1} ${y + 2}`, fill: "none", stroke: lip, strokeWidth: m.thick, strokeLinecap: "round" });
    default:
      return el("path", { d: `M ${a} ${y} Q ${CX} ${y + 4.6} ${b} ${y}`, fill: "none", stroke: lip, strokeWidth: m.thick, strokeLinecap: "round" });
  }
}

/** Part ids the renderer has drawings for; a catalog id missing here gets the fallback, not a bald or bare figure. */
const DRAWN_HAIR = new Set(["bald", "bob", "bun", "buzz", "crop", "curly-long", "curly-short", "long-straight", "ponytail", "wavy-medium"]);
const DRAWN_OUTFITS = new Set(["cardigan", "denim-jacket", "hoodie", "jacket", "raincoat", "shirt", "sweater", "t-shirt"]);
const DRAWN_ACCESSORIES = new Set(["beanie", "cap", "glasses-round", "glasses-square", "headphones", "headscarf", "small-earrings"]);

const swatch = (pool: readonly { id: string; hex: string }[], id: string | null) => pool.find((s) => s.id === id)?.hex;

/** True when every id in the appearance is one this renderer and the catalog know. */
export function canRender(a: Appearance, cat: AppearanceCatalog = APPEARANCE_CATALOG): boolean {
  const known = (pool: readonly { id: string }[], id: string) => pool.some((p) => p.id === id);
  const hair = cat.hairStyles.find((h) => h.id === a.hairId);
  return (
    a.faceId in FACES &&
    known(cat.faces, a.faceId) &&
    known(cat.skinTones, a.skinToneId) &&
    hair !== undefined &&
    DRAWN_HAIR.has(a.hairId) &&
    (!hair.hasHair || (a.hairColorId !== null && known(cat.hairColors, a.hairColorId))) &&
    a.eyesId in EYES &&
    known(cat.eyeColors, a.eyeColorId) &&
    a.browsId in BROWS &&
    a.mouthId in MOUTHS &&
    known(cat.outfits, a.outfitId) &&
    DRAWN_OUTFITS.has(a.outfitId) &&
    known(cat.outfitColors, a.outfitColorId) &&
    a.accessoryIds.every((id) => known(cat.accessories, id) && DRAWN_ACCESSORIES.has(id))
  );
}

/** The neutral stand-in for an appearance this build cannot draw (unknown or retired part ids). */
export function fallbackPortrait(): SvgNode {
  const { width, height } = PORTRAIT_VIEWBOX;
  return el("svg", { viewBox: `0 0 ${width} ${height}`, "data-part": "fallback" }, [
    el("path", { fill: "#cfc9bb", d: "M 12 136 C 14 116 32 105 49 102 L 71 102 C 88 105 106 116 108 136 Z" }),
    el("rect", { x: 51, y: 80, width: 18, height: 26, fill: "#d9d4c7" }),
    el("ellipse", { cx: CX, cy: 58, rx: 25, ry: 31, fill: "#d9d4c7" }),
  ]);
}

/** Builds the portrait for an appearance and an expression, or the fallback if it cannot be drawn. */
export function buildPortrait(a: Appearance, expression: Expression = "positive", cat: AppearanceCatalog = APPEARANCE_CATALOG): SvgNode {
  if (!canRender(a, cat)) return fallbackPortrait();
  const face = FACES[a.faceId]!;
  const skin = swatch(cat.skinTones, a.skinToneId)!;
  const hairHex = swatch(cat.hairColors, a.hairColorId);
  const outfitHex = swatch(cat.outfitColors, a.outfitColorId)!;
  const worn = new Set(a.accessoryIds);
  const scarf = worn.has("headscarf");
  // Headwear takes a colour from the outfit palette two steps on, so it never matches the outfit.
  const colors = cat.outfitColors;
  const hatHex = colors[(colors.findIndex((c) => c.id === a.outfitColorId) + 2) % colors.length]!.hex;
  const scarfHex = shade(hatHex, 0.25);

  const L = CX - face.rx;
  const R = CX + face.rx;
  const T = face.top;
  const hatted = worn.has("cap") || worn.has("beanie");
  // Under a cap or beanie, curls that would rise above the brim are hidden by the hat.
  const underHat = (nodes: SvgNode[]) => (hatted ? nodes.filter((nd) => !(nd.tag === "circle" && Number(nd.attrs.cy) < 50)) : nodes);
  const rawHair = scarf || !hairHex ? { back: [], front: [] } : hairLayers(a.hairId, face, hairHex);
  const hair = { back: underHat(rawHair.back), front: underHat(rawHair.front) };
  const outfit = outfitLayers(a.outfitId, outfitHex);
  const browHex = hairHex ?? shade(skin, -0.55);
  const neckHex = shade(skin, -0.12);
  const earHex = shade(skin, -0.06);

  const layers: [string, SvgNode[]][] = [
    ["back-hair", hair.back],
    ["body", [outfit.body]],
    ["neck", [el("path", { fill: neckHex, d: `M 50 ${face.chin - 8} L 70 ${face.chin - 8} L 71 106 Q 60 111 49 106 Z` })]],
    ["neckline", outfit.details],
    ["ears", scarf ? [] : [el("ellipse", { cx: L - 0.5, cy: 63, rx: 4.5, ry: 7, fill: earHex }), el("ellipse", { cx: R + 0.5, cy: 63, rx: 4.5, ry: 7, fill: earHex })]],
    [
      "headscarf-drape",
      scarf
        ? [el("path", { fill: scarfHex, d: `M ${CX} ${T - 8} C ${R + 17} ${T - 8} ${R + 18} 72 ${R + 10} 98 L ${R + 22} 114 Q ${CX} 124 ${L - 22} 114 L ${L - 10} 98 C ${L - 18} 72 ${L - 17} ${T - 8} ${CX} ${T - 8} Z` })]
        : [],
    ],
    ["face", [face.shape(skin)]],
    ["eyes", eyes(a.eyesId, swatch(cat.eyeColors, a.eyeColorId)!, skin, expression)],
    ["brows", brows(a.browsId, browHex, expression)],
    ["nose", [el("path", { d: "M 60 63 Q 57 70 59.6 71.4 Q 61.6 72 63 70.4", fill: "none", stroke: shade(skin, -0.24), strokeWidth: 1.6, strokeLinecap: "round" })]],
    ["mouth", [mouth(a.mouthId, skin, face, expression)]],
    ["front-hair", scarf ? [cap(face, 58, T + 9, scarfHex, 4), el("path", { d: `M ${L - 2} 58 C ${L} ${T + 10} ${R} ${T + 10} ${R + 2} 58`, fill: "none", stroke: shade(scarfHex, -0.18), strokeWidth: 1.4 })] : hair.front],
    ["earrings", worn.has("small-earrings") ? [el("circle", { cx: L - 1, cy: 71, r: 1.9, fill: "#c9a35f" }), el("circle", { cx: R + 1, cy: 71, r: 1.9, fill: "#c9a35f" })] : []],
    ["glasses", glasses(a.accessoryIds, L, R)],
    ["headwear", headwear(a.accessoryIds, face, hatHex)],
    [
      "headphones",
      worn.has("headphones")
        ? [
            el("path", { d: `M ${L - 3} 60 C ${L - 4} ${T - 10} ${R + 4} ${T - 10} ${R + 3} 60`, fill: "none", stroke: "#2b2f36", strokeWidth: 3.4, strokeLinecap: "round" }),
            el("rect", { x: L - 7, y: 55, width: 7, height: 15, rx: 3, fill: "#2b2f36" }),
            el("rect", { x: R, y: 55, width: 7, height: 15, rx: 3, fill: "#2b2f36" }),
          ]
        : [],
    ],
  ];

  const { width, height } = PORTRAIT_VIEWBOX;
  return el(
    "svg",
    { viewBox: `0 0 ${width} ${height}` },
    layers.filter(([, nodes]) => nodes.length > 0).map(([part, nodes]) => el("g", { "data-part": part }, nodes)),
  );
}

function glasses(ids: readonly string[], L: number, R: number): SvgNode[] {
  const frame = { fill: "#fbfaf5", fillOpacity: 0.18, stroke: "#2b2f36", strokeWidth: 1.7 };
  const arms = el("path", { d: `M ${CX - 17.5} ${EYE_Y - 1} L ${L - 1} ${EYE_Y - 2} M ${CX + 17.5} ${EYE_Y - 1} L ${R + 1} ${EYE_Y - 2}`, fill: "none", stroke: "#2b2f36", strokeWidth: 1.4, strokeLinecap: "round" });
  if (ids.includes("glasses-round")) {
    return [
      el("circle", { cx: CX - 11, cy: EYE_Y, r: 6.4, ...frame }),
      el("circle", { cx: CX + 11, cy: EYE_Y, r: 6.4, ...frame }),
      el("path", { d: `M ${CX - 4.6} ${EYE_Y - 0.6} Q ${CX} ${EYE_Y - 3} ${CX + 4.6} ${EYE_Y - 0.6}`, fill: "none", stroke: "#2b2f36", strokeWidth: 1.5 }),
      arms,
    ];
  }
  if (ids.includes("glasses-square")) {
    return [
      el("rect", { x: CX - 18, y: EYE_Y - 5, width: 13.5, height: 10, rx: 2, ...frame }),
      el("rect", { x: CX + 4.5, y: EYE_Y - 5, width: 13.5, height: 10, rx: 2, ...frame }),
      el("path", { d: `M ${CX - 4.5} ${EYE_Y - 1.4} L ${CX + 4.5} ${EYE_Y - 1.4}`, fill: "none", stroke: "#2b2f36", strokeWidth: 1.5 }),
      arms,
    ];
  }
  return [];
}

function headwear(ids: readonly string[], face: Face, color: string): SvgNode[] {
  const T = face.top;
  const L = CX - face.rx;
  const R = CX + face.rx;
  if (ids.includes("cap")) {
    return [
      cap(face, 46, T + 9, color, 3),
      el("path", { fill: shade(color, -0.25), d: `M ${L + 4} ${T + 12} Q ${CX + 6} ${T + 6} ${R + 16} ${T + 13} Q ${CX + 8} ${T + 17} ${L + 4} ${T + 12} Z` }),
      el("circle", { cx: CX, cy: T - 3, r: 1.6, fill: shade(color, -0.25) }),
    ];
  }
  if (ids.includes("beanie")) {
    return [
      cap(face, 48, T + 12, color, 4),
      el("path", { fill: shade(color, -0.22), d: `M ${L - 4} 48 C ${L - 2} ${T + 8} ${R + 2} ${T + 8} ${R + 4} 48 L ${R + 4} 42 C ${R + 2} ${T + 2} ${L - 2} ${T + 2} ${L - 4} 42 Z` }),
    ];
  }
  return [];
}
