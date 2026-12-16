/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */
import { ChakraProvider } from "@chakra-ui/react";
import { cleanup, render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import ActionCertaintyCard from "./ActionCertaintyCard";

const renderSlider = (disabled: boolean) => {
  render(
    <IntlProvider locale="en" onError={() => {}}>
      <ChakraProvider>
        <ActionCertaintyCard
          actionId={1}
          actionName="wave"
          requiredConfidence={0.57}
          onThresholdChange={() => {}}
          disabled={disabled}
        />
      </ChakraProvider>
    </IntlProvider>
  );
  return screen.getByRole("slider");
};

describe("ActionCertaintyCard threshold slider", () => {
  beforeAll(() => {
    // Not in jsdom; the slider measures its thumb.
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
  });

  afterEach(cleanup);

  it("announces a percentage", () => {
    const slider = renderSlider(false);
    expect(slider.getAttribute("aria-valuetext")).toBe("57%");
    expect(slider.tabIndex).toBe(0);
  });

  it("is out of the tab order while disabled", () => {
    expect(renderSlider(true).tabIndex).toBe(-1);
  });
});
