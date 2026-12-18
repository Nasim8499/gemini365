import type { Region } from "./types";

const normalized = (value: string) => value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();

function overlap(a: Region, b: Region) {
  const w = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const h = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const intersection = w * h;
  const union = a.w * a.h + b.w * b.h - intersection;
  return union > 0 ? intersection / union : 0;
}

/** Match fresh OCR against prior regions while retaining user-authored edits. */
export function mergeDetectedRegions(previous: Region[], detected: Region[]) {
  const used = new Set<string>();
  const merged = detected.map((fresh) => {
    const match = previous
      .filter((old) => !used.has(old.id))
      .map((old) => ({ old, score: normalized(old.text) === normalized(fresh.text) && normalized(fresh.text) ? 2 : overlap(old, fresh) }))
      .filter(({ score }) => score >= 0.35)
      .sort((a, b) => b.score - a.score)[0]?.old;
    if (!match) return fresh;
    used.add(match.id);
    if (!match.edited) return { ...fresh, id: match.id };
    // Preserve the edited value and the original placement; only refresh OCR metadata.
    return { ...match, conf: fresh.conf, source: fresh.source };
  });
  for (const old of previous) {
    if (old.edited && !used.has(old.id)) merged.push(old);
  }
  return merged;
}
