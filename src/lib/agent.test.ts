import { describe, expect, it } from "vitest";
import { createAgentState, parseAgentState } from "./agent";

describe("agent workspace persistence", () => {
  it("provides local Bengali-first defaults and built-in planning skills", () => {
    const state = createAgentState();
    expect(state.personalization.language).toBe("bn");
    expect(state.skills.some((skill) => skill.id === "planning" && skill.enabled)).toBe(true);
    expect(state.tasks).toEqual([]);
  });

  it("loads user preferences and filters malformed local records", () => {
    const state = parseAgentState(
      JSON.stringify({
        personalization: { name: "Rina", language: "en", responseStyle: "concise" },
        skills: [
          { id: "s1", name: "Planner", description: "Plan tasks", enabled: true },
          { bad: true },
        ],
        tasks: [
          {
            id: "t1",
            title: "Review",
            details: "Check notes",
            dueDate: "2026-12-20",
            status: "open",
            createdAt: 10,
          },
          { title: "bad" },
        ],
        knowledge: [{ id: "k1", title: "Notes", content: "User notes", createdAt: 5 }],
      }),
    );
    expect(state.personalization.name).toBe("Rina");
    expect(state.skills.some((skill) => skill.id === "s1")).toBe(true);
    expect(state.skills.some((skill) => skill.id === "nspace-student-visa-agent")).toBe(true);
    expect(state.skills.some((skill) => skill.id === "nspace-work-permit-agent")).toBe(true);
    expect(state.tasks).toHaveLength(1);
    expect(state.knowledge[0]?.title).toBe("Notes");
    expect(state.messages).toEqual([]);
  });

  it("recovers cleanly from corrupt storage", () => {
    expect(parseAgentState("not-json").personalization.language).toBe("bn");
  });
});
