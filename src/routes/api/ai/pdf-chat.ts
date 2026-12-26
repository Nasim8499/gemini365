import { createFileRoute } from "@tanstack/react-router";
import { runVisaAgentChat } from "@/lib/ai-agent.server";

/**
 * Grounded answers about the PDF open in the workspace.
 * POST { question, mode: "ask" | "summarize", pages: [{ page, text }] }
 * Answers come only from the supplied page text and cite [p.N]. When no model route is
 * reachable the route answers extractively from the same text and says so.
 */

const SYSTEM = `You answer questions about one document the user has open.
Rules: use only the supplied page text; never invent names, dates, numbers or rules. Cite the page number for every fact as [p.N]. If the text does not contain the answer, say so in one line and name what is missing. Answer in the language of the question, short and plain, no preamble.`;

type Page = { page: number; text: string };

function buildContext(pages: Page[], limit = 24000): string {
  const parts: string[] = [];
  let used = 0;
  for (const p of pages) {
    const body = String(p.text ?? "")
      .replace(/\s+/g, " ")
      .trim();
    if (!body) continue;
    const chunk = `--- page ${p.page} ---\n${body}`;
    if (used + chunk.length > limit) break;
    parts.push(chunk);
    used += chunk.length;
  }
  return parts.join("\n\n");
}

function localAnswer(question: string, pages: Page[]): { answer: string; citations: number[] } {
  const words = question
    .toLowerCase()
    .split(/[^a-z0-9\u0980-\u09FF]+/)
    .filter((w) => w.length > 3)
    .slice(0, 8);
  const hits: { page: number; line: string }[] = [];
  for (const p of pages) {
    for (const sentence of String(p.text ?? "").split(/(?<=[.!?\u0964])\s+/)) {
      const s = sentence.trim();
      if (s.length < 20) continue;
      const low = s.toLowerCase();
      if (words.some((w) => low.includes(w))) hits.push({ page: p.page, line: s.slice(0, 320) });
    }
  }
  if (!hits.length) {
    // No model and no keyword hit: still show what the document says, clearly labelled.
    const opening = pages
      .flatMap((p) =>
        String(p.text ?? "")
          .split(/(?<=[.!?\u0964])\s+/)
          .filter((x) => x.trim().length > 30)
          .slice(0, 3)
          .map((x) => ({ page: p.page, line: x.trim().slice(0, 300) })),
      )
      .slice(0, 6);
    if (!opening.length)
      return {
        answer:
          "No model route is reachable right now and these pages have no readable text. Run OCR in the editor panel first.",
        citations: [],
      };
    return {
      answer: `No model route is reachable right now. This is the open document's own text, unsummarised:\n${opening
        .map((o) => `- [p.${o.page}] ${o.line}`)
        .join("\n")}`,
      citations: [...new Set(opening.map((o) => o.page))],
    };
  }
  const citations = [...new Set(hits.slice(0, 4).map((h) => h.page))];
  const body = hits
    .slice(0, 4)
    .map((h) => `- [p.${h.page}] ${h.line}`)
    .join("\n");
  return {
    answer: `Local match from the open PDF (no model route available right now):\n${body}`,
    citations,
  };
}

export const Route = createFileRoute("/api/ai/pdf-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const pages = Array.isArray(body["pages"]) ? (body["pages"] as Page[]) : [];
        const mode = body["mode"] === "summarize" ? "summarize" : "ask";
        const question =
          mode === "summarize"
            ? "Summarise this document: what it is, the parties, the key dates, amounts and every obligation it states."
            : String(body["question"] ?? "").trim();
        if (!pages.length || !question)
          return Response.json(
            { ok: false, error: "pages and question are required" },
            { status: 400 },
          );
        const context = buildContext(pages);
        const result = await runVisaAgentChat({
          systemPrompt: SYSTEM,
          userMessage: `${context}\n\n---\nQuestion: ${question}`,
          temperature: 0.2,
        });
        if (!result.content.trim()) {
          const local = localAnswer(question, pages);
          return Response.json({
            ok: true,
            mode,
            provider: "local",
            model: "none",
            answer: local.answer,
            citations: local.citations,
            attempts: result.attempts ?? [],
          });
        }
        const citations = [...String(result.content).matchAll(/\[p\.(\d+)\]/g)]
          .map((m) => Number(m[1]))
          .filter((n, i, all) => all.indexOf(n) === i);
        return Response.json({
          ok: true,
          mode,
          provider: result.provider,
          model: result.model,
          answer: result.content,
          citations,
        });
      },
      GET: () =>
        Response.json({
          ok: true,
          hint: 'POST { question, mode: "ask"|"summarize", pages: [{ page, text }] }',
        }),
    },
  },
});
