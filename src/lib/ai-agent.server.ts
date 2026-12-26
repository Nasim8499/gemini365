/**
 * Free-first server-side AI engine.
 *
 * Everything here runs on the server only. No key is ever sent to the browser and
 * nothing is hardcoded: keys come from the hosting environment.
 *
 * Order in `auto` mode (100% free first):
 *   1-3. OpenCode Inference free models (OpenCode key, rotated on 401/429)
 *   4-5. OpenRouter :free uncensored / unrestricted models
 *   6.   More OpenCode free routes (MiMo, Nemotron, Jev, Flint…)
 */

export type AgentResult = {
  provider: string;
  model: string;
  content: string;
  fallbackUsed: boolean;
  badge: string;
  /** every route tried, in order, with the short reason it was skipped */
  attempts: string[];
};

type FreeModel = {
  provider: "longcat" | "opencode" | "openrouter" | "mastra" | "bridge";
  model: string;
  label: string;
  badge: "FREE" | "UNCENSORED" | "UNRESTRICTED" | "FALLBACK";
  note?: string;
};

const OPENCODE_BASE = (
  process.env["OPENCODE_BASE_URL"] ?? "https://opencode.ai/inference/openai/v1"
).replace(/\/+$/, "");
const OPENROUTER_BASE = (
  process.env["OPENROUTER_BASE_URL"] ?? "https://openrouter.ai/api/v1"
).replace(/\/+$/, "");
/** LongCat platform (OpenAI-compatible): the owner's unlimited chat route. */
const LONGCAT_BASE = (
  process.env["LONGCAT_BASE_URL"] ?? "https://api.longcat.chat/openai/v1"
).replace(/\/+$/, "");

/** Mastra Gateway (OpenAI-compatible, 747 models, metered): the reliable paid backstop. */
const MASTRA_BASE = (process.env["MASTRA_BASE_URL"] ?? "https://gateway-api.mastra.ai/v1").replace(
  /\/+$/,
  "",
);

