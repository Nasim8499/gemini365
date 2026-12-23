import { createFileRoute } from "@tanstack/react-router";
import { detectSkill, listSkills, runSkill } from "@/lib/skill-library.server";

/**
 * GET  /api/skills/library → the 12 skills with slug, description, triggers and inputs.
 * POST /api/skills/library → { skill?, inputs, preferredModel? } runs one skill for real;
 *                            { text, detectOnly: true } returns the detected slug only.
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

export const Route = createFileRoute("/api/skills/library")({
  server: {
    handlers: {
      GET: async () => json({ count: listSkills().length, skills: listSkills() }),
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const text = typeof body["text"] === "string" ? body["text"] : "";
        const skill = typeof body["skill"] === "string" ? body["skill"] : detectSkill(text);
        if (!skill) return json({ error: "No skill matched. Pass skill: <slug>." }, 400);
        if (body["detectOnly"] === true)
          return json({ skill, library: listSkills().find((s) => s.slug === skill) ?? null });
        const inputs = typeof body["inputs"] === "string" ? body["inputs"] : text;
        if (!inputs.trim()) return json({ error: "inputs is required" }, 400);
        const result = await runSkill(
          skill,
          inputs,
          typeof body["preferredModel"] === "string" ? body["preferredModel"] : undefined,
        );
        if (!result.content)
          return json({ ...result, error: "Every route is rate limited right now." }, 503);
        return json(result);
      },
    },
  },
});
