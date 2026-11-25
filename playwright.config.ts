import { defineConfig } from "@playwright/test";
import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());
const baseURL = process.env.APP_ORIGIN ?? "http://localhost:3000";
export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    viewport: { width: 1440, height: 1000 },
  },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1",
    url: baseURL + "/login",
    reuseExistingServer: true,
    timeout: 120000,
  },
});
