/**
 * @vitest-environment node
 *
 * (c) 2026, Calliope gGmbH and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const { widgetConnectionProblem } = createRequire(import.meta.url)(
  "../../bin/check-widget-connection.cjs"
) as { widgetConnectionProblem: (root: string) => string | undefined };

const library = "@microbit/microbit-connection";
const calliopeFork = {
  "usb/index.js": "const filter = { vendorId: 0x1366 };",
  "bluetooth/index.js": 'const name = "Calliope mini";',
};

describe("check-widget-connection", () => {
  let root: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "widget-connection-"));
  });
  afterEach(() => {
    fs.rmSync(root, { recursive: true });
  });

  const write = (file: string, content: string) => {
    const target = path.join(root, "node_modules", file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  };
  const installWidget = (manifest: object) =>
    write(
      "@calliope-edu/mini-connection-widget/package.json",
      JSON.stringify({ version: "0.3.0", ...manifest })
    );
  const installLibrary = (files: Record<string, string>) => {
    write(
      `${library}/package.json`,
      JSON.stringify({
        exports: {
          "./usb": "./usb/index.js",
          "./bluetooth": "./bluetooth/index.js",
        },
      })
    );
    for (const [file, content] of Object.entries(files)) {
      write(`${library}/${file}`, content);
    }
  };

  it("accepts the installed widget", () => {
    expect(
      widgetConnectionProblem(path.resolve(__dirname, "../.."))
    ).toBeUndefined();
  });

  it("accepts a widget with Calliope's fork as its dependency", () => {
    installWidget({ dependencies: { [library]: "github:…" } });
    installLibrary(calliopeFork);
    expect(widgetConnectionProblem(root)).toBeUndefined();
  });

  it("rejects a widget that leaves the library to the app, like v0.3.0", () => {
    installWidget({ peerDependencies: { [library]: "1.0.0-beta.1" } });
    installLibrary(calliopeFork);
    expect(widgetConnectionProblem(root)).toContain("does not bring");
  });

  it("rejects a library without Calliope's changes", () => {
    installWidget({ dependencies: { [library]: "1.0.3" } });
    installLibrary({ ...calliopeFork, "usb/index.js": "" });
    expect(widgetConnectionProblem(root)).toContain("USB filter");
  });

  it("rejects a library without the entry points, as npm installs it", () => {
    installWidget({ dependencies: { [library]: "github:…" } });
    expect(widgetConnectionProblem(root)).toContain('has no "usb"');
  });
});
