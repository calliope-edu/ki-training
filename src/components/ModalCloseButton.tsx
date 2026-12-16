/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */
import {
  CloseButtonProps,
  ModalCloseButton as ChakraModalCloseButton,
} from "@chakra-ui/react";
import { useIntl } from "react-intl";

/** Chakra's, which is announced as "Close" in every language. */
const ModalCloseButton = (props: CloseButtonProps) => {
  const intl = useIntl();
  return (
    <ChakraModalCloseButton
      aria-label={intl.formatMessage({ id: "close-action" })}
      {...props}
    />
  );
};

export default ModalCloseButton;
