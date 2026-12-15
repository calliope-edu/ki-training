/**
 * @vitest-environment jsdom
 */
/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */
import * as tf from "@tensorflow/tfjs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trainModel, TrainingResult } from "./ml";
import { ActionData, TrainModelDialogStage } from "./model";
import { useStore } from "./store";
import testData from "./test-data/dataset.json";

vi.mock("./ml", () => ({ trainModel: vi.fn(), predict: vi.fn() }));

const trainingGives = (result: TrainingResult) =>
  vi.mocked(trainModel).mockResolvedValue(result);

// Small, but compilable for the MakeCode project.
const trainedModel = () =>
  tf.sequential({
    layers: [
      tf.layers.dense({ inputShape: [24], units: 2, activation: "softmax" }),
    ],
  });

const stage = () => useStore.getState().trainModelDialogStage;

describe("training dialog", () => {
  beforeEach(() => {
    useStore.setState({
      actions: testData as ActionData[],
      model: undefined,
      trainModelDialogStage: TrainModelDialogStage.Closed,
    });
    useStore.getState().setSettings({ showPreTrainHelp: false });
  });

  it("is left open by trainModel for its caller to close", async () => {
    trainingGives({ error: false, model: trainedModel() });

    expect(await useStore.getState().trainModel()).toBe(true);

    expect(stage()).toBe(TrainModelDialogStage.TrainingInProgress);
    useStore.getState().closeTrainModelDialogs();
    expect(stage()).toBe(TrainModelDialogStage.Closed);
  });

  it("closes after the callback of the training flow", async () => {
    trainingGives({ error: false, model: trainedModel() });
    const callback = vi.fn(() =>
      expect(stage()).toBe(TrainModelDialogStage.TrainingInProgress)
    );

    await useStore.getState().trainModelFlowStart(callback);

    expect(callback).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(stage()).toBe(TrainModelDialogStage.Closed));
  });

  it("keeps the error on screen when the training fails", async () => {
    trainingGives({ error: true });
    const callback = vi.fn();

    await useStore.getState().trainModelFlowStart(callback);
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(stage()).toBe(TrainModelDialogStage.TrainingError);
    expect(callback).not.toHaveBeenCalled();
  });
});
