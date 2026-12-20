import { useMemo, useState } from "react";
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, RefreshCw, RotateCcw, ScanText, Search, Trash2, X } from "lucide-react";
import type { Align, FontKey, PageData, Region } from "../lib/types";
import { useEditPulse } from "../lib/edit-fx";
import { cn } from "../utils/cn";
import Sparkle from "./Sparkle";

interface Props {
  page: PageData;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onChange: (id: string, patch: Partial<Region>, key: string) => void;
  onRegenerate: (id: string) => void;
  onReset: (id: string) => void;
  onDelete: (id: string) => void;
  onRedetect: () => void;
}

const FONTS: { k: FontKey; label: string; css: string }[] = [
  { k: "sans", label: "Sans", css: "Inter, sans-serif" },
  { k: "serif", label: "Serif", css: "Georgia, serif" },
  { k: "mono", label: "Mono", css: "Menlo, monospace" },
  { k: "script", label: "Script", css: "'Segoe Script','Brush Script MT',cursive" },
];

export default function EditPanel({ page, selectedId, onSelect, onChange, onRegenerate, onReset, onDelete, onRedetect }: Props) {
  const pulsing = useEditPulse();
  const [query, setQuery] = useState("");
  const sel = page.regions.find((r) => r.id === selectedId) ?? null;
  const editedCount = page.regions.filter((r) => r.edited).length;

  const filteredRegions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return page.regions;
    return page.regions.filter((r) => r.text.toLowerCase().includes(q) || r.newText.toLowerCase().includes(q));
  }, [page.regions, query]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 px-5 pb-3 pt-4">
        <Sparkle size={18} />
        <h2 className="text-[15px] font-medium text-g-ink">Text editor</h2>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-g-surface px-2.5 py-0.5 text-xs text-g-sub">
          {editedCount > 0 && <span className="live-dot" aria-hidden="true" />}
          {page.regions.length} found{editedCount ? ` · ${editedCount} edited` : ""}
        </span>
        <button onClick={onRedetect} title="Detect again" className="tactile grid h-9 w-9 place-items-center rounded-full text-g-sub hover:bg-g-hover">
          <ScanText size={17} />
        </button>
      </div>

      {sel ? (
        <div key={sel.id} className="thin-scroll fade-up min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-5">
          <div>
            <div className="mb-1.5 text-xs font-medium uppercase tracking-wide text-g-sub">Original</div>
            <div className="rounded-xl bg-g-surface/80 px-3.5 py-2.5 text-sm text-g-sub">{sel.text || <i>(empty region)</i>}</div>
            <div className="mt-2 flex items-center gap-2 text-xs text-g-sub" title={`Detected via ${sel.source}`}>
              <span>OCR confidence</span><span className="font-medium text-g-ink">{Math.round(sel.conf)}%</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/10"><span className={cn("block h-full rounded-full transition-[width] duration-300", sel.conf < 55 ? "bg-amber-500" : "bg-emerald-500")} style={{ width: `${Math.max(0, Math.min(100, sel.conf))}%` }} /></span>
              <span className="uppercase">{sel.source}</span>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium uppercase tracking-wide text-g-sub">
              <span>New text</span>
              <span className="tabular-nums normal-case text-g-sub">{sel.newText.length} chars</span>
            </div>
            <textarea
              autoFocus
              rows={2}
              value={sel.newText}
              onChange={(e) => onChange(sel.id, { newText: e.target.value }, `${sel.id}:text`)}
              placeholder="Type the replacement text…"
              className="w-full resize-none rounded-2xl bg-white px-4 py-3 text-[15px] text-g-ink outline-none ring-1 ring-black/10 transition focus:ring-2 focus:ring-g-blue"
            />
          </div>

          <div>
            <div className="mb-1.5 text-xs font-medium uppercase tracking-wide text-g-sub">Style</div>
            <div className="grid grid-cols-4 gap-1.5 rounded-full bg-g-surface p-1">
              {FONTS.map((f) => (
                <button
                  key={f.k}
                  onClick={() => onChange(sel.id, { font: f.k }, `${sel.id}:font`)}
                  style={{ fontFamily: f.css }}
                  className={cn(
                    "tactile rounded-full py-1.5 text-sm",
                    sel.font === f.k ? "bg-white text-g-ink shadow-sm" : "text-g-sub hover:text-g-ink"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <Toggle active={sel.bold} onClick={() => onChange(sel.id, { bold: !sel.bold }, `${sel.id}:bold`)} label="Bold"><Bold size={17} /></Toggle>
              <Toggle active={sel.italic} onClick={() => onChange(sel.id, { italic: !sel.italic }, `${sel.id}:italic`)} label="Italic"><Italic size={17} /></Toggle>
              <div className="mx-1 h-6 w-px bg-black/10" />
              {(["left", "center", "right"] as Align[]).map((a) => (
                <Toggle key={a} active={sel.align === a} onClick={() => onChange(sel.id, { align: a }, `${sel.id}:align`)} label={a}>
                  {a === "left" ? <AlignLeft size={17} /> : a === "center" ? <AlignCenter size={17} /> : <AlignRight size={17} />}
                </Toggle>
              ))}
              <label className="tactile relative ml-auto grid h-9 w-9 cursor-pointer place-items-center rounded-full ring-1 ring-black/10 hover:scale-105" title="Text colour">
                <span className="h-6 w-6 rounded-full ring-1 ring-black/10" style={{ background: sel.color }} />
                <input
                  type="color"
                  value={sel.color}
                  onChange={(e) => onChange(sel.id, { color: e.target.value }, `${sel.id}:color`)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-medium uppercase tracking-wide text-g-sub">
              <span>Size</span>
              <span className="tabular-nums normal-case text-g-ink">{Math.round(sel.size)} px</span>
            </div>
            <input
              type="range" min={6} max={Math.max(160, Math.round(sel.size * 2))} step={0.5} value={sel.size}
              onChange={(e) => onChange(sel.id, { size: +e.target.value }, `${sel.id}:size`)}
              className="w-full"
            />
            <label className="mt-2 flex cursor-pointer items-center justify-between rounded-xl px-1 py-1 text-sm text-g-ink">
              Auto-fit to original width
              <button
                role="switch" aria-checked={sel.fit}
                onClick={() => onChange(sel.id, { fit: !sel.fit }, `${sel.id}:fit`)}
                className={cn("relative h-6 w-11 rounded-full transition", sel.fit ? "bg-g-blue" : "bg-black/20")}
              >
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", sel.fit ? "left-[22px]" : "left-0.5")} />
              </button>
            </label>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => onRegenerate(sel.id)}
              className="tactile flex h-10 items-center gap-2 rounded-full bg-g-ink px-5 text-sm font-medium text-white hover:shadow-lg"
            >
              <RefreshCw size={16} /> Regenerate
            </button>
            <button onClick={() => onReset(sel.id)} className="tactile flex h-10 items-center gap-2 rounded-full bg-g-surface px-4 text-sm text-g-ink hover:bg-g-hover">
              <RotateCcw size={16} /> Reset
            </button>
            <button onClick={() => onDelete(sel.id)} className="tactile grid h-10 w-10 place-items-center rounded-full text-g-sub hover:bg-red-50 hover:text-red-600" title="Remove region">
              <Trash2 size={17} />
            </button>
          </div>
          <p className="text-xs leading-5 text-g-sub">
            Regenerate re-reads the original pixels, re-inpaints the background with fresh grain and re-matches the font, weight and colour.
          </p>
        </div>
      ) : (
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          {page.status === "detecting" && (
            <div className="shimmer-bar mx-2 mb-3 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm text-g-ink">
              <Sparkle size={18} spin /> Detecting text regions…
            </div>
          )}
          {page.status !== "detecting" && page.regions.length === 0 && (
            <div className="mx-2 rounded-2xl bg-g-surface/80 px-4 py-4 text-sm leading-6 text-g-sub">
              No text found yet. Use the <b>Draw box</b> tool in the toolbar to mark a region manually, or press the scan icon to detect again.
            </div>
          )}
          {page.regions.length >= 3 && (
            <div className="relative mx-2 mb-2">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-g-sub" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter regions…"
                className="w-full rounded-full bg-g-surface/85 py-2 pl-8 pr-8 text-xs text-g-ink outline-none ring-1 ring-black/5 transition focus:bg-white focus:ring-2 focus:ring-g-blue/30"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  aria-label="Clear filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-g-sub hover:bg-g-hover"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          )}
          {page.regions.length > 0 && <p className="px-3 pb-2 text-sm text-g-sub">Select a region on the page, or pick one below.</p>}
          {filteredRegions.length === 0 && query.trim() && (
            <div className="px-3 py-3 text-xs text-g-sub">No matching regions for “{query}”.</div>
          )}
          {filteredRegions.map((r) => (
            <button
              key={r.id}
              onClick={() => onSelect(r.id)}
              className="tactile group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-g-hover"
            >
              <span className={cn("h-2 w-2 shrink-0 rounded-full transition", r.edited ? "bg-[#34a853] shadow-[0_0_0_3px_rgba(52,168,83,.2)]" : "bg-g-blue/40")} />
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block truncate text-sm text-g-ink",
                    pulsing.includes(r.id) && "morph-text",
                  )}
                >
                  {r.edited ? r.newText || "(erased)" : r.text}
                </span>
                {r.edited && <span className="block truncate text-xs text-g-sub line-through">{r.text}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Toggle({ active, onClick, label, children }: { active: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-pressed={active}
      className={cn("tactile grid h-9 w-9 place-items-center rounded-full", active ? "bg-g-active text-[#041e49]" : "text-g-sub hover:bg-g-hover")}
    >
      {children}
    </button>
  );
}
