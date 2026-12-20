import { createFileRoute } from "@tanstack/react-router";
import { chatChain } from "@/lib/ai-chain.server";

// /api/chat: server-side provider chain, streams the reply. No user key needed.
export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: ({ request }) => chatChain(request),
      GET: () =>
        new Response(JSON.stringify({ ok: true, hint: "POST {messages:[...]}" }), {
          headers: { "Content-Type": "application/json" },
        }),
    },
  },
});
