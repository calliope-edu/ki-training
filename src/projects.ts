/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 *
 * The trainer's own projects, outside a Campus room. One project is open: it
 * lives in the store, which keeps it in localStorage, and its model in
 * IndexedDB. Beside it, the archive (src/project-archive.ts) keeps every
 * project with its model, so opening another one loses nothing:
 * - A change to the open project is archived shortly after it is made, and
 *   before another project takes its place.
 * - Opening a project puts its content and model into the store in one step.
 * - Projects nothing was done in yet are left out.
 * - Without the archive (no IndexedDB, or it is full) the open project goes on
 *   as before, and the start page says that the others are not kept.
 */
import * as tf from "@tensorflow/tfjs";
import debounce from "lodash.debounce";
import { create } from "zustand";
import { filenames } from "./makecode/utils";
import { restoreModel, serializeModel } from "./model-serialization";
import {
  ArchivedProject,
  deleteArchivedProject,
  getArchivedProject,
  listArchivedProjects,
  ProjectSummary,
  putArchivedProject,
} from "./project-archive";
import { untitledProjectName } from "./project-name";
import {
  hasRecordings,
  renameProject as withProjectName,
  State,
  useStore,
} from "./store";

const saveDelayMs = 1000;

// The open project's model. Its metadata tells whose it is.
export const modelUrl = "indexeddb://micro:bit-ai-creator-model";

interface ProjectListState {
  projects: ProjectSummary[];
  /** The list has been read once. */
  loaded: boolean;
  /** The browser does not keep the projects: no IndexedDB, or it is full. */
  failed: boolean;
}

/** The projects for the start page, as of the last refreshProjectList. */
export const useProjectList = create<ProjectListState>()(() => ({
  projects: [],
  loaded: false,
  failed: false,
}));

const reportFailure = (e: unknown) => {
  console.warn("[projects] The browser could not store the projects", e);
  useProjectList.setState({ failed: true });
};

// Set once the archive runs, so in a Campus room nothing here does anything.
let started: Promise<void> | undefined;
// The open project: when it was last changed, and whether the archive has it.
let modified = Date.now();
let isUnsaved = false;
let isRestoringModel = false;

// Reads and writes happen one after the other, in the order they were asked
// for.
let queue: Promise<unknown> = Promise.resolve();
const enqueue = <T>(task: () => Promise<T>): Promise<T> => {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
};

/** Whether nothing has been done in the project that is worth keeping. */
export const isEmptyProject = ({
  actions,
  project,
  projectEdited,
}: Pick<State, "actions" | "project" | "projectEdited">): boolean =>
  !projectEdited &&
  !hasRecordings(actions) &&
  actions.every((a) => !a.name) &&
  (project.header?.name ?? untitledProjectName) === untitledProjectName;

const summarize = (
  { id, actions, project }: Pick<ArchivedProject, "id" | "actions" | "project">,
  modified: number
): ProjectSummary => ({
  id,
  name: project.header?.name ?? untitledProjectName,
  modified,
  numActions: actions.length,
});

/** Resolves to false if the browser did not take it. */
const archive = (state: State, modified: number): Promise<boolean> =>
  enqueue(async () => {
    const { projectId: id, actions, project, projectEdited } = state;
    const { model, dataWindow } = state;
    try {
      if (isEmptyProject(state)) {
        await deleteArchivedProject(id);
      } else {
        const content = { id, actions, project, projectEdited, dataWindow };
        await putArchivedProject(
          {
            ...content,
            modified,
            model: model
              ? await serializeModel(model, dataWindow).catch((e) => {
                  // Kept without it, the model has to be trained again.
                  console.warn("[projects] Could not serialize the model", e);
                  return null;
                })
              : null,
          },
          summarize(content, modified)
        );
      }
      useProjectList.setState({ failed: false });
      return true;
    } catch (e) {
      reportFailure(e);
      return false;
    }
  });

/**
 * Archives the open project if it changed. Await this before another project
 * takes its place. Never rejects: if the browser does not keep the project,
 * the start page says so.
 */
export const saveOpenProject = async (): Promise<void> => {
  scheduleSave.cancel();
  if (!started) {
    return;
  }
  await started;
  if (!isUnsaved) {
    await queue;
    return;
  }
  isUnsaved = false;
  const state = useStore.getState();
  const isArchived = await archive(state, modified);
  if (!isArchived && useStore.getState().projectId === state.projectId) {
    isUnsaved = true;
  }
};

const scheduleSave = debounce(() => void saveOpenProject(), saveDelayMs, {
  // MakeCode reports changes all the time while the user edits.
  maxWait: 5 * saveDelayMs,
});

const onStoreChange = (state: State, prev: State) => {
  if (state.projectId !== prev.projectId) {
    if (isUnsaved) {
      void archive(prev, modified);
    }
    isUnsaved = true;
    modified = Date.now();
    scheduleSave();
    return;
  }
  if (
    isRestoringModel ||
    (state.actions === prev.actions &&
      state.model === prev.model &&
      state.project === prev.project &&
      state.projectEdited === prev.projectEdited &&
      state.dataWindow === prev.dataWindow)
  ) {
    return;
  }
  isUnsaved = true;
  // MakeCode answers an import of the project with the same project under a
  // new id, which is no change of the user's.
  const isImport = prev.isEditorImportingState && !state.isEditorImportingState;
  if (!isImport) {
    modified = Date.now();
  }
  scheduleSave();
};

const modelOwner = (model: tf.LayersModel): unknown =>
  (model.getUserDefinedMetadata() as { projectId?: unknown } | undefined)
    ?.projectId;

