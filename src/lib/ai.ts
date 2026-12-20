import type { Region } from "./types";

export interface AiChange {
  regionId: string;
  text: string;
}

export type AiProvider = "builtin" | "server" | "nearai" | "abliteration" | "gateway" | "arena" | "coarena";

export interface AiConnectionOptions {
  apiKey: string;
  baseUrl?: string | undefined;
  modelId?: string | undefined;
  provider?: AiProvider | undefined;
}

export interface CoarenaModel {
  id: string;
  free: boolean;
}

export interface ChatTurn {
  role: "system" | "user" | "assistant";
  content: string;
}

export const ARENA_BASE_URL = "https://api.arena.ai/v1";
export const COARENA_BASE_URL = "https://coarena.ai/api/v1";
export const GATEWAY_BASE_URL = "https://ai-gateway.vercel.sh/v1";
export const NEAR_AI_BASE_URL = "https://cloud-api.near.ai/v1";
export const ABLITERATION_BASE_URL = "https://api.abliteration.ai/v1";

function usesServerProxy(provider?: AiProvider, baseUrl?: string) {
  return ["gateway", "nearai", "abliteration", "server"].includes(provider ?? "") && !baseUrl?.trim();
}

function normalizeBase(baseUrl?: string, provider?: AiProvider) {
  const clean = (baseUrl ?? "").trim().replace(/\/+$/, "");
  if (clean) return clean;
  if (provider === "gateway") return "/api/gateway";
  if (provider === "nearai") return "/api/nearai";
  if (provider === "abliteration") return "/api/abliteration";
  if (provider === "server") return "/api/chat";
  return provider === "coarena" ? COARENA_BASE_URL : ARENA_BASE_URL;
}

function authHeaders(apiKey: string, extra?: Record<string, string>) {
  const headers: Record<string, string> = { ...(extra ?? {}) };
  if (apiKey.trim()) headers["Authorization"] = `Bearer ${apiKey.trim()}`;
  return headers;
}

export async function fetchCoarenaModels(
  apiKey: string,
  baseUrl?: string,
  provider?: AiProvider,
): Promise<CoarenaModel[]> {
  const base = normalizeBase(baseUrl, provider);
  const response = await fetch(`${base}/models`, {
    headers: usesServerProxy(provider, baseUrl) ? {} : authHeaders(apiKey),
  });
  const payload = (await response.json().catch(() => ({}))) as {
    data?: { id?: unknown }[];
    error?: string | { message?: string };
  };
  if (!response.ok) {
    const detail = typeof payload.error === "string" ? payload.error : payload.error?.message;
    throw new Error(detail || `Could not load models (${response.status}).`);
  }
  const data = Array.isArray(payload?.data) ? payload.data : [];
  return data
    .map((m) => String(m?.id ?? "").trim())
    .filter(Boolean)
    .map((id: string) => ({ id, free: /free/i.test(id) }));
}

async function resolveModel(options: AiConnectionOptions) {
  const preferred = (options.modelId ?? "").trim();
  if (preferred) return preferred;
  if (options.provider === "gateway") return "openai/gpt-4o-mini";
  if (options.provider === "nearai") return "deepseek-ai/DeepSeek-V4.1-Flash-1017-abliterated";
  if (options.provider === "abliteration") return "abliterated-model-large-flash";
  if (options.provider === "server") return "auto";
  if ((options.provider ?? "arena") === "arena" && !options.baseUrl?.includes("coarena")) {
    return "arena-auto";
  }
  const models = await fetchCoarenaModels(options.apiKey, options.baseUrl, options.provider);
  const chosen = models.find((m) => m.free) ?? models[0];
  if (!chosen?.id) {
    throw new Error("No model was returned for this key; select a model manually in Settings.");
  }
  return chosen.id;
}

/**
 * Real-time general chat completion with optional SSE streaming for Arena AI / Coarena.
 * Supports long outputs (up to 4096 tokens) and single-text prompts like "hi".
 */
