import path from "node:path";
import { defineConfig } from "vitest/config";

// Configuración solo para `npm run catalogo:comparar`; `npm test` no la usa.
const raiz = path.resolve(__dirname, "..");

export default defineConfig({
  root: raiz,
  resolve: {
    alias: {
      "@": path.join(raiz, "src"),
      "server-only": path.join(raiz, "scripts/apoyo/server-only-vacio.ts"),
    },
  },
  test: {
    include: ["scripts/comparar-catalogo.ts"],
    testTimeout: 300_000,
    hookTimeout: 300_000,
  },
});
