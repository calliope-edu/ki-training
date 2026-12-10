/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 *
 * Campus mode: the trainer's connection follows Campus' connection widget
 * (see device/campus-host.ts). A mini connected in the widget is picked up
 * without a click when it runs the ML data program (over USB or Bluetooth), a
 * link the widget loses ends the trainer's connection quietly, and the
 * trainer shows how the mini is connected (USB, Bluetooth).
 */
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { ConnectionStatus } from "./connect-status-hooks";
import { useConnectionStage } from "./connection-stage-hooks";
import {
  CampusStatus,
  disconnectedCampusStatus,
  getCampusHost,
  isCampusMode,
} from "./device/campus-host";
import {
  campusDataTransport,
  getCampusConnection,
} from "./device/campusConnection";

/**
 * The trainer's device connection in Campus mode: the ML data program over
 * USB or Bluetooth, whichever link Campus holds (device/campusConnection.ts).
 */
export const getCampusDevice = getCampusConnection;

/** Whether Campus holds a link the trainer can read motion data over. */
const hasDataLink = (status: CampusStatus) =>
  campusDataTransport(status) !== null;

/** Campus' connection status as it last reported it (disconnected outside Campus). */
export const useCampusStatus = (): CampusStatus => {
  const subscribe = useCallback(
    (onChange: () => void) =>
      isCampusMode() ? getCampusHost().addStatusListener(onChange) : () => {},
    []
  );
  const getSnapshot = useCallback(
    () => (isCampusMode() ? getCampusHost().status : disconnectedCampusStatus),
    []
  );
  return useSyncExternalStore(subscribe, getSnapshot);
};

// Trainer states from which a link the widget holds is picked up. Not
// Disconnected (the user ended it in the trainer) nor anything in progress.
const followable = new Set<ConnectionStatus>([
  ConnectionStatus.NotConnected,
  ConnectionStatus.FailedToConnect,
  ConnectionStatus.FailedToReconnect,
  ConnectionStatus.FailedToReconnectTwice,
  ConnectionStatus.FailedToSelectBluetoothDevice,
  ConnectionStatus.ConnectionLost,
]);

export interface CampusConnectPrompt {
  titleId: string;
  bodyId: string;
  actionId: string;
  actionAriaId: string;
  /** No action: the mini is on Bluetooth only, where Campus transfers no program. */
  hideAction: boolean;
}

/**
 * What the live graph and the "connect first" dialog say while the trainer
 * reads no data, and what their button does. Outside Campus and without a
 * mini in Campus: "not connected", with `notConnectedBodyId` and "Connect".
 * In Campus a mini the widget holds is not "not connected": the action
 * transfers the ML data program instead, which Campus does over USB only
 * (over Bluetooth in its debug mode alone), so a mini on Bluetooth only gets
 * a hint to plug in the cable, not the action. A mini 2 on USB only to
 * transfer programs (`usbFlashOnly`) first needs its serial line, the data
 * connection: the action connects that (and transfers the program only if it
 * does not run).
 */
export const useCampusConnectPrompt = (
  notConnectedBodyId: string
): CampusConnectPrompt => {
  const campus = useCampusStatus();
  const notConnected: CampusConnectPrompt = {
    titleId: "microbit-not-connected",
    bodyId: notConnectedBodyId,
    actionId: "connect-action",
    actionAriaId: "connect-action-aria",
    hideAction: false,
  };
  if (!isCampusMode()) {
    return notConnected;
  }
  const usb = campus.usb === "connected";
  const transfer = {
    actionId: "campus-transfer-program-action",
    actionAriaId: "campus-transfer-program-action-aria",
    hideAction: false,
  };
  if (campus.ble === "connected") {
    return usb
      ? {
          titleId: "campus-microbit-ble-connected",
          bodyId: "campus-connect-needs-program",
          ...transfer,
        }
      : {
          ...notConnected,
          titleId: "campus-microbit-ble-connected",
          bodyId: "campus-connect-needs-usb",
          hideAction: true,
        };
  }
  if (usb && campus.usbFlashOnly) {
    return {
      titleId: "campus-microbit-usb-connected",
      bodyId: "campus-connect-needs-serial",
      actionId: "campus-connect-serial-action",
      actionAriaId: "campus-connect-serial-action-aria",
      hideAction: false,
    };
  }
  if (usb) {
    return {
      titleId: "campus-microbit-usb-connected",
      bodyId: "campus-connect-needs-program",
      ...transfer,
    };
  }
  return notConnected;
};

/** Keeps the trainer's connection in step with Campus' widget. Campus mode only. */
export const useCampusConnectionSync = () => {
  const { status, actions } = useConnectionStage();
  const campus = useCampusStatus();
  // One look per link: whether the mini runs the ML data program.
  // Looked at again after the link comes back or a program was transferred.
  const lookedRef = useRef(false);

  useEffect(() => {
    if (campus.flashing) {
      lookedRef.current = false;
      return;
    }
    if (!hasDataLink(campus)) {
      lookedRef.current = false;
      if (status === ConnectionStatus.Connected) {
        // The widget lost or ended the link: no "connection lost" dialog,
        // the live graph just shows the mini is not connected.
        void actions.disconnectInputMicrobit();
      }
      return;
    }
    if (!lookedRef.current && followable.has(status)) {
      lookedRef.current = true;
      actions.followCampusConnection();
      void getCampusDevice().follow();
    }
  }, [actions, campus, status]);
};
