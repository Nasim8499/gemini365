import { createFileRoute } from "@tanstack/react-router";
import { modelCatalog, providerStatus, runVisaAgentChat } from "@/lib/ai-agent.server";

/**
 * POST /api/ai/agent → one visa-agent chat turn, free-first with key rotation.
 * GET  /api/ai/agent → the free model registry and provider presence (no keys).
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

export const Route = createFileRoute("/api/ai/agent")({
  server: {
    handlers: {
      GET: async () => json({ providers: providerStatus(), models: modelCatalog() }),
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const messages = Array.isArray(body["messages"])
          ? (body["messages"] as Array<{ role: string; content: string }>)
          : undefined;
        const userMessage = typeof body["userMessage"] === "string" ? body["userMessage"] : "";
        if (!messages?.length && !userMessage.trim()) {
          return json({ error: "userMessage or messages is required" }, 400);
        }
        const result = await runVisaAgentChat({
          ...(messages ? { messages } : {}),
          ...(userMessage ? { userMessage } : {}),
          ...(typeof body["systemPrompt"] === "string"
            ? { systemPrompt: body["systemPrompt"] }
            : {}),
          ...(typeof body["preferredModel"] === "string"
            ? { preferredModel: body["preferredModel"] }
            : {}),
          ...(typeof body["temperature"] === "number" ? { temperature: body["temperature"] } : {}),
          ...(typeof body["maxTokens"] === "number" ? { maxTokens: body["maxTokens"] } : {}),
        });
        if (!result.content) {
          return json(
            {
              ...result,
              error: "Every free route is rate limited right now.",
              providers: providerStatus(),
            },
            503,
          );
        }
        return json(result);
      },
    },
  },
});
