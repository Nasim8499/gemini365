import { createFileRoute } from "@tanstack/react-router";
import { chatChain } from "@/lib/ai-chain.server";
import { withSkillContext } from "@/lib/skill-library.server";

// /api/chat: server-side provider chain, streams the reply. No user key needed.
// A message that names a library task carries that skill's contract automatically.
export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request
          .clone()
          .json()
          .catch(() => null)) as Record<string, unknown> | null;
        if (!body) return chatChain(request);
        const patched = withSkillContext(body);
        if (patched === body) return chatChain(request);
        return chatChain(
          new Request(request.url, {
            method: "POST",
            headers: request.headers,
            body: JSON.stringify(patched),
          }),
        );
      },
      GET: () =>
        new Response(JSON.stringify({ ok: true, hint: "POST {messages:[...]}" }), {
          headers: { "Content-Type": "application/json" },
        }),
    },
  },
});
