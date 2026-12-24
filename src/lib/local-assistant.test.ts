import { describe, expect, it } from "vitest";
import { localAssistantReply } from "./local-assistant";
import { VISA_AGENT_INSTRUCTIONS } from "./visa-guidance";

describe("VisaMOTion reply rules", () => {
  it("requires Bangla and detailed answers in the online instructions", () => {
    expect(VISA_AGENT_INSTRUCTIONS).toContain("You are VisaMOTion");
    expect(VISA_AGENT_INSTRUCTIONS).toContain("Always reply in Bangla");
    expect(VISA_AGENT_INSTRUCTIONS).toContain("substantial multi-section answer");
  });
  it("answers an English student question in detailed Bangla without invented rules", () => {
    const reply = localAssistantReply("I need student visa guidance");
    expect(reply).toContain("কোন দেশে পড়তে যেতে চান");
    expect(reply).toContain("কোন ডিগ্রি ও বিষয়");
    expect(reply).toContain("বর্তমান নিয়ম যাচাই");
    expect(reply).toContain("এটি কোনো দেশের বাধ্যতামূলক নথির তালিকা নয়");
    expect(reply.length).toBeGreaterThan(700);
  });
  it("asks about the job offer and verification in Bangla", () => {
    const reply = localAssistantReply("Help with a work permit");
    expect(reply).toContain("লিখিত চাকরির প্রস্তাব");
    expect(reply).toContain("কাজের অনুমতির সত্যতা যাচাই");
  });
  it("uses VisaMOTion and Bangla for greetings and summaries", () => {
    for (const input of ["Hello", "Summarize this", "স্টুডেন্ট ভিসা"]) {
      const reply = localAssistantReply(input);
      expect(reply).toContain("আমি VisaMOTion");
      expect(reply).not.toContain("Rahim");
    }
  });
});
