# Release Readiness Checklist

Run before promoting `main` to GitHub Pages. Every item needs evidence (command output or CI run), not assumption.

## Automated gates

- [ ] `make check` — typecheck, lint, Vitest (incl. golden campaign/daily fingerprints and 100% campaign solvability), root and web builds.
- [ ] `make benchmark` — `solvabilityRate` is 1 and latency p95 has not regressed materially against the previous release.
- [ ] `make e2e` — all Playwright projects green (Chromium, Firefox, WebKit, Pixel 7, iPhone 13); zero uncaught errors.
- [ ] CI `verify` and `e2e` jobs green on the release commit.

## Manual / measured

- [ ] Lighthouse on the production build (`vite preview --base /hatti-bul-izmir/`): desktop performance ≥90, accessibility ≥95.
- [ ] Layout matrix screenshots reviewed: 1920×1080, 1440×900, 1024×768, 768×1024, 390×844, 360×640 (`SCREENSHOT_DIR=… npx playwright test -g "responsive matrix"`).
- [ ] Production page loads from the Pages sub-path: assets, favicon, title and meta description resolve.

## Content and legal

- [ ] "Hakkında ve Veri" lists every dataset publisher with its license link (`snapshot.provenance`).
- [ ] Independence disclaimer present (`PRIVACY_LEGAL_AND_ATTRIBUTION.md` §1).
- [ ] Dataset version shown on the map credits matches the bundled snapshot.
- [ ] Any generator or dataset change that alters puzzles has a `CAMPAIGN_VERSION` bump and a recorded decision (D-013).
