import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["api/tests/**/*.test.ts"],
    hookTimeout: 60_000,
    testTimeout: 30_000,
  },
});
