import { createFileRoute } from "@tanstack/react-router";
import { SKILLS, SKILL_GROUPS, buildPrompt } from "@/lib/skills-data";
import { BRAIN } from "@/lib/brain.server";

/**
 * Workbench skills API, workbench-wide.
 * GET  → every skill, grouped, so any surface can render the library.
 * POST → { skillId, country, visa, name, days, origin, extra } streams one long answer
 *        through the same server-side provider chain the composer uses.
 */

type Provider = {
  name: string;
  upstream: string;
  key?: string;
  model: string;
  tune?: Record<string, unknown>;
};

function providers(): Provider[] {
  const env = process.env as Record<string, string | undefined>;
  return [
    {
      name: "mastra-gemini-flash-lite",
      upstream: (env["MASTRA_BASE_URL"] ?? "https://gateway-api.mastra.ai/v1").replace(/\/+$/, ""),
      key: env["MASTRA_API_KEY"] ?? env["MASTRA_GATEWAY_API_KEY"],
      model: "google/gemini-2.5-flash-lite",
    },
    {
      name: "mastra-deepseek-chat",
      upstream: (env["MASTRA_BASE_URL"] ?? "https://gateway-api.mastra.ai/v1").replace(/\/+$/, ""),
      key: env["MASTRA_API_KEY"] ?? env["MASTRA_GATEWAY_API_KEY"],
      model: "deepseek/deepseek-chat",
    },
    {
      name: "longcat-2.6",
      upstream: (env["LONGCAT_BASE_URL"] ?? "https://api.longcat.chat/openai/v1").replace(
        /\/+$/,
        "",
      ),
      key: env["LONGCAT_API_KEY"] ?? env["LONG_CAT_API_KEY"],
      model: "LongCat-2.6-Flash-Preview",
    },
    {
      name: "abliterated-large",
      upstream: "https://api.abliteration.ai/v1",
      key: env["ABLITERATION_API_KEY"],
      model: "abliterated-model-large-v2",
      tune: { reasoning_effort: "low", temperature: 0.4 },
    },
    {
      name: "lovable",
      upstream: "https://ai.gateway.lovable.dev/v1",
      key: env["LOVABLE_API_KEY"],
      model: "google/gemini-3-flash",
    },
  ].filter((p) => Boolean(p.key)) as Provider[];
}

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const Route = createFileRoute("/api/skills")({
  server: {
    handlers: {
      GET: () =>
        json(
          {
            ok: true,
            count: SKILLS.length,
            groups: SKILL_GROUPS,
            skills: SKILLS.map((s) => ({ id: s.id, name: s.name, group: s.group, blurb: s.blurb })),
          },
          200,
        ),
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as Record<string, string>;
        const skill = SKILLS.find((s) => s.id === body["skillId"]) ?? SKILLS[0]!;
        const prompt = buildPrompt(skill, body);
        const messages = [
          { role: "system", content: BRAIN },
          { role: "user", content: prompt },
        ];

        let lastError = "no provider";
        for (const p of providers()) {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 22_000);
          try {
            const res = await fetch(`${p.upstream}/chat/completions`, {
              method: "POST",
              headers: { Authorization: `Bearer ${p.key}`, "Content-Type": "application/json" },
              body: JSON.stringify({
                ...(p.tune ?? {}),
                model: p.model,
                messages,
                stream: true,
                max_tokens: 4096,
              }),
              signal: controller.signal,
            });
            if (!res.ok) {
              lastError = `${p.name} ${res.status}`;
              continue;
            }
            return new Response(res.body, {
              status: 200,
              headers: {
                "Content-Type": res.headers.get("Content-Type") ?? "text/event-stream",
                "Cache-Control": "no-cache",
                "x-provider": p.name,
                "x-model": p.model,
                "x-skill": skill.id,
              },
            });
          } catch (error) {
            lastError = `${p.name} ${error instanceof Error ? error.message : "failed"}`;
          } finally {
            clearTimeout(timer);
          }
        }
        return json({ ok: false, detail: `No provider answered (${lastError}).` }, 503);
      },
    },
  },
});
