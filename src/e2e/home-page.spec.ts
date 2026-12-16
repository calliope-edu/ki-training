/**
 * (c) 2024, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import { test } from "./fixtures";

test.describe("home page", () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.setupContext();
    await homePage.goto();
  });

  test("initial state", async ({ homePage }) => {
    await homePage.expectOnHomePage();
    await homePage.expectProjects([]);
  });

  test("the former new page leads here", async ({ homePage }) => {
    await homePage.goto(undefined, "new");
    await homePage.expectOnHomePage();
  });

  test("new project", async ({ homePage, dataSamplesPage }) => {
    await homePage.newProject();
    await dataSamplesPage.expectOnPage();
    // Nothing was done in it yet.
    await dataSamplesPage.navbar.home();
    await homePage.expectProjects([]);
  });

  test("keeps the projects", async ({ homePage, dataSamplesPage }) => {
    await homePage.openFile("test-data/dataset.json");
    await dataSamplesPage.expectOnPage();
    await dataSamplesPage.expectActions(["active", "inactive"]);
    await dataSamplesPage.navbar.home();
    await homePage.expectProjects(["Untitled"]);
    await homePage.renameProject("Untitled", "First");
    await homePage.expectProjects(["First"]);

    await homePage.openFile("test-data/dataset.json");
    await dataSamplesPage.expectOnPage();
    await dataSamplesPage.navbar.home();
    await homePage.expectProjects(["Untitled", "First"]);

    // Also over a reload.
    await homePage.goto();
    await homePage.expectProjects(["Untitled", "First"]);
    await homePage.deleteProject("Untitled");
    await homePage.expectProjects(["First"]);

    await homePage.openProject("First");
    await dataSamplesPage.expectOnPage();
    await dataSamplesPage.expectActions(["active", "inactive"]);
  });
});
