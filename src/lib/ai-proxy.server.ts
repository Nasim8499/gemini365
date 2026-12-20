// Server-side proxies for the AI providers the original VisaHOBe app used
// (Vercel AI Gateway, Arena AI, Coarena). Keys stay on the server.

interface ProxyConfig {
  upstream: string;
  envKey: string;
  allowed: string[];
  missingKeyMessage: string;
  unsupportedMessage: string;
  defaultModel?: string;
  stream: boolean;
}

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const PROXIES = {
  gateway: {
    upstream: "https://ai-gateway.vercel.sh/v1",
    envKey: "AI_GATEWAY_API_KEY",
    allowed: ["/models", "/chat/completions", "/responses"],
    missingKeyMessage: "Server AI_GATEWAY_API_KEY is not configured.",
    unsupportedMessage: "Unsupported gateway path.",
    defaultModel: "openai/gpt-4o-mini",
    stream: true,
  },
  arena: {
    upstream: "https://api.arena.ai/v1",
    envKey: "ARENA_API_KEY",
    allowed: ["/models", "/chat/completions", "/responses"],
    missingKeyMessage: "Server ARENA_API_KEY is not configured.",
    unsupportedMessage: "Unsupported Arena proxy path.",
    stream: true,
  },
  nearai: {
    upstream: "https://cloud-api.near.ai/v1",
    envKey: "NEAR_AI_API_KEY",
    allowed: ["/models", "/chat/completions", "/responses"],
    missingKeyMessage: "Server NEAR_AI_API_KEY is not configured.",
    unsupportedMessage: "Unsupported NEAR AI path.",
    stream: true,
  },
  abliteration: {
    upstream: "https://api.abliteration.ai/v1",
    envKey: "ABLITERATION_API_KEY",
    allowed: ["/models", "/chat/completions", "/responses"],
    missingKeyMessage: "Server ABLITERATION_API_KEY is not configured.",
    unsupportedMessage: "Unsupported Abliteration path.",
    stream: true,
  },
  coarena: {
    upstream: "https://coarena.ai/api/v1",
    envKey: "COARENA_API_KEY",
    allowed: ["/models", "/chat/completions"],
    missingKeyMessage: "Server COARENA_API_KEY is not configured.",
    unsupportedMessage: "Unsupported proxy path.",
    stream: false,
  },
} satisfies Record<string, ProxyConfig>;

/**
 * Forwards a request to the provider. The path comes from the URL suffix
 * (/api/gateway/chat/completions, which is what the app calls) or from ?path=
 * (the original Vercel form).
 */
export async function proxyAiRequest(
  request: Request,
  config: ProxyConfig,
  splat: string | undefined,
) {
  const apiKey = process.env[config.envKey];
  if (!apiKey) return json({ error: config.missingKeyMessage }, 500);

  const url = new URL(request.url);
  const isGet = request.method === "GET";
  const suffix = splat ? `/${splat.replace(/^\/+|\/+$/g, "")}` : "";
  const path = suffix || url.searchParams.get("path") || (isGet ? "/models" : "/chat/completions");
  if (!config.allowed.includes(path)) return json({ error: config.unsupportedMessage }, 400);

  let body: string | undefined;
  if (!isGet) {
    if (config.defaultModel) {
      const raw = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      body = JSON.stringify({ ...raw, model: raw["model"] || config.defaultModel });
    } else {
      body = await request.text();
    }
  }

  let upstream: Response | undefined;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25_000);
    try {
      upstream = await fetch(`${config.upstream}${path}`, {
        method: request.method,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          ...(isGet ? {} : { "Content-Type": "application/json" }),
        },
        ...(body === undefined ? {} : { body }),
        signal: controller.signal,
      });
    } catch (error) {
      if (attempt === 1)
        return json({ error: "AI service timed out. Please try again shortly." }, 504);
    } finally {
      clearTimeout(timer);
    }
    if (upstream && upstream.status !== 429 && upstream.status < 500) break;
    if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 350));
  }
  if (!upstream)
    return json({ error: "AI service is temporarily unavailable. Please try again." }, 503);

  const contentType = upstream.headers.get("Content-Type") ?? "application/json";
  if (!config.stream) {
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: { "Content-Type": contentType },
    });
  }
  return new Response(upstream.body, {
    status: upstream.status,
    headers: { "Content-Type": contentType, "Cache-Control": "no-cache" },
  });
}
