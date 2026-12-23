import { defineConfig, devices } from "@playwright/test";

/** `pnpm test:visual`: the widget's screenshots, and the widget itself, in Chrome's and Safari's engines. */
export default defineConfig({
  testDir: "tests/visual",
  outputDir: "tests/results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:4399" },
  // the playground, for widget.spec.ts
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
