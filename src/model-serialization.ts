/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 *
 * A trained model as plain data, to keep it beside its project: in Campus for
 * a room's project (src/campus-room.ts), in the project archive for one of the
 * trainer's own (src/projects.ts).
 */
import * as tf from "@tensorflow/tfjs";
import { CampusModel } from "./device/campus-host";
import { DataWindow } from "./store";

export type SerializedModel = CampusModel;

// A model is serialized once, however often the project is saved with it.
const serializedModels = new WeakMap<
  tf.LayersModel,
  Promise<SerializedModel>
>();

const bytesToBase64 = (bytes: Uint8Array): string => {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
};

const base64ToBuffer = (b64: string): ArrayBuffer => {
  const raw = atob(b64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes.buffer;
};

export const serializeModel = (
  model: tf.LayersModel,
  dataWindow: DataWindow
): Promise<SerializedModel> => {
  let serialized = serializedModels.get(model);
  if (!serialized) {
    serialized = new Promise<SerializedModel>((resolve, reject) => {
      model
        .save(
          tf.io.withSaveHandler((artifacts) => {
            resolve({
              topology: artifacts.modelTopology as object,
              weightSpecs: artifacts.weightSpecs ?? [],
              weights: bytesToBase64(
                new Uint8Array(
                  tf.io.CompositeArrayBuffer.join(
                    artifacts.weightData ?? new ArrayBuffer(0)
                  )
                )
              ),
              dataWindow,
            });
            return Promise.resolve({
              modelArtifactsInfo: {
                dateSaved: new Date(),
                modelTopologyType: "JSON",
              },
            });
          })
        )
        .catch(reject);
    });
    serializedModels.set(model, serialized);
  }
  return serialized;
};

/** The model, or undefined if it cannot be read: it is then trained again. */
export const restoreModel = async (
  model: SerializedModel
): Promise<tf.LayersModel | undefined> => {
  try {
    const restored = await tf.loadLayersModel(
      tf.io.fromMemory({
        modelTopology: model.topology,
        weightSpecs: model.weightSpecs as tf.io.WeightsManifestEntry[],
        weightData: base64ToBuffer(model.weights),
      })
    );
    // Serializing it again gives what was restored.
    serializedModels.set(restored, Promise.resolve(model));
    return restored;
  } catch (e) {
    console.warn("[model] Could not restore the model", e);
    return undefined;
  }
};
