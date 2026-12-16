/**
 * (c) 2024, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import { defineConfig, devices } from "@playwright/test";

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: "./src/e2e",
  globalSetup: "./src/e2e/global-setup.ts",
  // Training a model and loading MakeCode take their time, the more so with
  // several tests running side by side.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // More than four slow each other down, as each test loads MakeCode.
  workers: process.env.CI ? 1 : 4,
  reporter: "html",
  use: {
    trace: "on-first-retry",
    ignoreHTTPSErrors: true,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  /* Run local dev server before starting the tests */
  webServer: {
    ...(process.env.CI
      ? {
          command: `pnpm exec vite preview --port 5173 --base ${process.env.BASE_URL}`,
          url: `http://localhost:5173${process.env.BASE_URL}`,
        }
      : {
          command: "pnpm exec vite dev",
          url: "http://localhost:5173/",
        }),
    reuseExistingServer: !process.env.CI,
    // Right after an install the first start can take more than a minute.
    timeout: 240_000,
    stdout: "pipe",
    ignoreHTTPSErrors: true,
  },
});
