import type { Region } from "./types";

/** One change the chat asked for, always tied to a text line that exists in the document. */
export type EditOp =
  | { type: "update"; regionId: string; text: string }
  | { type: "delete"; regionId: string }
  /** regionId is the line the new text goes directly below. */
  | { type: "add"; regionId: string; text: string };

export interface EditPlan {
  intent: "edit" | "chat";
  reply: string;
  operations: EditOp[];
}

export interface PlanRegion {
  id: string;
  page: number;
  text: string;
}

export interface AppliedChange {
  type: EditOp["type"];
  id: string;
  before: string;
  after: string;
}

export const currentText = (r: Pick<Region, "edited" | "newText" | "text">) =>
  r.edited ? r.newText : r.text;

/** Keeps only well-formed operations that point at a line the document really has. */
export function sanitizePlan(raw: unknown, allowed: Set<string>): EditPlan | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  const intent = data["intent"];
  if (intent !== "edit" && intent !== "chat") return null;
  const reply = typeof data["reply"] === "string" ? data["reply"].trim() : "";
  const list = Array.isArray(data["operations"]) ? data["operations"] : [];
  const operations: EditOp[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const op = item as Record<string, unknown>;
    const regionId = op["regionId"];
    const type = op["type"];
    const text = typeof op["text"] === "string" ? op["text"] : "";
    if (typeof regionId !== "string" || !allowed.has(regionId) || text.length > 2000) continue;
    if (type === "delete") operations.push({ type, regionId });
    else if ((type === "update" || type === "add") && text.trim())
      operations.push({ type, regionId, text });
  }
  return { intent, reply, operations: intent === "chat" ? [] : operations };
}

interface ApplyTools {
  /** Width in page pixels of `text` drawn in the style of `like`. */
  measure: (like: Region, text: string) => number;
  newId: () => string;
  pageHeight: number;
}

const overlaps = (a: { x: number; y: number; w: number; h: number }, b: Region) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Applies a plan to one page's lines. Lines the plan does not name are returned untouched. */
export function applyOps(regions: Region[], ops: EditOp[], tools: ApplyTools) {
  let next = regions;
  const applied: AppliedChange[] = [];
  for (const op of ops) {
    const target = next.find((r) => r.id === op.regionId);
    if (!target) continue;
    const before = currentText(target);
    if (op.type === "update") {
      if (op.text === before) continue;
      next = next.map((r) => (r.id === target.id ? { ...r, newText: op.text, edited: true } : r));
      applied.push({ type: "update", id: target.id, before, after: op.text });
    } else if (op.type === "delete") {
      if (!before) continue;
      next = next.map((r) => (r.id === target.id ? { ...r, newText: "", edited: true } : r));
      applied.push({ type: "delete", id: target.id, before, after: "" });
    } else {
      const step = Math.max(target.h, target.size) * 1.35;
      const box = {
        x: target.x,
        y: target.y + step,
        w: Math.max(8, tools.measure(target, op.text)),
        h: target.h,
      };
      // slide down to the first free line so the new text never lands on existing text
      let tries = 0;
      while (
        tries < 60 &&
        box.y + box.h < tools.pageHeight &&
        next.some((r) => currentText(r) && overlaps(box, r))
      ) {
        box.y += step;
        tries++;
      }
      const added: Region = {
        ...target,
        ...box,
        id: tools.newId(),
        text: "",
        newText: op.text,
        baseline: target.baseline + (box.y - target.y),
        inkLeft: target.align === "left" ? target.inkLeft : target.x,
        align: "left",
        fit: false,
        edited: true,
        conf: 100,
        source: "manual",
      };
      next = [...next, added];
      applied.push({ type: "add", id: added.id, before: "", after: op.text });
    }
  }
  return { regions: next, applied };
}

const bn = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)] ?? d);
const clip = (s: string) => (s.length > 90 ? `${s.slice(0, 88)}…` : s);

/** The reply shown in chat: built from what was really applied, never from what was only planned. */
export function summarizeChanges(applied: AppliedChange[]) {
  const lines = applied.slice(0, 12).map((c) =>
    c.type === "update"
      ? `• বদলানো হয়েছে: “${clip(c.before)}” → “${clip(c.after)}”`
      : c.type === "delete"
        ? `• মুছে ফেলা হয়েছে: “${clip(c.before)}”`
        : `• যোগ করা হয়েছে: “${clip(c.after)}”`,
  );
  if (applied.length > 12) lines.push(`• …আরও ${bn(applied.length - 12)}টি পরিবর্তন`);
  return [
    `${bn(applied.length)}টি পরিবর্তন ডকুমেন্টে সরাসরি প্রয়োগ করা হয়েছে:`,
    ...lines,
    "",
    "এক্সপোর্টের আগে প্রতিটি পরিবর্তন মিলিয়ে দেখুন। আগের অবস্থায় ফিরতে “undo” লিখুন।",
  ].join("\n");
}
