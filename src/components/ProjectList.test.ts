/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */
import { createIntl } from "react-intl";
import { describe, expect, it } from "vitest";
import { formatModified } from "./ProjectList";

describe("formatModified", () => {
  const now = new Date(2026, 11, 16, 9, 0);
  const format = (locale: string, ...date: [number, number, number]) =>
    formatModified(
      createIntl({ locale }),
      new Date(...date, 8, 42).getTime(),
      now
    );

  it("tells the day as short as it can", () => {
    expect(format("en", 2026, 11, 16)).toMatch(/^Today, 8:42\sAM$/);
    expect(format("en", 2026, 11, 15)).toBe("Yesterday");
    expect(format("en", 2026, 11, 8)).toBe("Dec 8");
    expect(format("en", 2025, 11, 8)).toBe("Dec 8, 2025");
  });

  it("follows the language", () => {
    expect(format("de", 2026, 11, 16)).toBe("Heute, 08:42");
    expect(format("de", 2026, 11, 8)).toBe("8. Dez.");
  });
});
