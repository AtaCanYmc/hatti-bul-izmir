# Documentation diagrams

SVG figures used in the docs, generated from [`design/diagrams/build.mjs`](../../design/diagrams/build.mjs). They use the brand palette (Körfez) from [`design/tokens.css`](../../design/tokens.css).

| Figure | Used in |
|---|---|
| [`pipeline.svg`](pipeline.svg) | [README](../../README.md) |
| [`logical-architecture.svg`](logical-architecture.svg) | [Technical Architecture](../TECHNICAL_ARCHITECTURE.md) |

Edit the script, then rebuild the figures:

```bash
node design/build.mjs
```

The SVGs need no network or script, and each has a title and description for screen readers.
