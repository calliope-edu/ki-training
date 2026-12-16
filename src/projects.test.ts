/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */
import { MakeCodeProject } from "@microbit/makecode-embed/react";
import * as tf from "@tensorflow/tfjs";
import { IDBFactory } from "fake-indexeddb";
import "fake-indexeddb/auto";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { filenames } from "./makecode/utils";
import { ActionData, RecordingData } from "./model";

// Each start is a page load: the modules come up anew, the browser's storage
// stays.
const startTrainer = async () => {
  vi.resetModules();
  const { useStore } = await import("./store");
  const projects = await import("./projects");
  const archive = await import("./project-archive");
  await projects.startProjects();
  const list = async () => {
    await projects.refreshProjectList();
    return projects.useProjectList.getState().projects;
  };
  return { store: useStore, ...projects, ...archive, list };
};

type Trainer = Awaited<ReturnType<typeof startTrainer>>;

const recording = (): RecordingData => {
  const values = Array(50).fill(0.5) as number[];
  return { ID: Math.random(), data: { x: values, y: values, z: values } };
};

const action = (name: string): ActionData => ({
  ID: Math.random(),
  name,
  icon: "Heart",
  recordings: [recording()],
});

const createModel = (weight: number): tf.LayersModel => {
  const model = tf.sequential({
    layers: [tf.layers.dense({ units: 1, inputShape: [1], useBias: false })],
  });
  model.setWeights([tf.tensor2d([[weight]])]);
  return model;
};

const weightOf = (model: tf.LayersModel | undefined) =>
  model?.getWeights()[0].dataSync()[0];

const actionNames = (trainer: Trainer) =>
  trainer.store.getState().actions.map((a) => a.name);

/** A new project with a recording, as the user leaves it. */
const makeProject = async (trainer: Trainer, name: string) => {
  await trainer.startNewProject(name);
  trainer.store.getState().loadDataset([action(`${name} action`)]);
  return trainer.store.getState().projectId;
};

beforeAll(async () => {
  // So a page that was left saves nothing later, as the timers do not run on
  // their own.
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  await tf.setBackend("cpu");
  // Loading the modules for the first time takes long.
  await startTrainer();
}, 60_000);

afterAll(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllTimers();
  localStorage.clear();
  globalThis.indexedDB = new IDBFactory();
});

