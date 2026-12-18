import { defineConfig, devices } from "@playwright/test";

const port = 3101;
const baseURL = `http://admin.localhost:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    },
    trace: "retain-on-failure",
  },
  webServer: {
    command: `node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port ${port}`,
    url: `http://127.0.0.1:${port}/connexion`,
    env: { DIVERSA_SMOKE: "1", API_INTERNAL_URL: "http://127.0.0.1:4101" },
    timeout: 120_000,
  },
});
