import { defineConfig } from "vitest/config";

export default defineConfig({
  server: { port: 5173, strictPort: true },
  build: {
    target: "es2022",
    sourcemap: true,
    chunkSizeWarningLimit: 2500,
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
