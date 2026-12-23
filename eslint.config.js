import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

/** Browser globals the framework-free layers must not touch. */
const BROWSER_GLOBALS = ["window", "document", "localStorage", "sessionStorage", "navigator", "location"].map(
  (name) => ({ name, message: "Pure layer: no browser globals. Inject what you need instead." }),
);
const UI_LIBRARIES = [
  { group: ["react", "react/*", "react-dom", "react-dom/*"], message: "Pure layer: no React." },
  { group: ["maplibre-gl", "maplibre-gl/*"], message: "Pure layer: no MapLibre." },
];

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: ["**/dist/**", "**/node_modules/**", "apps/web/playwright-report/**", "apps/web/test-results/**"],
  },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },

  // Domain core (/src): framework-free and browser-free; never reaches into the apps.
  {
    files: ["src/**/*.ts"],
    rules: {
      "no-restricted-globals": ["error", ...BROWSER_GLOBALS],
      "no-restricted-imports": [
        "error",
        { patterns: [...UI_LIBRARIES, { regex: "(^|/)apps/", message: "The domain core must not import app code." }] },
      ],
    },
  },

  // Web app: React Hooks rules; domain code only through apps/web/src/domain.ts; MapLibre only in map/.
  {
    files: ["apps/web/src/**/*.{ts,tsx}"],
    ...reactHooks.configs.flat.recommended,
    rules: {
      ...reactHooks.configs.flat.recommended.rules,
      "react-hooks/exhaustive-deps": "error",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(\\.\\./){2,}src/",
              message: "Import domain code from apps/web/src/domain.ts, the web app's single entry into /src.",
            },
            { group: ["maplibre-gl", "maplibre-gl/*"], message: "MapLibre belongs in apps/web/src/map/." },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/web/src/domain.ts"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    files: ["apps/web/src/map/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(\\.\\./){2,}src/",
              message: "Import domain code from apps/web/src/domain.ts, the web app's single entry into /src.",
            },
          ],
        },
      ],
    },
  },

  // Web game core: a pure state machine with selectors. No React, MapLibre or browser globals.
  {
    files: ["apps/web/src/game/**/*.ts", "apps/web/src/ui/copy.ts", "apps/web/src/map/geojson.ts", "apps/web/src/map/labels.ts", "apps/web/src/map/camera.ts", "apps/web/src/portrait/buildPortrait.ts", "apps/web/src/portrait/svg.ts"],
    rules: {
      "no-restricted-globals": ["error", ...BROWSER_GLOBALS],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...UI_LIBRARIES,
            {
              regex: "^(\\.\\./){2,}src/",
              message: "Import domain code from apps/web/src/domain.ts, the web app's single entry into /src.",
            },
          ],
        },
      ],
    },
  },
);