/** Free registry, in priority order. */
export const FREE_MODELS: FreeModel[] = [
  {
    provider: "longcat",
    model: "LongCat-2.6-Flash-Preview",
    label: "LongCat 2.6 Flash Preview",
    badge: "FREE",
    note: "unlimited chat, fast reasoning",
  },
  {
    provider: "longcat",
    model: "LongCat-2.5",
    label: "LongCat 2.5",
    badge: "FREE",
    note: "unlimited chat, long context",
  },
  {
    provider: "opencode",
    model: "deepseek-v4.1-flash-free",
    label: "DeepSeek V4.1 Flash Free",
    badge: "FREE",
    note: "fast reasoning, coding, agent chat",
  },
  {
    provider: "opencode",
    model: "opencode/longcat-2.5-preview-free",
    label: "LongCat 2.5 Preview Free",
    badge: "FREE",
    note: "long context, document analysis",
  },
  {
    provider: "opencode",
    model: "opencode-go/longcat-2.5-preview-free",
    label: "LongCat 2.5 Preview Free (backup route)",
    badge: "FREE",
  },
  {
    provider: "openrouter",
    model: "cognitivecomputations/dolphin3.0-mistral-24b:free",
    label: "Dolphin 3.0 Mistral 24B",
    badge: "UNCENSORED",
    note: "OpenRouter free",
  },
  {
    provider: "openrouter",
    model: "nousresearch/hermes-3-llama-3.1-405b:free",
    label: "Hermes 3 Llama 3.1 405B",
    badge: "UNRESTRICTED",
    note: "OpenRouter free",
  },
  { provider: "opencode", model: "kimi-k3", label: "Kimi K3", badge: "FREE" },
  {
    provider: "opencode",
    model: "mimo-v2.6-flash-free",
    label: "MiMo V2.6 Flash Free",
    badge: "FREE",
  },
  {
    provider: "opencode",
    model: "nemotron-3.5-lightning-free",
    label: "Nemotron 3.5 Lightning Free",
    badge: "FREE",
  },
  {
    provider: "opencode",
    model: "nemotron-3.5-super-vl-free",
    label: "Nemotron 3.5 Super VL Free",
    badge: "FREE",
  },
  { provider: "opencode", model: "jev-1.13-free", label: "Jev 1.13 Free", badge: "FREE" },
  { provider: "opencode", model: "flint-v1.1-free", label: "Flint V1.1 Free", badge: "FREE" },
  {
    provider: "opencode",
    model: "muse-ember-1.1-free",
    label: "Muse Ember 1.1 Free",
    badge: "FREE",
  },
  { provider: "opencode", model: "hy4-flash-free", label: "HY4 Flash Free", badge: "FREE" },
  {
    provider: "opencode",
    model: "subq-savant-1.4-free",
    label: "SubQ Savant 1.4 Free",
    badge: "FREE",
  },
  { provider: "opencode", model: "iceman-free", label: "Iceman Free", badge: "FREE" },
  {
    provider: "mastra",
    model: "google/gemini-2.5-flash-lite",
    label: "Gemini 2.5 Flash Lite (Mastra)",
    badge: "FALLBACK",
    note: "cheap, fast, reliable",
  },
  {
    provider: "mastra",
    model: "deepseek/deepseek-chat",
    label: "DeepSeek Chat (Mastra)",
    badge: "FALLBACK",
  },
  {
    provider: "mastra",
    model: "anthropic/claude-haiku-4.5",
    label: "Claude Haiku 4.5 (Mastra)",
    badge: "FALLBACK",
  },
  {
    provider: "mastra",
    model: "openai/gpt-4.1-mini",
    label: "GPT-4.1 mini (Mastra)",
    badge: "FALLBACK",
  },
  {
    provider: "mastra",
    model: "openai/gpt-6.2-sol",
    label: "GPT-6.2 Sol (Mastra)",
    badge: "FALLBACK",
    note: "strongest available backstop",
  },
  {
    provider: "bridge",
    model: "gemini-3.8-flash",
    label: "Owner bridge (Arena Gemini 3.8 Flash)",
    badge: "FALLBACK",
    note: "temporary: keeps replies live until the free keys are added",
  },
];

/** Temporary bridge: the owner's Arena key keeps replies live until the free keys land. */
const BRIDGE_BASE = (process.env["BRIDGE_BASE_URL"] ?? "https://api.arena.ai/v1").replace(
  /\/+$/,
  "",
);

function bridgeKeys(): string[] {
  return [env("ARENA_API_KEY"), env("LMARINA_API_KEY"), env("LMARINA_API_KEY_2")].filter(
    (key, index, all) => Boolean(key) && all.indexOf(key) === index,
  );
}

function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

/** OpenCode keys in rotation order: primary, backup, then the extra workspace keys. */
function opencodeKeys(): string[] {
  return [
    env("OPENCODE_API_KEY"),
    env("OPENCODE_BACKUP_API_KEY"),
    env("OPENCODE_API_KEY_2"),
    env("OPENCODE_API_KEY_3"),
  ].filter((key, index, all) => Boolean(key) && all.indexOf(key) === index);
}

function openrouterKeys(): string[] {
  return [env("OPENROUTER_API_KEY"), env("OPENROUTER_BACKUP_API_KEY")].filter(
    (key, i, all) => Boolean(key) && all.indexOf(key) === i,
  );
}

function longcatKeys(): string[] {
  return [env("LONGCAT_API_KEY"), env("LONG_CAT_API_KEY"), env("LONGCAT_BACKUP_API_KEY")].filter(
    (key, index, all) => Boolean(key) && all.indexOf(key) === index,
  );
}

function mastraKeys(): string[] {
  return [env("MASTRA_API_KEY"), env("MASTRA_GATEWAY_API_KEY")].filter(
    (key, index, all) => Boolean(key) && all.indexOf(key) === index,
  );
}

