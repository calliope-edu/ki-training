/**
 * (c) 2024, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import { StyleConfig } from "@chakra-ui/theme-tools";

const Button: StyleConfig = {
  baseStyle: {
    borderRadius: "button",
    color: "brand2.500",
  },
  variants: {
    unstyled: {
      borderRadius: "unset",
    },
    link: () => ({
      borderWidth: "0",
      color: "brand2.500",
      fontWeight: "normal",
      textDecoration: "underline",
      bg: "transparent",
    }),
    // As calliope-ui's secondary button: an ink outline (3:1 and more on any
    // light background, which the neon green is not) and a grey tint on hover.
    secondary: () => ({
      borderWidth: "2px",
      borderColor: "brand2.500",
      color: "brand2.500",
      bg: "transparent",
      _hover: {
        bg: "blackAlpha.100",
      },
      _active: {
        bg: "blackAlpha.200",
      },
    }),
    led: () => ({
      borderWidth: "2px",
      borderRadius: 5,
      borderColor: "brand2.500",
      color: "brand2.500",
      bg: "transparent",
      _hover: {
        cursor: "pointer",
        borderColor: "brand2.500",
      },
      _active: { bg: "brand2.500", borderColor: "brand2.500" },
    }),
    ghost: () => ({
      color: "black",
      bg: "transparent",
      _hover: {
        bg: "blackAlpha.50",
      },
      _active: {
        bg: "blackAlpha.100",
      },
    }),
    primary: () => ({
      color: "brand2.500",
      bg: "brand.500",
      _hover: {
        bg: "brand.100",
        _disabled: {
          bg: "brand.500",
        },
      },
      _active: {
        bg: "brand.500",
      },
    }),
    recordOutline: () => ({
      borderWidth: "1px",
      borderColor: "gray.500",
      color: "gray.500",
      bg: "transparent",
      _hover: {
        bg: "gray.50",
      },
      _active: {
        borderColor: "gray.600",
        color: "gray.600",
        bg: "gray.100",
      },
    }),
    record: () => ({
      color: "white",
      bg: "gray.900",
      _hover: {
        bg: "gray.700",
        _disabled: {
          bg: "gray.400",
        },
      },
      _active: {
        bg: "gray.700",
      },
    }),
    warning: () => ({
      borderWidth: "2px",
      borderColor: "red.500",
      color: "red.500",
      bg: "transparent",
      _hover: {
        borderColor: "red.600",
      },
      _active: {
        bg: "red.50",
        borderColor: "red.500",
      },
    }),
    toolbar: () => ({
      color: "brand2.500",
      bg: "brand.500",
      _hover: {
        bg: "brand.100",
        _disabled: {
          bg: "white",
        },
      },
      _active: {
        bg: "whiteAlpha.800",
      },
      _focusVisible: {
        boxShadow: "outlineDark",
      },
    }),
    language: () => ({
      borderWidth: "2px",
      borderColor: "gray.200",
      color: "brand2.500",
      _hover: {
        bg: "gray.100",
      },
    }),
    "secondary-disabled": () => ({
      borderWidth: "2px",
      borderColor: "brand2.500",
      color: "brand2.500",
      bg: "transparent",
      // Still a button to press (it says what is missing), so its text stays
      // readable: 4.5:1 and more.
      opacity: "0.7",
    }),
  },
};

export default Button;
