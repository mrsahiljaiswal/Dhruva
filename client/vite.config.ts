import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": process.env.E2E_API_ORIGIN ?? "http://localhost:4000",
      "/socket.io": { target: process.env.E2E_API_ORIGIN ?? "http://localhost:4000", ws: true },
    },
  },
  preview: {
    proxy: {
      "/api": process.env.E2E_API_ORIGIN ?? "http://127.0.0.1:4010",
      "/socket.io": { target: process.env.E2E_API_ORIGIN ?? "http://127.0.0.1:4010", ws: true },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
  },
});
