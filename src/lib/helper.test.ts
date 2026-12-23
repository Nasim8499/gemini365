import { describe, expect, it } from "vitest";
import { resolveHelperReply, type VerifiedAnswer } from "./helper";

const answers: VerifiedAnswer[] = [
  {
    id: "1",
    topic: "Office",
    question: "When is the office open?",
    answer: "Test answer.",
    source: "Owner",
    checked_on: "2026-12-01",
  },
];

describe("visa helper", () => {
  it("answers only when the reply cites verified information", () => {
    const reply = resolveHelperReply(
      { status: "answered", answer: "Test answer.", answer_keys: ["A1"] },
      answers,
      "When are you open?",
    );
    expect(reply).toEqual({
      status: "answered",
      answer: "Test answer.",
      sources: [{ source: "Owner", checkedOn: "2026-12-01" }],
    });
  });

  it("passes the question on when the reply cites nothing verified", () => {
    for (const keys of [[], ["A7"]]) {
      const reply = resolveHelperReply(
        { status: "answered", answer: "The fee is 100.", answer_keys: keys },
        answers,
        "What is the fee?",
      );
      expect(reply.status).toBe("unanswered");
      expect(reply.answer).not.toContain("100");
    }
  });

  it("passes the question on when there is no verified information at all", () => {
    expect(resolveHelperReply(null, [], "What is the fee?").status).toBe("unanswered");
  });
});
