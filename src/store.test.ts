/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */
import { MakeCodeProject } from "@microbit/makecode-embed/react";
import * as tf from "@tensorflow/tfjs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { filenames } from "./makecode/utils";
import { mlSettings } from "./mlConfig";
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

const projectText = (name: string): string =>
  useStore.getState().project.text![name];

const projectMetadata = (): unknown =>
  JSON.parse(projectText(filenames.metadata));

describe("project files in the store", () => {
  beforeEach(() => {
    useStore.getState().newSession();
  });

  it("puts new recordings into the project", () => {
    useStore.getState().addNewAction();
    useStore.setState({ appEditNeedsFlushToEditor: false });
    const { actions, addActionRecordings } = useStore.getState();
    addActionRecordings(actions[0].ID, [recording(50)]);

    const dataset = JSON.parse(projectText(filenames.datasetJson)) as {
      data: ActionData[];
    };
    expect(dataset.data).toEqual(useStore.getState().actions);
    expect(dataset.data[0].recordings).toHaveLength(1);
    // MakeCode, which writes the hex, gets the change before the next save.
    expect(useStore.getState().checkIfProjectNeedsFlush()).toBe(true);
  });

  it("keeps the user's program when recording", () => {
    useStore.getState().addNewAction();
    const { project, actions, addActionRecordings } = useStore.getState();
    const program = "basic.showNumber(1)\n";
    useStore.setState({
      projectEdited: true,
      project: {
        ...project,
        text: { ...project.text, [filenames.mainTs]: program },
      },
    });
    addActionRecordings(actions[0].ID, [recording(50)]);
    expect(projectText(filenames.mainTs)).toBe(program);
  });

  it("marks the project as edited once it is opened in MakeCode", () => {
    expect(projectMetadata()).toEqual({ projectEdited: false });
    useStore.setState({ appEditNeedsFlushToEditor: false });
    useStore.getState().setProjectEdited();
    expect(useStore.getState().projectEdited).toBe(true);
    expect(projectMetadata()).toEqual({ projectEdited: true });
    expect(useStore.getState().checkIfProjectNeedsFlush()).toBe(true);

    useStore.getState().resetProject();
    expect(useStore.getState().projectEdited).toBe(false);
    expect(projectMetadata()).toEqual({ projectEdited: false });
  });
});

describe("loading a hex", () => {
  // What the model learns does not matter here.
  const { numEpochs } = mlSettings;
  beforeAll(() => {
    mlSettings.numEpochs = 1;
  });
  afterAll(() => {
    mlSettings.numEpochs = numEpochs;
  });

  const recordings = [recording(50), recording(50), recording(50)];
  const actions = ["wave", "still"].map((name) => ({
    ...action(recordings),
    name,
  }));

  /** The project as MakeCode hands it over after reading it from a hex. */
  const loadHex = (text: Record<string, string | undefined>) => {
    useStore.getState().newSession();
    useStore.getState().loadDataset(actions);
    const { project } = useStore.getState();
    const loaded = {
      header: { ...project.header!, id: "from-hex" },
      text: { ...project.text, ...text },
    } as MakeCodeProject;
    useStore.getState().newSession();
    useStore.getState().setEditorLoadingFile();
    useStore.getState().editorChange(loaded);
    expect(useStore.getState().actions).toEqual(actions);
  };

  const train = async () => {
    await tf.setBackend("cpu");
    expect(await useStore.getState().trainModel()).toBe(true);
  };

  it("generates the ML blocks after training an untouched project", async () => {
    loadHex({});
    expect(useStore.getState().projectEdited).toBe(false);
    await train();
    expect(projectText(filenames.mainTs)).toContain("ml.event.Wave");
    expect(projectText(filenames.mainBlocks)).toContain("ml.event.Still");
  });

  it("treats an empty project from before the flag as untouched", () => {
    loadHex({ [filenames.metadata]: undefined });
    expect(useStore.getState().projectEdited).toBe(false);
  });

  it("keeps a program edited in MakeCode after it was saved", async () => {
    const program = "basic.showNumber(1)\n";
    loadHex({ [filenames.mainTs]: program });
    expect(useStore.getState().projectEdited).toBe(true);
    await train();
    expect(projectText(filenames.mainTs)).toBe(program);
  });

  it("keeps a program the user emptied", () => {
    loadHex({ [filenames.metadata]: JSON.stringify({ projectEdited: true }) });
    expect(useStore.getState().projectEdited).toBe(true);
  });
});

describe("loadCampusProject", () => {
  it("never takes the trainer's own project as edited", () => {
    useStore.getState().newSession();
    useStore.getState().addNewAction();
    useStore.getState().setProjectEdited();
    const saved = useStore.getState().project;

    useStore.getState().loadCampusProject(saved, "Room", undefined, undefined);
    expect(useStore.getState().projectEdited).toBe(false);
    const handedOver = getProjectWithCurrentFiles();
    expect(JSON.parse(handedOver.text![filenames.metadata])).toEqual({
      projectEdited: false,
    });
  });
});
