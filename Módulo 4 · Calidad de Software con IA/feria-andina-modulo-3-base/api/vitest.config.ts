import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["api/tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["api/src/**/*.ts"],
      exclude: ["api/src/server.ts"],
      reporter: ["text", "text-summary"],
    },
  },
});