export async function streamChatReply(
  messages: ChatTurn[],
  options: AiConnectionOptions,
  onChunk?: (text: string) => void,
): Promise<string> {
  const base = normalizeBase(options.baseUrl, options.provider);
  const model = await resolveModel(options);

  const endpoint = options.provider === "server" && !options.baseUrl?.trim() ? base : `${base}/chat/completions`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: usesServerProxy(options.provider, options.baseUrl)
      ? { "Content-Type": "application/json" }
      : authHeaders(options.apiKey, { "Content-Type": "application/json" }),
    body: JSON.stringify({
      model,
      temperature: 0.4,
      max_tokens: 4096,
      stream: Boolean(onChunk),
      messages,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    if (response.status === 429)
      throw new Error("VisaHOBe AI is busy right now. Please wait a moment and try again.");
    if (response.status >= 500)
      throw new Error("VisaHOBe AI is temporarily unavailable. Please try again shortly.");
    throw new Error(
      `VisaHOBe AI could not complete that request (${response.status}).${detail && response.status === 401 ? " Check the AI connection settings." : " Please review the request and try again."}`,
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (onChunk && contentType.includes("text/event-stream") && response.body) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let full = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const raw = trimmed.slice(5).trim();
        if (!raw || raw === "[DONE]") continue;
        try {
          const json = JSON.parse(raw);
          const delta = json?.choices?.[0]?.delta?.content ?? "";
          if (typeof delta === "string" && delta) {
            full += delta;
            onChunk(full);
          }
        } catch {
          // ignore partial SSE chunks
        }
      }
    }
    if (full.trim()) return full.trim();
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("The AI returned an empty response.");
  }
  onChunk?.(content.trim());
  return content.trim();
}

/**
 * Constrained document edits targeting detected regions only.
 */
export async function requestDocumentEdits(
  apiKey: string,
  prompt: string,
  regions: Region[],
  options?: { baseUrl?: string; modelId?: string; provider?: AiProvider },
) {
  const base = normalizeBase(options?.baseUrl, options?.provider);
  const available = regions.map(({ id, text, newText, edited }) => ({
    regionId: id,
    currentText: edited ? newText : text,
  }));
  const chosenModel = await resolveModel({
    apiKey,
    baseUrl: base,
    modelId: options?.modelId,
    provider: options?.provider,
  });

  const response = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: usesServerProxy(options?.provider, options?.baseUrl)
      ? { "Content-Type": "application/json" }
      : authHeaders(apiKey, { "Content-Type": "application/json" }),
    body: JSON.stringify({
      model: chosenModel,
      temperature: 0.1,
      stream: false,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: [
            'You are VisaHOBe AI Intelligence, a careful immigration document editing assistant. Return only JSON: {"changes":[{"regionId":string,"text":string}]}.',
            "You may edit or translate text only in the supplied regions. Never create new regions, names, passport data, amounts, dates, bank facts, visa approvals, signatures, stamps, or claims of approval.",
            'If the request asks to invent/alter a fact or approval, or cannot be safely mapped to supplied text, return {"changes":[]}.',
            "Preserve factual meaning unless the user explicitly requests a translation. Do not explain; do not add keys.",
          ].join(" "),
        },
        {
          role: "user",
          content: JSON.stringify({ instruction: prompt, detectedRegions: available }),
        },
      ],
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `AI request failed (${response.status})${detail ? `: ${detail.slice(0, 240)}` : ""}`,
    );
  }
  // Some gateways answer with SSE even when asked not to, so read both shapes.
  const contentType = response.headers.get("content-type") ?? "";
  let content: unknown;
  if (contentType.includes("event-stream")) {
    const raw = await response.text();
    let joined = "";
    for (const line of raw.split("\n")) {
      const chunk = line.replace(/^data:\s*/, "").trim();
      if (!chunk || chunk === "[DONE]") continue;
      try {
        const parsedChunk = JSON.parse(chunk) as {
          choices?: { delta?: { content?: string }; message?: { content?: string } }[];
        };
        joined +=
          parsedChunk.choices?.[0]?.delta?.content ??
          parsedChunk.choices?.[0]?.message?.content ??
          "";
      } catch {
        /* keep-alive */
      }
    }
    content = joined;
  } else {
    const payload = await response.json();
    content = payload?.choices?.[0]?.message?.content;
  }
  if (typeof content !== "string") throw new Error("The model returned an unreadable response.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("The model response was not valid JSON; no edits were applied.");
  }
  const allowed = new Set(regions.map((r) => r.id));
  const rawChanges =
    parsed && typeof parsed === "object" && "changes" in parsed
      ? (parsed as { changes?: unknown }).changes
      : undefined;
  if (!Array.isArray(rawChanges)) return [];
  return rawChanges.filter(
    (change): change is AiChange =>
      !!change &&
      typeof change === "object" &&
      "regionId" in change &&
      typeof change.regionId === "string" &&
      allowed.has(change.regionId) &&
      "text" in change &&
      typeof change.text === "string" &&
      change.text.length <= 2000,
  );
}

export async function verifyCoarenaKey(apiKey: string, baseUrl?: string, provider?: AiProvider) {
  await fetchCoarenaModels(apiKey, baseUrl, provider);
  return true;
}
