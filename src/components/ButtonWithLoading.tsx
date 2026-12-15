import { Button, ButtonProps } from "@chakra-ui/react";
import { flags } from "../flags";
import TextWrap from "./TextWrap";

export const ButtonWithLoading = ({
  isLoading,
  children,
  ...props
}: ButtonProps) => {
  return (
    <Button
      {...props}
      // Workaround to avoid error caused by DOM changes when doing in-context translations.
      isLoading={isLoading && !flags.translate}
      disabled={isLoading}
    >
      {/* Chakra's button removes its content while loading. */}
      <TextWrap>{children}</TextWrap>
    </Button>
  );
};
