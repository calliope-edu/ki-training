/**
 * (c) 2023, Center for Computational Thinking and Design at Aarhus University and contributors
 * Modifications (c) 2024, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import {
  BoxProps,
  Button,
  HStack,
  Icon,
  Image,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useCallback } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { useCampusConnectPrompt } from "../campus-connection-hooks";
import { ConnectionStatus } from "../connect-status-hooks";
import { useConnectionStage } from "../connection-stage-hooks";
import { isCampusMode } from "../device/campus-host";
import microbitImage from "../images/stylised-microbit-black.svg";
import { keyboardShortcuts, useShortcut } from "../keyboard-shortcut-hooks";
import { useLogging } from "../logging/logging-hooks";
import { TrainModelDialogStage } from "../model";
import { useStore } from "../store";
import { tourElClassname } from "../tours";
import AlertIcon from "./AlertIcon";
import InfoToolTip from "./InfoToolTip";
import LiveGraph from "./LiveGraph";
import PredictedAction from "./PredictedAction";

interface LiveGraphPanelProps {
  showPredictedAction?: boolean;
  disconnectedTextId: string;
}

export const predictedActionDisplayWidth = 180;

const LiveGraphPanel = ({
  showPredictedAction,
  disconnectedTextId,
}: LiveGraphPanelProps) => {
  const { actions, status, isConnected } = useConnectionStage();
  // Training runs on the main thread: the graph stands still meanwhile,
  // already from its help dialog on.
  const isTraining = useStore(
    (s) =>
      s.trainModelDialogStage === TrainModelDialogStage.Help ||
      s.trainModelDialogStage === TrainModelDialogStage.TrainingInProgress
  );
  const logging = useLogging();
  const isReconnecting =
    status === ConnectionStatus.ReconnectingAutomatically ||
    status === ConnectionStatus.ReconnectingExplicitly;

  const isDisconnected =
    !isConnected && !isReconnecting && status !== ConnectionStatus.Connecting;

  // In Campus its connection widget holds the link (and ends it), so the
  // trainer says how the mini is connected there instead of "not connected".
  const isCampus = isCampusMode();
  const {
    titleId: disconnectedTitleId,
    bodyId: disconnectedBodyId,
    actionId,
    actionAriaId,
    hideAction: campusBleOnly,
  } = useCampusConnectPrompt(disconnectedTextId);

  const handleConnectOrReconnect = useCallback(() => {
    if (
      status === ConnectionStatus.NotConnected ||
      status === ConnectionStatus.Connecting ||
      status === ConnectionStatus.FailedToConnect ||
      status === ConnectionStatus.FailedToReconnectTwice ||
      status === ConnectionStatus.FailedToSelectBluetoothDevice
    ) {
      actions.startConnect();
    } else {
      logging.event({
        type: "reconnect-user",
      });
      void actions.reconnect();
    }
  }, [status, actions, logging]);
  useShortcut(keyboardShortcuts.connect, handleConnectOrReconnect, {
    enabled: isDisconnected && !campusBleOnly,
  });
  const handleDisconnect = useCallback(() => {
    logging.event({
      type: "disconnect-user",
    });
    void actions.disconnect();
  }, [actions, logging]);
  useShortcut(keyboardShortcuts.disconnect, handleDisconnect, {
    enabled: isConnected && !isCampus,
  });
  const intl = useIntl();
  return (
    <HStack
      role="region"
      aria-label={intl.formatMessage({ id: "data-connection-region" })}
      position="relative"
      isolation="isolate"
      h={160}
      width="100%"
      bgColor="white"
      className={tourElClassname.liveGraph}
    >
      {isDisconnected && (
        <HStack
          position="absolute"
          w="100%"
          h="100%"
          gap={10}
          justifyContent="center"
          zIndex={2}
        >
          <MicrobitWarningIllustration
            display={{ base: "none", sm: "block" }}
          />
          <VStack gap={3} alignItems="self-start">
            <Text fontWeight="bold">
              <FormattedMessage id={disconnectedTitleId} />
            </Text>
            <Text>
              <FormattedMessage id={disconnectedBodyId} />
            </Text>
            {!campusBleOnly && (
              <Button
                variant="primary"
                onClick={handleConnectOrReconnect}
                aria-label={intl.formatMessage({ id: actionAriaId })}
              >
                <FormattedMessage id={actionId} />
              </Button>
            )}
          </VStack>
        </HStack>
      )}
      <HStack
        // Faded behind the "not connected" note: out of the tab order and the
        // accessibility tree, too. React 18 does not know the attribute.
        {...(isDisconnected ? { inert: "" } : {})}
        pointerEvents={isDisconnected ? "none" : undefined}
        opacity={isDisconnected ? 0.2 : undefined}
      >
        <HStack
          position="absolute"
          zIndex={1}
          top={0}
          left={0}
          right={0}
          px={5}
          py={2.5}
          w={`calc(100% - ${
            showPredictedAction ? `${predictedActionDisplayWidth}px` : "0"
          })`}
        >
          <HStack gap={4}>
            <HStack gap={2}>
              <Text fontWeight="bold">
                <FormattedMessage id="live-data-graph" />
              </Text>
              <InfoToolTip
                titleId="live-graph"
                descriptionId="live-graph-tooltip"
                isDisabled={isDisconnected}
              />
            </HStack>
            {isConnected && !isCampus && (
              <Button
                backgroundColor="white"
                variant="secondary"
                size="xs"
                onClick={handleDisconnect}
              >
                <FormattedMessage id="disconnect-action" />
              </Button>
            )}
            {isReconnecting && (
              <Text bg="white" fontWeight="bold">
                <FormattedMessage id="reconnecting" />
              </Text>
            )}
          </HStack>
        </HStack>
        <HStack position="absolute" width="100%" height="100%" spacing={0}>
          <LiveGraph paused={isTraining} />
          {showPredictedAction && <PredictedAction />}
        </HStack>
      </HStack>
    </HStack>
  );
};

const MicrobitWarningIllustration = (props: BoxProps) => (
  <HStack position="relative" aria-hidden {...props}>
    <Image src={microbitImage} objectFit="contain" boxSize="120px" bottom={0} />
    <Icon
      as={AlertIcon}
      position="absolute"
      top={-1}
      fill="#ffde21"
      right={-5}
      boxSize="55px"
    />
  </HStack>
);

export default LiveGraphPanel;
