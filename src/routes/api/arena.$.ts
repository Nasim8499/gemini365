import { createFileRoute } from "@tanstack/react-router";
import { PROXIES, proxyAiRequest } from "@/lib/ai-proxy.server";

// /api/arena and /api/arena/* : server proxy that keeps the provider key off the device.
export const Route = createFileRoute("/api/arena/$")({
  server: {
    handlers: {
      GET: ({ request, params }) => proxyAiRequest(request, PROXIES.arena, params._splat),
      POST: ({ request, params }) => proxyAiRequest(request, PROXIES.arena, params._splat),
    },
  },
});
