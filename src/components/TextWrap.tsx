/**
 * (c) 2026, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import { ReactNode } from "react";

interface TextWrapProps {
  children?: ReactNode;
  /**
   * `span` (the default) is valid anywhere text is; use `div` where the
   * content is usually block-level.
   */
  as?: "span" | "div";
}

/**
 * An element around text that React may remove, or insert a sibling before.
 *
 * Page translators replace text nodes with their own elements. React still
 * holds the originals and throws `NotFoundError` when it removes one or
 * inserts before one. With this around the text, React works on this element
 * instead, which the translator leaves in place. Give it a `key` where the
 * text itself changes, so the new text replaces the translated one.
 *
 * `display: contents` lays the children out as if unwrapped.
 *
 * See also translation-guard.ts, which catches what isn't wrapped.
 */
const TextWrap = ({ children, as: Element = "span" }: TextWrapProps) => (
  <Element style={{ display: "contents" }}>{children}</Element>
);

export default TextWrap;
