import { createFileRoute } from "@tanstack/react-router";
import { PROXIES, proxyAiRequest } from "@/lib/ai-proxy.server";

// /api/gateway and /api/gateway/* : server proxy that keeps the provider key off the device.
export const Route = createFileRoute("/api/gateway/$")({
  server: {
    handlers: {
      GET: ({ request, params }) => proxyAiRequest(request, PROXIES.gateway, params._splat),
      POST: ({ request, params }) => proxyAiRequest(request, PROXIES.gateway, params._splat),
    },
  },
});