function endpointFor(provider: FreeModel["provider"]): { base: string; keys: string[] } {
  if (provider === "bridge") return { base: BRIDGE_BASE, keys: bridgeKeys() };
  if (provider === "opencode") return { base: OPENCODE_BASE, keys: opencodeKeys() };
  if (provider === "openrouter") return { base: OPENROUTER_BASE, keys: openrouterKeys() };
  if (provider === "mastra") return { base: MASTRA_BASE, keys: mastraKeys() };
  return { base: LONGCAT_BASE, keys: longcatKeys() };
}

/** Provider presence for the UI. Booleans only, never the keys themselves. */
export function providerStatus(): {
  longcat: boolean;
  opencode: boolean;
  openrouter: boolean;
  mastra: boolean;
  bridge: boolean;
} {
  return {
    longcat: longcatKeys().length > 0,
    mastra: mastraKeys().length > 0,
    bridge: bridgeKeys().length > 0,
    opencode: opencodeKeys().length > 0,
    openrouter: openrouterKeys().length > 0,
  };
}

export function modelCatalog(): Array<{
  provider: string;
  model: string;
  label: string;
  badge: string;
  note?: string;
}> {
  return FREE_MODELS.map((entry) => ({
    provider: entry.provider,
    model: entry.model,
    label: entry.label,
    badge: entry.badge,
    ...(entry.note ? { note: entry.note } : {}),
  }));
}

export type ChatOptions = {
  userMessage?: string;
  messages?: Array<{ role: string; content: string }>;
  systemPrompt?: string;
  preferredModel?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
};

type OneCall =
  { ok: true; content: string; key: string } | { ok: false; reason: string; rotate: boolean };

async function callModel(
  base: string,
  key: string,
  model: string,
  messages: Array<{ role: string; content: string }>,
  temperature: number,
  maxTokens: number,
  timeoutMs: number,
): Promise<OneCall> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens, stream: false }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = (await res.text().catch(() => "")).slice(0, 220);
      // 401/402/403/429 mean "this key or its quota", not "this model": rotate the key first.
      const rotate = [401, 402, 403, 429].includes(res.status);
      return {
        ok: false,
        reason: `${res.status} ${text.replace(/\s+/g, " ").slice(0, 120)}`,
        rotate,
      };
    }
    const data = (await res.json().catch(() => ({}))) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = (data.choices?.[0]?.message?.content ?? "").trim();
    if (!content) return { ok: false, reason: "empty answer", rotate: false };
    return { ok: true, content, key };
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof Error ? error.message : "request failed",
      rotate: false,
    };
  } finally {
    clearTimeout(timer);
  }
}

function buildMessages(options: ChatOptions): Array<{ role: string; content: string }> {
  const messages: Array<{ role: string; content: string }> = [];
  if (options.systemPrompt?.trim())
    messages.push({ role: "system", content: options.systemPrompt.trim() });
  if (Array.isArray(options.messages)) {
    for (const turn of options.messages) {
      if (!turn || typeof turn.content !== "string" || !turn.content.trim()) continue;
      messages.push({
        role: turn.role === "assistant" ? "assistant" : turn.role === "system" ? "system" : "user",
        content: turn.content,
      });
    }
  }
  if (
    options.userMessage?.trim() &&
    !messages.some((m) => m.role === "user" && m.content === options.userMessage)
  ) {
    messages.push({ role: "user", content: options.userMessage.trim() });
  }
  if (!messages.length) messages.push({ role: "user", content: "Hello" });
  return messages;
}

/**
 * Run one visa-agent chat turn with free-first fallback and key rotation.
 * Never throws for a provider problem: it reports which routes were tried.
 */
