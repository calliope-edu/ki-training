import { Locator, type Page, expect } from "@playwright/test";

export class ImportPage {
  private readonly url: string;
  private nameInputField: Locator;
  private startSessionBtn: Locator;

  constructor(public readonly page: Page) {
    this.url = `http://localhost:5173${
      process.env.CI ? process.env.BASE_URL : "/"
    }`;

    this.startSessionBtn = page.getByRole("button", { name: "Start session" });
    this.nameInputField = page.getByRole("textbox", { name: "Name" });
  }

  async goto(name: string) {
    return this.page.goto(`${this.url}import?name=${encodeURIComponent(name)}`);
  }

  expectName(expected: string) {
    return expect(this.nameInputField).toHaveValue(expected);
  }

  async startSession() {
    // Might still be loading.
    await expect(this.startSessionBtn).toBeEnabled();
    await this.startSessionBtn.click();
  }

  async expectOnPage() {
    await expect(this.page.getByText("New session setup")).toBeVisible();
    await expect(this.nameInputField).toBeVisible();
    await expect(this.startSessionBtn).toBeVisible();
  }
}
