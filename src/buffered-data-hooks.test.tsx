/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */
import { AccelerometerDataEvent } from "@microbit/microbit-connection";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BufferedDataProvider, useBufferedData } from "./buffered-data-hooks";
import { recordingDurationMax, recordingDurationMin } from "./settings";
import { useStore } from "./store";

type Listener = (e: AccelerometerDataEvent) => void;

const device = vi.hoisted(() => ({ listeners: new Set<Listener>() }));

vi.mock("./connect-actions-hooks", () => {
  const connection = {
    addAccelerometerListener: (l: Listener) => device.listeners.add(l),
    removeAccelerometerListener: (l: Listener) => device.listeners.delete(l),
  };
  return { useConnectActions: () => connection };
});
vi.mock("./connect-status-hooks", () => ({
  ConnectionStatus: { Connected: "Connected" },
  useConnectStatus: () => ["Connected"],
}));

describe("BufferedDataProvider", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useStore.getState().newSession();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("holds a whole recording after the length was raised", () => {
    useStore.getState().setSettings({
      recordingDuration: recordingDurationMin,
    });
    const { result } = renderHook(() => useBufferedData(), {
      wrapper: BufferedDataProvider,
    });
    act(() =>
      useStore.getState().setSettings({
        recordingDuration: recordingDurationMax,
      })
    );

    const { deviceSamplesPeriod } = useStore.getState().dataWindow;
    const sampleCount = recordingDurationMax / deviceSamplesPeriod;
    const start = Date.now();
    for (let i = 0; i < sampleCount; i++) {
      const data = { x: i * 1000, y: 0, z: 0 };
      device.listeners.forEach((l) => l({ data } as AccelerometerDataEvent));
      vi.advanceTimersByTime(deviceSamplesPeriod);
    }

    const { x } = result.current.getSamples(
      start,
      start + recordingDurationMax
    );
    expect(x).toHaveLength(sampleCount);
    expect(x[0]).toBe(0);
  });
});
