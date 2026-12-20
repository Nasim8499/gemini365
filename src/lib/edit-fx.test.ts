import { describe, expect, it } from "vitest";
import { editPulseStamp, pulseEdit } from "./edit-fx";

describe("edit motion", () => {
  it("pulses only real ids and ignores empty input", () => {
    const before = editPulseStamp();
    pulseEdit([]);
    expect(editPulseStamp()).toBe(before);
    pulseEdit(["r1", ""]);
    expect(editPulseStamp()).toBeGreaterThan(before);
  });
});
