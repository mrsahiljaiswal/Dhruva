import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const root = path.resolve(process.cwd());
const api = process.env.E2E_API_ORIGIN ?? "http://127.0.0.1:4010";
const web = process.env.E2E_WEB_ORIGIN ?? "http://127.0.0.1:4173";

export default defineConfig({
  testDir: ".",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: web,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npx tsx server/src/security/e2e-server.ts",
      cwd: root,
      url: `${api}/api/v1/ready`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        PORT: "4010",
        CLIENT_ORIGIN: web,
      },
    },
    {
      command: "npm run preview -w client -- --host 127.0.0.1 --port 4173 --strictPort",
      cwd: root,
      url: web,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        E2E_API_ORIGIN: api,
      },
    },
  ],
});
