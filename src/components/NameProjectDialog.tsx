/**
 * (c) 2021, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import { Button } from "@chakra-ui/button";
import { Box, VStack } from "@chakra-ui/layout";
import {
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
} from "@chakra-ui/modal";
import {
  FormControl,
  FormErrorMessage,
  FormHelperText,
  FormLabel,
  Input,
} from "@chakra-ui/react";
import { FormEvent, RefObject, useCallback, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";
import { useProjectName } from "../hooks/project-hooks";
import { validateProjectName } from "../project-name";
import ModalCloseButton from "./ModalCloseButton";

interface NameProjectDialogProps {
  onClose: () => void;
  isOpen: boolean;
  onSave: (newName?: string) => void;
  /** The open project's name by default. */
  initialName?: string;
  headingId?: string;
  confirmId?: string;
  helperTextId?: string | null;
  finalFocusRef?: RefObject<HTMLElement>;
}

export const NameProjectDialog = ({
  onClose,
  isOpen,
  onSave,
  initialName,
  headingId = "name-project",
  confirmId = "confirm-save-action",
  helperTextId = "name-used-when",
  finalFocusRef,
}: NameProjectDialogProps) => {
  const openProjectName = useProjectName();
  const [name, setName] = useState<string>(initialName ?? openProjectName);
  const isValid = validateProjectName(name);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = useCallback(
    (e: FormEvent) => {
      // Else Enter in the name field reloads the page.
      e.preventDefault();
      if (isValid) {
        onSave(name);
      }
    },
    [isValid, name, onSave]
  );
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      initialFocusRef={inputRef}
      finalFocusRef={finalFocusRef}
    >
      <ModalOverlay>
        <ModalContent>
          <ModalHeader>
            <FormattedMessage id={headingId} />
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack>
              <Box as="form" onSubmit={handleSubmit} width="100%">
                <FormControl id="projectName" isRequired isInvalid={!isValid}>
                  <FormLabel>
                    <FormattedMessage id="name-text" />
                  </FormLabel>
                  <Input
                    ref={inputRef}
                    onFocus={(e) => e.currentTarget.select()}
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.currentTarget.value)}
                  ></Input>
                  {helperTextId && (
                    <FormHelperText color="gray.700">
                      <FormattedMessage id={helperTextId} />
                    </FormHelperText>
                  )}
                  {!isValid && (
                    <FormErrorMessage>
                      <FormattedMessage id="project-name-not-empty" />
                    </FormErrorMessage>
                  )}
                </FormControl>
              </Box>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button onClick={onClose}>
              <FormattedMessage id="cancel-action" />
            </Button>
            <Button
              variant="primary"
              onClick={handleSubmit}
              ml={3}
              isDisabled={!isValid}
            >
              <FormattedMessage id={confirmId} />
            </Button>
          </ModalFooter>
        </ModalContent>
      </ModalOverlay>
    </Modal>
  );
};
