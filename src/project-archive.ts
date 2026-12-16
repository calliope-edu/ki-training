/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 *
 * The browser's storage for the trainer's projects: an IndexedDB database of
 * our own. What goes in and out, and when, is up to src/projects.ts.
 *
 * Each project is kept twice: whole, and as a summary of a few fields, so the
 * list on the start page does not read every recording of every project.
 */
import { SerializedModel } from "./model-serialization";
import { ProjectContent } from "./store";

const databaseName = "ml-projects";
const projectStore = "projects";
const summaryStore = "summaries";

/** A line in the list of projects. */
export interface ProjectSummary {
  id: string;
  name: string;
  /** When the project was last changed (ms since the epoch). */
  modified: number;
  numActions: number;
}

export interface ArchivedProject extends ProjectContent {
  modified: number;
  model: SerializedModel | null;
}

const requestResult = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const openDatabase = async (): Promise<IDBDatabase> => {
  // Throws where the browser has no IndexedDB, or none for this page.
  const request = indexedDB.open(databaseName, 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore(projectStore, { keyPath: "id" });
    request.result.createObjectStore(summaryStore, { keyPath: "id" });
  };
  return requestResult(request);
};

/**
 * Runs `action` in a transaction over both stores. Resolves once the browser
 * has committed it: only then is a write sure to have fitted.
 */
const transaction = async <T>(
  mode: IDBTransactionMode,
  action: (projects: IDBObjectStore, summaries: IDBObjectStore) => IDBRequest<T>
): Promise<T> => {
  // Opened each time: it is quick, and a connection kept open can be closed
  // by the browser at any time.
  const database = await openDatabase();
  try {
    const tx = database.transaction([projectStore, summaryStore], mode);
    const committed = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    const request = action(
      tx.objectStore(projectStore),
      tx.objectStore(summaryStore)
    );
    await committed;
    return request.result;
  } finally {
    database.close();
  }
};

/** All projects, the one changed last first. */
export const listArchivedProjects = async (): Promise<ProjectSummary[]> => {
  const summaries = await transaction<ProjectSummary[]>(
    "readonly",
    (_projects, summaries) => summaries.getAll() as IDBRequest<ProjectSummary[]>
  );
  return summaries.sort((a, b) => b.modified - a.modified);
};

export const getArchivedProject = (
  id: string
): Promise<ArchivedProject | undefined> =>
  transaction(
    "readonly",
    (projects) => projects.get(id) as IDBRequest<ArchivedProject | undefined>
  );

export const putArchivedProject = async (
  project: ArchivedProject,
  summary: ProjectSummary
): Promise<void> => {
  await transaction("readwrite", (projects, summaries) => {
    projects.put(project);
    return summaries.put(summary);
  });
};

export const deleteArchivedProject = async (id: string): Promise<void> => {
  await transaction("readwrite", (projects, summaries) => {
    projects.delete(id);
    return summaries.delete(id);
  });
};