describe("project archive", () => {
  it("keeps the open project when another one takes its place", async () => {
    const trainer = await startTrainer();
    const first = await makeProject(trainer, "first");
    const second = await makeProject(trainer, "second");
    expect(second).not.toBe(first);
    expect((await trainer.list()).map((p) => p.name).sort()).toEqual([
      "first",
      "second",
    ]);

    expect(await trainer.openProject(first)).toBe(true);
    expect(trainer.store.getState().projectId).toBe(first);
    expect(actionNames(trainer)).toEqual(["first action"]);
    expect(trainer.store.getState().checkIfProjectNeedsFlush()).toBe(true);

    await trainer.openProject(second);
    expect(actionNames(trainer)).toEqual(["second action"]);
  });

  it("keeps a change shortly after it is made", async () => {
    const trainer = await startTrainer();
    const first = await makeProject(trainer, "first");
    expect(await trainer.getArchivedProject(first)).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1000);
    await vi.waitFor(async () =>
      expect((await trainer.getArchivedProject(first))?.actions).toHaveLength(1)
    );
  });

  it("keeps it also when nobody saved it before", async () => {
    const trainer = await startTrainer();
    const first = await makeProject(trainer, "first");
    // As editorChange and loadProject do, right after the last change.
    trainer.store.getState().newSession();
    await trainer.saveOpenProject();
    expect((await trainer.getArchivedProject(first))?.actions).toHaveLength(1);
  });

  it("opens a project with its own model", async () => {
    const trainer = await startTrainer();
    const first = await makeProject(trainer, "first");
    trainer.store.setState({ model: createModel(1) });
    const second = await makeProject(trainer, "second");
    trainer.store.setState({ model: createModel(2) });
    const untrained = await makeProject(trainer, "untrained");

    await trainer.openProject(first);
    expect(weightOf(trainer.store.getState().model)).toBe(1);
    await trainer.openProject(second);
    expect(weightOf(trainer.store.getState().model)).toBe(2);
    await trainer.openProject(untrained);
    expect(trainer.store.getState().model).toBeUndefined();
  });

  it("does not count opening as a change", async () => {
    const trainer = await startTrainer();
    const now = vi.spyOn(Date, "now");
    now.mockReturnValue(1000);
    const first = await makeProject(trainer, "first");
    now.mockReturnValue(2000);
    const second = await makeProject(trainer, "second");
    now.mockReturnValue(3000);
    await trainer.openProject(first);
    expect((await trainer.list()).map((p) => p.modified)).toEqual([2000, 1000]);

    now.mockReturnValue(4000);
    trainer.store.getState().addNewAction();
    const list = await trainer.list();
    expect(list.map((p) => [p.id, p.modified])).toEqual([
      [first, 4000],
      [second, 2000],
    ]);
    expect(list[0].numActions).toBe(2);
  });

  it("does not count MakeCode taking in the project as a change", async () => {
    const trainer = await startTrainer();
    const now = vi.spyOn(Date, "now");
    now.mockReturnValue(1000);
    const id = await makeProject(trainer, "first");
    now.mockReturnValue(2000);
    const { project, setEditorImportingState, editorChange } =
      trainer.store.getState();
    setEditorImportingState();
    editorChange({
      ...project,
      header: { ...project.header!, id: "from-makecode" },
    });
    expect(trainer.store.getState().projectId).toBe(id);
    expect((await trainer.list())[0].modified).toBe(1000);
  });

  it("gives a hex file a project of its own", async () => {
    const trainer = await startTrainer();
    const first = await makeProject(trainer, "first");
    const { project, setEditorLoadingFile, editorChange } =
      trainer.store.getState();
    const loaded: MakeCodeProject = {
      header: { ...project.header!, id: "from-hex", name: "loaded" },
      text: {
        ...project.text,
        [filenames.datasetJson]: JSON.stringify({ data: [action("hex")] }),
      },
    };
    setEditorLoadingFile();
    editorChange(loaded);
    expect(trainer.store.getState().projectId).not.toBe(first);
    expect((await trainer.list()).map((p) => p.name).sort()).toEqual([
      "first",
      "loaded",
    ]);
  });

  it("leaves out projects nothing was done in", async () => {
    const trainer = await startTrainer();
    await trainer.startNewProject();
    await trainer.startNewProject();
    trainer.store.getState().addNewAction();
    expect(await trainer.list()).toEqual([]);

    const { actions, setActionName } = trainer.store.getState();
    setActionName(actions[0].ID, "jump");
    expect(await trainer.list()).toHaveLength(1);
    trainer.store.getState().deleteAllActions();
    expect(await trainer.list()).toEqual([]);
  });

  it("renames the open project and others", async () => {
    const trainer = await startTrainer();
    const first = await makeProject(trainer, "first");
    const second = await makeProject(trainer, "second");
    await trainer.renameProject(first, "one");
    await trainer.renameProject(second, "two");
    expect((await trainer.list()).map((p) => p.name).sort()).toEqual([
      "one",
      "two",
    ]);
    expect(trainer.store.getState().project.header?.name).toBe("two");

    await trainer.openProject(first);
    const { project } = trainer.store.getState();
    expect(project.header?.name).toBe("one");
    expect(project.text?.[filenames.pxtJson]).toContain('"name":"one"');
  });

  it("deletes the open project for good", async () => {
    const trainer = await startTrainer();
    const first = await makeProject(trainer, "first");
    const second = await makeProject(trainer, "second");
    trainer.store.setState({ model: createModel(2) });
    await trainer.deleteProject(second);
    expect((await trainer.list()).map((p) => p.id)).toEqual([first]);
    expect(trainer.store.getState().actions).toEqual([]);
    expect(trainer.store.getState().timestamp).toBeUndefined();
    expect(await trainer.openProject(second)).toBe(false);

    const reloaded = await startTrainer();
    expect((await reloaded.list()).map((p) => p.id)).toEqual([first]);
    expect(reloaded.store.getState().model).toBeUndefined();
  });

  it("says so when the browser does not keep the projects", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const trainer = await startTrainer();
    const idb = globalThis.indexedDB;
    vi.spyOn(idb, "open").mockImplementation(() => {
      throw new DOMException("No room", "QuotaExceededError");
    });
    const id = await makeProject(trainer, "first");
    // The way back to the open project stays.
    expect((await trainer.list()).map((p) => p.id)).toEqual([id]);
    expect(trainer.useProjectList.getState().failed).toBe(true);

    // It is kept as soon as that is possible again.
    vi.restoreAllMocks();
    await trainer.list();
    expect(trainer.useProjectList.getState().failed).toBe(false);
    expect((await trainer.getArchivedProject(id))?.actions).toHaveLength(1);
  });
});

