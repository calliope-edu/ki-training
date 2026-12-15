/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */
import { ChakraProvider } from "@chakra-ui/react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCampusRoomState } from "../campus-room-state";
import { TrainModelDialogStage } from "../model";
import { useStore } from "../store";
import DataSamplesTable from "./DataSamplesTable";
import { RecordingDialogProps } from "./RecordingDialog";

type ButtonListener = (e: { state: number }) => void;

const device = vi.hoisted(() => ({
  listeners: new Set<ButtonListener>(),
  isDialogOpen: false,
}));

vi.mock("../connect-actions-hooks", () => {
  const connection = {
    addButtonListener: (_: string, l: ButtonListener) =>
      device.listeners.add(l),
    removeButtonListener: (_: string, l: ButtonListener) =>
      device.listeners.delete(l),
  };
  return { useConnectActions: () => connection };
});
vi.mock("../connection-stage-hooks", () => ({
  useConnectionStage: () => ({
    actions: {},
    isConnected: true,
    isDialogOpen: device.isDialogOpen,
  }),
}));
// The rows and the menu play no part in button B.
vi.mock("./DataSamplesTableRow", () => ({
  default: ({ onRecord }: { onRecord: (options: object) => void }) => (
    <button
      onClick={() =>
        onRecord({ recordingsToCapture: 10, continuousRecording: true })
      }
    >
      Record 10
    </button>
  ),
}));
vi.mock("./HeadingGrid", () => ({ default: () => null }));
vi.mock("./RecordingDialog", () => ({
  default: ({ isOpen, recordingOptions }: RecordingDialogProps) =>
    isOpen ? (
      <div data-testid="recording">{JSON.stringify(recordingOptions)}</div>
    ) : null,
}));

const pressB = () =>
  act(() => {
    // Pressed, then released.
    [1, 0].forEach((state) => device.listeners.forEach((l) => l({ state })));
  });

const recordingOptions = (): unknown => {
  const dialog = screen.queryByTestId("recording");
  return dialog ? JSON.parse(dialog.textContent!) : undefined;
};

const oneSample = { recordingsToCapture: 1, continuousRecording: false };

const renderTable = () =>
  render(
    <IntlProvider locale="en" onError={() => {}}>
      <ChakraProvider>
        <MemoryRouter>
          <DataSamplesTable
            selectedActionIdx={0}
            setSelectedActionIdx={() => {}}
          />
        </MemoryRouter>
      </ChakraProvider>
    </IntlProvider>
  );

describe("DataSamplesTable button B", () => {
  beforeEach(() => {
    device.isDialogOpen = false;
    useStore.getState().newSession();
    useStore.getState().addNewAction();
    const { actions, setActionName } = useStore.getState();
    setActionName(actions[0].ID, "wave");
  });

  afterEach(() => {
    cleanup();
    useStore.getState().closeDialog();
    useStore.getState().closeTrainModelDialogs();
    useStore.setState({ tourState: undefined });
    useCampusRoomState.setState({ readonly: false });
  });

  it("records one sample", () => {
    renderTable();
    pressB();
    expect(recordingOptions()).toEqual(oneSample);
  });

  it("records one sample after recording ten", () => {
    renderTable();
    act(() => screen.getByText("Record 10").click());
    expect(recordingOptions()).toEqual({
      recordingsToCapture: 10,
      continuousRecording: true,
    });
    // Does not cut the running recording short.
    pressB();
    expect(recordingOptions()).toMatchObject({ recordingsToCapture: 10 });

    act(() => useStore.getState().closeDialog());
    pressB();
    expect(recordingOptions()).toEqual(oneSample);
  });

  it("does nothing for an action without a name or recordings", () => {
    const { actions, setActionName, addActionRecordings } = useStore.getState();
    setActionName(actions[0].ID, "");
    renderTable();
    pressB();
    expect(recordingOptions()).toBeUndefined();

    act(() =>
      addActionRecordings(actions[0].ID, [
        { ID: 1, data: { x: [0], y: [0], z: [0] } },
      ])
    );
    pressB();
    expect(recordingOptions()).toEqual(oneSample);
  });

  it.each([
    ["settings", () => useStore.getState().settingsDialogOnOpen()],
    ["project name", () => useStore.getState().nameProjectDialogOnOpen()],
    [
      "training",
      () =>
        useStore.setState({
          trainModelDialogStage: TrainModelDialogStage.Help,
        }),
    ],
    ["tour", () => useStore.getState().tourStart({ name: "Connect" }, true)],
    ["connection", () => (device.isDialogOpen = true)],
  ])("does nothing behind an open dialog: %s", (_, open) => {
    open();
    renderTable();
    pressB();
    expect(recordingOptions()).toBeUndefined();
  });

  it("does nothing in a read-only project", () => {
    useCampusRoomState.setState({ readonly: true });
    renderTable();
    pressB();
    expect(recordingOptions()).toBeUndefined();
  });
});
