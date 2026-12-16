import { Locator, type Page, expect } from "@playwright/test";
import fs from "fs";
import { getAbsoluteFilePath } from "./shared";

interface SharedProject {
  name: string;
  text: Record<string, string>;
}

/** As the trainer makes it from `src/test-data/dataset.json`. */
export const sharedProject: SharedProject = {
  name: "Jump or not",
  text: {
    "pxt.json": JSON.stringify({
      name: "Jump or not",
      dependencies: {
        core: "*",
        v3: "*",
        microphone: "*",
        radio: "*",
        "machine-learning": "github:calliope-edu/pxt-ml#v1.0.14",
      },
      files: ["main.ts", "dataset.json", "pxt.json"],
    }),
    "main.ts":
      "ml.onStart(ml.event.Active, function () { basic.showIcon(IconNames.House) })",
    "dataset.json": `{"data":${fs.readFileSync(
      getAbsoluteFilePath("test-data/dataset.json"),
      "utf-8"
    )}}`,
  },
};

export class OpenSharedProjectPage {
  private readonly url: string;
  private nameInputField: Locator;
  private openProjectBtn: Locator;

  constructor(public readonly page: Page) {
    this.url = `http://localhost:5173${
      process.env.CI ? process.env.BASE_URL : "/"
    }`;

    this.openProjectBtn = page.getByText("Open project").first();
    this.nameInputField = page.getByTestId("name-text");
  }

  /**
   * Unlike other page fixtures, you must specify a shortId in the goto
   */
  async goto(shortId: string, flags: string[] = ["open"]) {
    const response = await this.page.goto(`${this.url}${shortId}`);
    await this.page.evaluate(
      (flags) => localStorage.setItem("flags", flags.join(",")),
      flags
    );
    return response;
  }

  /**
   * Answers for makecode.com with a project from a Calliope mini, so the test
   * does not depend on one shared there. With no project, the answer is that
   * there is none. The answer waits until the returned function is called: it
   * could arrive before the page has finished loading, and the test would miss
   * the loading state.
   */
  async mockProject(project?: SharedProject): Promise<() => void> {
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await this.page.route("https://www.makecode.com/api/**", async (route) => {
      await released;
      if (!project) {
        return route.fulfill({ status: 404 });
      }
      const isText = route.request().url().endsWith("/text");
      return route.fulfill({
        json: isText ? project.text : { id: "shared", name: project.name },
      });
    });
    return release;
  }

  expectName() {
    return expect(this.nameInputField);
  }

  expectAction(actionName: string) {
    return expect(this.page.getByLabel(`Action "${actionName}"`));
  }
  expectAnyAction() {
    return expect(this.page.getByLabel(`Action `));
  }

  expectMakecodePreview() {
    return expect(this.page.getByAltText("ml.onStart"));
  }

  expectMain() {
    return expect(this.page.locator("main"));
  }

  expectOpenProjectBtn() {
    return expect(this.openProjectBtn);
  }

  clickOpenProjectBtn() {
    return this.openProjectBtn.click();
  }

  expectTitle() {
    return expect(this.page.getByText("Open shared KI-Training project"));
  }

  expectErrorMessage() {
    return expect(this.page.getByText("Error downloading the project code"));
  }
}
