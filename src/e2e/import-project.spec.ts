/**
 * (c) 2024, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import { test } from "./fixtures";

test.describe("import page", () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.setupContext();
  });

  // Calliope has no project archive like microbit.org's that the page could
  // load from (`activitiesBaseUrl` in the deployment is not set), so a link
  // to it starts an empty project with the given name.
  test("starts a project with the name from the link", async ({
    importPage,
    dataSamplesPage,
  }) => {
    await importPage.goto("Exercise timer");
    await importPage.expectOnPage();
    await importPage.expectName("Exercise timer");
    await importPage.startSession();
    await dataSamplesPage.expectOnPage();
  });
});
