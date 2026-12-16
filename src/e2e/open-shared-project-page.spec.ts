/**
 * (c) 2024, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import { sharedProject } from "./app/open-shared-project-page";
import { test } from "./fixtures";

test.describe("import shared page", () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.setupContext();
  });

  test("preview and import", async ({
    dataSamplesPage,
    openSharedProjectPage,
  }) => {
    const releaseProject = await openSharedProjectPage.mockProject(
      sharedProject
    );
    await openSharedProjectPage.goto("_shared");
    await openSharedProjectPage
      .expectMain()
      .toHaveAttribute("aria-busy", "true");
    releaseProject();
    // loading header
    await openSharedProjectPage.expectMain().not.toHaveAttribute("aria-busy");

    await openSharedProjectPage.expectTitle().toBeVisible();
    await openSharedProjectPage.expectOpenProjectBtn().toBeEnabled();
    await openSharedProjectPage.expectName().toHaveValue("Jump or not");
    await openSharedProjectPage.expectAction("active").toBeVisible();
    await openSharedProjectPage.expectAction("inactive").toBeVisible();
    await openSharedProjectPage.expectMakecodePreview().toBeVisible();

    await openSharedProjectPage.expectErrorMessage().not.toBeVisible();

    // try import
    await openSharedProjectPage.clickOpenProjectBtn();
    // importing the loaded project
    await dataSamplesPage.expectOnPage();
    await dataSamplesPage.expectActions(["active", "inactive"]);
  });

  test("error", async ({ openSharedProjectPage }) => {
    const releaseProject = await openSharedProjectPage.mockProject();
    await openSharedProjectPage.goto("_aBadSh0rt1d");
    await openSharedProjectPage
      .expectMain()
      .toHaveAttribute("aria-busy", "true");
    releaseProject();
    // loading...
    await openSharedProjectPage.expectMain().not.toHaveAttribute("aria-busy");

    // we didn't load any project elements
    await openSharedProjectPage.expectTitle().not.toBeVisible();
    await openSharedProjectPage.expectName().not.toBeVisible();
    await openSharedProjectPage.expectOpenProjectBtn().not.toBeVisible();
    await openSharedProjectPage.expectMakecodePreview().not.toBeVisible();

    // we did load an error message
    await openSharedProjectPage.expectErrorMessage().toBeVisible();
  });
});