describe("page load", () => {
  it("goes on with the open project and its model", async () => {
    const before = await startTrainer();
    const id = await makeProject(before, "first");
    before.store.setState({ model: createModel(3) });
    const [{ modified }] = await before.list();

    const after = await startTrainer();
    expect(after.store.getState().projectId).toBe(id);
    expect(weightOf(after.store.getState().model)).toBe(3);
    expect((await after.list()).map((p) => [p.id, p.modified])).toEqual([
      [id, modified],
    ]);
  });

  it("archives a change made right before the page was closed", async () => {
    const before = await startTrainer();
    const id = await makeProject(before, "first");
    await before.saveOpenProject();
    before.store.getState().addNewAction();

    const after = await startTrainer();
    expect((await after.getArchivedProject(id))?.actions).toHaveLength(2);
  });

  it("does not take another project's model", async () => {
    const before = await startTrainer();
    const first = await makeProject(before, "first");
    before.store.setState({ model: createModel(1) });
    await before.saveOpenProject();
    const session = localStorage.getItem("ml")!;
    await makeProject(before, "second");
    before.store.setState({ model: createModel(2) });
    await before.saveOpenProject();

    // Another tab still had the first one open.
    localStorage.setItem("ml", session);
    const after = await startTrainer();
    expect(after.store.getState().projectId).toBe(first);
    expect(weightOf(after.store.getState().model)).not.toBe(2);
  });

  it("takes over the single session of earlier versions", async () => {
    // What an earlier version left: no project id, a model without an owner.
    const { project, settings } = (await startTrainer()).store.getState();
    localStorage.setItem(
      "ml",
      JSON.stringify({
        version: 1,
        state: {
          actions: [action("clap"), action("wave")],
          project,
          projectEdited: false,
          settings,
          timestamp: 1234,
        },
      })
    );
    await createModel(5).save("indexeddb://micro:bit-ai-creator-model");

    const trainer = await startTrainer();
    const list = await trainer.list();
    expect(list).toEqual([
      expect.objectContaining({ modified: 1234, numActions: 2 }),
    ]);
    expect(weightOf(trainer.store.getState().model)).toBe(5);

    // It stays one project over the next page load, and after a new one.
    const reloaded = await startTrainer();
    expect((await reloaded.list()).map((p) => p.id)).toEqual([list[0].id]);
    await makeProject(reloaded, "next");
    expect(await reloaded.list()).toHaveLength(2);
    await reloaded.openProject(list[0].id);
    expect(actionNames(reloaded)).toEqual(["clap", "wave"]);
    expect(weightOf(reloaded.store.getState().model)).toBe(5);
  });
});
