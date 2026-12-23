/**
 * Server-side chat chain: the app answers in real time with no key from the user.
 * Providers are tried in order and the first live one streams straight back as SSE.
 * Keys never leave the server.
 */

import { withBrain } from "./brain.server";
import { FREE_MODELS } from "./ai-agent.server";

type Provider = {
  name: string;
  upstream: string;
  key: string | undefined;
  model: string;
  /** per-provider tuning: reasoning effort, temperature, token budget */
  tune?: Record<string, unknown>;
};

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/**
 * Free-first routes: OpenCode Inference and OpenRouter :free models answer before any
 * paid route, so the composer costs nothing while free quota lasts. Keys are read on the
 * server only and rotated: the primary, then the backup, then the extra workspace keys.
 */
function freeProviders(): Provider[] {
  const env = process.env as Record<string, string | undefined>;
  const opencode = [
    env["OPENCODE_API_KEY"],
    env["OPENCODE_BACKUP_API_KEY"],
    env["OPENCODE_API_KEY_2"],
    env["OPENCODE_API_KEY_3"],
  ].filter((key, index, all) => Boolean(key) && all.indexOf(key) === index) as string[];
  const openrouter = [env["OPENROUTER_API_KEY"], env["OPENROUTER_BACKUP_API_KEY"]].filter(
    (key, index, all) => Boolean(key) && all.indexOf(key) === index,
  ) as string[];
  const opencodeBase = (
    env["OPENCODE_BASE_URL"] ?? "https://opencode.ai/inference/openai/v1"
  ).replace(/\/+$/, "");
  const openrouterBase = (env["OPENROUTER_BASE_URL"] ?? "https://openrouter.ai/api/v1").replace(
    /\/+$/,
    "",
  );
  const out: Provider[] = [];
  for (const entry of FREE_MODELS) {
    if (entry.badge === "FALLBACK") continue;
    const keys =
      entry.provider === "opencode" ? opencode : entry.provider === "openrouter" ? openrouter : [];
    const upstream = entry.provider === "opencode" ? opencodeBase : openrouterBase;
    keys.forEach((key, index) => {
      out.push({
        name: `${entry.provider}:${entry.model}#${index + 1}`,
        upstream,
        key,
        model: entry.model,
      });
    });
  }
  return out;
}

function providers(): Provider[] {
  const env = process.env as Record<string, string | undefined>;
  return [
    ...freeProviders(),
    {
      name: "arena-flash",
      upstream: "https://api.arena.ai/v1",
      key: env["ARENA_API_KEY"],
      model: "gemini-3.8-flash",
    },
    {
      name: "arena-luna",
      upstream: "https://api.arena.ai/v1",
      key: env["LMARINA_API_KEY"],
      model: "gpt-6-luna",
    },
    {
      name: "arena-luna-2",
      upstream: "https://api.arena.ai/v1",
      key: env["LMARINA_API_KEY_2"],
      model: "gpt-6-luna",
    },
    {
      name: "coarena",
      upstream: "https://coarena.ai/api/v1",
      key: env["COARENA_API_KEY"],
      model: "chatgpt luna",
    },
    {
      name: "coarena-2",
      upstream: "https://coarena.ai/api/v1",
      key: env["COARENA_API_KEY_2"],
      model: "chatgpt luna",
    },
    // Lovable's own gateway: present automatically in Lovable-hosted builds, so the
    // published Lovable site answers even before any key is added there.
    {
      name: "lovable",
      upstream: "https://ai.gateway.lovable.dev/v1",
      key: env["LOVABLE_API_KEY"],
      model: "google/gemini-3-flash",
    },
    {
      name: "vercel-gateway",
      upstream: "https://ai-gateway.vercel.sh/v1",
      key: env["AI_GATEWAY_API_KEY"],
      model: "openai/gpt-4o-mini",
    },
    // Abliterated large: fine-tuned for long, unfiltered drafting; low reasoning effort keeps replies quick.
    {
      name: "abliterated-large",
      upstream: "https://api.abliteration.ai/v1",
      key: env["ABLITERATION_API_KEY"],
      model: "abliterated-model-large-v2",
      tune: { reasoning_effort: "low", temperature: 0.4 },
    },
    {
      name: "abliterated",
      upstream: "https://api.abliteration.ai/v1",
      key: env["ABLITERATION_API_KEY"],
      model: "abliterated-model",
      tune: { reasoning_effort: "low" },
    },
  ].filter((p) => Boolean(p.key));
}

export async function chatChain(request: Request): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const messages = withBrain(body["messages"]);
  if (!Array.isArray(messages) || !messages.length)
    return json({ error: "messages are required" }, 400);
  const list = providers();
  if (!list.length) return json({ error: "No server AI key is configured." }, 500);

  const stream = body["stream"] !== false;
  // Editor tools ask for JSON: forward their tuning instead of dropping it.
  const tuning: Record<string, unknown> = {};
  for (const key of ["temperature", "response_format", "top_p", "stop"] as const) {
    if (body[key] !== undefined) tuning[key] = body[key];
  }
  const maxTokens = typeof body["max_tokens"] === "number" ? (body["max_tokens"] as number) : 4096;
  let lastError = "";

  for (const p of list) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22_000);
    try {
      const res = await fetch(`${p.upstream}/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${p.key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(p.tune ?? {}),
          ...tuning,
          model: p.model,
          messages,
          stream,
          max_tokens: maxTokens,
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        lastError = `${p.name} ${res.status}`;
        continue;
      }
      return new Response(res.body, {
        status: 200,
        headers: {
          "Content-Type": res.headers.get("Content-Type") ?? "text/event-stream",
          "Cache-Control": "no-cache",
          "x-provider": p.name,
          "x-model": p.model,
        },
      });
    } catch (error) {
      lastError = `${p.name} ${error instanceof Error ? error.message : "failed"}`;
    } finally {
      clearTimeout(timer);
    }
  }

  return json({ error: `All providers failed: ${lastError}` }, 503);
}
