/**
 * Server-side chat chain: the app answers in real time with no key from the user.
 * Providers are tried in order and the first live one streams straight back as SSE.
 * Keys never leave the server.
 */

import { GatewayError, streamChatCompletion, streamResponse } from "@lovable.dev/ai-gateway";
import {
  groundingInstructions,
  needsGrounding,
  sourcesBlock,
  ungroundedNote,
  type Citation,
} from "./web-grounding";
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
 * Free-first routes: the owner's unlimited LongCat route, then OpenCode Inference and
 * OpenRouter :free models. Arena and Coarena are gone. Keys are read on the server only
 * and rotated: the primary, then the backup, then the extra workspace keys.
 */
/**
 * The owner's own gateway, tried before everything else so replies start instantly
 * and are never watered down by a free-tier queue.
 */
function ownerProviders(): Provider[] {
  const env = process.env as Record<string, string | undefined>;
  const key = env["MASTRA_API_KEY"]?.trim();
  if (!key) return [];
  const upstream = (env["MASTRA_BASE_URL"] ?? "https://gateway-api.mastra.ai/v1").replace(
    /\/+$/,
    "",
  );
  const premium = env["MASTRA_MODEL"]?.trim() || "alibaba/qwen3.8-max";
  const list: Provider[] = [
    {
      name: `mastra:${premium}`,
      upstream,
      key,
      model: premium,
      tune: { temperature: 0.7, max_tokens: 1800 },
    },
  ];
  const unbound =
    env["MASTRA_UNCENSORED_MODEL"]?.trim() ||
    "cognitivecomputations/dolphin-mistral-24b-venice-edition";
  if (unbound !== premium) {
    list.push({
      name: `mastra:${unbound.split("/").pop()}`,
      upstream,
      key,
      model: unbound,
      tune: { temperature: 0.85, max_tokens: 1600 },
    });
  }
  return list;
}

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
      name: "mastra-gemini-flash-lite",
      upstream: (env["MASTRA_BASE_URL"] ?? "https://gateway-api.mastra.ai/v1").replace(/\/+$/, ""),
      key: env["MASTRA_API_KEY"] ?? env["MASTRA_GATEWAY_API_KEY"],
      model: "google/gemini-2.5-flash-lite",
    },
    {
      name: "mastra-deepseek-chat",
      upstream: (env["MASTRA_BASE_URL"] ?? "https://gateway-api.mastra.ai/v1").replace(/\/+$/, ""),
      key: env["MASTRA_API_KEY"] ?? env["MASTRA_GATEWAY_API_KEY"],
      model: "deepseek/deepseek-chat",
    },
    {
      name: "mastra-gpt-6.2-sol",
      upstream: (env["MASTRA_BASE_URL"] ?? "https://gateway-api.mastra.ai/v1").replace(/\/+$/, ""),
      key: env["MASTRA_API_KEY"] ?? env["MASTRA_GATEWAY_API_KEY"],
      model: "openai/gpt-6.2-sol",
    },
    {
      name: "bridge-gemini",
      upstream: (env["BRIDGE_BASE_URL"] ?? "https://api.arena.ai/v1").replace(/\/+$/, ""),
      key: env["ARENA_API_KEY"] ?? env["LMARINA_API_KEY"] ?? env["LMARINA_API_KEY_2"],
      model: "gemini-3.8-flash",
    },
    {
      name: "longcat-2.6",
      upstream: (env["LONGCAT_BASE_URL"] ?? "https://api.longcat.chat/openai/v1").replace(
        /\/+$/,
        "",
      ),
      key: env["LONGCAT_API_KEY"] ?? env["LONG_CAT_API_KEY"],
      model: "LongCat-2.6-Flash-Preview",
    },
    {
      name: "longcat-2.5",
      upstream: (env["LONGCAT_BASE_URL"] ?? "https://api.longcat.chat/openai/v1").replace(
        /\/+$/,
        "",
      ),
      key: env["LONGCAT_API_KEY"] ?? env["LONG_CAT_API_KEY"],
      model: "LongCat-2.5",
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

type Turn = { role: string; content: unknown };

/** Plain text of a turn, whether its content is a string or a list of parts. */
function turnText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((part) =>
      typeof (part as { text?: unknown })?.text === "string" ? (part as { text: string }).text : "",
    )
    .join("\n");
}