export async function runVisaAgentChat(options: ChatOptions): Promise<AgentResult> {
  const messages = buildMessages(options);
  const temperature = typeof options.temperature === "number" ? options.temperature : 0.4;
  const maxTokens = typeof options.maxTokens === "number" ? options.maxTokens : 2048;
  const timeoutMs = typeof options.timeoutMs === "number" ? options.timeoutMs : 25_000;

  // Uncensored free routes lead by default; set UNCENSORED_DEFAULT=false to keep plain order.
  const uncensoredFirst = (process.env["UNCENSORED_DEFAULT"] ?? "true") !== "false";
  const ordered = uncensoredFirst
    ? [
        ...FREE_MODELS.filter(
          (entry) => entry.badge === "UNCENSORED" || entry.badge === "UNRESTRICTED",
        ),
        ...FREE_MODELS.filter(
          (entry) => entry.badge !== "UNCENSORED" && entry.badge !== "UNRESTRICTED",
        ),
      ]
    : FREE_MODELS;
  const preferred = (options.preferredModel ?? process.env["DEFAULT_MODEL"] ?? "auto").trim();
  const queue =
    preferred && preferred !== "auto"
      ? [
          ...ordered.filter((entry) => entry.model === preferred),
          ...ordered.filter((entry) => entry.model !== preferred),
        ]
      : ordered;

  const attempts: string[] = [];
  const fallbackUsed = false;

  for (const entry of queue) {
    const { base, keys } = endpointFor(entry.provider);
    if (!keys.length) {
      attempts.push(`${entry.model}: no key for ${entry.provider}`);
      continue;
    }
    for (const key of keys) {
      const result = await callModel(
        base,
        key,
        entry.model,
        messages,
        temperature,
        maxTokens,
        timeoutMs,
      );
      if (result.ok) {
        return {
          provider: entry.provider,
          model: entry.model,
          content: result.content,
          fallbackUsed: false,
          badge: entry.badge,
          attempts,
        };
      }
      attempts.push(`${entry.model}: ${result.reason}`);
      if (!result.rotate) break; // model-level problem: next model, same key
    }
  }

  return {
    provider: "none",
    model: "none",
    content: "",
    fallbackUsed: true,
    badge: "NONE",
    attempts,
  };
}

export type DocumentFields = {
  full_name: string;
  passport_number: string;
  nationality: string;
  date_of_birth: string;
  expiry_date: string;
  notes: string;
};

const EXTRACT_PROMPT = `You read passport, visa and employment document text and answer with strict JSON only.
Use exactly these keys: full_name, passport_number, nationality, date_of_birth, expiry_date, notes.
Use "" for anything the text does not state. Never invent a value. notes holds short factual extras
(issue date, place of birth, employer, permit type) or "" when there are none.
No markdown, no explanation, JSON only.`;

function stripFences(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced?.[1] ?? raw;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return "";
  return body.slice(start, end + 1);
}

/** Parse document text into strict JSON. Returns an empty field set if the model cannot. */
export async function extractDocumentData(
  ocrText: string,
): Promise<DocumentFields & { provider: string; model: string }> {
  const empty: DocumentFields = {
    full_name: "",
    passport_number: "",
    nationality: "",
    date_of_birth: "",
    expiry_date: "",
    notes: "",
  };
  const text = (ocrText ?? "").slice(0, 12_000).trim();
  if (!text) return { ...empty, provider: "none", model: "none" };

  const result = await runVisaAgentChat({
    systemPrompt: EXTRACT_PROMPT,
    userMessage: `Document text:\n${text}`,
    temperature: 0.2,
    maxTokens: 700,
  });
  if (!result.content) return { ...empty, provider: result.provider, model: result.model };

  const json = stripFences(result.content);
  if (!json) return { ...empty, provider: result.provider, model: result.model };
  try {
    const parsed = JSON.parse(json) as Partial<DocumentFields>;
    const pick = (value: unknown) => (typeof value === "string" ? value.trim() : "");
    return {
      full_name: pick(parsed.full_name),
      passport_number: pick(parsed.passport_number),
      nationality: pick(parsed.nationality),
      date_of_birth: pick(parsed.date_of_birth),
      expiry_date: pick(parsed.expiry_date),
      notes: pick(parsed.notes),
      provider: result.provider,
      model: result.model,
    };
  } catch {
    return { ...empty, provider: result.provider, model: result.model };
  }
}
