import { useEffect, useState } from "react";

/**
 * Gemini-style edit feedback, workbench-wide.
 * Any edit path calls pulseEdit([...ids]) and every surface that shows those
 * regions replays the same bloom + sweep, so the animation is never missing
 * because a particular tool forgot to animate.
 */
type Listener = (ids: string[]) => void;

const listeners = new Set<Listener>();
let lastIds: string[] = [];
let stamp = 0;

export function pulseEdit(ids: string[]) {
  const clean = ids.filter(Boolean);
  if (!clean.length) return;
  lastIds = clean;
  stamp = Date.now();
  listeners.forEach((fn) => fn(clean));
}

export function editPulseStamp() {
  return stamp;
}

/** Ids currently animating, cleared automatically after `hold` ms. */
export function useEditPulse(hold = 1500) {
  const [ids, setIds] = useState<string[]>(lastIds);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const listener: Listener = (next) => {
      setIds(next);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setIds([]), hold);
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (timer) clearTimeout(timer);
    };
  }, [hold]);

  return ids;
}

export type EditPhase = "read" | "plan" | "apply" | "done" | null;

/** One shared progress rail for AI-driven edits: read → plan → apply. */
export function phaseLabel(phase: EditPhase) {
  if (phase === "read") return "Reading the page";
  if (phase === "plan") return "Planning the change";
  if (phase === "apply") return "Applying to the document";
  if (phase === "done") return "Applied";
  return "";
}
