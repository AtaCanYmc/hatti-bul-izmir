/**
 * Dev-only portrait gallery (STORY-02). Served by `npm run dev` at /gallery.html; the production
 * build has a single entry, index.html, so none of this ships. Every batch is deterministic.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { APPEARANCE_CATALOG, generateCharacter } from "../domain";
import type { Appearance } from "../domain";
import { Portrait } from "./Portrait";
import { EXPRESSIONS, type Expression } from "./buildPortrait";

const CAT = APPEARANCE_CATALOG;
const BATCH_SIZE = 120;
const params = new URLSearchParams(window.location.search);
const batch = Math.max(0, Number(params.get("batch") ?? 0) || 0);
const section = params.get("section");

const EXPRESSION_LABELS: Record<Expression, string> = {
  positive: "olumlu",
  thoughtful: "düşünceli",
  concerned: "kaygılı",
  relieved: "rahatlamış",
};

const BASE: Appearance = {
  faceId: "oval",
  skinToneId: "skin-3",
  hairId: "crop",
  hairColorId: "dark-brown",
  eyesId: "almond",
  eyeColorId: "brown",
  browsId: "soft",
  mouthId: "small",
  outfitId: "t-shirt",
  outfitColorId: "petrol",
  accessoryIds: [],
};

const hasHair = (id: string) => CAT.hairStyles.find((h) => h.id === id)?.hasHair ?? false;
const withHair = (a: Appearance, hairId: string): Appearance => ({ ...a, hairId, hairColorId: hasHair(hairId) ? (a.hairColorId ?? "dark-brown") : null });

/** Null when the catalog's rules forbid wearing the accessory with that hair (the gallery shows the rule held). */
function wear(a: Appearance, accessoryId: string | null): Appearance | null {
  if (!accessoryId) return a;
  const acc = CAT.accessories.find((x) => x.id === accessoryId)!;
  if (acc.excludesHair.includes(a.hairId)) return null;
  if (a.accessoryIds.some((id) => acc.excludes.includes(id))) return null;
  return { ...a, accessoryIds: [...a.accessoryIds, accessoryId].sort() };
}

