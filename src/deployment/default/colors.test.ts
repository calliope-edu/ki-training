/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import colors from "./colors";

const src = path.resolve(__dirname, "../..");
const palettes = colors as unknown as Record<string, Record<string, unknown>>;

/** Every "palette.shade" in the source, with the file it is in. */
const usedShades = () =>
  fs
    .readdirSync(src, { recursive: true, encoding: "utf-8" })
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .flatMap((file) =>
      [
        ...fs
          .readFileSync(path.join(src, file), "utf-8")
          .matchAll(/["'`]([a-zA-Z0-9]+)\.(\d+)["'`]/g),
      ]
        .filter(([, palette]) => palette in palettes)
        .map(([, palette, shade]) => ({ file, palette, shade }))
    );

describe("colors", () => {
  // Chakra passes an unknown shade on as invalid CSS without a word. Code taken
  // over from upstream uses shades of its brand colors that Calliope lacks.
  it("has every shade the source uses", () => {
    const used = usedShades();
    expect(used.length).toBeGreaterThan(0);
    expect(
      used
        .filter(({ palette, shade }) => !(shade in palettes[palette]))
        .map(({ file, palette, shade }) => `${file}: ${palette}.${shade}`)
    ).toEqual([]);
  });
});
