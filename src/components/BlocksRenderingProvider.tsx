/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */
import { MakeCodeRenderBlocksProvider } from "@microbit/makecode-embed/react";
import { ReactNode, useEffect } from "react";

interface BlocksRenderingProviderProps {
  lang: string;
  children: ReactNode;
}

/**
 * MakeCode draws the blocks in an invisible iframe at the end of the body.
 * Keeps it out of the tab order: it would be a stop without a name, and from
 * it Chrome tabs on into the hidden MakeCode editor.
 */
const BlocksRenderingProvider = ({
  lang,
  children,
}: BlocksRenderingProviderProps) => {
  // Runs after the provider's own effect, which adds the iframe.
  useEffect(() => {
    document
      .querySelectorAll('body > iframe[src*="render=1"]')
      .forEach((iframe) => iframe.setAttribute("inert", ""));
  }, [lang]);
  return (
    <MakeCodeRenderBlocksProvider key={lang} lang={lang}>
      {children}
    </MakeCodeRenderBlocksProvider>
  );
};

export default BlocksRenderingProvider;
