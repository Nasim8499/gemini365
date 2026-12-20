import { createFileRoute } from "@tanstack/react-router";
import { PROXIES, proxyAiRequest } from "@/lib/ai-proxy.server";

export const Route = createFileRoute("/api/abliteration/$")({
  server: {
    handlers: {
      GET: ({ request, params }) => proxyAiRequest(request, PROXIES.abliteration, params._splat),
      POST: ({ request, params }) => proxyAiRequest(request, PROXIES.abliteration, params._splat),
    },
  },
});