function Cell({ a, caption, expression, size = 96 }: { a: Appearance | null; caption: string; expression?: Expression; size?: number }) {
  return (
    <figure className="cell">
      <div className="frame" style={{ width: size, height: Math.round((size * 136) / 120) }}>
        {a ? <Portrait appearance={a} expression={expression} size={size} /> : <span className="ruled">kural dışı</span>}
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function Grid({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {note && <p className="note">{note}</p>}
      <div className="grid">{children}</div>
    </section>
  );
}

function PairGrid({ title, rows, cols, make }: { title: string; rows: string[]; cols: (string | null)[]; make: (row: string, col: string | null) => Appearance | null }) {
  return (
    <section>
      <h2>{title}</h2>
      <table className="pairs">
        <thead>
          <tr>
            <th />
            {cols.map((c) => (
              <th key={c ?? "none"} scope="col">
                {c ?? "yok"}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r}>
              <th scope="row">{r}</th>
              {cols.map((c) => (
                <td key={c ?? "none"}>
                  <div className="frame" style={{ width: 84, height: 95 }}>
                    {(() => {
                      const a = make(r, c);
                      return a ? <Portrait appearance={a} size={84} /> : <span className="ruled">kural dışı</span>;
                    })()}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Gallery() {
  const hairs = CAT.hairStyles.map((h) => h.id);
  const faces = CAT.faces.map((f) => f.id);
  const seeds = Array.from({ length: BATCH_SIZE }, (_, i) => `gallery-${batch}-${i}`);
  const people = ["gallery-faces-1", "gallery-faces-2", "gallery-faces-3", "gallery-faces-4", "gallery-faces-5", "gallery-faces-6"].map((s) => generateCharacter(s).appearance);
  const show = (s: string) => !section || section === s;
  return (
    <main>
      <h1>Portre galerisi</h1>
      <p className="note">
        Geliştirme aracı; oyunla birlikte yayımlanmaz. Parti {batch}: <a href={`?batch=${batch + 1}`}>sonraki parti</a>
      </p>
      {show("expressions") && (
        <Grid title="İfadeler" note="İfade yolculuğun gerçek sonucundan gelir, kişinin özelliklerinden değil.">
          {people.flatMap((a, i) => EXPRESSIONS.map((e) => <Cell key={`${i}-${e}`} a={a} expression={e} caption={EXPRESSION_LABELS[e]} />))}
        </Grid>
      )}
      {show("surfaces") && (
        <section>
          <h2>Boyut ve zemin</h2>
          <p className="note">Kart fotoğrafı 84–112 px; açık kâğıt ve koyu mürekkep zeminde.</p>
          {(["paper", "ink"] as const).map((surface) => (
            <div key={surface} className={`grid surface-${surface}`}>
              {people.slice(0, 4).flatMap((a, i) => [84, 112].map((size) => <Cell key={`${i}-${size}`} a={a} size={size} caption={`${size} px`} />))}
            </div>
          ))}
        </section>
      )}
      {show("headwear") && <PairGrid title="Saç × başlık" rows={hairs} cols={[null, "cap", "beanie", "headscarf"]} make={(h, c) => wear(withHair(BASE, h), c)} />}
      {show("ears") && <PairGrid title="Saç × gözlük ve kulak" rows={hairs} cols={["glasses-round", "glasses-square", "headphones", "small-earrings"]} make={(h, c) => wear(withHair(BASE, h), c)} />}
      {show("layering") && (
        <PairGrid
          title="Başlık × gözlük ve kulak"
          rows={["cap", "beanie", "headscarf"]}
          cols={["glasses-round", "glasses-square", "headphones", "small-earrings"]}
          make={(h, c) => {
            const a = wear(BASE, h);
            return a && wear(a, c);
          }}
        />
      )}
      {show("faces") && <PairGrid title="Yüz × saç" rows={faces} cols={hairs} make={(f, h) => withHair({ ...BASE, faceId: f }, h!)} />}
      {show("tones") && (
        <PairGrid
          title="Ten × saç rengi"
          rows={CAT.skinTones.map((s) => s.id)}
          cols={CAT.hairColors.map((c) => c.id)}
          make={(s, c) => ({ ...BASE, skinToneId: s, hairId: "wavy-medium", hairColorId: c })}
        />
      )}
      {show("batch") && (
        <Grid title={`Rastgele parti ${batch} (${BATCH_SIZE} kişi)`}>
          {seeds.map((s) => (
            <Cell key={s} a={generateCharacter(s).appearance} caption={s.replace("gallery-", "")} />
          ))}
        </Grid>
      )}
    </main>
  );
}

const css = `
  body { margin: 0; background: #f4efe2; color: #22303c; font: 14px/1.4 system-ui, sans-serif; }
  main { padding: 24px 32px 64px; }
  h1 { margin: 0 0 4px; font-size: 22px; }
  h2 { margin: 32px 0 6px; font-size: 16px; }
  .note { margin: 0 0 12px; color: #55606b; }
  .grid { display: flex; flex-wrap: wrap; gap: 10px; padding: 10px; }
  .surface-ink { background: #1d2733; border-radius: 6px; }
  .surface-ink figcaption { color: #d9d4c7; }
  .cell { margin: 0; text-align: center; font-size: 11px; color: #55606b; }
  .frame { background: #e6dfcf; border-radius: 4px; overflow: hidden; display: grid; place-items: end center; }
  .frame svg { display: block; }
  .ruled { align-self: center; font-size: 10px; color: #8a2f25; }
  table.pairs { border-collapse: collapse; }
  .pairs th { font-weight: 500; font-size: 11px; padding: 4px 6px; color: #55606b; text-align: left; }
  .pairs td { padding: 3px; }
`;
document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Gallery />
  </StrictMode>,
);
