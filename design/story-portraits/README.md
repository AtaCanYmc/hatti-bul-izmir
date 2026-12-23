# Story portraits: review shots

Screenshots of the dev-only portrait gallery for STORY-02 (D-027), taken at 2× from `apps/web/gallery.html` and resized. They are for reviewing the art; the game draws portraits as SVG at runtime and ships none of these images.

To see the gallery live:

```bash
cd apps/web && npm run dev
```

Then open `/gallery.html`. `?batch=N` shows another deterministic batch of 120 characters; `?section=` shows one section (`expressions`, `surfaces`, `headwear`, `ears`, `layering`, `faces`, `tones`, `batch`).

| File | What it checks |
| --- | --- |
| `expressions.jpg` | Six characters with the four expressions |
| `surfaces.jpg` | 84 and 112 px frames on light paper and dark ink |
| `headwear.jpg` | Every hair style with no hat, cap, beanie and headscarf; forbidden pairs are marked |
| `ears.jpg` | Every hair style with each pair of glasses, headphones and earrings |
| `layering.jpg` | Each headwear with each pair of glasses and ear accessory |
| `faces.jpg` | Every face shape with every hair style |
| `tones.jpg` | Every skin tone with every hair colour |
| `batch.jpg` | Batch 0: 120 generated characters |
