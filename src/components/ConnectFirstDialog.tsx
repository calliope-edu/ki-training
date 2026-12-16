/**
 * (c) 2024, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import {
  Button,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
} from "@chakra-ui/react";
import { ComponentProps, useCallback, useEffect, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { useCampusConnectPrompt } from "../campus-connection-hooks";
import { ConnectionStatus } from "../connect-status-hooks";
import { useConnectionStage } from "../connection-stage-hooks";
import { ConnectOptions } from "../store";
import { ButtonWithLoading } from "./ButtonWithLoading";
import ModalCloseButton from "./ModalCloseButton";

interface ConnectFirstDialogProps
  extends Omit<ComponentProps<typeof Modal>, "children"> {
  explanationTextId: string;
  onChooseConnect?: () => void;
  options?: ConnectOptions;
}

const ConnectFirstDialog = ({
  explanationTextId,
  options,
  onClose,
  onChooseConnect,
  isOpen,
  ...rest
}: ConnectFirstDialogProps) => {
  const {
    actions,
    status: connStatus,
    isDialogOpen: isConnectionDialogOpen,
  } = useConnectionStage();
  const [isWaiting, setIsWaiting] = useState<boolean>(false);
  const intl = useIntl();

  // In Campus it says how the widget holds the mini, as the live graph does.
  const { titleId, bodyId, actionId, actionAriaId, hideAction } =
    useCampusConnectPrompt(explanationTextId);

  const handleOnClose = useCallback(() => {
    setIsWaiting(false);
    onClose();
  }, [onClose]);

  const handleConnect = useCallback(async () => {
    onChooseConnect?.();
    switch (connStatus) {
      case ConnectionStatus.FailedToConnect:
      case ConnectionStatus.FailedToReconnectTwice:
      case ConnectionStatus.FailedToSelectBluetoothDevice:
      case ConnectionStatus.NotConnected: {
        // Start connection flow.
        actions.startConnect(options);
        return handleOnClose();
      }
      case ConnectionStatus.ConnectionLost:
      case ConnectionStatus.FailedToReconnect:
      case ConnectionStatus.Disconnected: {
        // Reconnect.
        await actions.reconnect();
        return handleOnClose();
      }
      case ConnectionStatus.ReconnectingAutomatically: {
        // Wait for reconnection to happen.
        setIsWaiting(true);
        return;
      }
      case ConnectionStatus.Connected: {
        // Connected whilst dialog is up.
        return handleOnClose();
      }
      case ConnectionStatus.ReconnectingExplicitly:
      case ConnectionStatus.Connecting: {
        // Impossible cases.
        return handleOnClose();
      }
    }
  }, [onChooseConnect, connStatus, actions, options, handleOnClose]);

  useEffect(() => {
    if (
      isOpen &&
      (isConnectionDialogOpen ||
        (isWaiting && connStatus === ConnectionStatus.Connected))
    ) {
      // Close dialog if connection dialog is opened, or
      // once connected after waiting.
      handleOnClose();
      return;
    }
  }, [
    connStatus,
    handleOnClose,
    isConnectionDialogOpen,
    isOpen,
    isWaiting,
    onClose,
  ]);

  return (
    <Modal
      closeOnOverlayClick={false}
      motionPreset="none"
      size="md"
      isCentered
      onClose={handleOnClose}
      isOpen={isOpen}
      {...rest}
    >
      <ModalOverlay>
        <ModalContent>
          <ModalHeader>
            <FormattedMessage id={titleId} />
          </ModalHeader>
          <ModalBody>
            <ModalCloseButton />
            <Text>
              <FormattedMessage id={bodyId} />
            </Text>
          </ModalBody>
          <ModalFooter justifyContent="flex-end">
            {hideAction ? (
              <Button variant="primary" onClick={handleOnClose}>
                <FormattedMessage id="close-action" />
              </Button>
            ) : (
              <ButtonWithLoading
                variant="primary"
                onClick={handleConnect}
                isLoading={isWaiting}
                aria-label={
                  actionId !== "connect-action"
                    ? intl.formatMessage({ id: actionAriaId })
                    : undefined
                }
              >
                <FormattedMessage id={actionId} />
              </ButtonWithLoading>
            )}
          </ModalFooter>
        </ModalContent>
      </ModalOverlay>
    </Modal>
  );
};

export default ConnectFirstDialog;
