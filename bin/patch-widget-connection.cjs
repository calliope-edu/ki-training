#!/usr/bin/env node
/**
 * Applies the connection widget's patch to its copy of
 * @microbit/microbit-connection (installed as `microbit-connection-widget`).
 *
 * The connection widget (@calliope-edu/mini-connection-widget) runs on
 * @microbit/microbit-connection 1.0.0-beta.1 with Calliope fixes (J-Link
 * VID/PID, "Calliope mini" BLE name prefix, lenient board version, ...),
 * which it ships as a patch. The trainer itself uses Calliope's fork of the
 * library under the real name, so the widget's version is installed under an
 * alias, and vite.config.ts points the widget's imports at it. Run from
 * `postinstall`; does nothing when the patch is in already.
 *
 * Fails when there is nothing to patch: the app would still build, but with a
 * widget that lacks every Calliope fix (over USB it would not find a Calliope
 * mini 2, for one).
 */
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const version = "1.0.0-beta.1";
const target = "node_modules/microbit-connection-widget";
const widget = "node_modules/@calliope-edu/mini-connection-widget";
const patchFile = `${widget}/patches/@microbit__microbit-connection@${version}.patch`;
const patch = path.join(root, patchFile);

const fail = (...lines) => {
  console.error(`patch-widget-connection: ERROR: ${lines.join("\n  ")}`);
  process.exit(1);
};

for (const dir of [target, widget]) {
  if (!fs.existsSync(path.join(root, dir))) {
    fail(
      `${dir} is missing.`,
      `The connection widget needs its own patched copy of`,
      `@microbit/microbit-connection ${version} there (README.md, "The`,
      `Calliope mini connection"). If KI-Training has moved to the widget's`,
      `library, remove this script from "postinstall".`
    );
  }
}
if (!fs.existsSync(patch)) {
  fail(
    `this version of the connection widget ships no patch for`,
    `@microbit/microbit-connection ${version}.`,
    `KI-Training must first be moved to the library the widget uses. Without`,
    `the patch the app would build, but its widget would lack every Calliope`,
    `fix (README.md, "The Calliope mini connection").`,
    `Missing file: ${patchFile}`
  );
}

const git = (...args) =>
  execFileSync(
    "git",
    ["apply", `--directory=${target}`, "--unsafe-paths", ...args, patch],
    { cwd: root, stdio: "pipe" }
  );

try {
  git("--check", "--reverse");
  console.log("patch-widget-connection: already applied");
  process.exit(0);
} catch {
  // Not applied yet.
}
git();
console.log(`patch-widget-connection: patched ${target}`);
