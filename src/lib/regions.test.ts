import { describe, expect, it } from "vitest";
import { mergeDetectedRegions } from "./regions";
import type { Region } from "./types";
import { containsRecognizableText } from "./ocr";

const region = (patch: Partial<Region> = {}): Region => ({
  id: "r1", x: 10, y: 10, w: 100, h: 24, text: "Name", newText: "Name", font: "sans", size: 16,
  bold: false, italic: false, color: "#111111", bg: "#ffffff", baseline: 28, inkLeft: 10, align: "left",
  fit: true, edited: false, seed: 1, conf: 90, source: "ocr", ...patch,
});

describe("mergeDetectedRegions", () => {
  it("retains the user's replacement when an OCR line is recognized again", () => {
    const previous = [region({ edited: true, newText: "Changed name" })];
    const detected = [region({ id: "new-id", conf: 96 })];
    const merged = mergeDetectedRegions(previous, detected);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ id: "r1", edited: true, newText: "Changed name", conf: 96 });
  });

  it("keeps an edited region if a later scan misses it", () => {
    expect(mergeDetectedRegions([region({ edited: true, newText: "Verified" })], [])).toHaveLength(1);
    expect(mergeDetectedRegions([region()], [])).toHaveLength(0);
  });
});

describe("multilingual OCR text filter", () => {
  it("accepts Bangla, Latin, and numeric text while dropping punctuation-only output", () => {
    expect(containsRecognizableText("বাংলাদেশ" )).toBe(true);
    expect(containsRecognizableText("Dhaka 1207")).toBe(true);
    expect(containsRecognizableText("— • …")).toBe(false);
  });
});
