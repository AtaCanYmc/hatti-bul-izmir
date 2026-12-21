# Changelog

All notable changes to this project will be documented here.

Versions follow [Semantic Versioning](https://semver.org/) with pre-release tags for the public beta (D-015). The release workflow publishes the section matching the pushed tag as a draft GitHub release.

## [Unreleased]

### Changed

- Documentation diagrams (README pipeline, logical architecture, planning layout) are now standalone KÖRFEZ SVGs generated from `design/diagrams/`.

## [0.9.0-beta.1] - Not yet released

First public beta candidate: browser game on GitHub Pages with the 5-mode İzmir dataset (`2026.12.21-izmir-m5`), 30-level campaign, Europe/Istanbul daily task, free journey and simulated disruption modes.

### Added

- Public beta launch kit: production smoke tests (local build and post-deploy), draft-release workflow, Open Graph/Twitter metadata, social artwork, touch icon and sitemap generated from the real game (`npm run media`), Turkish player guide, FAQ, wiki pages, beta testing protocol, launch copy, issue and beta feedback templates.
- App version shown in "Hakkında ve Veri".

- Initial product, game design, data, architecture and AI-development documentation pack.
- Brand identity, visual design system and UI guidelines, with logo, capsule and main-screen reference files in `design/`.
- M11 Playwright E2E suite (Chromium, Firefox, WebKit, mobile) with CI job and failure artifacts; golden campaign/daily fingerprints; release checklist (D-013).
- Visible data-source and license credits in "Hakkında ve Veri"; favicon and meta description.

### Changed

- Public name is now HATTI BUL: İzmir (D-011).

### Fixed

- Mobile map: the board stays pinned above a scrolling panel and the camera pads around the wrapped filters, so the network stays visible and playable at 360×640.
- WebGL, AudioContext and clipboard failures no longer throw; the map shows a notice and the panel stays playable.
- Dialogs move focus in, trap Tab, close on Escape and restore focus; map labels are hidden from screen readers instead of announced as "Map marker" buttons; sound toggle label matches its visible text.
- Google Fonts stylesheet no longer blocks first paint.
- Desktop next-stop list grows into free panel height instead of clipping options behind an inner scroll.

### Security

- Dev dependency vitest 5.1.2 resolves tinypool and @vitest/mocker advisories (GHSA-5gmw-xhrv-c9v3, GHSA-85c8-ppgw-ccpr, GHSA-qxg6-89mg-rqv8, GHSA-82fw-gwwq-j7x9).

