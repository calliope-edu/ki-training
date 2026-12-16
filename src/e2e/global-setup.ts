/**
 * (c) 2026, Calliope gGmbH and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import { chromium, type FullConfig } from "@playwright/test";

/**
 * Opens the app once before the tests. On a fresh clone Vite first prepares
 * its dependencies, which takes longer than a test may, and all the more with
 * several tests waiting for it at once.
 */
const globalSetup = async (config: FullConfig) => {
  const url = config.webServer?.url;
  if (!url) {
    return;
  }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ ignoreHTTPSErrors: true });
    await page.goto(url, { timeout: 180_000 });
    await page
      .getByRole("button", { name: "New project" })
      .waitFor({ timeout: 180_000 });
  } finally {
    await browser.close();
  }
};

export default globalSetup;
