/**
 * (c) 2024, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import { useSettings } from "../store";
import { IntlProvider, MessageFormatElement } from "react-intl";
import { ReactNode, useEffect, useState } from "react";
import { retryAsyncLoad } from "./chunk-util";
import { allLanguages } from "../settings";
import { flags } from "../flags";

/**
 * The language the UI is shown in for a language setting: English for the
 * languages only MakeCode supports.
 */
const getUiLanguage = (languageId: string): string => {
  const language = allLanguages.find(
    (l) => l.id.toLowerCase() === languageId.toLowerCase()
  );
  const isSupported =
    (flags.translationPreview && language?.ui === "preview") ||
    language?.ui === true;
  return isSupported ? language.id : "en";
};

const loadMessages = async (uiLanguage: string): Promise<Messages> =>
  // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
  (await import(`./ui.${uiLanguage.toLowerCase()}.json`)).default as Messages;

type Messages = Record<string, string> | Record<string, MessageFormatElement[]>;

interface TranslationProviderProps {
  children: ReactNode;
}

/**
 * Provides translation support to the app via react-intl.
 */
const TranslationProvider = ({ children }: TranslationProviderProps) => {
  const [{ languageId }] = useSettings();
  // If the messages are for a different language (or missing) then reload them
  const [messages, setMessages] = useState<Messages | undefined>();
  useEffect(() => {
    const load = async () => {
      const uiLanguage = getUiLanguage(languageId);
      setMessages(await retryAsyncLoad(() => loadMessages(uiLanguage)));
      // Browsers offer to translate pages that declare another language than
      // the user's, and screen readers pick their voice by it.
      document.documentElement.lang = uiLanguage;
    };
    void load();
  }, [languageId]);
  return messages ? (
    <IntlProvider locale={languageId} defaultLocale="en" messages={messages}>
      {children}
    </IntlProvider>
  ) : null;
};

export default TranslationProvider;
