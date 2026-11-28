import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    testTimeout: 120_000,
    hookTimeout: 120_000,
    fileParallelism: false,
    include: ["src/**/*.http.test.ts", "src/security/**/*.test.ts"],
  },
});
