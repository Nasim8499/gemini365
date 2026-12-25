import { describe, expect, it } from "vitest";
import { applyOps, sanitizePlan, summarizeChanges } from "./doc-edit";
import type { Region } from "./types";

const region = (patch: Partial<Region> = {}): Region => ({
  id: "r1", x: 10, y: 10, w: 100, h: 20, text: "Name: Rahim", newText: "Name: Rahim", font: "sans", size: 16,
  bold: false, italic: false, color: "#111111", bg: "#ffffff", baseline: 26, inkLeft: 10, align: "left",
  fit: true, edited: false, seed: 1, conf: 90, source: "ocr", ...patch,
});
const tools = { measure: (_: Region, text: string) => text.length * 8, newId: () => "new-1", pageHeight: 1000 };

describe("sanitizePlan", () => {
  it("drops operations that point at lines the document does not have", () => {
    const plan = sanitizePlan(
      { intent: "edit", reply: "ok", operations: [
        { type: "update", regionId: "r1", text: "Name: Karim" },
        { type: "update", regionId: "ghost", text: "x" },
        { type: "add", regionId: "r1", text: "   " },
      ] },
      new Set(["r1"]),
    );
    expect(plan?.operations).toEqual([{ type: "update", regionId: "r1", text: "Name: Karim" }]);
  });

  it("never edits when the message was only a question", () => {
    const plan = sanitizePlan(
      { intent: "chat", reply: "", operations: [{ type: "delete", regionId: "r1", text: "" }] },
      new Set(["r1"]),
    );
    expect(plan?.operations).toEqual([]);
  });

  it("rejects an unreadable plan", () => {
    expect(sanitizePlan({ intent: "other" }, new Set())).toBeNull();
  });
});

describe("applyOps", () => {
  it("updates only the named line and leaves every other line identical", () => {
    const other = region({ id: "r2", y: 40, baseline: 56, text: "Dhaka" , newText: "Dhaka" });
    const out = applyOps([region(), other], [{ type: "update", regionId: "r1", text: "Name: Karim" }], tools);
    expect(out.regions[0]).toMatchObject({ newText: "Name: Karim", edited: true, text: "Name: Rahim" });
    expect(out.regions[1]).toBe(other);
    expect(out.applied).toEqual([{ type: "update", id: "r1", before: "Name: Rahim", after: "Name: Karim" }]);
  });

  it("deletes a line by clearing its text", () => {
    const out = applyOps([region()], [{ type: "delete", regionId: "r1" }], tools);
    expect(out.regions[0]).toMatchObject({ newText: "", edited: true });
  });

  it("adds a new line below its anchor, past any line already there", () => {
    const below = region({ id: "r2", y: 37, baseline: 53, text: "Dhaka", newText: "Dhaka" });
    const out = applyOps([region(), below], [{ type: "add", regionId: "r1", text: "Phone: 123" }], tools);
    const added = out.regions[2]!;
    expect(added).toMatchObject({ id: "new-1", text: "", newText: "Phone: 123", edited: true, x: 10, w: 80 });
    expect(added.y).toBeGreaterThanOrEqual(below.y + below.h);
    expect(added.baseline - added.y).toBe(16);
  });
});

describe("summarizeChanges", () => {
  it("reports each applied change in Bangla", () => {
    const text = summarizeChanges([
      { type: "update", id: "r1", before: "A", after: "B" },
      { type: "delete", id: "r2", before: "C", after: "" },
    ]);
    expect(text).toContain("২টি পরিবর্তন");
    expect(text).toContain("“A” → “B”");
    expect(text).toContain("মুছে ফেলা হয়েছে: “C”");
  });
});
