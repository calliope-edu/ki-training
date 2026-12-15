/**
 * (c) 2026, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FormattedMessage } from "react-intl";
import { useStore } from "../store";
import TranslationProvider from "./TranslationProvider";

describe("TranslationProvider", () => {
  afterEach(cleanup);

  it("keeps the document's language in step with the language shown", async () => {
    const setLanguage = (id: string) =>
      act(() => useStore.getState().setLanguage(id));
    setLanguage("de");
    const { container } = render(
      <TranslationProvider>
        <FormattedMessage id="close-action" />
      </TranslationProvider>
    );
    const expectShown = (text: string, lang: string) =>
      waitFor(() => {
        expect(container.textContent).toBe(text);
        expect(document.documentElement.lang).toBe(lang);
      });
    await expectShown("Schließen", "de");

    setLanguage("pt-BR");
    await expectShown("Fechar", "pt-BR");

    // Only MakeCode supports Italian, so the UI is in English.
    setLanguage("it");
    await expectShown("Close", "en");
  });
});
