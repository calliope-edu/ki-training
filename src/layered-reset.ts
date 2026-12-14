/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 *
 * Chakra's reset and the `*` rules of its global styles live in the cascade
 * layer `chakra-reset` (chakra-reset.css), so they no longer beat the layered
 * styles of calliope-ui (the connection widget). The provider renders the
 * reset with `resetCSS={false}` off; this takes the `*` rules out of the
 * theme's global styles, which Chakra would inject unlayered.
 */
import "./chakra-reset.css";

/** Global style keys chakra-reset.css sets in the layer instead. */
const LAYERED_GLOBAL_KEYS = ["*::placeholder", "*, *::before, &::after"];

type GlobalStyles = Record<string, unknown>;
type GlobalStyle =
  | GlobalStyles
  | ((props: Record<string, unknown>) => GlobalStyles)
  | undefined;

type Theme = { styles?: { global?: GlobalStyle } & Record<string, unknown> };

export const withLayeredReset = <T extends object>(theme: T): T => {
  const { styles } = theme as Theme;
  const global = styles?.global;
  return {
    ...theme,
    styles: {
      ...styles,
      global: (props: Record<string, unknown>) => {
        const styles = {
          ...(typeof global === "function" ? global(props) : global),
        };
        for (const key of LAYERED_GLOBAL_KEYS) {
          delete styles[key];
        }
        return styles;
      },
    },
  };
};
