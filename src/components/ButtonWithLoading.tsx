import { Button, ButtonProps, forwardRef } from "@chakra-ui/react";
import { flags } from "../flags";
import TextWrap from "./TextWrap";

export const ButtonWithLoading = forwardRef<ButtonProps, "button">(
  function ButtonWithLoading({ isLoading, children, ...props }, ref) {
    return (
      <Button
        ref={ref}
        {...props}
        // Workaround to avoid error caused by DOM changes when doing in-context translations.
        isLoading={isLoading && !flags.translate}
        disabled={isLoading}
      >
        {/* Chakra's button removes its content while loading. */}
        <TextWrap>{children}</TextWrap>
      </Button>
    );
  }
);
