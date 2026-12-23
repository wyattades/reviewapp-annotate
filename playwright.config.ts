import { defineConfig, devices } from "@playwright/test";

/**
 * In Chrome's and Safari's engines: `pnpm test:e2e` uses the widget on the
 * playground, and `pnpm test:visual` checks its screenshots (not in CI).
 */
export default defineConfig({
  testDir: "tests",
  outputDir: "tests/results",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: "http://localhost:4399" },
  // the playground, for tests/e2e
  webServer: {
    command: "pnpm dev",
    env: { PORT: "4399" },
    url: "http://localhost:4399",
  },
  projects: [
    {
      name: "chrome",
      use: { ...devices["Desktop Chrome"], deviceScaleFactor: 2 },
    },
    {
      name: "safari",
      use: { ...devices["Desktop Safari"], deviceScaleFactor: 2 },
    },
  ],
});
