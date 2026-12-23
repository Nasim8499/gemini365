import { createFileRoute } from "@tanstack/react-router";
import { extractDocumentData } from "@/lib/ai-agent.server";

/** POST /api/ai/extract-document → strict JSON fields from passport/visa/employment text. */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

export const Route = createFileRoute("/api/ai/extract-document")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const text =
          typeof body["ocrText"] === "string"
            ? body["ocrText"]
            : typeof body["text"] === "string"
              ? body["text"]
              : "";
        if (!text.trim()) return json({ error: "ocrText is required" }, 400);
        const fields = await extractDocumentData(text);
        return json(fields);
      },
    },
  },
});
