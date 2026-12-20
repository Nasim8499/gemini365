import { describe, expect, it } from "vitest";
import { localAssistantReply } from "./local-assistant";

describe("built-in offline assistant", () => {
  it("asks for missing student-route details without inventing rules", () => {
    const reply = localAssistantReply("I need student visa guidance");
    expect(reply.toLowerCase()).toContain("destination country");
    expect(reply.toLowerCase()).toContain("degree level");
    expect(reply).toContain("official immigration");
    expect(reply).toContain("not checked live");
  });

  it("asks work applicants for destination, job, and offer status", () => {
    const reply = localAssistantReply("Help with a work permit");
    expect(reply.toLowerCase()).toContain("job/skill category");
    expect(reply).toContain("offer");
  });

  it("handles Bengali prompts", () => {
    expect(localAssistantReply("স্টুডেন্ট ভিসা")).toContain("আমি VisaHOBe");
  });
});
