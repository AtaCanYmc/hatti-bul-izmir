# License, Attribution and Privacy Audit

Audit for the public beta: first done for `0.9.0-beta.1` (2026-12-21), kept current through `0.9.0-beta.2` (2026-12-24; runtime dependencies unchanged). Engineering record, not legal advice; see `PRIVACY_LEGAL_AND_ATTRIBUTION.md`.

## Code

| Item | License | Evidence |
| --- | --- | --- |
| HATTI BUL: İzmir source | MIT | `LICENSE` |
| Runtime bundle (29 packages: React, React DOM, MapLibre GL JS and their dependencies) | MIT (12), ISC (9), BSD-3-Clause (4), BSD-2-Clause (3), MIT OR Apache-2.0 (1) | `npm ls --omit=dev --all` in `apps/web`, `license` field of each package |
| MapLibre GL JS | BSD-3-Clause | `node_modules/maplibre-gl/LICENSE.txt`; credited in "Hakkında ve Veri" |
| Dev-only tooling (Vite, TypeScript, Vitest, Playwright, axe-core) | MIT / Apache-2.0 / MPL-2.0 (axe-core) | Not shipped in the production bundle |

All runtime licenses are permissive and compatible with MIT distribution. Every production build writes `THIRD_PARTY_LICENSES.txt` with the full licence text of each runtime package in `apps/web/package-lock.json`, linked from "Hakkında ve Veri"; a package without a licence text fails the build (`apps/web/third-party-licenses.ts`).

## Data

| Source | Publisher | License | Attribution shown |
| --- | --- | --- | --- |
| ESHOT GTFS | ESHOT Genel Müdürlüğü | İzmir BB Açık Veri Lisansı = CC BY 4.0 | Yes |
| İZBAN OpenAPI | İZBAN A.Ş. / İzmir BB | CC BY 4.0 | Yes |
| Metro GTFS | İzmir Metro A.Ş. | CC BY 4.0 | Yes |
| Tramvay GTFS | Tram İzmir | CC BY 4.0 | Yes |
| Vapur OpenAPI | İZDENİZ A.Ş. / İzmir BB | CC BY 4.0 | Yes |
| Curated transfer registry | This project | CC BY 4.0 | Yes |

The portal license page (checked 2026-12-21) states that all portal material is CC BY 4.0 unless noted, requires naming the source and, where possible, linking the license, and disclaims accuracy and continuity. "Hakkında ve Veri" lists every `snapshot.provenance` publisher with a link to its source and license, plus the independence and accuracy disclaimers. Requirement met.

## Fonts, map and media

| Asset | License / origin |
| --- | --- |
| Atkinson Hyperlegible Next, Overpass | SIL Open Font License 1.1, served by Google Fonts |
| Map land and coastline | `apps/web/src/data/izmirLand.json`, built from OpenStreetMap `natural=coastline` by `scripts/build-coastline.py` (simplified to ~20 m). © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/); credited on the map and in "Hakkında ve Veri" (D-023). No third-party tiles or glyph server |
| District labels | Project-authored points in `apps/web/src/data/izmirCoastline.ts` |
| Logo, favicon, app icon, capsule art | Project-authored (`design/`), MIT with the repository |
| Sound effects | Synthesized at runtime with Web Audio; no audio files |
| Soundtrack "Vapur" (`apps/web/public/audio/vapur.opus`, `vapur.m4a`) | Project-authored: composed and synthesized by `design/audio/compose.py` (no samples, recordings or AI audio models), MIT with the repository (D-024) |
| Story portraits (`apps/web/src/portrait/`) | Project-authored: flat shapes written as code for İzmir'in Bir Günü, no traced, sampled or generated images and no avatar library, MIT with the repository (D-027) |
| README screenshots, GIF, Open Graph and social art | Captured from the real build by `apps/web/media/capture.spec.ts` |

## Privacy

- No accounts, backend, analytics, cookies, advertising or tracking.
- Progress is stored only in the browser's `localStorage` (`hatti-bul-izmir:progress:v2`). Story mode adds `hatti-bul-izmir:recent-stories`: identifiers of the last six fictional trips.
- Third-party requests: Google Fonts CSS and font files (`fonts.googleapis.com`, `fonts.gstatic.com`) expose the visitor's IP and user agent to Google. GitHub Pages serves the site under GitHub's terms.
- The share button copies text to the clipboard only on click; it contains no stop names or personal data.

## Open items for the maintainer

1. **Coastline provenance:** resolved by D-023. The coastline is OpenStreetMap data (ODbL), attributed on the map and in "Hakkında ve Veri". `izmirLand.json` is a derivative database and stays under ODbL 1.0 wherever it is redistributed, not under the repository's MIT licence; the game that displays it is a Produced Work.
2. **Google Fonts:** decide whether to self-host the font (removes the third-party request, needed for strict KVKK/GDPR readings) before a wider launch.
3. **HTTPS:** GitHub Pages `https_enforced` is off for `atacanymc.com.tr`; enabling it is a repository setting.
4. **Third-party notices:** resolved. The build ships `THIRD_PARTY_LICENSES.txt` (see "Code"). The `v0.9.0-beta.2` release zip predates it.
