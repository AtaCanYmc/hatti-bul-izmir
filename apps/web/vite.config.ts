import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { thirdPartyLicenses } from "./third-party-licenses.js";
import pkg from "./package.json" with { type: "json" };

export default defineConfig({
  base: "./",
  plugins: [react(), thirdPartyLicenses()],
  define: {
    // Shown in "Hakkında ve Veri" so beta feedback can cite the exact build.
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  server: {
    port: 5173,
  },
});
