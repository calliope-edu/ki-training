/**
 * (c) 2026, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TextWrap from "./components/TextWrap";
import { installTranslationGuard } from "./translation-guard";

/**
 * Replaces every text node the way Google Translate does.
 */
const translatePage = (root: Node) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) {
    texts.push(walker.currentNode as Text);
  }
  for (const text of texts) {
    const outer = document.createElement("font");
    const inner = document.createElement("font");
    inner.textContent = `[${text.data}]`;
    outer.appendChild(inner);
    text.replaceWith(outer);
  }
};

const ConditionalText = ({ show }: { show: boolean }) => (
  <p>
    <b>Title</b>
    {show && "text"}
  </p>
);

const SiblingBeforeText = ({ show }: { show: boolean }) => (
  <p>
    {show && <b>new</b>}
    {"text"}
  </p>
);

const WrappedText = ({ show }: { show: boolean }) => (
  <p>
    {show ? (
      <TextWrap key="a">first</TextWrap>
    ) : (
      <TextWrap key="b">second</TextWrap>
    )}
  </p>
);

describe("translation guard", () => {
  const onConflict = vi.fn<(error: Error) => void>();
  let uninstall: () => void = () => {};

  beforeEach(() => {
    onConflict.mockReset();
    // React logs the errors the unguarded cases provoke.
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    uninstall();
    uninstall = () => {};
    cleanup();
    vi.restoreAllMocks();
  });

  it("is needed: React throws without it", () => {
    const removal = render(<ConditionalText show={true} />);
    translatePage(removal.container);
    expect(() => removal.rerender(<ConditionalText show={false} />)).toThrow(
      /child/
    );

    const insertion = render(<SiblingBeforeText show={false} />);
    translatePage(insertion.container);
    expect(() => insertion.rerender(<SiblingBeforeText show={true} />)).toThrow(
      /child/
    );
  });

  it("survives removing a translated text", () => {
    uninstall = installTranslationGuard(onConflict);
    const { container, rerender } = render(<ConditionalText show={true} />);
    translatePage(container);
    rerender(<ConditionalText show={false} />);
    rerender(<ConditionalText show={true} />);

    expect(container.querySelector("b")).not.toBeNull();
    expect(onConflict).toHaveBeenCalledTimes(1);
    expect(onConflict.mock.calls[0][0].message).toContain("removeChild");
  });

  it("still shows what is inserted before a translated text", () => {
    uninstall = installTranslationGuard(onConflict);
    const { container, rerender } = render(<SiblingBeforeText show={false} />);
    translatePage(container);
    rerender(<SiblingBeforeText show={true} />);

    expect(container.querySelector("b")?.textContent).toBe("new");
    expect(onConflict).toHaveBeenCalledTimes(1);
    expect(onConflict.mock.calls[0][0].message).toContain("insertBefore");
  });

  it("leaves wrapped text to React, which replaces the translation", () => {
    uninstall = installTranslationGuard(onConflict);
    const { container, rerender } = render(<WrappedText show={true} />);
    translatePage(container);
    expect(container.textContent).toBe("[first]");
    rerender(<WrappedText show={false} />);

    expect(container.textContent).toBe("second");
    expect(onConflict).not.toHaveBeenCalled();
  });

  it("passes ordinary calls through, and their errors", () => {
    uninstall = installTranslationGuard(onConflict);
    const parent = document.createElement("div");
    const a = parent.appendChild(document.createElement("a"));
    const b = document.createElement("b");
    expect(parent.insertBefore(b, a)).toBe(b);
    expect([...parent.childNodes]).toEqual([b, a]);
    expect(parent.removeChild(b)).toBe(b);
    expect([...parent.childNodes]).toEqual([a]);
    expect(parent.insertBefore(b, null)).toBe(b);
    expect([...parent.childNodes]).toEqual([a, b]);
    expect(() => parent.removeChild(null as unknown as Node)).toThrow(
      /not of type/
    );
    expect(onConflict).not.toHaveBeenCalled();
  });

  it("installs once and uninstalls", () => {
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const original = Node.prototype.removeChild;
    uninstall = installTranslationGuard(onConflict);
    expect(installTranslationGuard(onConflict)).toBe(uninstall);
    uninstall();
    expect(Node.prototype.removeChild).toBe(original);
  });
});
