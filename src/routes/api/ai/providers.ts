import { createFileRoute } from "@tanstack/react-router";
import { modelCatalog, providerStatus } from "@/lib/ai-agent.server";

/** GET /api/ai/providers → booleans only, never a raw key. */

export const Route = createFileRoute("/api/ai/providers")({
  server: {
    handlers: {
      GET: async () =>
        new Response(JSON.stringify({ ...providerStatus(), models: modelCatalog() }), {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        }),
    },
  },
});
