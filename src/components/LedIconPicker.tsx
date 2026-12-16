/**
 * (c) 2024, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import {
  Center,
  Grid,
  HStack,
  IconButton,
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Portal,
  VisuallyHidden,
} from "@chakra-ui/react";
import { memo, useCallback } from "react";
import { RiArrowDropDownFill } from "react-icons/ri";
import { useIntl } from "react-intl";
import { LedIconType, MakeCodeIcon, makecodeIcons } from "../utils/icons";
import LedIconSvg from "./icons/LedIconSvg";

interface LedIconPicker {
  actionName: string;
  icon: LedIconType;
  onIconSelected: (icon: MakeCodeIcon) => void;
}

const LedIconPicker = ({ actionName, icon, onIconSelected }: LedIconPicker) => {
  const intl = useIntl();
  const handleClick = useCallback(
    (icon: MakeCodeIcon, callback: () => void) => {
      onIconSelected(icon);
      callback();
    },
    [onIconSelected]
  );

  return (
    <Popover placement="right-start" isLazy lazyBehavior="keepMounted">
      {({ onClose }) => (
        <>
          <VisuallyHidden>
            {/* The button's label hides the icon in it from screen readers. */}
            <LedIconSvg icon={icon} />
          </VisuallyHidden>
          <PopoverTrigger>
            <HStack
              as="button"
              type="button"
              data-group
              borderRadius="md"
              _focusVisible={{ boxShadow: "outline", outline: "none" }}
              aria-label={
                actionName
                  ? intl.formatMessage(
                      { id: "select-icon-action-aria" },
                      { action: actionName }
                    )
                  : intl.formatMessage({
                      id: "select-icon-action-untitled-aria",
                    })
              }
            >
              <LedIconSvg icon={icon} />
              <Center
                boxSize={8}
                borderRadius="md"
                color="blackAlpha.700"
                _groupHover={{ bg: "gray.100" }}
              >
                <RiArrowDropDownFill size={32} />
              </Center>
            </HStack>
          </PopoverTrigger>
          <Portal>
            <PopoverContent w="100%" height="300px" overflowY="auto">
              <PopoverArrow />
              <PopoverBody p={4}>
                <Grid templateColumns="repeat(4, 1fr)" gap={4}>
                  {Object.keys(makecodeIcons).map((icon, idx) => (
                    <IconButton
                      key={idx}
                      aria-label={intl.formatMessage(
                        { id: "select-icon-option-action-aria" },
                        {
                          iconName: intl.formatMessage({
                            id: `led-icon-option-${icon.toLowerCase()}`,
                          }),
                        }
                      )}
                      onClick={() => handleClick(icon as MakeCodeIcon, onClose)}
                      variant="unstyled"
                      h={20}
                      w={20}
                      icon={<LedIconSvg icon={icon as MakeCodeIcon} />}
                    />
                  ))}
                </Grid>
              </PopoverBody>
            </PopoverContent>
          </Portal>
        </>
      )}
    </Popover>
  );
};

export default memo(LedIconPicker);
