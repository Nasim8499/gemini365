import { describe, expect, it } from "vitest";
import { visaModeForPrompt } from "./visa-guidance";

describe("NSpace visa agent intent routing", () => {
  it("routes study abroad and scholarship questions to student guidance", () => {
    expect(visaModeForPrompt("Find scholarships for a master's in Canada")).toBe("student");
  });

  it("routes work permits and employer checks to work guidance", () => {
    expect(visaModeForPrompt("Verify my Singapore work permit and sponsor")).toBe("work");
  });

  it("does not misclassify unrelated prompts", () => {
    expect(visaModeForPrompt("Help me rewrite this poster headline")).toBeNull();
  });
});
