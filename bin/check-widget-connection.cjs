#!/usr/bin/env node
/**
 * (c) 2026, Calliope gGmbH and contributors
 *
 * SPDX-License-Identifier: MIT
 *
 * Checks that the connection widget (@calliope-edu/mini-connection-widget)
 * runs on a @microbit/microbit-connection of its own that has Calliope's
 * changes. Run from `postinstall`.
 *
 * The widget brings that library as its own dependency, a folder of Calliope's
 * fork (README.md, "The Calliope mini connection"). Widget versions up to
 * v0.3.0 do not: with one of those the app would still build, but its widget
 * would run on another copy that lacks Calliope's changes (its Bluetooth
 * search would not list a "Calliope mini", for one). npm installs the fork
 * without its folder, which ends the same way. So this fails instead.
 */
const fs = require("node:fs");
const { createRequire } = require("node:module");
const path = require("node:path");

const WIDGET = "@calliope-edu/mini-connection-widget";
const LIBRARY = "@microbit/microbit-connection";

/**
 * What the widget needs from the library, by entry point: text that only
 * Calliope's fork has in that entry point's folder.
 */
const CALLIOPE_CHANGES = [
  { entry: "usb", text: "0x1366", what: "the USB filter for the mini 2" },
  {
    entry: "bluetooth",
    text: "Calliope mini",
    what: "the Bluetooth name of the mini",
  },
];

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

/** Whether a .js file below the folder contains the text. */
const contains = (dir, text) =>
  fs.readdirSync(dir, { withFileTypes: true }).some((entry) => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory()
      ? contains(file, text)
      : entry.name.endsWith(".js") &&
          fs.readFileSync(file, "utf8").includes(text);
  });

/**
 * What is wrong with the installed widget, or undefined.
 * @param {string} root the app's folder
 */
const widgetConnectionProblem = (root) => {
  const manifest = path.join(root, "node_modules", WIDGET, "package.json");
  if (!fs.existsSync(manifest)) {
    return `${WIDGET} is not installed.`;
  }
  // The real path: pnpm puts a package's dependencies beside it.
  const widget = fs.realpathSync(manifest);
  const { version, dependencies } = readJson(widget);
  if (!dependencies?.[LIBRARY]) {
    return `this version of ${WIDGET} (${version}) does not bring ${LIBRARY} itself.`;
  }
  const require = createRequire(widget);
  for (const { entry, text, what } of CALLIOPE_CHANGES) {
    let file;
    try {
      file = require.resolve(`${LIBRARY}/${entry}`);
    } catch {
      return `the widget's ${LIBRARY} has no "${entry}" (installed with npm instead of pnpm?).`;
    }
    if (!contains(path.dirname(file), text)) {
      return `the widget's ${LIBRARY} lacks ${what}.`;
    }
  }
  return undefined;
};

module.exports = { widgetConnectionProblem };

if (require.main === module) {
  const problem = widgetConnectionProblem(path.resolve(__dirname, ".."));
  if (problem) {
    console.error(
      [
        `check-widget-connection: ERROR: ${problem}`,
        "The app would build, but its connection widget would lack Calliope's",
        'changes (README.md, "The Calliope mini connection"). Install with pnpm',
        "and a widget version that brings its library from Calliope's fork",
        "(newer than v0.3.0).",
      ].join("\n  ")
    );
    process.exit(1);
  }
  console.log("check-widget-connection: ok");
}