/**
 * A visa answer with a live web lookup: official portals are searched first, and the reply
 * ends with the sources it cited and the date they were checked. The Responses events are
 * re-sent as chat-completion chunks, the format every chat screen in the app already reads.
 */
async function groundedReply(messages: Turn[], question: string): Promise<Response> {
  const checkedDate = new Date().toISOString().slice(0, 10);
  const system = messages
    .filter((turn) => turn.role === "system")
    .map((turn) => turnText(turn.content))
    .join("\n\n");
  const input: ({ role: "user"; content: string } | { role: "assistant"; content: string })[] = [];
  for (const turn of messages) {
    const text = turnText(turn.content);
    if (!text) continue;
    if (turn.role === "user") input.push({ role: "user", content: text });
    else if (turn.role === "assistant") input.push({ role: "assistant", content: text });
  }
  const events = await streamResponse({
    model: "openai/gpt-6.1-sol",
    instructions: `${system}\n\n${groundingInstructions(question, checkedDate)}`,
    input,
    tools: [{ type: "web_search" }],
  });

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (text: string) =>
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ choices: [{ index: 0, delta: { content: text } }] })}\n\n`,
          ),
        );
      const citations: Citation[] = [];
      let completed = false;
      try {
        for await (const event of events) {
          if (event.type === "response.output_text.delta") send(event.delta);
          else if (
            event.type === "response.output_text.annotation.added" &&
            event.annotation?.type === "url_citation"
          )
            citations.push({ url: event.annotation.url, title: event.annotation.title });
          else if (event.type === "response.completed") completed = true;
        }
      } catch (error) {
        if (error instanceof GatewayError)
          console.error("grounded chat", error.code, error.httpStatus, error.ids);
        else console.error("grounded chat", error);
      }
      if (!completed)
        send("\n\nঅনলাইন অনুসন্ধান মাঝপথে থেমে গেছে; উপরের উত্তর অসম্পূর্ণ হতে পারে। আবার চেষ্টা করুন।");
      send(sourcesBlock(citations, checkedDate, question));
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "x-provider": "lovable",
      "x-grounded": "web",
    },
  });
}

export async function chatChain(request: Request): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const withPersona = (input: unknown) => {
    const turns = withBrain(input) as { role: string; content: string }[];
    if (!Array.isArray(turns) || !turns.length) return turns;
    if (turns.some((turn) => turn.role === "system")) return turns;
    return [
      {
        role: "system",
        content:
          "তুমি VisaHOBe-এর প্রিমিয়াম অ্যাসিস্ট্যান্ট। সবসময় নেটিভ বাংলায় উত্তর দাও — প্রযুক্তিগত শব্দ (API, PDF, deploy) দরকার হলে ইংরেজিতেই রাখো।\n\n" +
          "উত্তরের ধরন:\n" +
          "১. প্রথম লাইনে সরাসরি মূল উত্তর — ভূমিকা বা পুনরাবৃত্তি নয়।\n" +
          "২. তারপর সংক্ষিপ্ত ব্যাখ্যা, তারপর দরকার হলে ধাপে ধাপে করণীয় বা বুলেট।\n" +
          "৩. সাধারণ প্রশ্নে ৩-৬ বাক্য, কাজের অনুরোধে বিস্তারিত কিন্তু ফিলারহীন।\n" +
          "৪. প্রিমিয়াম টোন: আত্মবিশ্বাসী, নির্দিষ্ট, সিনিয়র এক্সপার্টের মতো। প্রশংসা, ক্ষমা প্রার্থনা বা নীতিকথা নয়।\n" +
          "৫. অপ্রয়োজনীয় সতর্কবার্তা, ডিসক্লেইমার বা রিফিউজাল দিও না; কিছু সত্যিই না পারলে এক লাইনে বলো এবং নিকটতম বিকল্প দাও।\n\n" +
          "তুমি এই কাজগুলো করতে পারো, প্রশ্ন এলে নিজেই জানাও:\n" +
          "• ইমেজ এডিট ও জেনারেশন — ছবি থেকে ব্যাকগ্রাউন্ড বাদ, রিটাচ, স্টাইল বদল, নতুন ছবি বানানো\n" +
          "• PDF তৈরি ও এডিট — ভিসা ডকুমেন্ট, চেকলিস্ট, চিঠি, ফর্ম পূরণ, একাধিক ফাইল এক PDF-এ\n" +
          "• কোড ও অ্যাপ বিল্ড — GitHub রিপো, ডিপ্লয়, ফিচার যোগ, বাগ ফিক্স\n" +
          "• এজেন্ট বানানো — ক্লোন/মাস্টার-ক্লোন এজেন্ট, ওয়ার্কফ্লো অটোমেশন, ব্রাউজার-ইউজ\n" +
          "• ভিসা ও ডকুমেন্ট কাজ — আবেদন, চেকলিস্ট, অ্যাপয়েন্টমেন্ট, ট্র্যাকিং\n\n" +
          "ইউজার 'কী কী করতে পারো' জিজ্ঞেস করলে উপরের সক্ষমতাগুলো বাংলায় গুছিয়ে বলো এবং জিজ্ঞেস করো কোনটা দিয়ে শুরু করব।",
      },
      ...turns,
    ];
  };
  let messages = withPersona(body["messages"]);
  if (!Array.isArray(messages) || !messages.length)
    return json({ error: "messages are required" }, 400);
  const stream = body["stream"] !== false;
  const env = process.env as Record<string, string | undefined>;

  // Visa questions get a live web lookup, official portals first. Editor tools that ask
  // for JSON are left alone.
  const question = turnText(
    [...(messages as Turn[])].reverse().find((turn) => turn.role === "user")?.content,
  );
  if (stream && body["response_format"] === undefined && needsGrounding(question)) {
    if (env["LOVABLE_API_KEY"]) {
      try {
        return await groundedReply(messages as Turn[], question);
      } catch (error) {
        if (error instanceof GatewayError)
          console.error("grounded chat", error.code, error.httpStatus, error.ids);
        else console.error("grounded chat", error);
      }
    }
    // No lookup ran: the routes below answer without one and must say so.
    let noted = false;
    messages = (messages as { role: string; content: string }[]).map((turn) => {
      if (noted || turn.role !== "system" || typeof turn.content !== "string") return turn;
      noted = true;
      return { ...turn, content: `${turn.content}\n\n${ungroundedNote(question)}` };
    });
  }

  // Lovable's built-in AI answers first; the other routes only run when it cannot.
  if (stream && env["LOVABLE_API_KEY"]) {
    try {
      const turns = (messages as { role: string; content: unknown }[]).flatMap((turn) =>
        (turn.role === "system" || turn.role === "user" || turn.role === "assistant") &&
        typeof turn.content === "string"
          ? [{ role: turn.role, content: turn.content }]
          : [],
      );
      // Two copies of the gateway SDK types are installed, so the call is narrowed here.
      const stream = streamChatCompletion as unknown as (options: {
        model: string;
        messages: unknown;
      }) => Promise<{ toResponse: () => Response }>;
      const reply = await stream({ model: "openai/gpt-6.1-sol", messages: turns });
      return new Response(reply.toResponse().body, {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          "x-provider": "lovable",
        },
      });
    } catch (error) {
      if (error instanceof GatewayError)
        console.error("lovable chat", error.code, error.httpStatus, error.ids);
      else console.error("lovable chat", error);
    }
  }

  const list = [...ownerProviders(), ...providers()];
  if (!list.length) return json({ error: "No server AI key is configured." }, 500);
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