const keepOpenModel = (state: State, prev: State) => {
  const { model, projectId } = state;
  if (model === prev.model) {
    return;
  }
  if (!model) {
    tf.io.removeModel(modelUrl).catch(() => {
      // No IndexedDB/no model.
    });
  } else if (modelOwner(model) !== projectId) {
    model.setUserDefinedMetadata({ projectId });
    model.save(modelUrl).catch(() => {
      // IndexedDB not available?
    });
  }
};

const autogenerated = (project: State["project"]): string =>
  project.text?.[filenames.autogenerated]?.trim() ?? "";

/** The open project's model after a reload. */
const loadOpenModel = async (
  { projectId, project }: State,
  archived: ArchivedProject | undefined
): Promise<tf.LayersModel | undefined> => {
  try {
    const model = await tf.loadLayersModel(modelUrl);
    const owner = modelOwner(model);
    // Without an owner it is from before there was more than one project.
    if (owner === undefined || owner === projectId) {
      return model;
    }
  } catch {
    // This happens if there's no model.
  }
  // The page was closed, or another tab opened another project, before the
  // model was stored. The archive has it, unless it is from before a change:
  // the project's generated code tells.
  return archived?.model &&
    autogenerated(project) &&
    autogenerated(project) === autogenerated(archived.project)
    ? restoreModel(archived.model)
    : undefined;
};

const isSameContent = (
  a: Pick<State, "actions" | "project" | "projectEdited">,
  b: Pick<State, "actions" | "project" | "projectEdited">
): boolean => {
  const content = ({ actions, project, projectEdited }: typeof a) =>
    JSON.stringify({ actions, project, projectEdited });
  return content(a) === content(b);
};

/**
 * Takes up the project the browser had open: its model, and its place in the
 * archive. The archive misses it on the first start after the single session
 * of earlier versions, and the last change if the page was closed right after.
 */
const takeUpOpenProject = async () => {
  const initial = useStore.getState();
  const { projectId } = initial;
  let archived: ArchivedProject | undefined;
  try {
    archived = await getArchivedProject(projectId);
  } catch (e) {
    reportFailure(e);
  }
  const model = await loadOpenModel(initial, archived);
  const state = useStore.getState();
  if (state.projectId !== projectId) {
    return;
  }
  if (model && !state.model) {
    isRestoringModel = true;
    useStore.setState({ model }, false, "loadModel");
    isRestoringModel = false;
  }
  if (isUnsaved) {
    // Changed in the meantime.
    return;
  }
  if (!archived) {
    modified = state.timestamp ?? Date.now();
    isUnsaved = true;
  } else if (isSameContent(archived, state)) {
    modified = archived.modified;
  } else {
    modified = Date.now();
    isUnsaved = true;
  }
};

/**
 * Starts keeping the projects: called once, before the app renders, and not in
 * a Campus room, where Campus keeps the project.
 */
export const startProjects = (): Promise<void> => {
  useStore.subscribe(onStoreChange);
  useStore.subscribe(keepOpenModel);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      void saveOpenProject();
    }
  });
  started = takeUpOpenProject();
  return started.then(saveOpenProject);
};

/** Reads the list for the start page, with the open project as it is now. */
export const refreshProjectList = async (): Promise<void> => {
  await saveOpenProject();
  let projects: ProjectSummary[] = [];
  try {
    projects = await enqueue(listArchivedProjects);
    useProjectList.setState({ failed: isUnsaved });
  } catch (e) {
    reportFailure(e);
  }
  const state = useStore.getState();
  if (!isEmptyProject(state)) {
    // Also while the browser does not keep it: this is the way back to it.
    const { projectId: id } = state;
    projects = [
      summarize({ ...state, id }, modified),
      ...projects.filter((p) => p.id !== id),
    ].sort((a, b) => b.modified - a.modified);
  }
  useProjectList.setState({ projects, loaded: true });
};

/** Opens a new project. */
export const startNewProject = async (name?: string): Promise<void> => {
  await saveOpenProject();
  useStore.getState().newSession(name);
};

/** Opens a project of the list. Resolves to false if it is not there. */
export const openProject = async (id: string): Promise<boolean> => {
  await saveOpenProject();
  if (useStore.getState().projectId === id) {
    return true;
  }
  let archived: ArchivedProject | undefined;
  try {
    archived = await enqueue(() => getArchivedProject(id));
  } catch (e) {
    reportFailure(e);
  }
  if (!archived) {
    // Deleted in another tab, say.
    await refreshProjectList();
    return false;
  }
  const model = archived.model ? await restoreModel(archived.model) : undefined;
  useStore.getState().openProject(archived, model);
  // It is just as the archive has it.
  scheduleSave.cancel();
  isUnsaved = false;
  modified = archived.modified;
  return true;
};

/** Renames a project of the list. */
export const renameProject = async (
  id: string,
  name: string
): Promise<void> => {
  if (useStore.getState().projectId === id) {
    useStore.getState().setProjectName(name);
  } else {
    try {
      await enqueue(async () => {
        const archived = await getArchivedProject(id);
        if (archived) {
          const modified = Date.now();
          const project = withProjectName(archived.project, name);
          await putArchivedProject(
            { ...archived, project, modified },
            summarize({ ...archived, project }, modified)
          );
        }
      });
    } catch (e) {
      reportFailure(e);
    }
  }
  await refreshProjectList();
};

/** Deletes a project of the list. */
export const deleteProject = async (id: string): Promise<void> => {
  await saveOpenProject();
  if (useStore.getState().projectId === id) {
    // Else the store would bring it back.
    isUnsaved = false;
    useStore.getState().closeProject();
  }
  try {
    await enqueue(() => deleteArchivedProject(id));
  } catch (e) {
    reportFailure(e);
  }
  await refreshProjectList();
};
