/**
 * (c) 2024, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import {
  expect,
  type BrowserContext,
  type Locator,
  type Page,
} from "@playwright/test";
import path from "path";
import { fileURLToPath } from "url";
import { Navbar } from "./shared";

/** `filePath` starts from `src`. */
const getAbsoluteFilePath = (filePath: string) =>
  path.join(path.dirname(fileURLToPath(import.meta.url)), "../..", filePath);

export class HomePage {
  public navbar: Navbar;
  private url: string;
  private newProjectBtn: Locator;
  private openFileBtn: Locator;
  private projects: Locator;

  constructor(public readonly page: Page, private context: BrowserContext) {
    this.url = `http://localhost:5173${
      process.env.CI ? process.env.BASE_URL : "/"
    }`;
    this.navbar = new Navbar(page);
    this.newProjectBtn = page.getByRole("button", { name: "New project" });
    this.openFileBtn = page.getByRole("button", { name: "Open file" });
    this.projects = page
      .getByRole("list", { name: "Recent projects" })
      .getByRole("listitem");
  }

  async setupContext() {
    await this.context.addCookies([
      {
        // See corresponding code in App.tsx.
        name: "mockDevice",
        value: "1",
        url: this.url,
      },
      // Don't show compliance notice for Foundation builds
      {
        name: "MBCC",
        value: encodeURIComponent(
          JSON.stringify({
            version: 1,
            analytics: false,
            functional: true,
          })
        ),
        url: this.url,
      },
    ]);
  }

  async goto(flags: string[] = ["open"], path: string = "") {
    const response = await this.page.goto(`${this.url}${path}`);
    await this.page.evaluate(
      (flags) => localStorage.setItem("flags", flags.join(",")),
      flags
    );
    return response;
  }

  async newProject() {
    await this.newProjectBtn.click();
  }

  /** `filePath` starts from `src`. */
  async openFile(filePath: string) {
    const fileChooserPromise = this.page.waitForEvent("filechooser");
    await this.openFileBtn.click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(getAbsoluteFilePath(filePath));
  }

  async openProject(name: string) {
    await this.projects.getByRole("button", { name, exact: true }).click();
  }

  async renameProject(name: string, newName: string) {
    await this.chooseFromProjectMenu(name, "Rename");
    const dialog = this.page.getByRole("dialog");
    await dialog.getByRole("textbox", { name: "Name" }).fill(newName);
    await dialog.getByRole("button", { name: "Rename" }).click();
  }

  async deleteProject(name: string) {
    await this.chooseFromProjectMenu(name, "Delete");
    await this.page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();
  }

  private async chooseFromProjectMenu(name: string, item: string) {
    await this.page
      .getByRole("button", { name: `Menu for project "${name}"` })
      .click();
    await this.page.getByRole("menuitem", { name: item }).click();
  }

  /** The names in the list, the project changed last first. */
  async expectProjects(names: string[]) {
    await expect(this.newProjectBtn).toBeVisible();
    await expect(this.projects.locator("span[title]")).toHaveText(names);
  }

  async expectOnHomePage() {
    await expect(this.page).toHaveURL(this.url);
    await expect(this.newProjectBtn).toBeVisible();
    await expect(this.openFileBtn).toBeVisible();
  }
}
