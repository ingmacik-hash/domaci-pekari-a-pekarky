import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": local("./src"),
      // Mimo Next.js balík vyhodí chybu, v testoch ho nahrádza prázdny modul.
      "server-only": local("./test/server-only.ts"),
    },
  },
  test: {
    include: ["test/**/*.test.ts"],
    env: { APP_ENV: "local", APP_ORIGIN: "http://localhost:3000" },
  },
});
