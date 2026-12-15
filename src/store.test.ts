/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */
import { beforeEach, describe, expect, it } from "vitest";
import { ActionData, RecordingData } from "./model";
import {
  buildDataWindowForDuration,
  currentDataWindow,
  getDataWindowFromActions,
  getProjectWithCurrentFiles,
  useStore,
} from "./store";

const recording = (samples: number, duration?: number): RecordingData => {
  const values = Array(samples).fill(0) as number[];
  return {
    ID: Math.random(),
    data: { x: values, y: values, z: values },
    ...(duration === undefined ? {} : { duration }),
  };
};

const action = (recordings: RecordingData[]): ActionData => ({
  ID: Math.random(),
  name: "a",
  icon: "Heart",
  recordings,
});

describe("getDataWindowFromActions", () => {
  it("uses the length set in the settings without recordings", () => {
    expect(getDataWindowFromActions([action([])], 1500)).toEqual(
      buildDataWindowForDuration(1500)
    );
  });

  it("uses the length saved with the recordings", () => {
    expect(
      getDataWindowFromActions([action([recording(100, 2000)])], 990)
    ).toEqual(buildDataWindowForDuration(2000));
  });

  it("guesses from the sample count for recordings without a length", () => {
    expect(getDataWindowFromActions([action([recording(49)])], 2000)).toEqual(
      currentDataWindow
    );
    expect(
      getDataWindowFromActions([action([recording(90)])], 990)
        .deviceSamplesPeriod
    ).toBe(25);
  });

  it("ignores a saved length out of range", () => {
    expect(
      getDataWindowFromActions([action([recording(49, 99999)])], 2000)
    ).toEqual(currentDataWindow);
  });
});

describe("recording length in the store", () => {
  beforeEach(() => {
    useStore.getState().newSession();
  });

  const addRecording = () => {
    const { actions, addActionRecordings } = useStore.getState();
    addActionRecordings(actions[0].ID, [recording(100)]);
  };

  it("saves the length with each recording", () => {
    useStore.getState().setSettings({ recordingDuration: 2000 });
    useStore.getState().addNewAction();
    addRecording();
    const [rec] = useStore.getState().actions[0].recordings;
    expect(rec.duration).toBe(2000);
  });

  it("keeps the length when the saved project is opened again", () => {
    useStore.getState().setSettings({ recordingDuration: 2000 });
    useStore.getState().addNewAction();
    addRecording();
    const saved = getProjectWithCurrentFiles();

    useStore.getState().newSession();
    expect(useStore.getState().dataWindow.duration).toBe(990);
    useStore.getState().loadProject(saved, "saved");
    expect(useStore.getState().dataWindow).toEqual(
      buildDataWindowForDuration(2000)
    );
  });

  it("keeps the length while there are recordings", () => {
    useStore.getState().setSettings({ recordingDuration: 2000 });
    useStore.getState().addNewAction();
    addRecording();
    useStore.getState().setSettings({ recordingDuration: 1000 });
    expect(useStore.getState().dataWindow.duration).toBe(2000);

    const { actions, deleteActionRecording } = useStore.getState();
    deleteActionRecording(actions[0].ID, 0);
    expect(useStore.getState().dataWindow.duration).toBe(1000);
  });
});
