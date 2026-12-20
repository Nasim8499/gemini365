import { createFileRoute } from "@tanstack/react-router";
import { PROXIES, proxyAiRequest } from "@/lib/ai-proxy.server";

export const Route = createFileRoute("/api/nearai/$")({
  server: {
    handlers: {
      GET: ({ request, params }) => proxyAiRequest(request, PROXIES.nearai, params._splat),
      POST: ({ request, params }) => proxyAiRequest(request, PROXIES.nearai, params._splat),
    },
  },
});
