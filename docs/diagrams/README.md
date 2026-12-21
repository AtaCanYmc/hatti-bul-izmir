# Documentation diagrams

Standalone SVG figures embedded in the docs. They use the KÖRFEZ tokens from [`design/tokens.css`](../../design/tokens.css) and are generated from the HTML sources in [`design/diagrams/`](../../design/diagrams).

| Figure | Embedded in | HTML source |
|---|---|---|
| [`pipeline.svg`](pipeline.svg) | [`README.md`](../../README.md) | [`design/diagrams/pipeline.html`](../../design/diagrams/pipeline.html) |
| [`logical-architecture.svg`](logical-architecture.svg) | [`docs/TECHNICAL_ARCHITECTURE.md`](../TECHNICAL_ARCHITECTURE.md) | [`design/diagrams/logical-architecture.html`](../../design/diagrams/logical-architecture.html) |
| [`ui-layout.svg`](ui-layout.svg) | [`docs/UI_DESIGN_GUIDELINES.md`](../UI_DESIGN_GUIDELINES.md) | [`design/diagrams/ui-layout.html`](../../design/diagrams/ui-layout.html) |

Regenerate both the HTML sources and the standalone SVGs with:

```bash
node design/build.mjs
```

The SVGs use inline presentation attributes and system font stacks, so they render without a network request or script. Each figure carries `role="img"` and prefixed `<title>` / `<desc>` IDs.

If the diagram-design skill is installed, check an HTML source before committing:

```bash
python3 <skill-dir>/scripts/self_check.py design/diagrams/pipeline.html
python3 <skill-dir>/scripts/verify_geometry.py design/diagrams/pipeline.html
```
