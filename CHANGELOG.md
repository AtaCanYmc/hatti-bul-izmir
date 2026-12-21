# Changelog

All notable changes to this project will be documented here.

The project has not yet made a public software release. Until the first release, entries may be grouped under `Unreleased`.

## [Unreleased]

### Added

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

### Removed

### Security

