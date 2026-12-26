import { useState } from "react";
import { MessageSquareText, Sparkles, Send, X, FileText } from "lucide-react";

/**
 * "Ask this PDF": grounded answers about the document that is open, with page citations.
 * Answers come from /api/ai/pdf-chat, which only sees the text of the open pages.
 */

export type PdfPageText = { page: number; text: string };

type Turn = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: number[] | undefined;
  provider?: string | undefined;
};

export default function PdfChatPanel({
  open,
  onClose,
  pages,
  onJump,
}: {
  open: boolean;
  onClose: () => void;
  pages: PdfPageText[];
  onJump?: (page: number) => void;
}) {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  if (!open) return null;

  const chars = pages.reduce((n, p) => n + p.text.length, 0);

  const run = async (mode: "ask" | "summarize") => {
    const q = mode === "summarize" ? "Summarise this document" : question.trim();
    if (!q || busy) return;
    if (!pages.length || chars < 20) {
      setNote("Open a PDF with readable text first. Scanned pages need OCR in the editor panel.");
      return;
    }
    setNote(null);
    const userId = `q-${Date.now()}`;
    const aid = `a-${Date.now() + 1}`;
    setTurns((prev) => [
      ...prev,
      { id: userId, role: "user", content: q },
      { id: aid, role: "assistant", content: "" },
    ]);
    setBusy(true);
    if (mode === "ask") setQuestion("");
    try {
      const res = await fetch("/api/ai/pdf-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, mode, pages }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        answer?: string;
        citations?: number[];
        provider?: string;
        error?: string;
      };
      setTurns((prev) =>
        prev.map((t) =>
          t.id === aid
            ? {
                ...t,
                content: data.answer ?? data.error ?? "No answer came back.",
                citations: data.citations ?? [],
                provider: data.provider,
              }
            : t,
        ),
      );
    } catch {
      setTurns((prev) =>
        prev.map((t) => (t.id === aid ? { ...t, content: "The request failed. Try again." } : t)),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside className="liquid-glass-strong thin-scroll absolute bottom-3 right-3 z-40 flex max-h-[76dvh] w-[min(94vw,25rem)] flex-col overflow-hidden rounded-3xl p-4 shadow-2xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <MessageSquareText size={16} /> Ask this PDF
          </h3>
          <p className="mt-0.5 text-[11px] text-g-sub">
            {pages.length} page{pages.length === 1 ? "" : "s"} · {chars.toLocaleString()} characters
            read · answers cite pages
          </p>
        </div>
        <button
          onClick={onClose}
          aria-label="Close PDF chat"
          className="rounded-full p-1.5 hover:bg-black/5"
        >
          <X size={16} />
        </button>
      </div>

      <div className="thin-scroll mt-3 min-h-[6rem] flex-1 space-y-3 overflow-y-auto pr-1">
        {!turns.length && (
          <p className="rounded-2xl bg-white/60 p-3 text-xs text-g-sub ring-1 ring-black/5">
            Ask anything about the open file: dates, amounts, names, clauses, what is missing. Or
            press Summarise for a one-screen brief.
          </p>
        )}
        {turns.map((t) =>
          t.role === "user" ? (
            <p
              key={t.id}
              className="ml-auto max-w-[92%] rounded-2xl bg-gradient-to-br from-[#4285f4]/90 to-[#9b72cb]/90 px-3 py-2 text-xs text-white"
            >
              {t.content}
            </p>
          ) : (
            <div
              key={t.id}
              className="max-w-[95%] rounded-2xl bg-white/80 p-3 text-xs leading-relaxed text-g-ink ring-1 ring-black/5"
            >
              {t.content ? (
                <p className="whitespace-pre-wrap">{t.content}</p>
              ) : (
                <p className="text-g-sub">Reading the open pages…</p>
              )}
              {!!t.citations?.length && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {t.citations.map((c) => (
                    <button
                      key={c}
                      onClick={() => onJump?.(c)}
                      className="rounded-full bg-g-hover px-2 py-0.5 text-[10px] font-medium text-g-ink hover:bg-black/10"
                    >
                      page {c}
                    </button>
                  ))}
                </div>
              )}
              {t.provider && (
                <p className="mt-1 text-[10px] text-g-sub">
                  via {t.provider}
                  {t.provider === "local" ? " (no model route, matched from the PDF text)" : ""}
                </p>
              )}
            </div>
          ),
        )}
      </div>

      {note && <p className="mt-2 rounded-xl bg-amber-50 p-2 text-[11px] text-amber-800">{note}</p>}

      <div className="mt-3 flex items-center gap-1.5">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void run("ask");
          }}
          placeholder="Ask about this file…"
          className="h-10 min-w-0 flex-1 rounded-full bg-white/80 px-3 text-xs outline-none ring-1 ring-black/5 focus:ring-black/15"
        />
        <button
          onClick={() => void run("ask")}
          disabled={busy || !question.trim()}
          aria-label="Ask"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-g-ink text-white disabled:opacity-40"
        >
          <Send size={15} />
        </button>
      </div>
      <div className="mt-2 flex gap-1.5">
        <button
          onClick={() => void run("summarize")}
          disabled={busy}
          className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-white/70 text-[11px] font-medium text-g-ink ring-1 ring-black/5 hover:bg-white disabled:opacity-40"
        >
          <Sparkles size={14} /> Summarise
        </button>
        <button
          onClick={() => setTurns([])}
          className="flex h-9 items-center gap-1.5 rounded-full bg-white/70 px-3 text-[11px] text-g-sub ring-1 ring-black/5 hover:bg-white"
        >
          <FileText size={14} /> Clear
        </button>
      </div>
    </aside>
  );
}
