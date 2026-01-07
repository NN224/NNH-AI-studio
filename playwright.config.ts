/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║   🎭 Playwright Configuration - NNH AI Studio                           ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */

import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  // Test directory
  testDir: "./tests/e2e",

  // Parallel execution
  fullyParallel: true,

  // Fail fast in CI
  forbidOnly: !!process.env.CI,

  // Retries
  retries: process.env.CI ? 2 : 0,

  // Workers
  workers: process.env.CI ? 1 : undefined,

  // Reporter
  reporter: [
    ["html", { open: "never" }],
    ["list"],
    ...(process.env.CI ? [["github"] as const] : []),
  ],

  // Global settings
  use: {
    // Base URL
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",

    // Tracing
    trace: "on-first-retry",

    // Screenshots
    screenshot: "only-on-failure",

    // Video
    video: "on-first-retry",
  },

  // Projects (browsers)
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
    {
      name: "mobile-chrome",
      use: { ...devices["Pixel 5"] },
    },
    {
      name: "mobile-safari",
      use: { ...devices["iPhone 12"] },
    },
  ],

  // Local dev server
  webServer: {
    command: process.env.CI ? "pnpm start" : "pnpm dev",
    url: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:5050",
    reuseExistingServer: true, // Always reuse if server is already running
    timeout: 120000,
    env: {
      PORT: process.env.PORT || "5050",
    },
  },
});
