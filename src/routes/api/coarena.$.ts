import { createFileRoute } from "@tanstack/react-router";
import { PROXIES, proxyAiRequest } from "@/lib/ai-proxy.server";

// /api/coarena and /api/coarena/* : server proxy that keeps the provider key off the device.
export const Route = createFileRoute("/api/coarena/$")({
  server: {
    handlers: {
      GET: ({ request, params }) => proxyAiRequest(request, PROXIES.coarena, params._splat),
      POST: ({ request, params }) => proxyAiRequest(request, PROXIES.coarena, params._splat),
    },
  },
});
